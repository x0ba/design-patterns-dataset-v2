export function validate(labels, entries) {
  if (!Array.isArray(labels) || !labels.length || labels.length > 500)
    throw Error('Expected 1–500 regions')
  for (const { id, p, gap, attrs } of labels) {
    const entry = entries.find((e) => e.id === id)
    if (!entry && !(id === '?' && gap)) throw Error('Invalid entry ' + id)
    if (
      gap &&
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
function mask(p) {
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
function overlap(a, b) {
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
export function fleiss(rows) {
  if (!rows.length) return { n: 0, k: null, observed: null }
  const tally = new Map()
  let equal = 0
  for (const [a, b, c] of rows) {
    equal += (a === b) + (a === c) + (b === c)
    for (const v of [a, b, c]) tally.set(v, (tally.get(v) || 0) + 1)
  }
  const n = rows.length,
    observed = equal / (3 * n),
    chance = [...tally.values()].reduce((s, c) => s + (c / (3 * n)) ** 2, 0)
  return {
    n,
    observed,
    k: chance >= 1 ? null : (observed - chance) / (1 - chance),
  }
}
export function agreement(sets) {
  const items = sets.flatMap((ls, r) =>
    ls.map((l, i) => ({ l, r, i, m: mask(l.p) })),
  )
  const groups = new Map(items.map((x) => [x, [x]])),
    edges = []
  for (const a of items)
    for (const b of items)
      if (a.r < b.r) {
        const iou = overlap(a.m, b.m)
        if (iou >= 0.5) edges.push({ a, b, iou })
      }
  for (const { a, b } of edges.sort((x, y) => y.iou - x.iou)) {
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
      if (region.length === 3) (dims[winner + '/' + key] ??= []).push(vals)
    }
  }
  return {
    units,
    consensus,
    ...fleiss(units.map((u) => u.votes)),
    dimensions: Object.fromEntries(
      Object.entries(dims).map(([k, v]) => [k, { ...fleiss(v), rows: v }]),
    ),
  }
}
