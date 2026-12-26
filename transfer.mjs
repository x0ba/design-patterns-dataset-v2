import fs from 'node:fs'
import { setImmediate as yieldToRequests } from 'node:timers/promises'
import sharp from 'sharp'
import sources from './runner/sources.cjs'
import { allowed } from './runner/web.cjs'
import { all, one, run, tx, job, json, hash, dir, book, get } from './db.mjs'
import { nextBatch } from './collect.mjs'
import { savedScreens } from './web.mjs'
import { queueRatings, updateLabelStatus } from './quality.mjs'
import { validate, agreement } from './agreement.mjs'
import {
  duplicate,
  fingerprint,
  indexScreens,
  remember,
  retained,
  signature,
} from './similarity.mjs'

const format = 'atlas-batch-v1'
const maxScreens = 1000
const maxLine = 8 * 1024 * 1024
const maxFile = 512 * 1024 * 1024
const check = (test, message = 'Invalid Atlas batch') => {
  if (!test) throw Error(message)
}
const positive = (n) => Number.isSafeInteger(n) && n > 0
const text = (v, n = 500) => typeof v === 'string' && v.length <= n
const digest = (v) => typeof v === 'string' && /^[0-9a-f]{64}$/.test(v)

// Only transfer the original machine votes. Human revisions, notes, account
// settings, prompts, local paths and provider charges stay on the sender.
function votes(screen) {
  return all(
    `select r.rater,r.raw,r.labels,r.usage,c.controls,c.decisions
    from ratings r left join coverage c using(screen,rater)
    where r.screen=? and r.labels is not null order by r.rater`,
    screen,
  ).map((r) => ({
    rater: r.rater,
    raw: JSON.parse(r.raw),
    labels: JSON.parse(r.labels),
    models: (JSON.parse(r.usage) || []).map(({ provider, model, effort }) => ({
      provider,
      model,
      effort,
    })),
    ...(r.controls == null
      ? {}
      : { controls: r.controls, decisions: JSON.parse(r.decisions) }),
  }))
}

// The settled labels, if a close review resolved this screen's disagreements.
function settled(screen) {
  const row = one(
    `select labels,context,usage from assisted where screen=?
    and json_extract(context,'$.method')='settle' order by id desc limit 1`,
    screen,
  )
  if (!row) return
  return {
    labels: JSON.parse(row.labels),
    history: JSON.parse(row.context).history,
    models: JSON.parse(row.usage).map(({ provider, model, effort }) => ({
      provider,
      model,
      effort,
    })),
  }
}

export function exportBatch(params) {
  const batch = Number(params.get('batch'))
  const kind = params.has('batch') ? 'results' : 'assignment'
  const limit = params.get('limit')
  const selected =
    kind === 'assignment'
      ? savedScreens(
          params.getAll('source'),
          limit === 'all' ? limit : Number(limit),
        ).map(({ id }) => ({ id, version: get('version') }))
      : all(
          `select s.id,s.version from eligible_screens s join screen_sources m on m.screen=s.id
      join repos r on r.name=s.repo left join curated_batch_screens c on c.screen=s.id
      left join transfer_screens t on t.screen=s.id
      where ? in (r.batch,c.batch,t.batch) and s.repo not in (select repo from excluded)
      and s.report is not null and (select count(labels) from ratings where screen=s.id)=3
      order by s.id`,
          batch,
        )
  check(
    selected.length && selected.length <= maxScreens,
    'Choose a batch with 1–1000 eligible screens',
  )
  const versions = [...new Set(selected.map((s) => s.version))]
  // Use a bounded header so the picker can explain the operation before upload.
  async function* lines() {
    yield (
      json({ format, kind, count: selected.length, books: versions.length }) +
      '\n'
    )
    for (const version of versions)
      yield json({ version, entries: book(version) }) + '\n'
    for (const { id, version } of selected) {
      const s = one(
        `select s.image,s.title,s.nodes,d.snapshot,m.metadata from screens s
        join screen_sources m on m.screen=s.id left join screen_dom d on d.screen=s.id where s.id=?`,
        id,
      )
      const bytes = await fs.promises.readFile(
        dir + '/screens/' + s.image + '.jpg',
      )
      check(hash(bytes) === s.image, 'Screenshot checksum mismatch')
      yield (
        json({
          image: s.image,
          jpeg: bytes.toString('base64'),
          title: s.title,
          version,
          source: JSON.parse(s.metadata),
          nodes: JSON.parse(s.nodes),
          dom: JSON.parse(s.snapshot),
          ratings: kind === 'results' ? votes(id) : undefined,
          settled: kind === 'results' ? settled(id) : undefined,
        }) + '\n'
      )
    }
  }
  return {
    filename: 'atlas-' + kind + '-' + (batch || Date.now()) + '.jsonl',
    lines: lines(),
  }
}

