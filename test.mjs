import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { agreement, validate, mask, overlap, krippendorff, masi } from './agreement.mjs'
import { policy, cliError } from './resilience.mjs'
process.env.ATLAS_DATA = mkdtempSync(tmpdir() + '/atlas-lab-')
const { db, tx, run, one, book, updateBook, json, get } =
  await import('./db.mjs')
const { retrieve, saveChanges } = await import('./feedback.mjs')
const { grouped } = await import('./proposals.mjs')
test.after(() => {
  db.close()
  rmSync(process.env.ATLAS_DATA, { recursive: true })
})
const square = (id, x = 0) => ({
  id,
  p: [
    [x, 0],
    [x + 100, 0],
    [x + 100, 100],
    [x, 100],
  ],
  attrs: {},
})
test('a cold start targets every Atlas entry once before repeating', async () => {
  const { planRequests, defaultTopics } = await import('./discovery.mjs')
  const topics = defaultTopics()
  assert.ok(topics.every((term) => /^[a-z0-9-]{1,50}$/.test(term)))
  const entries = book().map((e) => e.id)
  const planned = planRequests(entries.length * 2, topics, () => 0.5)
  for (const start of [0, entries.length]) {
    const round = planned.slice(start, start + entries.length)
    assert.deepEqual(new Set(round.map((p) => p.focus)), new Set(entries))
    assert.ok(round.every((p) => topics.includes(p.term)))
  }
})

test('newly accepted names participate in default discovery', async () => {
  const { planRequests, defaultTopics } = await import('./discovery.mjs')
  db.exec('savepoint accepted_name')
  try {
    const entry = { id: 'addition-1', name: 'Copy to clipboard', dims: [] }
    run("insert into proposals(state,entry) values('accepted',?)", json(entry))
    updateBook()
    assert.ok(defaultTopics().includes('copy-to-clipboard'))
    assert.deepEqual(planRequests(1, ['copy-to-clipboard']), [
      { term: 'copy-to-clipboard', focus: 'addition-1' },
    ])
  } finally {
    db.exec('rollback to accepted_name; release accepted_name')
  }
})

test('captures with a shared focus keep the first job and only expose current entries', async () => {
  const { nextCapture } = await import('./discovery.mjs')
  const first = { id: 1, topic: 'snackbar', payload: json({ focus: 'banner' }) }
  const second = { id: 2, topic: 'alert-banner', payload: first.payload }
  assert.equal(nextCapture([]), undefined)
  const expected = { ...first, focus: 'banner' }
  assert.deepEqual(nextCapture([first]), expected)
  assert.deepEqual(nextCapture([first, second]), expected)
  assert.ok(!('focus' in first))

  const stale = { ...first, payload: json({ focus: 'retired' }) }
  assert.equal(nextCapture([stale]), stale)
  assert.equal(nextCapture([stale, { ...stale, id: 2 }]), stale)
  assert.deepEqual(nextCapture([stale, second]), { ...second, focus: 'banner' })
})

test('pending requests spread effort without counting as labels, then release on failure', async () => {
  const { planRequests, coverage, nextCapture } =
    await import('./discovery.mjs')
  const { job } = await import('./db.mjs')
  db.exec('savepoint spread')
  try {
    const terms = ['snackbar', 'alert-banner']
    const first = () => planRequests(1, terms, () => 0.5)[0].focus
    run("insert into repos(name,topic) values('controls','alert-banner')")
    run(
      "insert into screens(repo,report) values('controls',?)",
      json({
        consensus: [square('banner'), square('banner')],
      }),
    )
    assert.equal(first(), 'toast')
    const pending = [1, 2].map(() =>
      job(1, 'discover', 'snackbar', { focus: 'toast' }),
    )
    assert.equal(coverage().counts.get('toast'), 0)
    assert.equal(first(), 'banner')
    run("update jobs set stage='failed' where id=?", pending[0])
    assert.equal(first(), 'toast')
    run("update jobs set stage='done' where id=?", pending[1])

    const legacy = (topic) => ({ topic, payload: '{}' })
    const queue = [legacy('alert-banner'), legacy('snackbar')]
    assert.equal(nextCapture(queue).focus, 'toast')
    const banner = { topic: 'snackbar', payload: json({ focus: 'banner' }) }
    const toast = { topic: 'alert-banner', payload: json({ focus: 'toast' }) }
    assert.deepEqual(nextCapture([banner, queue[1]]), {
      ...queue[1],
      focus: 'toast',
    })
    assert.deepEqual(nextCapture([banner, toast]), { ...toast, focus: 'toast' })
    assert.equal(
      nextCapture([{ topic: 'snackbar', payload: json({ focus: 'popover' }) }])
        .focus,
      'popover',
    )
    // Three pending votes for one screen reserve only one place. Another
    // repo tips the balance, and excluding it releases that reservation.
    for (const repo of ['one', 'two']) {
      run("insert into repos(name,topic) values(?,'snackbar')", repo)
      const screen = run(
        'insert into screens(repo) values(?)',
        repo,
      ).lastInsertRowid
      run("insert into capture_context(screen,focus) values(?,'toast')", screen)
      for (let rater = 1; rater <= 3; rater++) job(1, 'rate', screen, { rater })
      const expected = repo === 'one' ? 'toast' : 'banner'
      assert.equal(first(), expected)
      assert.equal(nextCapture([toast, banner]).focus, expected)
    }
    run("insert into excluded(repo) values('one')")
    assert.equal(nextCapture([toast, banner]).focus, 'toast')
    assert.equal(first(), 'toast')
  } finally {
    db.exec('rollback to spread; release spread')
  }
})

test('every original entry has a reference diagram outside the versioned book', async () => {
  const { diagrams } = await import('./db.mjs')
  for (const entry of book()) {
    assert.match(diagrams.get(entry.id), /^<svg .*<\/svg>$/s)
    assert.equal(entry.diagram, undefined)
  }
})

