import { mask, overlap } from './agreement.mjs'

// A standalone report may never need a spatial comparison.
function reportMask(report) {
  return (report.shape ??= mask(report.p))
}

// Reconcile independent reports of one instance with the same spatial rule
// used for agreement. Only combine reports of the same accepted concept.
function instances(rows) {
  const groups = []
  for (const r of rows) {
    const report = { ...r, p: JSON.parse(r.region), shape: null }
    let best = 0.5,
      group
    for (const candidate of groups) {
      if (
        candidate[0].root !== r.root ||
        candidate.some((v) => v.rater === r.rater)
      )
        continue
      const shape = reportMask(report)
      const score = Math.min(
        ...candidate.map((v) => overlap(shape, reportMask(v))),
      )
      if (score >= best) {
        best = score
        group = candidate
      }
    }
    if (!group) groups.push((group = []))
    group.push(report)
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
        const shape = (shapes[i] ??= mask(l.p))
        const score = overlap(shape, reportMask(r))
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