async function* records(stream) {
  const blocks = [],
    fragments = []
  let pending = 0,
    bytes = 0
  stream.setEncoding('utf8')
  // Leave the HTTP socket open on a validation error so the caller can
  // still send a useful response even when more upload bytes are in flight.
  for await (const chunk of stream.iterator({ destroyOnReturn: false })) {
    bytes += Buffer.byteLength(chunk)
    check(bytes <= maxFile, 'Batch exceeds 512 MB')
    const parts = chunk.split('\n')
    const tail = parts.pop()
    const tailLength = parts.length ? tail.length : pending + tail.length
    check(tailLength <= maxLine, 'Batch record too large')
    for (let line of parts) {
      check(pending + line.length <= maxLine, 'Batch record too large')
      if (pending) {
        line = blocks.join('') + fragments.join('') + line
        blocks.length = 0
        fragments.length = 0
        pending = 0
      }
      try {
        yield JSON.parse(line)
      } catch {
        throw Error('Invalid JSON in Atlas batch')
      }
    }
    if (tail) {
      pending = tailLength
      fragments.push(tail)
      // Bound the number of retained strings even for one-byte chunks.
      if (fragments.length === 1024) {
        blocks.push(fragments.join(''))
        fragments.length = 0
        // Let a fast producer's queued stream callbacks drain too.
        await yieldToRequests()
      }
    }
  }
  check(!pending, 'Incomplete batch file')
}

function validateBook({ version, entries }) {
  const key = (v) =>
    text(v, 120) && /^[a-zA-Z0-9_-]+$/.test(v) && !(v in Object.prototype)
  check(
    Array.isArray(entries) &&
      entries.length &&
      entries.length <= 5000 &&
      hash(json(entries)) === version &&
      new Set(entries.map((e) => e.id)).size === entries.length &&
      entries.every(
        (e) =>
          key(e.id) &&
          text(e.name) &&
          text(e.def, 5000) &&
          text(e.level) &&
          Array.isArray(e.dims) &&
          e.dims.every(
            (d) =>
              key(d.key) &&
              text(d.name) &&
              ['one', 'many'].includes(d.sel) &&
              Array.isArray(d.values) &&
              d.values.every((v) => text(v, 1000)),
          ),
      ),
    'Invalid codebook snapshot',
  )
}