test('imports the full atlas and enforces single-selection dimensions', () => {
  const b = book()
  assert.equal(b.length, 119)
  assert.equal(b.flatMap((e) => e.dims).length, 680)
  const l = square('form')
  validate([l], b)
  assert.throws(() => validate([{ ...l, id: 'invented' }], b))
  assert.throws(() => validate([square('form', 1260)], b))
  assert.throws(() =>
    validate(
      [
        {
          ...l,
          p: [
            [1, 1],
            [2, 2],
            [3, 3],
          ],
        },
      ],
      b,
    ),
  )
  assert.throws(() =>
    validate(
      [{ ...l, attrs: { commit: ['Submit button', 'Autosave per field'] } }],
      b,
    ),
  )
})
test('matches geometry without using IDs, retains missed votes, excludes singleton consensus', () => {
  const a = agreement([
    [square('form'), square('navigate', 300)],
    [square('form', 8)],
    [square('configure', 15)],
  ])
  assert.equal(a.n, 2)
  assert.equal(a.consensus.length, 1)
  assert.equal(a.consensus[0].id, 'form')
  assert.deepEqual(a.units[1].votes, ['navigate', '∅', '∅'])
  assert.equal(a.observed, 1 / 3)
})
test('integer boxes match scanline masks and IoU in either order', () => {
  const box = (x, y, r, b) => [[x, y], [r, y], [r, b], [x, b]]
  const polygons = [
    box(0, 0, 1280, 800),
    box(-0, 1, 2, 4),
    box(1279, 799, 1280, 800),
    box(2, 3, 12, 13),
    box(2, 3, 7, 13), // IoU 0.5
    box(2, 3, 11, 13), // IoU 0.9
    box(12, 3, 22, 13), // touching
    box(2, 3.6, 12, 12.4),
    box(2, 3, 2, 13),
    box(3, 4, 9, 8).reverse(),
    [[0, 0], [10, 0], [7, 10], [0, 10]],
    // A notch splits the lower scanlines into two spans.
    [[0, 0], [14, 0], [14, 12], [9, 12], [7, 4], [5, 12], [0, 12]],
  ]
  // Repeating the first vertex forces the general path without changing the shape.
  const reference = polygons.map((p) => mask([...p, p[0]]))
  const actual = polygons.map(mask)
  for (const [i, a] of actual.entries())
    for (const [j, b] of actual.entries())
      assert.equal(overlap(a, b), overlap(reference[i], reference[j]))
  assert.deepEqual(actual, reference)
})
test('overlap honors edits to exposed rectangle rows', () => {
  const p = square('form').p
  const a = mask(p), b = mask(p)
  a.rows[0][1] = 0
  assert.equal(overlap(a, b), 9900 / 10100)
  b.rows = []
  assert.equal(overlap(a, b), 0)
})
test('polygon matching uses intersection rather than bounding boxes', () => {
  const a = {
    ...square('form'),
    p: [
      [0, 0],
      [100, 0],
      [0, 100],
    ],
  }
  const b = {
    ...a,
    p: [
      [100, 0],
      [100, 100],
      [0, 100],
    ],
  }
  assert.equal(agreement([[a], [b], [a]]).n, 2)
})
test('Krippendorff’s α handles nominal data, missing values, MASI set distance, and 2-of-3 dimensions', () => {
  assert.equal(
    krippendorff([
      ['a', 'a', 'a'],
      ['b', 'b', 'b'],
    ]).alpha,
    1,
  )
  assert.equal(krippendorff([['a', 'a', 'a']]).alpha, null)
  assert.ok(
    Math.abs(
      krippendorff([
        ['a', 'b', 'b'],
        ['b', 'a', 'a'],
      ]).alpha +
        1 / 9,
    ) < 1e-9,
  )
  // Krippendorff (2011) nominal benchmark with 4 observers, 12 units (1 singleton dropped)
  const bench = krippendorff([
    [1, 1, null, 1],
    [2, 2, 3, 2],
    [3, 3, 3, 3],
    [3, 3, 3, 3],
    [2, 2, 2, 2],
    [1, 2, 3, 4],
    [4, 4, 4, 4],
    [1, 1, 2, 1],
    [2, 2, 2, 2],
    [null, 5, 5, 5],
    [null, null, 1, 1],
    [null, 3, null, null],
  ])
  assert.equal(bench.n, 11)
  assert.ok(Math.abs(bench.alpha - 0.743421052631579) < 1e-9)

  // MASI set distance properties
  assert.equal(masi('["a","b"]', '["a","b"]'), 0)
  assert.equal(masi('[]', '[]'), 0)
  assert.equal(masi('["a"]', '["b"]'), 1)
  assert.equal(masi('["a"]', '[]'), 1)
  assert.ok(Math.abs(masi('["a","b"]', '["a","b","c"]') - 5 / 9) < 1e-9)
  assert.ok(Math.abs(masi('["a","b"]', '["b","c"]') - 8 / 9) < 1e-9)

  // Multi-select MASI partial credit vs exact nominal matching
  const setRows = [
    ['["a","b"]', '["a","b","c"]', '["a","b"]'],
    ['["d"]', '["d"]', '["d"]'],
  ]
  const masiRes = krippendorff(setRows, masi)
  const nomRes = krippendorff(setRows)
  assert.ok(masiRes.observed > nomRes.observed)
  assert.ok(masiRes.alpha > nomRes.alpha)

  // 2-of-3 consensus regions are retained in sub-dimension α
  const r1 = { ...square('form'), attrs: { multi: ['a', 'b'] } }
  const r2 = { ...square('form', 5), attrs: { multi: ['a', 'b', 'c'] } }
  const r3 = { ...square('form', 300), attrs: { multi: ['d'] } }
  const r4 = { ...square('form', 305), attrs: { multi: ['d'] } }
  const ag = agreement([[r1, r3], [r2, r4], []])
  const dim = ag.dimensions['form/multi']
  assert.equal(dim.n, 2)
  assert.deepEqual(dim.rows, [
    ['["a","b"]', '["a","b","c"]'],
    ['["d"]', '["d"]'],
  ])
  assert.ok(dim.alpha > 0)
})

test('FIFO workers pick the oldest eligible job across immediate jobs and retries', async (t) => {
  const { nextJob } = await import('./worker.mjs')
  db.exec('savepoint fifo')
  t.after(() => db.exec('rollback to fifo; release fifo'))
  assert.equal(nextJob('rate'), undefined)
  db.exec(`insert into jobs(kind,stage,due,tries) values
    ('rate','running',0,0), ('web','queued',0,0), ('rate','queued',null,0),
    ('rate','queued',20,2), ('rate','queued',10,1), ('rate','queued',0,0),
    ('rate','queued',0,0), ('rate','queued',-1,0), ('rate','queued',-3,0)`)
  for (const now of [-4, -3, -1, 0, 9, 10, 19, 20]) {
    assert.deepEqual(
      nextJob('rate', now),
      one(
        "select * from jobs where stage='queued' and kind='rate' and due<=? order by id limit 1",
        now,
      ),
    )
  }
})

test('a blocked proposal at the head of the queue keeps its place', async (t) => {
  const { nextJob } = await import('./worker.mjs')
  db.exec('savepoint blocked')
  t.after(() => db.exec('rollback to blocked; release blocked'))
  db.exec(`insert into jobs(kind,stage,target,payload,due) values
    ('proposal','running','Review','{"id":1}',0),
    ('proposal','queued','Review','{"id":1}',10),
    ('proposal','queued','Review','{"id":2}',0)`)
  assert.equal(nextJob('proposal', 9).payload, '{"id":2}')
  assert.equal(nextJob('proposal', 10), undefined)
  run("update jobs set target='Match reports' where stage='running'")
  assert.equal(nextJob('proposal', 9), undefined)
})

test('structured quota failure preserves retry budget and observes provider reset', () => {
  const out = Buffer.from(
    json({
      type: 'rate_limit_event',
      rate_limit_info: { status: 'rejected', resetsAt: 10000 },
    }) +
      '\n' +
      json({ type: 'result', is_error: true, result: 'Limit reached' }),
  )
  const e = cliError(out, '', Error('exit 1'))
  assert.deepEqual(policy('rate', 5, e, 9000), {
    retry: true,
    tries: 5,
    until: 10015000,
    due: 0,
  })
  assert.equal(
    policy('discover', 20, Error('GitHub API rate limit exceeded'), 100).until,
    90100,
  )
  assert.equal(policy('capture', 2, Error('unsupported'), 100).retry, false)
})
test('calibration prioritizes a corrected region beyond the first six', () => {
  const a = Array.from({ length: 10 }, (_, i) => square('form', i * 100))
  run("insert into repos values('r',1,'topic','MIT','sha','ready',1)")
  run(
    "insert into screens(id,repo,nodes,report) values(1,'r','[]',?)",
    json({ consensus: a }),
  )
  const before = structuredClone(a)
  a[9].id = 'navigate'
  const edit = run(
    "insert into edits(screen,labels,note) values(1,?,'last correction')",
    json(a),
  )
  assert.equal(retrieve({ id: 2, repo: 'r' }, a).examples.length, 0)
  saveChanges(edit.lastInsertRowid, before, a)
  const [ex] = retrieve({ id: 2, repo: 'r' }, a).examples
  assert.equal(ex.after.id, 'navigate')
  assert.equal(ex.before.id, 'form')
})
test('matched gaps retain all evidence, accepted proposals version the book atomically', (t) => {
  t.after(() => run("delete from proposals where screen=2 and state='open'"))
  const g = { ...square('?'), gap: ['example', 'missing'] }
  const sets = [[g], [g], [g]]
  run(
    "insert into screens(id,repo,report) values(2,'r',?)",
    json(agreement(sets)),
  )
  for (const i of [1, 2, 3]) {
    run('insert into ratings(screen,rater,labels) values(2,?,?)', i, json([g]))
    run(
      "insert into proposals(screen,rater,region,name,reason) values(2,?,?,'example','missing')",
      i,
      json(g.p),
    )
  }
  assert.equal(grouped()[0].related.length, 2)
  const v = get('version')
  tx(() => {
    run(
      "update proposals set state='accepted',entry=? where id=1",
      json({ id: 'new', dims: [] }),
    )
    updateBook()
  })
  assert.equal(book(v).length, 119)
  assert.equal(book().length, 120)
})

