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
import fs from 'node:fs'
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
  retainedLabels,
} from './db.mjs'
import { webBatch, catalog } from './web.mjs'
import { batch } from './collect.mjs'
import { defaultTopics } from './discovery.mjs'
import { start, loop } from './worker.mjs'
import { approveScreen } from './quality.mjs'
import { rate } from './rate.mjs'
import { validate, krippendorff, masi } from './agreement.mjs'
const port = Number(process.env.PORT || 4317),
  loopback = /^(127\.0\.0\.1|localhost|\[::1\])(:\d+)?$/i
const parse = (s) => (s ? JSON.parse(s) : null)
function check(test, msg = 'Invalid request') {
  if (!test) throw Error(msg)
}
function screen(id) {
  const s = one(
    'select s.*,r.topic,r.sha,r.license,(select plan from setups where repo=s.repo order by id desc limit 1) setup,(select reason from excluded where repo=s.repo) excluded from screens s join repos r on r.name=s.repo where s.id=?',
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
  s.ratings = all(
    'select * from ratings where screen=? order by rater',
    id,
  ).map((r) => ({
    ...r,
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
    context: parse(r.context),
    usage: parse(r.usage),
  }))
  s.holdout = !!one('select 1 from holdouts where screen=?', id)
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
      { id: 'addition-' + r.root, attrs: parse(r.attrs) },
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
let cached = {}
function state() {
  const changes =
    one('select total_changes() n').n +
    '-' +
    one('pragma data_version').data_version
  if (cached.key === changes) return cached.value
  const screens =
    all(`select s.id,repo,route,title,image,topic,repos.batch,q.score,
 (select json_extract(metadata,'$.id') from screen_sources where screen=s.id) sourceId,(select max(id) from assisted where screen=s.id) assisted,
 case when j.stage='failed' then 'failed' else q.state end quality,(select mocked from setups where repo=s.repo order by id desc limit 1) mocked,(select reason from excluded where repo=s.repo) excluded,report is not null done,json_extract(report,'$.alpha') alpha,
 (select count(*) from ratings where screen=s.id and labels is not null) raters,
 (select count(distinct l.root) from proposals p join proposal_links l on l.report=p.id
  join proposals parent on parent.id=l.root where p.screen=s.id and p.state='open' and parent.state='open') gaps,
 (select count(*) from reviews where screen=s.id) edits,
 coalesce((select json_array_length(labels) from reviews where screen=s.id order by id desc limit 1),(select json_array_length(labels) from assisted where screen=s.id order by id desc limit 1),json_array_length(report,'$.consensus')) labels
 from screens s join repos on repo=name left join quality q on q.screen=s.id left join jobs j on j.id=q.job order by s.id desc`)
  if (one('select 1 from proposal_links where attrs is not null limit 1')) {
    const counts = new Map(
      retainedLabels(true).map((r) => [r.id, parse(r.labels).length]),
    )
    for (const s of screens) if (counts.has(s.id)) s.labels = counts.get(s.id)
  }
  const usage = one(
    `select sum(json_extract(u.value,'$.inputTokens')+json_extract(u.value,'$.cacheReadInputTokens')+json_extract(u.value,'$.cacheCreationInputTokens')) total,sum(json_extract(u.value,'$.cacheReadInputTokens')) cached,sum(json_extract(u.value,'$.outputTokens')) output from (select usage from assisted union all select usage from ratings union all select usage from setups union all select usage from setup_attempts where setup is null union all select usage from quality union all select usage from proposal_usage),json_each(usage) u`,
  )
  const value = {
    screens,
    topics: defaultTopics(),
    catalog,
    coverageAware: true,
    setupReporting: true,
    usage,
    version: get('version'),
    paused: get('paused') === '1',
    quota: parse(get('quota')),
    until: Number(get('rateUntil') || 0),
    reason: get('rateReason'),
    discoveryUntil: Number(get('discoverUntil') || 0),
    jobs: all('select kind,stage,count(*) n from jobs group by kind,stage'),
    batches:
      all(`select batch,coalesce(json_extract(payload,'$.kind'),'github') kind,count(*) requests,(select count(*) from repos r where r.batch=j.batch) selected,
 (select count(*) from repos r where r.batch=j.batch and r.name not in (select repo from excluded) and status in ('ready','labeled')) ready,
 (select count(*) from repos r where r.batch=j.batch and r.name not in (select repo from excluded) and status='labeled') labeled from jobs j where j.kind in ('discover','web') group by batch order by batch desc`),
    ...one(`select count(distinct case when parent.state='open' then l.root end) as open,
      count(*) filter(where l.root is null) as matching, count(*) as reports
      from proposals p join screens s on p.screen=s.id
      left join proposal_links l on p.id=l.report left join proposals parent on parent.id=l.root
      where p.state='open' and s.repo not in (select repo from excluded)`),
    proposalTasks: all(
      "select id,stage,error from jobs where kind='proposal' and stage!='done'",
    ),
  }
  cached = { key: changes, value }
  return value
}
function stats() {
  const dims = {},
    rows = [],
    byVersion = {}
  let classified = 0,
    unclassified = 0
  for (const s of all(
    'select report,version from screens where report is not null and repo not in (select repo from excluded)',
  )) {
    const r = parse(s.report)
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
        return { batch: webBatch(b.kind, b.sources, b.limit) }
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
  ['/style.css', 'text/css'],
  ['/icons.svg', 'image/svg+xml'],
  ['/inter.woff2', 'font/woff2'],
])
const server = http.createServer(async (req, res) => {
  try {
    const reqHost = req.headers.host?.toLowerCase()
    check(loopback.test(reqHost || ''))
    const u = new URL(req.url, 'http://' + reqHost),
      path = u.pathname
    res.setHeader('X-Content-Type-Options', 'nosniff')
    res.setHeader(
      'Content-Security-Policy',
      "default-src 'self'; style-src 'self' 'unsafe-inline'; object-src 'none'; frame-ancestors 'none'; base-uri 'none'",
    )
    const send = (data) => {
      res.setHeader('Content-Type', 'application/json')
      res.end(json(data))
    }
    if (req.method === 'POST') {
      check(
        req.headers.origin?.toLowerCase() === 'http://' + reqHost &&
          req.headers['content-type'] === 'application/json',
      )
      let raw = ''
      req.setEncoding('utf8')
      for await (const chunk of req) {
        raw += chunk
        check(raw.length < 5000000)
      }
      return send(tx(() => action(path, JSON.parse(raw))))
    }
    check(req.method === 'GET')
    if (path === '/favicon.ico') {
      res.writeHead(204)
      return res.end()
    }
    if (path === '/state') return send(state())
    if (path === '/book') return send(book())
    if (path === '/labels')
      return send(
        retainedLabels().map(({ id, labels }) => ({
          screen: id,
          labels: parse(labels).map(({ id, p, attrs }) => ({ id, p, attrs })),
        })),
      )
    if (path === '/diagram') {
      const svg = diagrams.get(u.searchParams.get('id'))
      check(svg, 'Unknown diagram')
      res.setHeader('Content-Type', 'image/svg+xml')
      return res.end(svg)
    }
    if (path === '/feedback') return send(tx(dashboard))
    if (path === '/agreement') return send(stats())
    if (path === '/screen')
      return send(screen(Number(u.searchParams.get('id'))))
    if (path === '/setup-report') return send(setupReport())
    if (path === '/jobs')
      return send(
        all(
          "select j.*,r.status from jobs j left join repos r on j.target=r.name order by case stage when 'failed' then 0 when 'running' then 1 when 'queued' then 2 else 3 end,id desc",
        ),
      )
    if (path === '/proposals') return send(grouped(null,true))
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
    const shot = /^\/screens\/[0-9a-f]{64}\.jpg$/.test(file)
    const type = shot ? 'image/jpeg' : staticFiles.get(file)
    check(type)
    res.setHeader('Content-Type', type)
    res.end(fs.readFileSync((shot ? dir : 'public') + file))
  } catch (e) {
    if (!res.headersSent) res.writeHead(400)
    res.end(json({ error: e.message }))
  }
})
server.listen(port, '127.0.0.1', () => {
  console.log('http://127.0.0.1:' + server.address().port)
  if (!process.env.UI_ONLY) {
    start(rate)
    loop('rate', rate)
    loop('rate', rate)
  }
})
