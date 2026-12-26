import { setImmediate } from 'node:timers/promises'
import { DatabaseSync } from 'node:sqlite'
import { codings, db, relations } from './db.mjs'
import { applyCodings } from './proposal-labels.mjs'
import { inferGraph, patterns, patternIndex } from './inference.mjs'

// Explorer refreshes request one graph per screen. Immutable codebook
// versions let all readers of the same snapshot share a compact lookup.
let cached
function graphCatalog(reader) {
  const { version } = reader
    .prepare("select value version from settings where key='version'")
    .get()
  if (cached?.version === version) return cached.catalog
  const { entries } = reader
    .prepare('select entries from books where version=?')
    .get(version)
  const catalog = new Map(
    JSON.parse(entries).map(({ id, name, level }) => [
      id,
      { name, level, relations: relations.get(id) },
    ]),
  )
  cached = { version, catalog }
  return catalog
}

// A separate read transaction keeps the catalog, codings and streamed
// screens consistent across event-loop yields without blocking WAL writers.
function* generate(id, eligibleOnly = false) {
  const reader = new DatabaseSync(db.location(), { readOnly: true })
  try {
    reader.exec('begin')
    const catalog = graphCatalog(reader)
    const reports = Map.groupBy(codings(id, reader), (r) => r.screen)
    const rows = reader
      .prepare(
        `select s.id,s.nodes,d.snapshot,
      s.id in (select id from eligible_screens where repo not in (select repo from excluded)) eligible,
      (select max(id) from reviews where screen=s.id) revision,
      coalesce((select labels from reviews where screen=s.id order by id desc limit 1),
        (select labels from assisted where screen=s.id order by id desc limit 1),
        json_extract(s.report,'$.consensus'),'[]') labels
      from screens s left join screen_dom d on d.screen=s.id
      ${id !== undefined ? 'where s.id=?' : eligibleOnly ? 'where eligible' : ''} order by s.id`,
      )
      .iterate(...(id === undefined ? [] : [id]))
    for (const row of rows) {
      const labels = applyCodings(
        JSON.parse(row.labels),
        reports.get(row.id) || [],
        row.revision || 0,
      )
      const graph = inferGraph(
        row.id,
        labels,
        catalog,
        JSON.parse(row.snapshot) || [],
        JSON.parse(row.nodes) || [],
      )
      yield { graph, eligible: row.eligible }
    }
  } finally {
    reader.close()
  }
}

export function screenGraph(id) {
  if (Number.isSafeInteger(id)) {
    for (const { graph } of generate(id)) return graph
  }
  throw Error('Unknown screen')
}

export async function recurringPatterns() {
  const index = patternIndex()
  let start = performance.now()
  for (const { graph } of generate(undefined, true)) {
    index.add(graph)
    if (performance.now() - start >= 16) {
      await setImmediate()
      start = performance.now()
    }
  }
  return index.result()
}

export function batch() {
  const graphs = [],
    eligible = []
  for (const row of generate()) {
    graphs.push(row.graph)
    if (row.eligible) eligible.push(row.graph)
  }
  return { graphs, patterns: patterns(eligible) }
}

if (import.meta.main ?? (process.argv[1] === import.meta.filename)) {
  const format = process.argv[2] || 'json'
  if (!['json', 'jsonl'].includes(format))
    throw Error('Usage: node graphs.mjs [json|jsonl]')
  const result = batch()
  if (format === 'json') console.log(JSON.stringify(result))
  else {
    for (const graph of result.graphs) console.log(JSON.stringify({ graph }))
    for (const pattern of result.patterns)
      console.log(JSON.stringify({ pattern }))
  }
}