test('server restart recovers an in-flight rater and resumes at reset without repeating detection', async () => {
  const { writeFileSync, mkdirSync } = await import('node:fs')
  const { spawn } = await import('node:child_process')
  const { once } = await import('node:events')
  const { job, dir, set } = await import('./db.mjs')
  const { setTimeout: wait } = await import('node:timers/promises')
  const { createServer } = await import('node:net')
  const listener = createServer()
  listener.listen(0, '127.0.0.1')
  await once(listener, 'listening')
  const port = listener.address().port
  listener.close()
  const start = () =>
    spawn(process.execPath, ['server.mjs'], {
      env: {
        ...process.env,
        UI_ONLY: '',
        PORT: port,
        PATH: dir + ':' + process.env.PATH,
      },
      stdio: ['ignore', 'ignore', 'inherit'],
    })
  const stop = async (c) => {
    if (c.exitCode === null && c.signalCode === null) {
      const ended = once(c, 'exit')
      c.kill()
      await ended
    }
  }
  async function until(fn) {
    for (let i = 0; i < 80; i++) {
      if (fn()) return
      await wait(100)
    }
    assert.fail('Timed out waiting for worker')
  }
  const script = dir + '/claude-bin'
  mkdirSync(script)
  const fake = script + '/claude'
  const pre =
    '#!/bin/sh\nif [ "$1" = auth ]; then echo \'{"loggedIn":true}\'; exit 0; fi\n'
  writeFileSync(
    fake,
    pre +
      'echo \'{"type":"result","is_error":true,"result":"rate limit"}\'\nexit 1\n',
    { mode: 0o755 },
  )
  const path = process.env.PATH
  process.env.PATH = script + ':' + path
  writeFileSync(dir + '/screens/test.jpg', 'stub')
  run(
    "insert into screens(id,repo,image,nodes,version,examples) values(3,'r','test','[]',?,'[]')",
    get('version'),
  )
  const l = [square('form')]
  for (const i of [1, 2, 3])
    run(
      'insert into ratings values(3,?,?,?,?)',
      i,
      json(l),
      i === 3 ? null : json(l),
      '[]',
    )
  const id = job(1, 'rate', 3, { rater: 3 })
  run("update jobs set stage='running' where id=?", id)
  let child = start()
  try {
    await until(() => Number(get('rateUntil')) > Date.now())
    await stop(child)
    const j = one('select * from jobs where id=?', id)
    assert.equal(j.stage, 'queued')
    assert.equal(j.tries, 0)
    const key = book().find((e) => e.id === 'form').dims[0].key
    const output = json({
      type: 'result',
      modelUsage: { 'claude-opus-5-5': {} },
      result: json({ R0: { [key]: [0] } }),
    })
    writeFileSync(
      fake,
      pre +
        'grep -q "Code the observable" || exit 2\necho \'' +
        output.replaceAll('\\', '\\\\') +
        "'\n",
    )
    set('rateUntil', Date.now() + 500)
    child = start()
    await until(
      () => one('select stage from jobs where id=?', id).stage === 'done',
    )
    assert.ok(one('select report from screens where id=3').report)
    assert.equal(one('select count(*) n from ratings where screen=3').n, 3)
    const failure = one('select * from job_failures where job=?', id)
    assert.equal(failure.phase, 'dimensions')
    assert.match(failure.error, /rate limit/)
    assert.equal(failure.retry, 1)
    assert.ok(failure.until > failure.created)
  } finally {
    await stop(child)
    process.env.PATH = path
  }
})

test('coverage counts screens once, honors latest review and ignores excluded repos', async () => {
  const { coverage, plan } = await import('./discovery.mjs')
  run("insert into repos values('sample',2,'form','MIT','sha','ready',1)")
  run(
    "insert into screens(id,repo,nodes,report) values(20,'sample','[]',?)",
    json({ consensus: [square('form'), square('form')] }),
  )
  const { retainedLabels } = await import('./db.mjs')
  const current = () => retainedLabels().find((s) => s.id === 20)
  assert.equal(JSON.parse(current().labels).length, 2)
  const initial = coverage().counts.get('form')
  assert.deepEqual(
    plan(2, ['form', 'inbox'], () => 0.5),
    ['inbox', 'form'],
  )
  run('insert into edits(screen,labels) values(20,?)', json([square('inbox')]))
  assert.deepEqual(JSON.parse(current().labels), [square('inbox')])
  assert.equal(coverage().counts.get('form'), initial - 1)
  assert.ok(coverage().observed.get('form').has('inbox'))
  run("insert into excluded(repo) values('sample')")
  assert.equal(current(), undefined)
  assert.equal(coverage().observed.has('form'), false)
})

test('large batches favor unseen entries while staying within custom topics', async () => {
  const { plan } = await import('./discovery.mjs')
  const terms = ['unmapped', 'jupyter-notebook', 'ticket-booking', 'other']
  assert.deepEqual(plan(4, terms, () => 0.5), [
    'jupyter-notebook', 'ticket-booking', 'jupyter-notebook', 'ticket-booking',
  ])
  assert.deepEqual(plan(3, ['only', 'only']), ['only', 'only', 'only'])
})

test('repeated evidence beats an isolated match for the same rare entry', async () => {
  const { plan, coverage } = await import('./discovery.mjs')
  for (const topic of ['occasional', 'reliable']) {
    run("insert into repos values(?,2,?,'MIT','sha','ready',1)", topic, topic)
    for (let i = 0; i < 4; i++) {
      const consensus = [square('card')]
      if (!i || topic === 'reliable') consensus.push(square('stories'))
      run("insert into screens(repo,nodes,report) values(?,'[]',?)", topic, json({ consensus }))
    }
  }
  assert.equal(coverage().observed.get('reliable').get('stories'), 4)
  assert.deepEqual(plan(1, ['occasional', 'reliable'], () => 0.5), ['reliable'])
  for (const topic of ['occasional', 'reliable']) {
    run('delete from screens where repo=?', topic)
    run('delete from repos where name=?', topic)
  }
})

test('batch shuffles without replacement, alternates search modes, and falls back to keywords', async () => {
  const { batch, discover, topics } = await import('./collect.mjs')
  const { all } = await import('./db.mjs')
  assert.equal(new Set(topics).size, topics.length)
  const id = tx(() => batch(3, ['file-manager', 'map'], 2))
  const jobs = all('select * from jobs where batch=? order by id', id)
  assert.notEqual(jobs[0].target, jobs[1].target)
  assert.notEqual(
    JSON.parse(jobs[0].payload).keyword,
    JSON.parse(jobs[1].payload).keyword,
  )
  const j = jobs.find((r) => r.target === 'file-manager')
  const queries = []
  const api = async (path) => {
    if (path.startsWith('repos/')) return { sha: 'f'.repeat(40) }
    queries.push(decodeURIComponent(path))
    return {
      items:
        queries.length === 1
          ? []
          : [{ full_name: 'sample/files', license: { spdx_id: 'MIT' } }],
    }
  }
  await discover(
    j,
    { ...JSON.parse(j.payload), keyword: false },
    api,
    async () => '<nav></nav>',
  )
  assert.ok(JSON.parse(j.payload).focus)
  assert.equal(
    JSON.parse(one("select payload from jobs where target='sample/files'").payload).focus,
    JSON.parse(j.payload).focus,
  )
  assert.match(queries[0], /topic:file-manager/)
  assert.match(queries[1], /"file manager" in:name,description/)
  assert.equal(
    one("select limitN from repos where name='sample/files'").limitN,
    2,
  )
  assert.equal(
    one("select count(*) n from jobs where batch=? and kind='capture'", id).n,
    1,
  )
})

test('near duplicates require matching roles and are removed before rating', async () => {
  const { saveScreens } = await import('./collect.mjs')
  const { job } = await import('./db.mjs')
  function shot(image, value, role = 'input') {
    return {
      s: { nodes: [[role]], route: '/', title: 'test' },
      image,
      bytes: Buffer.from(image),
      pixels: Buffer.alloc(7680, value),
    }
  }
  const save = (name, shots, focus) => {
    run("insert into repos values(?,88,'test','MIT','sha','queued',5)", name)
    return saveScreens(
      { batch: 88, id: job(88, 'capture', name), target: name },
      { name, focus },
      shots,
    )
  }
  assert.match(
    save('a', [
      shot('x', 1),
      shot('y', 2),
      shot('z', 2, 'canvas'),
      shot('w', 200),
    ]),
    /Kept 3/,
  )
  assert.match(save('b', [shot('x', 1), shot('q', 2)]), /Kept 0/)
  assert.equal(
    one("select status from repos where name='b'").status,
    'duplicate',
  )
  assert.equal(
    one("select count(*) n from jobs where batch=88 and kind='rate'").n,
    0,
  )
  assert.equal(
    one("select count(*) n from jobs where batch=88 and kind='quality'").n,
    3,
  )
  run("insert into excluded(repo) values('a')")
  const demo = shot('x', 1)
  demo.s.interaction = { method: 'click', label: 'Show toast' }
  assert.match(save('c', [demo], 'toast'), /Kept 1/)
  const context = one(`select c.* from capture_context c join screens s on s.id=c.screen
    where s.repo='c'`)
  assert.equal(context.focus, 'toast')
  assert.deepEqual(JSON.parse(context.interaction), demo.s.interaction)
  assert.equal(one('select report from screens where id=?', context.screen).report, null)
})

