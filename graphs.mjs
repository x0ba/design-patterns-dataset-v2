import { setImmediate } from 'node:timers/promises'
import { DatabaseSync } from 'node:sqlite'
import { codings, db, relations } from './db.mjs'
import { applyCodings } from './proposal-labels.mjs'
import { inferGraph, patterns, patternIndex } from './inference.mjs'

function readCatalog(reader) {
  const { entries } = reader
    .prepare(
      "select entries from books where version=(select value from settings where key='version')",
    )
    .get()
  return new Map(
    JSON.parse(entries).map(({ id, name, level }) => [
      id,
      { name, level, relations: relations.get(id) },
    ]),
  )
}

// Explorer requests one graph per screen. Keep a single read-only connection
// for the burst, but never hold a transaction between requests.
let single
function screenReader() {
  if (!single) {
    const reader = new DatabaseSync(db.location(), { readOnly: true })
    const idle = setTimeout(() => {
      single = undefined
      reader.close()
    }, 1000).unref()
    single = { reader, idle }
  } else single.idle.refresh()
  return single
}

// data_version is local to a connection. Check it inside BEGIN so the
// catalog and screen share a snapshot. This reader never writes, so even
// replacing a book under the same version invalidates the cache.
function screenCatalog(cache) {
  const { data_version } = cache.reader.prepare('pragma data_version').get()
  if (cache.version !== data_version) {
    cache.catalog = readCatalog(cache.reader)
    cache.version = data_version
  }
  return cache.catalog
}

// A separate read transaction keeps the catalog, codings and streamed
// screens consistent across event-loop yields without blocking WAL writers.
function* generate(id, eligibleOnly = false) {
  const cache = id === undefined ? undefined : screenReader()
  const reader =
    cache?.reader ?? new DatabaseSync(db.location(), { readOnly: true })
  try {
    reader.exec('begin')
    const catalog = cache ? screenCatalog(cache) : readCatalog(reader)
    const reports = Map.groupBy(codings(id, reader), (r) => r.screen)
    const eligibility =
      id === undefined
        ? 's.id in (select id from eligible_screens where repo not in (select repo from excluded)) eligible,'
        : ''
    const rows = reader
      .prepare(
        `select s.id,s.nodes,d.snapshot,${eligibility}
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
    if (!cache) reader.close()
    else if (reader.isTransaction) reader.exec('rollback')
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