function capture(row) {
  const { source: m, title, dom, nodes } = row
  const src = sources.find((s) => s.id === m?.id && s.kind === m.kind)
  const box = (b) =>
    Array.isArray(b) && b.length === 4 && b.every(Number.isFinite)
  check(
    src &&
      text(m.url, 8192) &&
      allowed(src, m.url, true) &&
      positive(m.capturedAt) &&
      text(title, 1000) &&
      Array.isArray(nodes) &&
      nodes.length <= 100 &&
      nodes.every(
        (n) => Array.isArray(n) && text(n[0]) && text(n[1]) && box(n.slice(2)),
      ),
    'Invalid screenshot or unknown source. Check that both installations use the same source registry.',
  )
  const source = {
    id: src.id,
    kind: src.kind,
    company: src.company,
    product: src.product,
    url: m.url,
    capturedAt: m.capturedAt,
    domAvailable: !!dom,
    reuse: 'unreviewed',
  }
  if (src.path) {
    check(
      !dom &&
        !nodes.length &&
        text(m.asset, 8192) &&
        allowed(src, m.asset) &&
        text(m.originalUrl, 8192) &&
        allowed(src, m.originalUrl) &&
        digest(m.originalHash) &&
        positive(m.width) &&
        positive(m.height) &&
        box(m.bounds) &&
        text(m.type, 100),
      'Invalid documentation source',
    )
    for (const key of [
      'asset',
      'originalUrl',
      'originalHash',
      'type',
      'width',
      'height',
      'bounds',
    ])
      source[key] = m[key]
  } else {
    check(
      Array.isArray(dom) &&
        dom.length &&
        dom.length <= 1500 &&
        json(dom).length <= 96000 &&
        dom.every(
          (d) =>
            Array.isArray(d) &&
            text(d[0]) &&
            (d[1] === null || text(d[1])) &&
            text(d[2]) &&
            box(d[3]) &&
            text(d[4]) &&
            d[5] &&
            typeof d[5] === 'object' &&
            Object.values(d[5]).every((v) => text(v) || typeof v === 'boolean'),
        ),
      'Invalid application DOM',
    )
    if (m.interaction) {
      const action = src.actions?.find((a) => json(a) === json(m.interaction))
      check(action, 'Unknown capture action')
      source.interaction = action
    }
  }
  return source
}

const validModels = (models, most) =>
  Array.isArray(models) &&
  models.length <= most &&
  models.every((m) =>
    [m.provider, m.model, m.effort].every((v) => v == null || text(v, 200)),
  )

function validateVotes(ratings, entries, current) {
  check(
    Array.isArray(ratings) && ratings.length === 3,
    'Expected three complete ratings',
  )
  let compatible = true
  for (const [i, r] of ratings.entries()) {
    check(
      r.rater === i + 1 &&
        validModels(r.models, 10) &&
        (r.controls === undefined ||
          (Number.isInteger(r.controls) &&
            r.controls >= 0 &&
            r.controls <= 1500 &&
            Array.isArray(r.decisions))),
      'Invalid rating metadata',
    )
    for (const labels of [r.raw, r.labels])
      if (!validateLabels(labels, entries, current)) compatible = false
  }
  return compatible
}

const historyCounts = ['changes', 'listed', 'added']

function validateSettled(s, entries, current) {
  check(
    s &&
      typeof s === 'object' &&
      validModels(s.models, 30) &&
      Array.isArray(s.history) &&
      s.history.length <= 10 &&
      s.history.every(
        (h) =>
          ['decide', 'check', 'sweep'].includes(h?.step) &&
          [h.regions, ...historyCounts.map((k) => h[k] ?? 0)].every(
            (n) => Number.isSafeInteger(n) && n >= 0,
          ),
      ),
    'Invalid settled labels',
  )
  return validateLabels(s.labels, entries, current)
}

// Return whether the recipient's codebook gives these labels the same meaning.
function validateLabels(labels, entries, current) {
  check(
    Array.isArray(labels) &&
      labels.every(
        (l) =>
          l.attrs && typeof l.attrs === 'object' && !Array.isArray(l.attrs),
      ),
  )
  validate(labels, entries)
  return labels.every((l) => {
    if (l.id === '?') return true
    const entry = current.get(l.id),
      original = entries.find((e) => e.id === l.id)
    return (
      entry &&
      entry.name === original.name &&
      entry.def === original.def &&
      Object.entries(l.attrs).every(([k, vs]) =>
        entry.dims.some(
          (d) =>
            d.key === k &&
            (d.sel !== 'one' || vs.length === 1) &&
            vs.every((v) => d.values.includes(v)),
        ),
      )
    )
  })
}