test('a nested Next project without root HTML goes straight to AI setup', async () => {
  const { batch, discover, recoverSetups } = await import('./collect.mjs')
  const batchId = tx(() => batch(1, ['storefront'], 3))
  const j = one('select * from jobs where batch=?', batchId)
  const api = async (path) =>
    path.startsWith('search/')
      ? { items: [{ full_name: 'sample/next', license: { spdx_id: 'MIT' } }] }
      : path.includes('/trees/')
        ? { tree: [{ type: 'blob', path: 'web/app/page.tsx' }] }
        : { sha: 'a'.repeat(40) }
  await discover(j, JSON.parse(j.payload), api, async () => {
    throw Error('404')
  })
  assert.equal(
    one("select kind from jobs where target='sample/next'").kind,
    'setup',
  )
  run("insert into repos values('old',1,'example','MIT','sha','failed',2)")
  run(
    "insert into jobs(batch,kind,target,stage,error) values(1,'capture','old','failed','No usable local interface')",
  )
  assert.equal(recoverSetups(), 1)
  assert.equal(recoverSetups(), 0)
  assert.equal(
    one("select stage from jobs where target='old' and kind='setup'").stage,
    'queued',
  )
})

test('setup validation bounds plans and keeps application errors separate from provider quota', async () => {
  const { validatePlan } = await import('./setup.mjs')
  for (const plan of [
    { root: '../host' },
    { install: true, extra: { app: 'file:../app' } },
    { command: ['/bin/sh'] },
    { routes: ['//example.com'] },
    { patches: [{ file: '../outside', find: '', text: '' }] },
  ])
    assert.throws(() => validatePlan(plan, {}))
  assert.equal(validatePlan({ mocks: { '/api': [] } }, {}).plan.mocked, true)
  assert.equal(policy('setup', 1, Error('429'), 0).retry, false)
  assert.equal(
    policy('setup', 1, Object.assign(Error('429'), { fromAI: true }), 0)
      .retry,
    true,
  )
})

test('cross-platform JPEG fingerprinting works without OS image tools', async () => {
  const { fingerprint, similar } = await import('./similarity.mjs')
  const decode = (s) => Buffer.from(s, 'base64')
  const a = decode(
    '/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAMCAgMCAgMDAwMEAwMEBQgFBQQEBQoHBwYIDAoMDAsKCwsNDhIQDQ4RDgsLEBYQERMUFRUVDA8XGBYUGBIUFRT/2wBDAQMEBAUEBQkFBQkUDQsNFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBT/wAARCAAUACADASIAAhEBAxEB/8QAFQABAQAAAAAAAAAAAAAAAAAAAAj/xAAUEAEAAAAAAAAAAAAAAAAAAAAA/8QAFgEBAQEAAAAAAAAAAAAAAAAAAAcI/8QAFBEBAAAAAAAAAAAAAAAAAAAAAP/aAAwDAQACEQMRAD8AnQBptJwAAAAAH//Z',
  )
  const b = decode(
    '/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAMCAgMCAgMDAwMEAwMEBQgFBQQEBQoHBwYIDAoMDAsKCwsNDhIQDQ4RDgsLEBYQERMUFRUVDA8XGBYUGBIUFRT/2wBDAQMEBAUEBQkFBQkUDQsNFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBT/wAARCAAUACADASIAAhEBAxEB/8QAFQABAQAAAAAAAAAAAAAAAAAAAAj/xAAUEAEAAAAAAAAAAAAAAAAAAAAA/8QAFgEBAQEAAAAAAAAAAAAAAAAAAAcI/8QAFBEBAAAAAAAAAAAAAAAAAAAAAP/aAAwDAQACEQMRAD8AncBptJwAAAAAH//Z',
  )
  const c = decode(
    '/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAMCAgMCAgMDAwMEAwMEBQgFBQQEBQoHBwYIDAoMDAsKCwsNDhIQDQ4RDgsLEBYQERMUFRUVDA8XGBYUGBIUFRT/2wBDAQMEBAUEBQkFBQkUDQsNFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBT/wAARCAAUACADASIAAhEBAxEB/8QAGAABAQEBAQAAAAAAAAAAAAAAAAYFBAj/xAAiEAABBAAFBQAAAAAAAAAAAAAAAQIDBBEWU5HRITE0c7H/xAAYAQADAQEAAAAAAAAAAAAAAAAABAYHCP/EACQRAAECBQQCAwAAAAAAAAAAAAECEQAEBQYSAwcTFCEyFZKx/9oADAMBAAIRAxEAPwDzoa2WrWpDuvBkl2Xu4FzVC3er0CByZu4f1wb9MUm1dm0q7e78mlR4uPHFTe2bv9RE1lq1qQ7rwZk0SwyvjdgrmOVq4duhcEZf86z7HfVE7CuqpXDM6+lPEEISCGDeSWh/dGx6PacnLa1MSoKWogup/ADxzgA2qOdIAAII/9k=',
  )
  const cProg = decode(
    '/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAMCAgMCAgMDAwMEAwMEBQgFBQQEBQoHBwYIDAoMDAsKCwsNDhIQDQ4RDgsLEBYQERMUFRUVDA8XGBYUGBIUFRT/2wBDAQMEBAUEBQkFBQkUDQsNFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBT/wgARCAAUACADASIAAhEBAxEB/8QAGAABAQEBAQAAAAAAAAAAAAAAAAUEAwf/xAAYAQADAQEAAAAAAAAAAAAAAAAAAwUGB//aAAwDAQACEAMQAAAB8515L16lMzXIqX8xtedAH//EABsQAAICAwEAAAAAAAAAAAAAAAABAhQQESAy/9oACAEBAAEFAitIrSGtPM/fH//EACIRAAECBAcBAAAAAAAAAAAAAAEFEQMEBlEAAhASExQi0f/aAAgBAwEBPwGlUaVVubsg+drMbv8AMVQhyaTBh55YFyb6/wD/xAAgEQABAgUFAAAAAAAAAAAAAAAFAgMAAQQREwYQQUKh/9oACAECAQE/AdQE6gdiwdr+WgCVqSDi0v8AEt//xAAaEAACAgMAAAAAAAAAAAAAAAAAASAxAhFx/9oACAEBAAY/Ai0WjUMux//EABkQAAMAAwAAAAAAAAAAAAAAAAERIBAxof/aAAgBAQABPyHKq6LYKjuT/9oADAMBAAIAAwAAABDqf77/xAAaEQACAgMAAAAAAAAAAAAAAAABESFRABCR/9oACAEDAQE/EJPKha+MEKFAtoAe/wD/xAAbEQEBAAEFAAAAAAAAAAAAAAABESEAEDFRsf/aAAgBAgEBPxDIIctL0+umeEJITKzf/8QAHRAAAQMFAQAAAAAAAAAAAAAAAQARICExUdHx8P/aAAgBAQABPxBdg6XYOkVmEomtSHqZMf/Z',
  )
  const { illustration, visualScore } = await import('./illustration.mjs')
  const { writeFileSync } = await import('node:fs')
  const { inflateSync } = await import('node:zlib')
  writeFileSync(process.env.ATLAS_DATA + '/screens/example.jpg', c)
  const png = Buffer.from(
    illustration({
      image: 'example',
      before: square('form'),
      after: square('form', 200),
    }),
    'base64',
  )
  assert.equal(png.toString('ascii', 1, 4), 'PNG')
  const pixels = inflateSync(png.subarray(41, 41 + png.readUInt32BE(33)))
  assert.deepEqual([...pixels.subarray(1, 4)], [224, 53, 65])
  const green = 1 + 3 * (640 + 100)
  assert.deepEqual([...pixels.subarray(green, green + 3)], [0, 145, 103])
  assert.equal(visualScore('example', 'example'), 1)
  const [fa, fb, fc, fcProg] = await Promise.all([
    fingerprint(a),
    fingerprint(b),
    fingerprint(c),
    fingerprint(cProg),
  ])
  for (const fp of [fa, fb, fc, fcProg]) assert.equal(fp.length, 64 * 40 * 3)
  assert.equal(similar(fa, fb), true)
  assert.equal(similar(fa, fc), false)
  assert.equal(similar(fc, fcProg), true)
  await assert.rejects(() => fingerprint(Buffer.from('not a jpeg')))
  const { dir, hash } = await import('./db.mjs')
  const { readFileSync } = await import('node:fs')
  const image = hash(a)
  const path = dir + '/fingerprints-v1/' + image
  const wanted = new Set(['["test-control"]'])
  db.exec('savepoint thumbnails')
  try {
    writeFileSync(dir + '/screens/' + image + '.jpg', a)
    writeFileSync(dir + '/screens/unrelated.jpg', 'invalid')
    run("insert into screens(repo,image,nodes) values('test',?,?)", image, json([['test-control']]))
    run("insert into screens(repo,image,nodes) values('test','unrelated','[]')")
    let decodes = 0
    const counted = (bytes) => {
      decodes++
      return fingerprint(bytes)
    }
    const cold = await import('./similarity.mjs?cold')
    await Promise.all([
      cold.indexScreens(wanted, counted),
      cold.indexScreens(wanted, counted),
    ])
    assert.equal(decodes, 1)
    const saved = readFileSync(path)
    assert.deepEqual([...saved.subarray(64)], [...fa])
    assert.equal(cold.duplicate(cold.retained(), 'unrelated', cold.signature(fa, [])), true)
    const warm = await import('./similarity.mjs?warm')
    await warm.indexScreens(wanted, counted)
    assert.equal(decodes, 1)
    assert.deepEqual([...warm.retained().get(image).pixels], [...fa])
    writeFileSync(path, Buffer.alloc(saved.length))
    const repair = await import('./similarity.mjs?repair')
    await repair.indexScreens(wanted, counted)
    assert.equal(decodes, 2)
    assert.deepEqual(readFileSync(path), saved)
  } finally {
    db.exec('rollback to thumbnails; release thumbnails')
  }
})

