export function validate(labels, entries) {
  if (!Array.isArray(labels) || !labels.length || labels.length > 500)
    throw Error('Expected 1–500 regions')
  for (const { id, p, gap, attrs } of labels) {
    const entry = entries.find((e) => e.id === id)
    if (!entry && id !== '?') throw Error('Invalid entry ' + id)
    if (
      gap !== undefined &&
      (!Array.isArray(gap) ||
        gap.length !== 2 ||
        gap.some((x) => typeof x !== 'string' || !x.trim()))
    )
      throw Error('Provide a proposal name and reason')
    if (
      !Array.isArray(p) ||
      p.length < 3 ||
      p.length > 2500 ||
      p.some(
        (v) =>
          !Array.isArray(v) ||
          v.length !== 2 ||
          v.some(
            (x, i) => !Number.isFinite(x) || x < 0 || x > (i ? 800 : 1280),
          ),
      ) ||
      !mask(p).area
    )
      throw Error('Invalid polygon for ' + id)
    for (const [k, vs] of Object.entries(attrs)) {
      const d = entry?.dims.find((d) => d.key === k)
      if (
        !d ||
        !Array.isArray(vs) ||
        !vs.length ||
        vs.some((v) => !d.values.includes(v)) ||
        (d.sel === 'one' && vs.length !== 1)
      )
        throw Error('Invalid values for ' + id + ' ' + k)
    }
  }
}
export function mask(p) {
  const rows = [],
    ys = p.map((a) => a[1])
  let area = 0
  for (let y = Math.floor(Math.min(...ys)); y < Math.max(...ys); y++) {
    const xs = []
    for (let i = 0; i < p.length; i++) {
      const [x1, y1] = p[i],
        [x2, y2] = p[(i + 1) % p.length]
      if (y1 > y + 0.5 !== y2 > y + 0.5)
        xs.push(x1 + ((x2 - x1) * (y + 0.5 - y1)) / (y2 - y1))
    }
    xs.sort((a, b) => a - b)
    rows[y] = xs
    for (let i = 0; i < xs.length; i += 2) area += xs[i + 1] - xs[i]
  }
  return { area, rows }
}
export function overlap(a, b) {
  let hit = 0
  a.rows.forEach((u, y) => {
    const v = b.rows[y]
    if (!v) return
    for (let i = 0; i < u.length; i += 2)
      for (let j = 0; j < v.length; j += 2)
        hit += Math.max(0, Math.min(u[i + 1], v[j + 1]) - Math.max(u[i], v[j]))
  })
  return hit / (a.area + b.area - hit)
}
export function masi(a, b) {
  if (a === b) return 0
  const sa = new Set(typeof a === 'string' ? JSON.parse(a) : a)
  const sb = new Set(typeof b === 'string' ? JSON.parse(b) : b)
  if (!sa.size && !sb.size) return 0
  let inter = 0
  for (const x of sa) if (sb.has(x)) inter++
  if (!inter) return 1
  const union = sa.size + sb.size - inter
  const m =
    inter === sa.size && inter === sb.size
      ? 1
      : inter === sa.size || inter === sb.size
        ? 2 / 3
        : 1 / 3
  return 1 - (m * inter) / union
}
export function krippendorff(rows, distance) {
  const tally = new Map()
  let n = 0,
    total = 0,
    disagreement = 0
  for (const row of rows) {
    const vals = row.filter((v) => v != null)
    const m = vals.length
    if (m < 2) continue
    n++
    total += m
    let unitDis = 0
    for (let i = 0; i < m; i++) {
      const a = vals[i]
      tally.set(a, (tally.get(a) || 0) + 1)
      for (let j = i + 1; j < m; j++)
        unitDis += distance ? distance(a, vals[j]) : a === vals[j] ? 0 : 1
    }
    disagreement += (2 * unitDis) / (m - 1)
  }
  if (!n) return { n: 0, alpha: null, observed: null }
  const doVal = disagreement / total
  let deVal = 0
  if (tally.size >= 2) {
    if (!distance) {
      let same = 0
      for (const c of tally.values()) same += c * (c - 1)
      deVal = (total * (total - 1) - same) / (total * (total - 1))
    } else {
      const entries = [...tally.entries()]
      let exp = 0
      for (let i = 0; i < entries.length; i++)
        for (let j = i + 1; j < entries.length; j++)
          exp +=
            entries[i][1] *
            entries[j][1] *
            distance(entries[i][0], entries[j][0])
      deVal = (2 * exp) / (total * (total - 1))
    }
  }
  return {
    n,
    observed: (total - disagreement) / total,
    alpha: deVal <= 0 ? null : 1 - doVal / deVal,
  }
}
// Keep rater and region order for equally scored matches. Disjoint bounds
// cannot share pixels, so only build masks for plausible pairs.
function region(l, r, i) {
  let left = Infinity,
    top = Infinity,
    right = -Infinity,
    bottom = -Infinity
  for (const [x, y] of l.p) {
    left = Math.min(left, x)
    top = Math.min(top, y)
    right = Math.max(right, x)
    bottom = Math.max(bottom, y)
  }
  return { l, r, i, left, top, right, bottom, m: null }
}

