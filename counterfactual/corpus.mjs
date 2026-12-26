import { all, one, db, book, get, hash, json, retainedLabels } from '../db.mjs'
import { masi } from '../agreement.mjs'
import { summarize } from './summary.mjs'

db.exec(`create table if not exists cf_replays(screen integer primary key,sha text,image text,detail text,created int);
create table if not exists cf_runs(id integer primary key,screen int,parent int,spec text,phase text,record text,updated int);
create index if not exists cf_screen on cf_runs(screen,id);
create table if not exists cf_events(id integer primary key,created int,screen int,branch int,kind text,detail text);
create index if not exists cf_reviews on cf_events(branch) where kind='review';
create index if not exists cf_matrices on cf_events(screen) where kind='matrix';`)

export function check(ok, msg) {
  if (!ok) throw Error(msg)
}
export const equal = (a, b) => a && b && !masi(a, b)
export function bounds(p) {
  const x = p.map((v) => v[0]),
    y = p.map((v) => v[1])
  return [Math.min(...x), Math.min(...y), Math.max(...x), Math.max(...y)]
}
export function inside([x, y, r, b], [a, c, d, e]) {
  return x + r >= 2 * a && x + r <= 2 * d && y + b >= 2 * c && y + b <= 2 * e
}
export function repository(name) {
  return name.startsWith('web/') ? name.split('/').slice(0, 2).join('/') : name
}
export function evidence(id) {
  const row = one(
    'select nodes,snapshot,focus,interaction,metadata from screens s left join screen_dom d on d.screen=s.id left join capture_context c on c.screen=s.id left join screen_sources m on m.screen=s.id where s.id=?',
    id,
  )
  return {
    dom: JSON.parse(row.snapshot || '[]'),
    nodes: JSON.parse(row.nodes || '[]'),
    focus: row.focus,
    interaction: JSON.parse(row.interaction),
    metadata: JSON.parse(row.metadata),
  }
}
// Consensus order follows winning spatial units, not rater indices.
function ratings(id, report) {
  const sets = all(
    'select labels from ratings where screen=? and labels is not null order by rater',
    id,
  ).map((r) => JSON.parse(r.labels))
  return (report?.units || []).flatMap(({ votes, indices }) => {
    const winner = votes.find(
      (v) => v !== '∅' && votes.filter((w) => v === w).length >= 2,
    )
    if (!winner) return []
    return [
      indices.flatMap((i, k) =>
        i != null && sets[k]?.[i]?.id === winner ? [sets[k][i].attrs] : [],
      ),
    ]
  })
}
// The Design picker only needs votes for its selected screen. Use the same
// consensus alignment as the full corpus, including accepted proposal labels.
function labelVotes(s, report) {
  const votes = ratings(s.id, report)
  for (const l of s.labels)
    if (s.origin === 'consensus' && l.id === report?.consensus[l.index]?.id)
      l.votes = votes[l.index] || []
  return s
}
export function withVotes(s) {
  const report = JSON.parse(
    one('select report from screens where id=?', s.id).report,
  )
  return labelVotes(
    { ...s, rated: !!report, labels: s.labels.map((l) => ({ ...l })) },
    report,
  )
}
const revisionFields = `(select id from reviews where screen=s.id order by id desc limit 1) review,
 (select version from reviews where screen=s.id order by id desc limit 1) reviewedBook,
 (select id from assisted where screen=s.id order by id desc limit 1) assist,
 (select version from assisted where screen=s.id order by id desc limit 1) assistedBook`