test('quality checks gate ratings and handle mixed outcomes and retries', async () => {
  const { scoreScreen, assess } = await import('./quality.mjs')
  const { saveScreens } = await import('./collect.mjs')
  const { job, all, retainedLabels } = await import('./db.mjs')
  const pass = { polish: 1, completeness: 2, content: 1, reason: 'Clear form' }
  assert.equal(assess({ ...pass, completeness: 1 }).state, 'held')
  assert.throws(() => assess({ ...pass, polish: 1.5 }))
  const name = 'mixed'
  run("insert into repos values(?,91,'test','MIT','sha','queued',2)", name)
  saveScreens(
    { id: job(91, 'capture', name), target: name, batch: 91 },
    { name },
    ['first', 'second'].map((image, i) => ({
      s: { nodes: [[image]], route: '/', title: image },
      image,
      bytes: Buffer.from(image),
      pixels: Buffer.alloc(7680, 80 + i * 50),
    })),
  )
  const [first, second] = all(
    "select * from jobs where batch=91 and kind='quality' order by id",
  )
  const count = () =>
    one("select count(*) n from jobs where batch=91 and kind='rate'").n
  const eligible = () =>
    retainedLabels().filter((s) =>
      [first.target, second.target].includes(String(s.id)),
    ).length
  assert.equal(eligible(), 0)
  await assert.rejects(
    scoreScreen(first, async () => ({ answer: {} })),
    /Invalid visual/,
  )
  assert.equal(count(), 0)
  await scoreScreen(first, async () => ({
    answer: pass,
    usage: { inputTokens: 10 },
  }))
  await scoreScreen(first, async () => assert.fail('replayed score'))
  assert.equal(count(), 3)
  assert.equal(eligible(), 1)
  run(
    'update screens set report=? where id=?',
    json({ consensus: [] }),
    Number(first.target),
  )
  await scoreScreen(second, async () => ({
    answer: {
      ...pass,
      polish: 2,
      completeness: 0,
      content: 2,
      reason: 'Broken rendering',
    },
    usage: {},
  }))
  assert.equal(count(), 3)
  assert.equal(eligible(), 1)
  assert.equal(
    one("select status from repos where name='mixed'").status,
    'labeled',
  )
})

async function screenshot(file, width, headers = {}) {
  const { sendShot } = await import('./responses.mjs')
  const res = {
    setHeader(key, value) {
      this[key] = value
    },
    end(body) {
      this.body = body
    },
  }
  await sendShot({ headers }, res, file, width)
  return res
}

test('screenshot previews share a resize only while the source and width match', async () => {
  const { default: sharp } = await import('sharp')
  const { rename, unlink, readFile } = await import('node:fs/promises')
  const name = 'a'.repeat(64) + '.jpg'
  const file = process.env.ATLAS_DATA + '/screens/' + name
  const image = (background) =>
    sharp({ create: { width: 640, height: 400, channels: 3, background } })
  const shot = (width, headers) => screenshot(file, width, headers)

  await image('red').jpeg().toFile(file)
  const [first, concurrent] = await Promise.all([shot(112), shot(112)])
  assert.equal(first.body, concurrent.body)
  assert.equal(first.body, (await shot(112)).body)
  assert.equal(first.ETag, `"${name}-112"`)
  assert.equal(first['Cache-Control'], 'private, no-cache')
  assert.equal((await sharp(first.body).metadata()).width, 112)
  const large = await shot(480)
  assert.equal((await sharp(large.body).metadata()).width, 480)
  assert.deepEqual((await shot(0)).body, await readFile(file))

  await image('blue').jpeg().toFile(file + '.new')
  await rename(file + '.new', file)
  assert.notDeepEqual((await shot(112)).body, first.body)
  await unlink(file)
  await assert.rejects(shot(112), /Input file is missing/)
  const validated = await shot(112, { 'if-none-match': first.ETag })
  assert.equal(validated.statusCode, 304)
  assert.equal(validated.body, undefined)
})

test('screenshot previews retry failed resizes of an unchanged file', async (t) => {
  const { default: sharp } = await import('sharp')
  const { writeFile } = await import('node:fs/promises')
  const file = process.env.ATLAS_DATA + '/screens/corrupt.jpg'
  await writeFile(file, 'not a JPEG')
  const resize = t.mock.method(sharp.prototype, 'resize')
  await assert.rejects(screenshot(file, 112), /unsupported image format/)
  await assert.rejects(screenshot(file, 112), /unsupported image format/)
  assert.equal(resize.mock.callCount(), 2)
})

test('screenshot previews evict the oldest entry on the 129th insertion', async () => {
  const { default: sharp } = await import('sharp')
  const { copyFile } = await import('node:fs/promises')
  const file = (i) => process.env.ATLAS_DATA + '/screens/preview-' + i + '.jpg'
  await sharp({
    create: { width: 112, height: 70, channels: 3, background: 'red' },
  })
    .jpeg()
    .toFile(file(0))
  async function add(i) {
    await copyFile(file(0), file(i))
    return screenshot(file(i), 112)
  }
  const first = await screenshot(file(0), 112)
  await Promise.all(Array.from({ length: 127 }, (_, i) => add(i + 1)))
  assert.equal((await screenshot(file(0), 112)).body, first.body)
  const newest = await add(128)
  assert.notEqual((await screenshot(file(0), 112)).body, first.body)
  assert.equal((await screenshot(file(128), 112)).body, newest.body)
})

test('screenshot previews resize again when the JPEG exceeds 64 KiB', async (t) => {
  const { default: sharp } = await import('sharp')
  const file = process.env.ATLAS_DATA + '/screens/large.jpg'
  const noise = { type: 'gaussian', mean: 128, sigma: 80 }
  await sharp({ create: { width: 480, height: 480, channels: 3, noise } })
    .jpeg({ quality: 95 })
    .toFile(file)
  const resize = t.mock.method(sharp.prototype, 'resize')
  const first = await screenshot(file, 480)
  assert.ok(first.body.length > 64 * 1024)
  assert.deepEqual((await screenshot(file, 480)).body, first.body)
  assert.equal(resize.mock.callCount(), 2)
})