export function agreement(sets) {
  const byRater = sets.map((ls, r) => ls.map((l, i) => region(l, r, i)))
  const items = byRater.flat()
  const groups = new Map(items.map((x) => [x, [x]])),
    edges = []
  for (const a of items)
    for (let r = a.r + 1; r < byRater.length; r++)
      for (const b of byRater[r]) {
        if (
          a.left >= b.right ||
          b.left >= a.right ||
          a.top >= b.bottom ||
          b.top >= a.bottom
        )
          continue
        const iou = overlap((a.m ??= mask(a.l.p)), (b.m ??= mask(b.l.p)))
        // Nested patterns can share one box. Pair equal labels first so a
        // field and its autocomplete don't split each other's votes.
        if (iou >= 0.5)
          edges.push({ a, b, iou, same: iou >= 0.9 && a.l.id === b.l.id })
      }
  for (const { a, b } of edges.sort(
    (x, y) => y.same - x.same || y.iou - x.iou,
  )) {
    const A = groups.get(a),
      B = groups.get(b)
    if (A.some((x) => B.some((y) => x.r === y.r || overlap(x.m, y.m) < 0.5)))
      continue
    const merged = A.concat(B)
    for (const x of merged) groups.set(x, merged)
  }
  const units = [],
    consensus = [],
    dims = {}
  for (const g of new Set(groups.values())) {
    const votes = [0, 1, 2].map((r) => g.find((x) => x.r === r)?.l.id || '∅')
    const winner = g.find((x) => votes.filter((v) => v === x.l.id).length >= 2)
      ?.l.id
    const region = g.filter((x) => x.l.id === winner)
    const unit = {
      votes,
      indices: [0, 1, 2].map((r) => g.find((x) => x.r === r)?.i ?? null),
    }
    units.push(unit)
    if (!winner) continue
    const scores = region.map((x) =>
      region.reduce((s, y) => s + overlap(x.m, y.m), 0),
    )
    const label = {
      ...region[scores.indexOf(Math.max(...scores))].l,
      attrs: {},
    }
    consensus.push(label)
    for (const key of new Set(region.flatMap((x) => Object.keys(x.l.attrs)))) {
      const vals = region.map((x) =>
        JSON.stringify([...(x.l.attrs[key] || [])].sort()),
      )
      const majority = vals.find(
        (v) => v !== '[]' && vals.filter((w) => w === v).length >= 2,
      )
      if (majority) label.attrs[key] = JSON.parse(majority)
      ;(dims[winner + '/' + key] ??= []).push(vals)
    }
  }
  return {
    units,
    consensus,
    ...krippendorff(units.map((u) => u.votes)),
    dimensions: Object.fromEntries(
      Object.entries(dims).map(([k, v]) => [
        k,
        { ...krippendorff(v, masi), rows: v },
      ]),
    ),
  }
}
