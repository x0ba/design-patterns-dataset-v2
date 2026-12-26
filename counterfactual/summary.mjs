import { all, book, get, one } from '../db.mjs'

export function summarize(screens, regions, entries, dimensions) {
  const rated = screens.filter((s) => s.rated)
  const recognized = regions.filter(({ l }) => l.entry)
  return {
    captured: one('select count(*) n from screens').n,
    eligible: screens.length,
    rated: rated.length,
    repositories: new Set(rated.map((s) => s.repo)).size,
    regions: regions.length,
    recognized: recognized.length,
    unclassified: regions.length - recognized.length,
    entries: entries.size,
    observedEntries: new Set(recognized.map(({ l }) => l.id)).size,
    dimensions: dimensions.length,
    observedDimensions: dimensions.filter((d) => d.observed.length).length,
    values: dimensions.reduce((a, d) => a + d.choices.length, 0),
    observedValues: dimensions.reduce((a, d) => a + d.observed.length, 0),
  }
}

export function auditSummary() {
  const latest = get('version')
  const books = new Map()
  function entriesFor(version) {
    if (!books.has(version))
      books.set(version, new Map(book(version).map((e) => [e.id, e])))
    return books.get(version)
  }

  // Match the truthiness of the parsed report even when it has no consensus.
  const screens = all(`select s.repo,s.version,
    case when json_type(s.report)='object' then 1 else json_extract(s.report,'$') end rated,
    json_extract(s.report,'$.consensus') labels
    from eligible_screens s join repos r on r.name=s.repo
    where s.repo not in (select repo from excluded)`)
  const regions = []
  for (const s of screens) {
    for (const l of JSON.parse(s.labels) ?? []) {
      l.entry = entriesFor(s.version || latest).get(l.id)
      regions.push({ l })
    }
  }

  // As in audit(), include the latest book even on an empty corpus. Other
  // books contribute dimensions only when they have consensus regions.
  const current = entriesFor(latest)
  // Each frozen book has its own entry objects, even for the same ID.
  const by = Map.groupBy(regions, ({ l }) => l.entry)
  const dimensions = []
  for (const entries of books.values())
    for (const entry of entries.values()) {
      const rows = by.get(entry) || []
      for (const { key, values } of entry.dims) {
        const observed = values.filter((value) =>
          rows.some(({ l }) => l.attrs[key]?.includes(value)),
        )
        dimensions.push({ choices: values, observed })
      }
    }
  return summarize(screens, regions, current, dimensions)
}
