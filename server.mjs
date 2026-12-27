import { screenGraph, recurringPatterns } from './graphs.mjs'
import { labelModels } from './label-provenance.mjs'
import { authorize, sessionChanges } from './access.mjs'
import { representation, stateRepresentation, sendFile, sendShot } from './responses.mjs'
import { evidence, matchEvidence } from './ui/evidence.mjs'
import * as design from './counterfactual/api.mjs'
import { preview } from './counterfactual/preview.mjs'
import { worker as designWorker } from './counterfactual/engine.mjs'
import {
  dashboard,
  decide,
  scheduleEvaluation,
  reevaluate,
  saveChanges,
} from './feedback.mjs'
import {setupReport} from './setup-report.mjs'
import { grouped, review, queueMatching, recordReports } from './proposals.mjs'
import { applyCodings } from './proposal-labels.mjs'
import http from 'node:http'
import { pipeline } from 'node:stream/promises'
import { exportBatch, importBatch } from './transfer.mjs'
import fs from 'node:fs'
import { setImmediate as yieldToRequests } from 'node:timers/promises'
import {
  get,
  set,
  all,
  one,
  run,
  tx,
  json,
  dir,
  book,
  codings,
  diagrams,
} from './db.mjs'
import { webBatch, catalog, curatedSources } from './web.mjs'
import { batch } from './collect.mjs'
import { defaultTopics } from './discovery.mjs'
import { start, loop, jobClaims } from './worker.mjs'
import { approveScreen } from './quality.mjs'
import { models, selection, chooseModel, authStatus, quotaKey } from './ai.mjs'
import { rate } from './rate.mjs'
import { validate, krippendorff, masi } from './agreement.mjs'
const port = Number(process.env.PORT || 4317)
const parse = (s) => (s ? JSON.parse(s) : null)
function check(test, msg = 'Invalid request') {
  if (!test) throw Error(msg)
}
// Project the resolved screen so reviews, assisted labels and accepted
// proposals have exactly the same precedence as in the editor.
// Imported screens can use entries that the active codebook doesn't have.
function entryNames(s) {
  const active = new Set(book().map((e) => e.id))
  const used = new Set(
    [s.labels, ...[...s.ratings, ...s.assisted, ...s.history].map((r) => r.labels)]
      .flatMap((labels) => labels || [])
      .map((l) => l.id)
      .filter((id) => id !== '?' && !active.has(id)),
  )
  if (!used.size || !one('select 1 from books where version=?', s.version)) return {}
  return Object.fromEntries(
    book(s.version).filter((e) => used.has(e.id)).map((e) => [e.id, e.name]),
  )
}
function compactScreen({ source, quality, labels, report, ratings, history, assisted, names }) {
  const region = ({ id, p, gap }) => ({ id, p, gap: gap && [gap[0]] })
  return {
    names,
    source: source && { url: source.url },
    quality: quality && { details: { reason: quality.details?.reason } },
    labels: labels.map(region),
    report: report && {
      units: report.units?.map(({ votes, indices }) => ({ votes, indices })),
      consensus: report.consensus?.map(region),
    },
    // Vote indices refer to the original rating order and label positions.
    ratings: ratings.map(({ rater, labels }) => ({
      rater,
      labels: labels?.map(({ p }) => ({ p })),
    })),
    history: history.map(({ id, created, note, labels }) => ({
      id, created, note, labelCount: labels.length,
    })),
    assisted: assisted.map(({ id, created }) => ({ id, created })),
  }
}
function screen(id) {
  const s = one(
    'select s.*,r.batch,r.topic,r.sha,r.license,(select plan from setups where id=(select setup from screen_setups where screen=s.id)) setup,(select reason from excluded where repo=s.repo) excluded from screens s join repos r on r.name=s.repo where s.id=?',
    id,
  )
  check(s, 'Unknown screen')
  const source = one('select metadata from screen_sources where screen=?', id)
  if (source) s.source = parse(source.metadata)
  const capture = one('select focus,interaction from capture_context where screen=?', id)
  if (capture) s.capture = { focus: capture.focus, interaction: parse(capture.interaction) }
  s.quality = one(`select q.state,q.score,q.details,j.stage from quality q
    join jobs j on j.id=q.job where screen=?`, id) || null
  if (s.quality) s.quality.details = parse(s.quality.details)
  s.setup = parse(s.setup)
  s.report = parse(s.report)
  s.nodes = parse(s.nodes)
  s.examples = parse(s.examples)
  const provenance = all(
    'select * from label_provenance where screen=? order by proposal,assisted,rater,call',
    id,
  )
  s.labelModels = labelModels(provenance)
  s.ratings = all(
    'select * from ratings where screen=? order by rater',
    id,
  ).map((r) => ({
    ...r,
    labelModels: labelModels(provenance.filter(p => p.rater === r.rater)),
    raw: parse(r.raw),
    labels: parse(r.labels),
    usage: parse(r.usage),
  }))
  s.imports = all(
    'select e.*, i.source from edits e join imported_edits i on i.edit=e.id where e.screen=? order by e.id desc',
    id,
  ).map((r) => ({ ...r, labels: parse(r.labels) }))
  s.history = all(
    'select * from reviews where screen=? order by id desc',
    id,
  ).map((r) => ({ ...r, labels: parse(r.labels) }))
  s.changes = all(
    'select edit,changes from corrections join reviews on reviews.id=edit where reviews.screen=? order by edit desc',
    id,
  ).map((r) => ({ ...r, changes: parse(r.changes) }))
  s.assisted = all(
    'select * from assisted where screen=? order by id desc',
    id,
  ).map((r) => ({
    ...r,
    labels: parse(r.labels),
    labelModels: labelModels(provenance.filter(p => p.assisted === r.id)),
    context: parse(r.context),
    usage: parse(r.usage),
  }))
  s.holdout = !!one('select 1 from holdouts where screen=?', id)
  s.labelSource = s.history.length ? 'human' : s.assisted.length ? 'assisted' : s.report ? 'consensus' : null
  const rows = codings(id)
  s.codingRevision = rows.map((r) => r.id).join(',')
  s.labels = applyCodings(
    s.history[0]?.labels || s.assisted[0]?.labels || s.report?.consensus || [],
    rows,
    s.history[0]?.id,
  )
  const byReport = new Map(
    rows.map((r) => [
      r.id,
      {
        id: 'addition-' + r.root,
        attrs: parse(r.attrs),
        labelModels: labelModels(provenance.filter(p => p.proposal === r.id)),
      },
    ]),
  )
  s.proposals = all(
    'select p.*, l.root from proposals p left join proposal_links l on l.report=p.id where p.screen=?',
    id,
  ).map((p) => ({
    ...p,
    region: parse(p.region),
    coding: byReport.get(p.id),
    entry: parse(p.entry),
  }))
  return s
}
// Only a queued -> running claim can keep the screen and Design indexes.
// The screen list checks for failed quality jobs, so neither stage changes it.
// Design responses still need fresh job history, as do other live resources.
const datasetOnly = new Set([
  '/patterns', '/agreement', '/book',
  '/labelstruefalse', '/labelstruetrue', '/labelsfalsefalse', '/labelsfalsetrue',
])
let cached = {}, explorationEvents = 0
function snapshot() {
  const local = one('select total_changes() n').n - sessionChanges - explorationEvents
  const key = (local - jobClaims) + ':' + one('pragma data_version').data_version
  if (cached.key !== key) {
    cached = { key, jobClaims, responses: new Map() }
  } else if (cached.jobClaims !== jobClaims) {
    cached.jobClaims = jobClaims
    for (const resource of cached.responses.keys())
      if (!datasetOnly.has(resource)) cached.responses.delete(resource)
  }
  return cached
}
// Only fixed dashboard resources are cached; never key the cache on arbitrary
// query strings, individual records or user-supplied IDs.
function prepare(key, load) {
  const cache = snapshot()
  if (!cache.responses.has(key)) {
    const pending = Promise.resolve()
      .then(() => load(cache))
      .then(key === '/state' ? stateRepresentation : representation)
    cache.responses.set(key, pending)
    pending.catch(() => {
      if (cache.responses.get(key) === pending) cache.responses.delete(key)
    })
  }
  return cache.responses.get(key)
}
function designIndex(cache = snapshot()) {
  return cache.design ??= design.designIndex(screenIndex(cache).active)
}
function screenIndex(cache) {
  if (cache.index) return cache.index
  const screens =
    all(`select s.id,repo,route,title,image,topic,repos.batch,q.score,
 (select batch from curated_batch_screens where screen=s.id) curatedBatch,
 (select batch from transfer_screens where screen=s.id) transferBatch,
 (select json_extract(metadata,'$.id') from screen_sources where screen=s.id) sourceId,(select max(id) from assisted where screen=s.id) assisted,
 case when j.stage='failed' then 'failed' else q.state end quality,(select mocked from setups where id=(select setup from screen_setups where screen=s.id)) mocked,(select reason from excluded where repo=s.repo) excluded,report is not null done,json_extract(report,'$.alpha') alpha, json_extract(report,'$.observed') observed,
 (select count(*) from ratings where screen=s.id and labels is not null) raters,
 (select count(distinct l.root) from proposals p join proposal_links l on l.report=p.id
  join proposals parent on parent.id=l.root where p.screen=s.id and p.state='open' and parent.state='open') gaps,
 (select count(*) from reviews where screen=s.id) edits,
 coalesce((select labels from reviews where screen=s.id order by id desc limit 1),(select labels from assisted where screen=s.id order by id desc limit 1),json_extract(report,'$.consensus')) labels,
 (select max(id) from reviews where screen=s.id) revision, q.state qualityState
 from screens s join repos on repo=name left join quality q on q.screen=s.id left join jobs j on j.id=q.job order by s.id desc`)
  const coded = Map.groupBy(codings(), r => r.screen)
  const active = new Map()
  for (const screen of screens) {
    let labels = parse(screen.labels)
    if (screen.excluded == null && !['pending', 'held'].includes(screen.qualityState)) {
      const rows = coded.get(screen.id)
      if (rows) labels = applyCodings(labels || [], rows, screen.revision || 0)
      active.set(screen.id, labels || [])
    }
    delete screen.revision
    delete screen.qualityState
    screen.labels = labels?.length ?? null
    screen.unknown = labels?.filter(l => l.id === '?').length ?? null
  }
  return (cache.index = { screens, active })
}
function state(cache) {
  const { screens } = screenIndex(cache)
  const usage = one(
    `select sum(json_extract(u.value,'$.inputTokens')+json_extract(u.value,'$.cacheReadInputTokens')+json_extract(u.value,'$.cacheCreationInputTokens')) total,sum(json_extract(u.value,'$.cacheReadInputTokens')) cached,sum(json_extract(u.value,'$.outputTokens')) output from (select usage from assisted union all select usage from ratings union all select usage from setups union all select usage from setup_attempts where setup is null union all select usage from quality union all select usage from proposal_usage),json_each(usage) u`,
  )
  const ai = selection()
  const quota = quotaKey(ai)
  return {
    ai,
    models,
    screens,
    topics: defaultTopics(),
    catalog,
    curatedSources: curatedSources(),
    batchTransfer: true,
    coverageAware: true,
    graphs: true,
    counterfactuals: true,
    setupReporting: true,
    usage,
    version: get('version'),
    paused: get('paused') === '1',
    quota: ai.provider === 'claude' ? parse(get('quota')) : null,
    until: Number(get(quota + 'Until') || 0),
    reason: get(quota + 'Reason'),
    discoveryUntil: Number(get('discoverUntil') || 0),
    jobs: all('select kind,stage,count(*) n from jobs group by kind,stage'),
    // Legacy imports have repository batches but no discovery history.
    batches: all(`with requests as (
      select batch,coalesce(json_extract(payload,'$.collection'),json_extract(payload,'$.kind'),'github') kind,count(*) requests
      from jobs where kind in ('discover','web') group by batch
    ), sources as (
      select batch,count(*) selected,
        count(*) filter(where e.repo is null and status in ('ready','labeled')) ready,
        count(*) filter(where e.repo is null and status='labeled') labeled
      from repos r left join excluded e on e.repo=r.name where batch is not null
        and batch not in (select batch from transfer_screens) group by batch
    )
    select batch,coalesce(kind,'legacy') kind,requests,coalesce(selected,0) selected,
      coalesce(ready,0) ready,coalesce(labeled,0) labeled
    from requests full outer join sources using(batch)
    union all
    select batch,'curated',count(*),count(*),sum(ready),sum(labeled) from (
      select c.batch,json_extract(m.metadata,'$.id') source,
        max(e.repo is null) ready,min(e.repo is null and s.report is not null) labeled
      from curated_batch_screens c join screens s on s.id=c.screen
      join screen_sources m on m.screen=s.id left join excluded e on e.repo=s.repo
      group by c.batch,source
    ) group by batch
    union all
    select t.batch,t.kind,count(*),count(*),sum(e.repo is null),sum(e.repo is null and s.report is not null)
    from transfer_screens t join screens s on s.id=t.screen left join excluded e on e.repo=s.repo
    group by t.batch
    order by batch desc`),
    ...one(`select count(distinct case when parent.state='open' then l.root end) as open,
      count(*) filter(where l.root is null) as matching, count(*) as reports
      from proposals p join screens s on p.screen=s.id
      left join proposal_links l on p.id=l.report left join proposals parent on parent.id=l.root
      where p.state='open' and s.repo not in (select repo from excluded)`),
    proposalTasks: all(
      "select id,stage,error from jobs where kind='proposal' and stage!='done'",
    ),
  }
}
async function labels(cache, withVotes, includeModels) {
  const { active } = screenIndex(cache)
  const provenance = includeModels && Map.groupBy(
    all('select * from label_provenance order by screen,proposal,assisted,rater,call'),
    p => p.screen,
  )
  const reports = withVotes && new Map(
    all(`select id, json_extract(report,'$.units') units, json_extract(report,'$.consensus') consensus
      from eligible_screens where report is not null`).map(s => [s.id, s]),
  )
  // The screen index is newest first; example ordering is oldest first.
  const rows = []
  for (const [id, labels] of active) {
    if (rows.length % 64 === 0) await yieldToRequests()
    const regions = labels.map(({ id, p, attrs }) => ({ id, p, attrs }))
    const row = { screen: id }
    if (includeModels) row.labelModels = labelModels(provenance.get(id) || [])
    row.labels = regions
    if (withVotes) {
      const r = reports.get(id)
      const units = evidence(r && { units: parse(r.units), consensus: parse(r.consensus) })
      row.votes = matchEvidence(regions, units).map(u => u?.votes ?? null)
    }
    rows.push(row)
  }
  return rows.reverse()
}
async function stats() {
  const dims = {},
    regionCounts = {},
    rows = [],
    byVersion = {}
  let classified = 0,
    unclassified = 0,
    processed = 0
  for (const s of all(
    'select id,report,version from screens where report is not null and repo not in (select repo from excluded)',
  )) {
    if (++processed % 64 === 0) await yieldToRequests()
    const r = parse(s.report)
    regionCounts[s.id] = r.units.length
    for (const l of r.consensus) {
      if (l.id === '?') unclassified++
      else classified++
    }
    for (const u of r.units) {
      rows.push(u.votes)
      ;(byVersion[s.version] ??= []).push(u.votes)
    }
    for (const [k, v] of Object.entries(r.dimensions))
      (dims[k] ??= []).push(...v.rows)
  }
  const aggregate = (o, distance) =>
    Object.entries(o).map(([name, v]) => ({
      name,
      ...krippendorff(v, distance),
    }))
  return {
    ...krippendorff(rows),
    regionCounts,
    classified,
    unclassified,
    dimensions: aggregate(dims, masi),
    versions: aggregate(byVersion),
  }
}
function action(path, b) {
  switch (path) {
    case '/batch': {
      if ((b.kind !== undefined && b.kind !== 'github') || b.sources !== undefined)
        return { batch: webBatch(b.kind, b.sources, b.limit, b.mode) }
      const t = b.topics?.length ? b.topics : defaultTopics()
      check(
        Array.isArray(t) &&
          t.every((v) => /^[a-z0-9-]{1,50}$/.test(v)) &&
          Number.isInteger(b.n) &&
          b.n >= 1 &&
          b.n <= 2000 &&
          [1, 2, 3, 4, 5].includes(b.limit),
        'Use 1–2000 requests and valid GitHub topics',
      )
      return { batch: batch(b.n, t, b.limit) }
    }
    case '/ai/model':
      return chooseModel(b)
    case '/pause':
      set('paused', b.pause ? 1 : 0)
      return {}
    case '/retry': {
      const j = one("select * from jobs where id=? and stage='failed'", b.id)
      check(j)
      run(
        "update jobs set stage='queued',due=0,tries=0,error='' where id=?",
        b.id,
      )
      if (['capture', 'setup', 'web'].includes(j.kind))
        run("update repos set status='queued' where name=?", j.target)
      return {}
    }
    case '/exclude': {
      const s = screen(b.id)
      if (b.restore) {
        run('delete from excluded where repo=?', s.repo)
        queueMatching()
      } else {
        check(b.reason?.trim(), 'Please give a reason')
        run(
          'insert or replace into excluded values(?,?,?)',
          s.repo,
          b.reason.slice(0, 500),
          Date.now(),
        )
        // An excluded representative cannot anchor other open reports.
        run(
          `delete from proposal_links where attrs is null and report in
          (select id from proposals where state='open') and (report in
          (select p.id from proposals p join screens s on p.screen=s.id where s.repo=?)
          or root in (select p.id from proposals p join screens s on p.screen=s.id where s.repo=?))`,
          s.repo,
          s.repo,
        )
        queueMatching()
      }
      return {}
    }
    case '/approve-quality':
      approveScreen(b.id)
      return {}
    case '/rule':
      decide(b)
      return {}
    case '/auto-evaluate':
      check(typeof b.enabled === 'boolean')
      set('autoEvaluate', b.enabled ? '1' : '0')
      set('evaluationCounter', 0)
      return {}
    case '/evaluate':
      return reevaluate()
    case '/edit': {
      const s = screen(b.id)
      check(
        !['pending', 'held'].includes(s.quality?.state),
        'Wait for quality approval',
      )
      check(
        (s.history[0]?.id || 0) === b.revision,
        'A newer edit exists. Reload before saving.',
      )
      check(
        (b.codingRevision ?? '') === s.codingRevision,
        'Proposal labels changed. Reload before saving.',
      )
      let base = s.labels
      if (!s.history.length) {
        // An assisted pass can finish during a human review. Diff against
        // the revision the editor actually loaded, even if it is older.
        base = b.assisted
          ? s.assisted.find((r) => r.id === b.assisted)?.labels
          : s.report?.consensus || []
        check(base, 'Unknown assisted review')
        if (b.pending) base = []
        base = applyCodings(base, codings(s.id))
        if (b.holdout) {
          check(
            s.report && !s.examples?.length,
            'Only independently rated screens can be reserved',
          )
          run('insert into holdouts values(?)', s.id)
        }
      }
      if (!Array.isArray(b.labels) || b.labels.length)
        validate(b.labels, book())
      const edit = run(
        'insert into edits(screen,labels,note,created,version) values(?,?,?,?,?)',
        s.id,
        json(b.labels),
        String(b.note || '').slice(0, 500),
        Date.now(),
        get('version'),
      )
      saveChanges(edit.lastInsertRowid, base, b.labels, b.origins)
      scheduleEvaluation(edit.lastInsertRowid)
      recordReports(s.id,0,b.labels)
      return {}
    }
    case '/review':
      return review(b)
    default:
      throw Error('Unknown operation')
  }
}
const staticFiles = new Map([
  ['/index.html', 'text/html'],
  ['/app.js', 'text/javascript'],
  ['/design.js', 'text/javascript'],
  ['/design.css', 'text/css'],
  ['/style.css', 'text/css'],
  ['/icons.svg', 'image/svg+xml'],
  ['/inter.woff2', 'font/woff2'],
])
const server = http.createServer(async (req, res) => {
  try {
    res.setHeader('Cache-Control', 'private, no-store')
    res.setHeader('Referrer-Policy', 'same-origin')
    res.setHeader('X-Content-Type-Options', 'nosniff')
    res.setHeader(
      'Content-Security-Policy',
      "default-src 'self'; img-src 'self' data:; style-src 'self' 'unsafe-inline'; object-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'",
    )
    const u = await authorize(req, res)
    if (!u) return
    const path = u.pathname
    const send = (data) => {
      res.setHeader('Content-Type', 'application/json')
      if (req.method === 'GET') return representation(data)(req, res)
      res.end(json(data))
    }
    if (req.method === 'POST') {
      if (path === '/batch-import') {
        check(req.headers['content-type'] === 'application/x-ndjson')
        try {
          return send(await importBatch(req, u.searchParams.get('kind')))
        } finally {
          req.resume()
        }
      }
      check(req.headers['content-type'] === 'application/json')
      let raw = ''
      req.setEncoding('utf8')
      for await (const chunk of req) {
        raw += chunk
        check(raw.length < 5000000)
      }
      if (path === '/ai/status') return send(await authStatus(JSON.parse(raw).provider))
      if (path === '/cf/preview') return send(await preview(JSON.parse(raw)))
      if (path.startsWith('/cf/')) {
        const result = tx(() => {
          const body = JSON.parse(raw)
          if (path === '/cf/examples') {
            const cache = snapshot()
            cache.design ??= design.designIndex(screenIndex(cache).active)
            return design.action(path, body, cache.design)
          }
          // Check freshness after BEGIN IMMEDIATE, before any jobs are queued.
          if (path === '/cf/generate')
            return design.action(path, body, snapshot().design)
          return design.action(path, body)
        })
        // A successful exploration event only appends one analytics row.
        // Switching Design regions must not evict the entire dashboard.
        if (path === '/cf/event') explorationEvents++
        return send(result)
      }
      return send(tx(() => action(path, JSON.parse(raw))))
    }
    check(req.method === 'GET')
    if (path === '/batch-export') {
      const { filename, lines } = exportBatch(u.searchParams)
      res.setHeader('Content-Type', 'application/x-ndjson')
      res.setHeader('Content-Disposition', 'attachment; filename=' + filename)
      return await pipeline(lines, res)
    }
    if (path === '/favicon.ico') {
      res.writeHead(204)
      return res.end()
    }
    const resource = async (key, load) => {
      const respond = await prepare(key, load)
      res.setHeader('Content-Type', 'application/json')
      return respond(req, res)
    }
    if (path === '/cf/design') {
      const id = Number(u.searchParams.get('id'))
      const compact = u.searchParams.has('compact')
      const load = cache => design.design(id, designIndex(cache), compact)
      if (!id) return await resource(path + compact, load)
      return await send(load(snapshot()))
    }
    if (path.startsWith('/cf/')) return await design.read(u, res, send, designIndex)
    if (path === '/state') return await resource(path, state)
    if (path === '/graph') return await send(screenGraph(Number(u.searchParams.get('id') || NaN)))
    if (path === '/patterns') return await resource(path, recurringPatterns)
    if (path === '/book') return await resource(path, () => book())
    if (path === '/labels') {
      const withVotes = u.searchParams.has('evidence')
      const models = !u.searchParams.has('compact')
      return await resource(path + withVotes + models, cache => labels(cache, withVotes, models))
    }
    if (path === '/diagram') {
      const svg = diagrams.get(u.searchParams.get('id'))
      check(svg, 'Unknown diagram')
      res.setHeader('Content-Type', 'image/svg+xml')
      return res.end(svg)
    }
    if (path === '/feedback') return await resource(path, () => tx(dashboard))
    if (path === '/agreement') return await resource(path, stats)
    if (path === '/screen') {
      const data = screen(Number(u.searchParams.get('id')))
      data.names = entryNames(data)
      return await send(u.searchParams.has('compact') ? compactScreen(data) : data)
    }
    if (path === '/setup-report') return await resource(path, setupReport)
    if (path === '/jobs')
      return await resource(path, () =>
        all(
          "select j.*,r.status from jobs j left join repos r on j.target=r.name order by case stage when 'failed' then 0 when 'running' then 1 when 'queued' then 2 else 3 end,id desc",
        ),
      )
    if (path === '/proposals') return await resource(path, () => grouped(null,true))
    if (path === '/export') {
      res.setHeader('Content-Type', 'application/x-ndjson')
      res.setHeader('Content-Disposition', 'attachment; filename=atlas.jsonl')
      for (const row of all('select version from books'))
        res.write(json({ ...row, entries: book(row.version) }) + '\n')
      for (const { id } of all(
        'select id from eligible_screens where repo not in (select repo from excluded)',
      )) {
        const s = screen(id)
        if (res.destroyed) return
        if (
          !res.write(
            json({
              ...s,
              width: 1280,
              height: 800,
              jpeg: fs.readFileSync(
                dir + '/screens/' + s.image + '.jpg',
                'base64',
              ),
            }) + '\n',
          )
        )
          await new Promise((resolve) => {
            const done = () => {
              res.off('close', done)
              res.off('drain', done)
              resolve()
            }
            res.once('drain', done)
            res.once('close', done)
          })
      }
      return res.end()
    }
    const file = path === '/' ? '/index.html' : path
    const asset = /^\/_next\/static\/(?:[a-zA-Z0-9_-]+\/)+[a-zA-Z0-9_.-]+\.(js|css|woff2?)$/.exec(file)
    if (asset || (file === '/index.html' && fs.existsSync('ui/out/index.html'))) {
      const types = { js: 'text/javascript', css: 'text/css', woff2: 'font/woff2', woff: 'font/woff' }
      return await sendFile(req, res, 'ui/out' + file, asset ? types[asset[1]] : 'text/html', !!asset)
    }
    const shot = /^\/screens\/[0-9a-f]{64}\.jpg$/.test(file)
    if (shot) {
      const width = Number(u.searchParams.get('w'))
      return await sendShot(req, res, dir + file, [112, 480].includes(width) ? width : 0)
    }
    const type = staticFiles.get(file)
    check(type)
    return await sendFile(req, res, 'public' + file, type)
  } catch (e) {
    if (!res.headersSent) res.writeHead(400)
    res.end(json({ error: e.message }))
  }
})
export { prepare, state }

function onListening() {
  console.log('http://127.0.0.1:' + server.address().port)
  if (!process.env.UI_ONLY) designWorker()
  if (!process.env.UI_ONLY && !process.env.CF_ONLY) {
    start(rate)
    loop('rate', rate)
    loop('rate', rate)
  }
  // Build the shared landing data while the browser is opening. Reads
  // still go through authorize and retry on demand if warming fails.
  prepare('/state', state).catch(() => {})
  prepare('/book', () => book()).catch(() => {})
}
if (import.meta.main ?? (process.argv[1] === import.meta.filename))
  server.listen(port, '127.0.0.1', onListening)