test('server accepts forwarded loopback hosts and rejects non-loopback or mismatched origins', async () => {
  const { spawn } = await import('node:child_process')
  const { once } = await import('node:events')
  const { createServer } = await import('node:net')
  const http = await import('node:http')
  const listener = createServer()
  listener.listen(0, '127.0.0.1')
  await once(listener, 'listening')
  const port = listener.address().port
  listener.close()
  const child = spawn(process.execPath, ['server.mjs'], {
    env: { ...process.env, UI_ONLY: '1', PORT: port },
    stdio: ['ignore', 'pipe', 'inherit'],
  })
  const request = (method, path, headers, body = '') =>
    new Promise((resolve, reject) => {
      const req = http.request(
        { hostname: '127.0.0.1', port, method, path, headers },
        (res) => {
          let data = ''
          res.setEncoding('utf8')
          res.on('data', (c) => (data += c))
          res.on('end', () => resolve({ status: res.statusCode, data, headers: res.headers }))
        },
      )
      req.on('error', reject)
      req.end(body)
    })
  try {
    await once(child.stdout, 'data')
    const { readFileSync } = await import('node:fs')
    const passcode = readFileSync(process.env.ATLAS_DATA + '/.atlas-passcode', 'utf8').trim()
    const login = async (host) => {
      const result = await request('POST', '/', {
        Host: host, Origin: 'http://' + host,
        'Content-Type': 'application/x-www-form-urlencoded',
      }, new URLSearchParams({ passcode }).toString())
      assert.equal(result.status, 303)
      return result.headers['set-cookie'][0].split(';')[0]
    }
    const { scoreScreen } = await import('./quality.mjs')
    const { job } = await import('./db.mjs')
    run("insert into repos values('override',92,'test','MIT','sha','ready',1)")
    const id = Number(
      run("insert into screens(repo,nodes) values('override','[]')")
        .lastInsertRowid,
    )
    const pending = { id: job(92, 'quality', id) }
    run(
      "insert into quality(screen,job,state) values(?,?,'pending')",
      id,
      pending.id,
    )
    await scoreScreen(pending, async () => ({
      answer: { polish: 1, completeness: 1, content: 1, reason: 'Incomplete' },
      usage: {},
    }))
    const headers = {
      Cookie: await login('localhost:54321'),
      Host: 'localhost:54321',
      Origin: 'http://localhost:54321',
      'Content-Type': 'application/json',
    }
    const approve = () =>
      request('POST', '/approve-quality', headers, json({ id }))
    assert.equal(
      one("select status from repos where name='override'").status,
      'held',
    )
    assert.equal((await approve()).status, 200)
    assert.equal((await approve()).status, 400)
    assert.equal(
      one("select status from repos where name='override'").status,
      'ready',
    )
    assert.equal(
      one(
        "select count(*) n from jobs where kind='rate' and target=?",
        String(id),
      ).n,
      3,
    )
    run(
      "update screens set report=?,examples='[]' where id=?",
      json({ consensus: [square('form')] }),
      id,
    )
    const edit = {
      id,
      revision: 0,
      origins: [],
      labels: [],
      holdout: true,
      note: 'evaluation note',
    }
    assert.equal(
      (await request('POST', '/edit', headers, json(edit))).status,
      200,
    )
    assert.equal(
      (await request('POST', '/edit', headers, json(edit))).status,
      400,
    )
    const summary = await request('GET', '/feedback', headers)
    assert.equal(summary.status, 200)
    assert.ok(JSON.parse(summary.data).held.some((r) => r.id === id))
    assert.ok(!summary.data.includes('evaluation note'))
    for (const h of ['localhost:54321', '127.0.0.1:54321', '[::1]:54321']) {
      const cookie = await login(h)
      assert.equal((await request('GET', '/state', { Host: h, cookie })).status, 200)
      assert.equal(
        (
          await request(
            'POST',
            '/pause',
            {
              Host: h,
              cookie,
              Origin: 'http://' + h,
              'Content-Type': 'application/json',
            },
            '{"pause":false}',
          )
        ).status,
        200,
      )
    }
    assert.equal(
      (await request('GET', '/state', { Host: 'evil.example:4317' })).status,
      400,
    )
    assert.equal(
      (
        await request(
          'POST',
          '/pause',
          {
            Host: 'localhost:54321',
            Origin: 'http://localhost:9999',
            'Content-Type': 'application/json',
          },
          '{"pause":false}',
        )
      ).status,
      400,
    )
  } finally {
    if (child.exitCode === null && child.signalCode === null) {
      const ended = once(child, 'exit')
      child.kill()
      await ended
    }
  }
})

test('both rating passes see the saved DOM and node references resolve to pixel polygons', async () => {
  const { saveScreens } = await import('./collect.mjs')
  const { rate } = await import('./rate.mjs')
  const { job, dir } = await import('./db.mjs')
  const { writeFileSync, mkdirSync } = await import('node:fs')
  const dom = [['D0', null, 'form', [12, 20, 112, 90], 'UniqueFormText', {}]]
  const name = 'dom-fixture'
  run("insert into repos values(?,99,'test','MIT','sha','queued',1)", name)
  saveScreens(
    { batch: 99, id: job(99, 'capture', name), target: name },
    { name },
    [
      {
        s: { route: '/', title: 'fixture', nodes: [['form']], dom },
        image: 'dom-fixture',
        bytes: Buffer.from('stub'),
        pixels: Buffer.alloc(7680, 75),
      },
    ],
  )
  const { scoreScreen } = await import('./quality.mjs')
  const quality = one("select * from jobs where batch=99 and kind='quality'")
  const ratings = "select * from jobs where batch=99 and kind='rate' order by id"
  assert.equal(one(ratings), undefined)
  await scoreScreen(quality, async () => ({
    answer: { polish: 2, completeness: 2, content: 2, reason: 'Clear form' },
    usage: {},
  }))
  const rating = one(ratings)
  const target = Number(rating.target)
  assert.equal(rating.target, quality.target)
  const key = book().find((e) => e.id === 'form').dims[0].key
  const bin = dir + '/dom-bin'
  mkdirSync(bin)
  writeFileSync(
    bin + '/claude',
    `#!/usr/bin/env node
const prompt = JSON.parse(require('node:fs').readFileSync(0,'utf8')).message.content.flatMap(b => b.text ?? []).join('')
if (!prompt.includes('UniqueFormText') || prompt.includes('Human examples') || prompt.includes('calibration examples')) process.exit(2)
const result = prompt.includes('Code the observable')
  ? ${json({ R0: { [key]: [0], gap: ['Contact form', 'Different fields'] } })}
  : [{id:'form',p:'D0'}, {id:'?',p:[120,20,150,60],uncertain:process.env.ATLAS_TEST_REASON},
     {id:'?',p:[160,20,210,60],gap:['Copy to clipboard','Copy an exact value without manual selection']}]
console.log(JSON.stringify({type:'result',modelUsage:{'claude-opus-5-5':{}},result:JSON.stringify(result)}))
`,
    { mode: 0o755 },
  )
  const path = process.env.PATH
  try {
    process.env.PATH = bin + ':' + path
    await assert.rejects(
      rate(rating, JSON.parse(rating.payload)),
      /Unclassified region needs a proposal or missing evidence/,
    )
    assert.equal(one('select raw from ratings where screen=?', target), undefined)
    process.env.ATLAS_TEST_REASON = 'The control is mostly obscured'
    await rate(rating, JSON.parse(rating.payload))
    const row = one('select raw,labels from ratings where screen=?', target)
    const labels = JSON.parse(row.labels)
    assert.equal(JSON.parse(row.raw)[1].uncertain, process.env.ATLAS_TEST_REASON)
    assert.equal(labels[1].uncertain, undefined)
    assert.equal(labels[0].gap, undefined)
    assert.equal(labels[1].id, '?')
    assert.equal(labels[1].gap, undefined)
    assert.deepEqual(grouped(target).map((p) => p.name), ['Copy to clipboard'])
    for (const result of [row.raw, row.labels])
      assert.deepEqual(JSON.parse(result)[0].p, [
        [12, 20],
        [112, 20],
        [112, 90],
        [12, 90],
      ])
  } finally {
    process.env.PATH = path
    delete process.env.ATLAS_TEST_REASON
  }
})

test('setup resolves aliases, scoped local workspaces and normalized npm scripts', async () => {
  const { validatePlan } = await import('./setup.mjs')
  const manifests = {
    'apps/web': {
      scripts: { dev: 'vite' },
      dependencies: {
        cva: 'npm:class-variance-authority@^0.6.1',
        '@team/ui': 'workspace:*',
        local: 'file:../../shared',
      },
    },
    'packages/ui': {
      name: '@team/ui',
      dependencies: { lodash: 'latest', other: 'npm:@scope/pkg@1.0.0' },
    },
    shared: { name: 'local', dependencies: { react: '^19.0.0' } },
  }
  const { plan, dependencies } = validatePlan(
    { root: 'apps/web', install: true, command: ['pnpm', 'dev'] },
    manifests,
  )
  assert.deepEqual(plan.command, ['npm', 'run', 'dev'])
  assert.equal(plan.links['@team/ui'], 'packages/ui')
  assert.equal(plan.links.local, 'shared')
  assert.equal(dependencies.cva, 'npm:class-variance-authority@^0.6.1')
  assert.equal(dependencies.react, '^19.0.0')
  assert.equal(dependencies.lodash, 'latest')
  assert.ok(!Object.hasOwn(dependencies, 'local'))
  for (const spec of [
    'npm:foo@file:../bad',
    'workspace:*',
    'link:../../../bad',
    'https://example.com/x',
    'git+ssh://example.org/repo',
    'npm:bad/name@1',
  ]) {
    assert.throws(() =>
      validatePlan({ install: true, extra: { pkg: spec } }, {}),
    )
  }
})
test('setup bounds secondary services and isolates package downloads', async () => {
  const { validatePlan, recovery } = await import('./setup.mjs')
  const base = {
    command: ['python3', 'app.py'],
    python: ['flask==3.1.0'],
    services: [{ command: ['node', 'api.js'], port: 8100 }],
    database: { name: 'app', sql: 'CREATE TABLE t(id int);' },
  }
  assert.equal(validatePlan(base, {}).plan.mocked, true)
  for (const patch of [
    { python: ['--index-url'] },
    { python: ['git+https://example.org'] },
    { database: { name: 'a;DROP DATABASE mysql' } },
    { services: [{ command: ['node'], port: 8000 }] },
    { services: [{ command: ['/bin/bash'], port: 8100 }] },
  ]) {
    assert.throws(() => validatePlan({ ...base, ...patch }, {}))
  }
  assert.match(
    recovery('Failed to resolve import /images/example.png'),
    /asset/,
  )
})

