import { mask, overlap } from './agreement.mjs'

// Integer boxes cover exactly the same pixels as the scanline masks. Only
// rasterize a region when a comparison actually involves a general polygon.
function rectangle(p) {
  if (p.length !== 4) return
  const [[x, y], [r, y2], [r2, b], [x2, b2]] = p
  if (
    x === x2 &&
    y === y2 &&
    r === r2 &&
    b === b2 &&
    x < r &&
    y < b &&
    [x, y, r, b].every(Number.isSafeInteger)
  )
    return { x, y, r, b, area: (r - x) * (b - y) }
}
function similarity(a, b) {
  const u = a.box,
    v = b.box
  if (!u || !v) return overlap((a.mask ??= mask(a.p)), (b.mask ??= mask(b.p)))
  const hit =
    Math.max(0, Math.min(u.r, v.r) - Math.max(u.x, v.x)) *
    Math.max(0, Math.min(u.b, v.b) - Math.max(u.y, v.y))
  return hit / (u.area + v.area - hit)
}

// Reconcile independent reports of one instance with the same spatial rule
// used for agreement. Only combine reports of the same accepted concept.
function instances(rows) {
  const groups = []
  for (const r of rows) {
    const p = JSON.parse(r.region)
    const shape = { p, box: rectangle(p) }
    let best = 0.5,
      group
    for (const candidate of groups) {
      if (
        candidate[0].root !== r.root ||
        candidate.some((v) => v.rater === r.rater)
      )
        continue
      const score = Math.min(
        ...candidate.map((v) => similarity(shape, v.shape)),
      )
      if (score >= best) {
        best = score
        group = candidate
      }
    }
    if (!group) groups.push((group = []))
    group.push({ ...r, p, shape })
  }
  return groups
}

// Project accepted reports onto the latest labels without rewriting any rating,
// agreement statistic, assisted review or human revision.
export function applyCodings(labels, rows, revision = 0) {
  if (!rows.length) return labels
  const result = [...labels]
  const used = new Set()
  const shapes = []
  for (const group of instances(rows.filter((r) => revision <= r.revision))) {
    let index = -1,
      best = 0.5,
      report = group[0]
    const id = 'addition-' + report.root
    for (const [i, l] of labels.entries()) {
      if (used.has(i) || (l.id !== '?' && l.id !== id)) continue
      for (const r of group) {
        if (l.gap && l.gap[0] !== r.name) continue
        const shape = (shapes[i] ??= { p: l.p, box: rectangle(l.p) })
        const score = similarity(shape, r.shape)
        if (score >= best) {
          index = i
          best = score
          report = r
        }
      }
    }
    const attrs = JSON.parse(report.attrs)
    if (index >= 0) {
      used.add(index)
      if (labels[index].id === id) continue
      const { gap, ...current } = labels[index]
      result[index] = { ...current, id, attrs }
    } else if (!revision) {
      // Include a singleton even if it missed consensus. Never resurrect a
      // deletion or override a reclassification in a human revision.
      result.push({ id, p: report.p, attrs })
    }
  }
  return result
}
