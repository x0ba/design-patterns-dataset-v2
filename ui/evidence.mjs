// Agreement emits one consensus polygon for each unit with a non-missing
// majority, in unit order. Never assign votes to a later edit by array index.
export function evidence(report) {
  let index = 0
  return (report?.units || []).map((unit, number) => {
    const winner = unit.votes.find(
      (v) => v !== '∅' && unit.votes.filter((x) => x === v).length >= 2,
    )
    return { ...unit, number, label: winner ? report.consensus[index++] : null }
  })
}

export const signature = (l) => JSON.stringify([l.id, l.p])
export function matchEvidence(labels, units) {
  const matches = new Map()
  for (const u of units) {
    if (!u.label) continue
    const key = signature(u.label)
    if (!matches.has(key)) matches.set(key, [])
    matches.get(key).push(u)
  }
  return labels.map((l) => matches.get(signature(l))?.shift() ?? null)
}