// Stage files outside the write transaction. A malformed or interrupted
// upload never leaves a partially imported batch or any runnable jobs.
export async function importBatch(stream, kind) {
  check(['assignment', 'results'].includes(kind), 'Choose an Atlas batch file')
  const temp = fs.mkdtempSync(dir + '/.transfer-')
  try {
    const books = new Map(),
      rows = []
    const current = new Map(book().map((e) => [e.id, e]))
    let header
    for await (const row of records(stream)) {
      if (!header) {
        check(
          row?.format === format &&
            row.kind === kind &&
            positive(row.count) &&
            row.count <= maxScreens &&
            positive(row.books) &&
            row.books <= row.count,
          'Invalid batch header or action',
        )
        header = row
      } else if (books.size < header.books) {
        validateBook(row)
        check(!books.has(row.version))
        books.set(row.version, row.entries)
      } else {
        check(
          rows.length < header.count &&
            books.has(row.version) &&
            digest(row.image) &&
            text(row.jpeg, maxLine),
        )
        const source = capture(row)
        const bytes = Buffer.from(row.jpeg, 'base64')
        check(hash(bytes) === row.image, 'Screenshot checksum mismatch')
        const meta = await sharp(bytes, {
          limitInputPixels: 1280 * 800,
        }).metadata()
        check(
          meta.format === 'jpeg' && meta.width === 1280 && meta.height === 800,
          'Expected a 1280 × 800 JPEG',
        )
        const pixels = await fingerprint(bytes)
        let compatible = true,
          report = null
        if (kind === 'results') {
          compatible = validateVotes(
            row.ratings,
            books.get(row.version),
            current,
          )
          if (row.settled !== undefined)
            compatible =
              validateSettled(row.settled, books.get(row.version), current) &&
              compatible
          if (compatible) report = agreement(row.ratings.map((r) => r.labels))
        } else
          check(
            row.ratings === undefined && row.settled === undefined,
            'Assignments must be unlabeled',
          )
        const { image, version, title, dom, nodes, ratings, settled } = row
        const file = temp + '/' + rows.length
        fs.writeFileSync(file + '.jpg', bytes)
        fs.writeFileSync(
          file,
          json({ title, dom, nodes, ratings, settled, report }),
        )
        rows.push({
          image,
          version,
          source,
          compatible,
          file,
          pixels,
          sig: signature(pixels, nodes),
        })
        await yieldToRequests()
      }
    }
    check(header && rows.length === header.count, 'Incomplete batch file')
    const existing = new Set(
      all('select image from screens').map((s) => s.image),
    )
    if (rows.some((r) => !existing.has(r.image))) await indexScreens()
    const added = []
    try {
      return tx(() => merge(rows, books, kind, added))
    } catch (error) {
      for (const path of added) fs.rmSync(path, { force: true })
      throw error
    }
  } finally {
    fs.rmSync(temp, { recursive: true, force: true })
  }
}