test('setup report distinguishes retries and quality approval, including rejected plan usage', async () => {
  const { setupReport } = await import('./setup-report.mjs')
  const usage = json([
    { inputTokens: 3, cacheReadInputTokens: 2, outputTokens: 1 },
  ])
  for (const [phase, diagnostic] of [
    ['validation', 'invalid'],
    ['complete', null],
  ]) {
    run(
      'insert into setup_attempts(repo,sha,phase,diagnostic,usage) values(?,?,?,?,?)',
      'fixture/demo',
      'abc',
      phase,
      diagnostic,
      usage,
    )
  }
  const report = setupReport()
  const row = report.rows.find((r) => r.repo === 'fixture/demo')
  assert.equal(row.attempts, 2)
  assert.equal(row.input, 10)
  assert.equal(row.output, 2)
  assert.equal(row.passed, 0)
  assert.equal(report.recovered, 1)
})

test('region identities preserve large moves, edits, removals and additions', async () => {
  const { diff, evaluate } = await import('./feedback.mjs')
  const a = square('form'),
    b = square('navigate', 550)
  b.p[1][0] += 30
  b.attrs = { test: ['variant'] }
  const { changes } = diff(
    [a, square('inbox', 300)],
    [b, square('form', 400)],
    [0, null],
  )
  assert.deepEqual(changes[0].types, [
    'relabel',
    'resize',
    'move',
    'attributes',
  ])
  assert.deepEqual(
    changes.slice(1).map((c) => c.types),
    [['add'], ['remove']],
  )
  assert.throws(() => diff([a], [a, a], [0, 0]))
  assert.deepEqual(evaluate([[[a], [a]]]), [1, 1, 1, 1, null, 0])
  assert.deepEqual(evaluate([[[a], [square('navigate')]]]), [
    0,
    1,
    0,
    0,
    null,
    1,
  ])
  assert.deepEqual(evaluate([[[a, square('form', 500)], [a]]]), [
    1,
    1,
    0.5,
    1,
    null,
    0.5,
  ])
  assert.deepEqual(
    evaluate([[[a], [{ ...a, attrs: b.attrs }]]]),
    [1, 1, 1, 1, 0, 1],
  )
})