function setRevision(s, labels, current, latest) {
  s.origin =
    current && s.review
      ? 'review/' + s.review
      : current && s.assist
        ? 'assisted/' + s.assist
        : 'consensus'
  s.frozen = s.version
  s.version =
    (current && (s.review ? s.reviewedBook : s.assistedBook)) ||
    s.version ||
    latest
  s.revision = hash(json([s.image, s.origin, s.version, labels]))
}
const instance = (s, index) => s.revision + '/' + index
export function regions(screen) {
  check(Number.isInteger(screen), 'Unknown eligible screen')
  const [row] = retainedLabels(false, screen)
  check(row, 'Unknown eligible screen')
  const s = one(
    `select s.image,s.version,${revisionFields} from screens s where s.id=?`,
    screen,
  )
  const labels = JSON.parse(row.labels)
  setRevision(s, labels, true, get('version'))
  return labels.map(({ id, attrs }, index) => ({
    index,
    instance: instance(s, index),
    id,
    attrs,
  }))
}
export function corpus(current = false, index) {
  const active =
    index ??
    (current
      ? new Map(retainedLabels().map((s) => [s.id, JSON.parse(s.labels)]))
      : null)
  const latest = get('version')
  const books = new Map()
  const entries = (v) => {
    if (!books.has(v)) books.set(v, new Map(book(v).map((e) => [e.id, e])))
    return books.get(v)
  }
  const screens =
    all(`select s.id,s.repo,r.sha,r.license,s.image,s.title,s.route,s.version,${index ? 's.report is not null' : 's.report'} report,q.score,
 (select setup from screen_setups where screen=s.id) setup,
 ${revisionFields},
 (select detail from cf_replays where screen=s.id and sha=r.sha and image=s.image) replay
 from eligible_screens s join repos r on r.name=s.repo left join quality q on q.screen=s.id
 where s.repo not in (select repo from excluded) order by s.id`)
  for (const s of screens) {
    const report = index ? null : JSON.parse(s.report)
    s.rated = index ? !!s.report : !!report
    delete s.report
    s.replay = JSON.parse(s.replay)
    const labels = active?.get(s.id) ?? report?.consensus ?? []
    setRevision(s, labels, current, latest)
    s.labels = labels.map((l, i) => {
      const original = entries(s.version).get(l.id)
      const entry = original || (current ? entries(latest).get(l.id) : null)
      const version = original ? s.version : latest
      return {
        ...l,
        index: i,
        instance: instance(s, i),
        version,
        entry,
        box: bounds(l.p),
        votes: [],
      }
    })
    if (!index) labelVotes(s, report)
  }
  return { screens, books }
}
export function source(s) {
  const { labels, ...meta } = s
  return { ...meta, annotations: labels.map(({ entry, box, ...l }) => l) }
}
export const links = {
  'plan-picker': {
    presentation: ['disclosure'],
    disclosure: ['presentation'],
    recommendation: ['presentation'],
  },
  form: {
    columns: ['labels', 'grouping'],
    labels: ['columns', 'help'],
    grouping: ['columns'],
    errors: ['timing'],
  },
  card: { media: ['shape'], shape: ['media', 'actions'], actions: ['target'] },
  'text-field': {
    supporting: ['validation', 'inputType'],
    inputType: ['assistance', 'supporting'],
    validation: ['supporting'],
  },
  'choice-control': {
    form: ['largeSets', 'cardinality'],
    cardinality: ['form'],
  },
}
export function profile(id, key, value) {
  const level =
    /timing|commit|trigger|behavior|navigation|validation|assistance|prefill|cardinality|inputType|visibility|actions|target/i.test(
      key,
    ) || /quiz|slider|across pages/i.test(value)
      ? 'behavioral'
      : /presentation|columns|grouping|labels|layout|shape|structure|form|media|supporting|primary|secondary|disclosure/i.test(
            key,
          )
        ? 'structural'
        : 'attribute'
  const probe =
    id === 'plan-picker'
      ? 'Tier text, layout and demo clicks'
      : id === 'text-field'
        ? 'Computed style and input replay'
        : 'Visual recoding and DOM comparison'
  return {
    level,
    dependencies: links[id]?.[key] || [],
    implementation_difficulty: {
      behavioral: 'high',
      structural: 'medium',
      attribute: 'low',
    }[level],
    verification_strategy: probe,
    verification_difficulty:
      level === 'behavioral'
        ? 'high'
        : key === 'style' && id === 'text-field'
          ? 'low'
          : 'medium',
  }
}
function choiceRows(rows, key, value) {
  return rows.filter(({ l }) => l.attrs[key]?.includes(value))
}
function repositoryCount(rows) {
  return new Set(rows.map((r) => repository(r.s.repo))).size
}
function stats(rows, key) {
  const screens = new Set(rows.map((r) => r.s.id))
  const fractions = rows
    .filter((r) => r.l.votes.length)
    .map(
      ({ l }) => l.votes.filter((a) => equal(a[key], l.attrs[key])).length / 3,
    )
  return {
    regions: rows.length,
    screens: screens.size,
    repositories: repositoryCount(rows),
    pinned: new Set(rows.filter((r) => r.s.sha).map((r) => r.s.id)).size,
    replayed: new Set(rows.filter((r) => r.s.replay?.match).map((r) => r.s.id))
      .size,
    agreement: fractions.length
      ? fractions.reduce((a, b) => a + b, 0) / fractions.length
      : null,
    unanimous: fractions.filter((n) => n === 1).length,
  }
}
function opportunities(latest, entries, dimensions) {
  const result = []
  for (const {
    version,
    entry_id,
    dimension_key,
    sel,
    regions,
    choices,
  } of dimensions) {
    if (
      version !== latest ||
      regions < 5 ||
      !choices.some((c) => c.repositories)
    )
      continue
    const entry = entries.get(entry_id)
    for (const { value, repositories } of choices)
      if (repositories < 3)
        result.push({
          version,
          entry_id,
          entry_level: entry.level,
          dimension_key,
          sel,
          target: value,
          repositories,
          entry_regions: regions,
          terms: [entry.name + ' ' + value, entry_id],
        })
  }
  return result.sort(
    (a, b) =>
      a.repositories - b.repositories || b.entry_regions - a.entry_regions,
  )
}
// Planning needs only the latest book's consensus, without votes or pair rankings.
export function collectionOpportunities() {
  const version = get('version')
  const entries = new Map(book(version).map((e) => [e.id, e]))
  const screens = all(
    `select s.repo, json_extract(s.report,'$.consensus') labels
     from eligible_screens s join repos r on r.name=s.repo
     where s.repo not in (select repo from excluded) and s.report is not null
       and (s.version=? or s.version is null or s.version='')
     order by s.id`,
    version,
  )
  const regions = screens.flatMap((s) =>
    (JSON.parse(s.labels) ?? []).map((l) => ({ l, s })),
  )
  const by = Map.groupBy(regions, ({ l }) => l.id)
  const dimensions = []
  for (const entry of entries.values()) {
    const rows = by.get(entry.id) || []
    for (const { key, values, sel } of entry.dims)
      dimensions.push({
        version,
        entry_id: entry.id,
        dimension_key: key,
        sel,
        regions: rows.length,
        choices: values.map((value) => ({
          value,
          repositories: repositoryCount(choiceRows(rows, key, value)),
        })),
      })
  }
  return opportunities(version, entries, dimensions)
}
export function audit() {
  const { screens, books } = corpus()
  const latest = get('version')
  if (!books.has(latest))
    books.set(latest, new Map(book().map((e) => [e.id, e])))
  const regions = screens.flatMap((s) => s.labels.map((l) => ({ l, s })))
  const by = Map.groupBy(regions, ({ l, s }) => s.version + '/' + l.id)
  const dimensions = [],
    ranked = []
  for (const [version, entries] of books)
    for (const entry of entries.values()) {
      const rows = by.get(version + '/' + entry.id) || []
      for (const { key, values, sel } of entry.dims) {
        const base = {
          version,
          entry_id: entry.id,
          entry_level: entry.level,
          dimension_key: key,
          sel,
        }
        const missing = rows.filter(({ l }) => !l.attrs[key]?.length).length
        const missingness = rows.length ? missing / rows.length : null
        const choices = values.map((value) => {
          const group = choiceRows(rows, key, value)
          const combinations = new Map()
          for (const { l } of group)
            for (const [k, vs] of Object.entries(l.attrs))
              if (k !== key)
                for (const v of vs)
                  combinations.set(
                    k + '=' + v,
                    (combinations.get(k + '=' + v) || 0) + 1,
                  )
          return {
            value,
            ...stats(group, key),
            cooccurrences: Object.fromEntries(combinations),
            ...profile(entry.id, key, value),
          }
        })
        const observed = choices.filter((c) => c.regions),
          unobserved = choices.filter((c) => !c.regions).map((c) => c.value)
        dimensions.push({
          ...base,
          regions: rows.length,
          missing,
          missingness,
          observed: observed.map((c) => c.value),
          unobserved,
          choices,
        })
        for (const target of choices) {
          for (const from of observed) {
            if (from === target) continue
            const score =
              ((1 - missingness) *
                (from.agreement ?? 0) *
                Math.log2(1 + from.pinned + 2 * from.replayed) *
                Math.log2(2 + target.repositories)) /
              (target.level === 'behavioral'
                ? 3
                : target.level === 'structural'
                  ? 1.5
                  : 1)
            ranked.push({
              ...base,
              source_value: from.value,
              target_value: target.value,
              source_region_count: from.regions,
              target_region_count: target.regions,
              source_screen_count: from.screens,
              target_screen_count: target.screens,
              source_repositories: from.repositories,
              target_repositories: target.repositories,
              distinct_repositories: new Set(
                rows
                  .filter(({ l }) =>
                    l.attrs[key]?.some(
                      (v) => v === from.value || v === target.value,
                    ),
                  )
                  .map((r) => repository(r.s.repo)),
              ).size,
              target_pinned: target.pinned,
              target_replayed: target.replayed,
              source_pinned: from.pinned,
              source_replayed: from.replayed,
              annotation_agreement: from.agreement,
              target_agreement: target.agreement,
              missingness,
              ...profile(entry.id, key, target.value),
              score,
            })
          }
        }
      }
    }
  return {
    summary: summarize(screens, regions, books.get(latest), dimensions),
    dimensions,
    ranked: ranked.sort((a, b) => b.score - a.score),
    opportunities: opportunities(latest, books.get(latest), dimensions),
  }
}