function merge(rows, books, kind, added) {
  const batch = nextBatch(),
    known = retained(),
    repos = new Set(),
    groups = new Map()
  const exact = new Map(
    all(`select s.id,s.repo,s.image,json_extract(m.metadata,'$.id') source,
    (q.state in ('passed','approved') and s.report is null and s.repo not in (select repo from excluded)
      and not exists (select 1 from ratings where screen=s.id)
      and not exists (select 1 from edits where screen=s.id)
      and not exists (select 1 from assisted where screen=s.id)
      and not exists (select 1 from transfer_screens where screen=s.id)
      and s.id not in (select cast(target as integer) from jobs where kind in ('rate','assist'))) available
    from screens s left join screen_sources m on m.screen=s.id left join quality q on q.screen=s.id`).map(
      (s) => [s.image, s],
    ),
  )
  const counts = { added: 0, matched: 0, skipped: 0, incompatible: 0 }
  for (const row of rows) {
    const { source, image, version, file } = row
    const match = exact.get(image)
    if (!row.compatible) {
      counts.incompatible++
      continue
    }
    if (
      match
        ? !match.available || match.source !== source.id
        : duplicate(known, image, row.sig)
    ) {
      counts.skipped++
      continue
    }
    const { title, nodes, dom, ratings, settled, report } = JSON.parse(
      fs.readFileSync(file, 'utf8'),
    )
    let id = match?.id,
      repo = match?.repo
    if (match) {
      counts.matched++
      match.available = false
    } else {
      repo = 'web/' + source.id + '/' + batch
      if (!repos.has(repo))
        run(
          "insert into repos values(?,?,?,null,null,'ready',0)",
          repo,
          batch,
          source.kind,
        )
      run('update repos set limitN=limitN+1 where name=?', repo)
      const dest = dir + '/screens/' + image + '.jpg'
      if (!fs.existsSync(dest)) {
        fs.linkSync(file + '.jpg', dest)
        added.push(dest)
      } else
        check(
          hash(fs.readFileSync(dest)) === image,
          'Existing screenshot is corrupt',
        )
      id = Number(
        run(
          'insert into screens(repo,route,title,image,nodes) values(?,?,?,?,?)',
          repo,
          new URL(source.url).pathname,
          title,
          image,
          json(nodes),
        ).lastInsertRowid,
      )
      run('insert into screen_sources values(?,?)', id, json(source))
      if (dom) run('insert into screen_dom values(?,?)', id, json(dom))
      const q = job(batch, 'quality', id, { review: 'batch-import' })
      run(
        "update jobs set stage='done',error='Approved by sender' where id=?",
        q,
      )
      run("insert into quality(screen,job,state) values(?,?,'approved')", id, q)
      known.set(image, row.sig)
      remember(image, row.pixels)
      counts.added++
    }
    repos.add(repo)
    run('insert into transfer_screens values(?,?,?)', id, batch, kind)
    run(
      "update screens set version=?,examples='[]',report=? where id=?",
      version,
      report ? json(report) : null,
      id,
    )
    if (kind === 'assignment') queueRatings({ id, batch })
    else {
      for (const vote of ratings) saveVote(id, vote, groups)
      if (settled) saveSettled(id, settled, version, groups)
    }
  }
  const n = counts.added + counts.matched
  if (n) {
    for (const [version, entries] of books)
      run('insert or ignore into books values(?,?)', version, json(entries))
    for (const repo of repos) updateLabelStatus(repo)
    const marker = job(
      batch,
      'import',
      kind === 'assignment' ? 'Labeling assignment' : 'Collaborator results',
    )
    run(
      "update jobs set stage='done',error=? where id=?",
      'Imported ' + n + ' screens',
      marker,
    )
  }
  return { ...counts, batch: n ? batch : null }
}

function saveVote(id, r, groups) {
  const models = r.models.map(({ provider, model, effort }) => ({
    provider,
    model,
    effort,
  }))
  run(
    'insert into ratings values(?,?,?,?,?)',
    id,
    r.rater,
    json(r.raw),
    json(r.labels),
    json(models),
  )
  if (r.controls !== undefined)
    run(
      'insert into coverage values(?,?,?,?)',
      id,
      r.rater,
      r.controls,
      json(r.decisions),
    )
  saveGaps(id, r.rater, r.labels, groups)
}

function saveSettled(id, { labels, history, models }, version, groups) {
  saveGaps(id, -1, labels, groups)
  run(
    'insert into assisted(screen,labels,context,usage,created,version) values(?,?,?,?,?,?)',
    id,
    json(labels),
    json({
      method: 'settle',
      history: history.map(({ step, changes, listed, added, regions }) => ({
        step,
        changes,
        listed,
        added,
        regions,
      })),
      examples: [],
      guidance: [],
    }),
    json(
      models.map(({ provider, model, effort }) => ({
        provider,
        model,
        effort,
      })),
    ),
    Date.now(),
    version,
  )
}

// Keep gaps reviewable without starting model work on the recipient.
function saveGaps(id, rater, labels, groups) {
  for (const l of labels) {
    if (!l.gap) continue
    const report = Number(
      run(
        'insert into proposals(screen,rater,region,name,reason) values(?,?,?,?,?)',
        id,
        rater,
        json(l.p),
        ...l.gap,
      ).lastInsertRowid,
    )
    const key = l.gap[0].trim().toLowerCase()
    if (!groups.has(key)) groups.set(key, report)
    run(
      'insert into proposal_links(report,root) values(?,?)',
      report,
      groups.get(key),
    )
  }
}