test('assisted review uses approved corrections, protects evaluation data and retains versioned results', async () => {
  const { dashboard, assist, decide, saveChanges, memory, reevaluate } =
    await import('./feedback.mjs')
  const { retainedLabels } = await import('./db.mjs')
  const before = [square('inbox')],
    after = [square('form')]
  const report = json({ consensus: before })
  run(
    "insert into repos values('feedback',100,'feedback','MIT','sha','ready',6)",
  )
  for (const id of [200, 201, 202, 203, 204, 205]) {
    run(
      "insert into screens(id,repo,nodes,image,report,examples) values(?,'feedback','[[\"button\"]] ',?,?,'[]')",
      id,
      'screen' + id,
      report,
    )
    if (id === 205) continue
    const edit = run(
      'insert into edits(screen,labels,note) values(?,?,?)',
      id,
      json(after),
      id === 203 ? 'held secret' : 'correction',
    ).lastInsertRowid
    saveChanges(edit, before, after, [0])
  }
  run('insert into holdouts values(203)')
  const suggestion = dashboard().rules.find(
    (r) => r.pattern === 'form' && r.signature.includes('inbox'),
  )
  assert.equal(suggestion.evidence.length, 4)
  const target = one('select * from screens where id=203')
  assert.equal(retrieve(target, before).guidance.length, 0)
  const decision = {
    signature: suggestion.signature,
    revision: 0,
    state: 'accepted',
    instruction: 'Check the form controls',
  }
  decide(decision)
  assert.throws(() => decide(decision))
  const guidance = retrieve(target, before).guidance
  assert.equal(guidance[0].instruction, decision.instruction)
  assert.ok(!json(dashboard()).includes('held secret'))
  const mock = async (prompt, s) => {
    assert.ok(!prompt.includes('held secret'))
    assert.ok(prompt.includes('Check the form controls'))
    assert.match(prompt, /identity avatar/)
    assert.match(prompt, /Never give the placeholder its own region or proposal/)
    assert.match(prompt, /"text-field":\[\["supporting"/)
    assert.equal(s.id, 203)
    return { answer: [{ index: 0, label: after[0] }], usage: {} }
  }
  await assist({ target: 203 }, mock)
  const d = dashboard()
  assert.equal(d.paired, 1)
  assert.equal(d.baseline[0], 0)
  assert.equal(d.assisted[0], 1)
  assert.equal(one('select report from screens where id=203').report, report)
  await assist({ target: 203 }, async () => ({ answer: [], usage: {} }))
  assert.equal(dashboard().previous[0], 1)
  assert.equal(dashboard().latest[0], 0)
  assert.deepEqual(
    JSON.parse(retainedLabels().find((s) => s.id === 203).labels),
    after,
  )
  assert.equal(one('select count(*) n from assisted where screen=203').n, 2)
  await assert.rejects(
    assist({ target: 203 }, async () => ({
      answer: [{ index: 5, label: null }],
    })),
  )
  await assist({ target: 205 }, async () => ({
    answer: [{ index: 0, label: after[0] }],
    usage: {},
  }))
  assert.deepEqual(
    JSON.parse(retainedLabels().find((s) => s.id === 205).labels),
    after,
  )
  decide({ ...decision, revision: guidance[0].id, state: 'dismissed' })
  assert.equal(retrieve(target, before).guidance.length, 0)
  const revert = run(
    'insert into edits(screen,labels) values(204,?)',
    json(before),
  ).lastInsertRowid
  saveChanges(revert, after, before, [0])
  assert.ok(!memory().items.some((c) => c.screen === 204))
  reevaluate()
  reevaluate()
  assert.equal(
    one("select count(*) n from jobs where kind='assist' and target='203'").n,
    1,
  )
  run("insert into excluded values('feedback','test',0)")
  assert.ok(!memory().items.some((c) => c.screen >= 200))
  assert.equal(dashboard().paired, 0)
})

test('automatic evaluation counts only eligible changes and respects the opt-in', async () => {
  const { scheduleEvaluation } = await import('./feedback.mjs')
  const { set } = await import('./db.mjs')
  const id = one('select id from edits where screen=1').id
  scheduleEvaluation(id)
  assert.equal(get('evaluationCounter'), undefined)
  set('autoEvaluate', 1)
  set('evaluationCounter', 24)
  scheduleEvaluation(one('select id from edits where screen=203').id)
  assert.equal(get('evaluationCounter'), '24')
  scheduleEvaluation(id)
  assert.equal(get('evaluationCounter'), '0')
  set('autoEvaluate', 0)
})

test('v1 partial annotations cannot imply removals or override later editor reviews', async () => {
  const { identifyImports } = await import('./legacy-reviews.mjs')
  const { memory } = await import('./feedback.mjs')
  const { retainedLabels } = await import('./db.mjs')
  const before = [square('form'), square('tabs', 150)]
  const partial = [before[0]]
  const record = {
    batch: 'pilot',
    site: 'screen',
    origin: 'manual',
    labeledAt: new Date(100).toISOString(),
    note: 'V1 note',
  }
  run(
    "insert into screens(id,repo,route,nodes,report) values(300,'r','/ [v1 pilot/screen 1/1]','[]',?)",
    json({ consensus: before }),
  )
  const id = run(
    'insert into edits(screen,labels,note,created) values(300,?,?,100)',
    json(partial),
    record.note,
  ).lastInsertRowid
  saveChanges(id, before, partial)
  const labels = () =>
    JSON.parse(retainedLabels().find((r) => r.id === 300).labels)
  assert.equal(identifyImports([{ ...record, note: 'different' }]), 0)
  assert.equal(identifyImports([record]), 1)
  assert.equal(identifyImports([record]), 0)
  assert.deepEqual(labels(), before)
  assert.equal(
    one('select labels from edits where id=?', id).labels,
    json(partial),
  )
  assert.equal(
    JSON.parse(
      one('select inferred_changes from imported_edits where edit=?', id)
        .inferred_changes,
    ).length,
    1,
  )
  assert.equal(memory().history.filter((c) => c.screen === 300).length, 0)
  const after = [square('inbox'), before[1]]
  const next = run(
    'insert into edits(screen,labels,note,created) values(300,?,?,200)',
    json(after),
    record.note,
  ).lastInsertRowid
  saveChanges(next, before, after, [0, 1])
  assert.equal(identifyImports([record]), 0)
  assert.deepEqual(labels(), after)
  assert.deepEqual(
    memory()
      .items.filter((c) => c.screen === 300)
      .map((c) => c.types),
    [['relabel']],
  )
})

test('discovery skips unsupported shells but keeps standalone builds and demos', async () => {
  const { hasWebEntry } = await import('./collect.mjs')
  const eligible = (...paths) =>
    hasWebEntry(paths.map((path) => ({ type: 'blob', path })))
  for (const files of [
    ['app/views/gallery/index.html.erb'],
    ['pubspec.yaml', 'web/index.html'],
    ['.meteor/release', 'public/ace.html'],
    [
      'composer.json',
      'vite.config.ts',
      'src/Column.php',
      'playwright-report/index.html',
    ],
  ]) {
    assert.equal(eligible(...files), false)
    assert.equal(eligible(...files, 'examples/demo/index.html'), true)
  }
  assert.equal(
    eligible('pubspec.yaml', 'web/index.html', 'web/main.dart.js'),
    true,
  )
  assert.equal(eligible('frontend/app/page.tsx'), true)
  assert.equal(eligible('public/index.php'), true)
  const oversized = Error(
    'curl: (63) Exceeded the maximum allowed file size (40000000)',
  )
  assert.equal(policy('setup', 0, oversized, 0).retry, false)
  assert.equal(policy('capture', 0, Error('curl: (28) timeout'), 0).retry, true)
})

test('only the exact legacy webpack option is accepted in NODE_OPTIONS', async () => {
  const { validatePlan } = await import('./setup.mjs')
  const option = '--openssl-legacy-provider'
  const check = (value) => validatePlan({ env: { NODE_OPTIONS: value } }, {})
  assert.equal(check(option).plan.env.NODE_OPTIONS, option)
  for (const value of [option + ' --inspect', '--require=file', 42, null])
    assert.throws(() => check(value), /env key NODE_OPTIONS/)
  for (const key of ['PATH', 'LD_PRELOAD', 'HOME', 'NPM_CONFIG_PREFIX'])
    assert.throws(() => validatePlan({ env: { [key]: option } }, {}), /env key/)
})

test('server failures preserve the exit status and final diagnostic after noisy builds', async () => {
  const { default: services } = await import('./runner/services.cjs')
  const program = `
    console.error('postcss.plugin was deprecated\\n'.repeat(200))
    console.error('An unhandled exception occurred: Invalid options object.')
    console.error("Unknown property 'transportMode'")
    process.exitCode = 127
  `
  await assert.rejects(
    services({ command: ['node', '-e', program], port: 0 }, process.env.ATLAS_DATA),
    (error) => {
      const message = cliError('', error.message, error).message
      assert.match(message, /exited with code 127/)
      assert.match(message, /Invalid options object/)
      assert.match(message, /transportMode/)
      assert.doesNotMatch(message, /deprecated/)
      return true
    },
  )
})

test('lock hints follow hoisted and nested plugin dependencies without looping', async () => {
  const { default: lockedVersions } = await import('./runner/locks.cjs')
  const { writeFileSync } = await import('node:fs')
  const root = process.env.ATLAS_DATA
  const file = root + '/package-lock.json'
  const packages = {
    'node_modules/framework': {
      version: '3.2.0',
      dependencies: { plugin: '^1', middleware: '4.1.0' },
    },
    'node_modules/plugin': {
      version: '1.0.25',
      dependencies: { view: '^1.0.21', middleware: '^3', framework: '^3' },
    },
    'node_modules/view': { version: '1.0.21' },
    'node_modules/middleware': { version: '4.1.0' },
    'node_modules/plugin/node_modules/middleware': { version: '3.7.3' },
  }
  writeFileSync(file, json({ lockfileVersion: 3, packages }))
  const hints = lockedVersions([file], {
    [root]: { dependencies: { framework: '^3' } },
  })
  const pins = hints[root].framework.children
  assert.equal(pins.view, '1.0.21')
  assert.equal(pins.middleware, '3.7.3')
})

test('setup honors explicit choices and keeps lock URLs out of installer input', async () => {
  const { validatePlan } = await import('./setup.mjs')
  const { dependencies, overrides } = validatePlan(
    {
      install: true,
      extra: { renderer: '3.0.0' },
      omit: ['unused'],
    },
    {
      '.': {
        dependencies: {
          kit: 'next',
          renderer: '^2.0.0',
          unused: '*',
          widget: 'workspace:*',
          lib: '*',
        },
      },
      widget: {
        name: 'widget',
        devDependencies: { styles: '^1.2.0', unused: '*' },
      },
    },
    {
      '.': {
        kit: {
          version: '1.0.0-next.195',
          children: {
            compiler: '1.0.0-next.30',
            bad: 'file:invalid',
            renderer: '2.0.0',
            unused: '1.0.0',
          },
        },
        renderer: { version: '2.1.0' },
        lib: { version: 'https://example.org/' },
      },
    },
  )
  assert.deepEqual(
    { ...dependencies },
    { kit: '1.0.0-next.195', renderer: '3.0.0', styles: '^1.2.0', lib: '*' },
  )
  assert.deepEqual(
    { ...overrides['kit@1.0.0-next.195'] },
    { compiler: '1.0.0-next.30' },
  )
})

test('offline asset collection follows approved redirects and collects TrueType fonts', async () => {
  const { collectAssets } = await import('./assets.mjs')
  const sheet = 'https://unpkg.com/example@latest/style.css'
  const pinned = 'https://unpkg.com/example@2/style.css'
  const font = 'https://fonts.gstatic.com/demo.ttf'
  const rejected = 'https://unpkg.com/rejected.js'
  const inputs = []
  const assets = await collectAssets(
    {},
    '"' + sheet + '" "' + rejected + '"',
    async (_, args) => {
      const url = args.at(-1)
      inputs.push(url)
      return Buffer.from(
        {
          [sheet]: 'redirect\n' + pinned,
          [pinned]: 'src: url(' + font + ')\n',
          [font]: 'bytes\n',
          [rejected]: 'redirect\nhttps://example.org/script.js',
        }[url],
      )
    },
  )
  assert.deepEqual(inputs, [sheet, pinned, rejected, font])
  assert.equal(Buffer.from(assets[font], 'base64').toString(), 'bytes')
  assert.ok(assets[sheet])
  assert.equal(assets[rejected], undefined)
})

test('ratings retain repeated child proposals and code a placeholder on its field', async () => {
  const { rate } = await import('./rate.mjs')
  const target = run(
    "insert into screens(repo,nodes) values('nested-options','[]')",
  ).lastInsertRowid
  const avatar = ['Identity avatar', 'Recognize an identity by its initials or logo']
  const detections = [
    { id: 'choice-control', p: [0, 0, 400, 80] },
    { id: '?', p: [24, 24, 56, 56], gap: avatar },
    { id: '?', p: [224, 24, 256, 56], gap: avatar },
    { id: 'text-field', p: [0, 100, 400, 150] },
  ]
  await rate({ target }, { rater: 1 }, async (prompt) => {
    assert.match(prompt, /Never give the placeholder its own region or proposal/)
    if (prompt.startsWith('Catalogue')) {
      assert.match(prompt, /radio button, the identity avatar/)
      assert.match(prompt, /stacked label and description/)
      return { answer: detections, usage: {} }
    }
    const field = book().find((e) => e.id === 'text-field')
    const supporting = field.dims.find((d) => d.key === 'supporting')
    const index = supporting.values.indexOf('Placeholder')
    return { answer: { R3: { supporting: [index] } }, usage: {} }
  })
  const row = one('select labels from ratings where screen=?', target)
  const labels = JSON.parse(row.labels)
  assert.equal(labels.length, 4)
  assert.deepEqual(labels[3].attrs.supporting, ['Placeholder'])
  const groups = grouped(target)
  assert.equal(groups.length, 1)
  assert.equal(groups[0].name, avatar[0])
  assert.equal(groups[0].related.length, 1)
})
