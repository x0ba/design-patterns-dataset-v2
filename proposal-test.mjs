import test from 'node:test'
import { localSession } from './local-session.mjs'
import assert from 'node:assert/strict'
import {
  mkdirSync,
  mkdtempSync,
  readFileSync,
  writeFileSync,
  rmSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { setTimeout as wait } from 'node:timers/promises'

process.env.ATLAS_DATA = mkdtempSync(tmpdir() + '/proposal-test-')
const { db, dir, one, all, run, book, json, get, retainedLabels, updateBook } =
  await import('./db.mjs')
const { grouped, review } = await import('./proposals.mjs')
const { processProposal } = await import('./proposal-worker.mjs')
test.after(() => {
  db.close()
  rmSync(dir, { recursive: true })
})

function add(screen, name, x = 10, rater = 1, consensus = true) {
  const label = {
    id: '?',
    p: [
      [x, 0],
      [x + 100, 0],
      [x + 100, 50],
      [x, 50],
    ],
    attrs: {},
    gap: [name, 'Return to the home page'],
  }
  const image = String(screen).padStart(64, '0')
  run("insert or ignore into repos(name) values('sample')")
  run(
    "insert or ignore into screens(id,repo,image,report,version) values(?,'sample',?,?,?)",
    screen,
    image,
    json({ consensus: consensus ? [label] : [], units: [] }),
    get('version'),
  )
  writeFileSync(dir + '/screens/' + image + '.jpg', 'image-' + screen)
  if (rater)
    run(
      'insert or ignore into ratings values(?,?,?,?,?)',
      screen,
      rater,
      json([label]),
      json([label]),
      '[]',
    )
  return Number(
    run(
      'insert into proposals(screen,rater,region,name,reason) values(?,?,?,?,?)',
      screen,
      rater,
      json(label.p),
      ...label.gap,
    ).lastInsertRowid,
  )
}
const dim = { key: 'appearance', name: 'Appearance', sel: 'one' }
const attrs = (value) => ({ appearance: [value] })
const active = (screen) =>
  JSON.parse(retainedLabels().find((s) => s.id === screen).labels)

test('cross-screen groups, acceptance sweep, independent values, later matches and human overrides', async () => {
  const a = add(1, 'Home logo link'),
    b = add(1, 'Logo home link', 12, 2)
  const c = add(2, 'Brand link to homepage', 80, 0)
  run('insert into edits(screen,labels) values(2,?)', json(active(2)))
  const d = add(3, 'Return via wordmark', 100, 1, false)
  const other = add(4, 'Logo upload')
  const initial = get('version')
  const original = one('select report from screens where id=1').report
  const match = async (prompt) => {
    assert.match(prompt, /Incoming reports/)
    return { answer: { [a]: a, [b]: a, [c]: a, [d]: d, [other]: other } }
  }
  assert.equal(grouped(null, true).length, 0)
  await processProposal({}, match)
  const groups = grouped()
  assert.equal(groups.length, 3)
  assert.deepEqual(
    groups.find((g) => g.id === a).related.map((r) => r.id),
    [b, c],
  )
  const request = {
    id: c,
    state: 'accepted',
    name: 'Home logo link',
    level: 'Auto',
    def: 'A logo linking to home.',
  }
  const j = review(request)
  assert.throws(() => review(request), /processed/)
  const payload = JSON.parse(
    one('select payload from jobs where id=?', j.job).payload,
  )
  const runAcceptance = (vision) =>
    processProposal(payload, async (prompt, s, f, shots) => {
      if (!shots.length) {
        assert.match(prompt, /Return via wordmark/)
        return { answer: [d] }
      }
      assert.deepEqual(
        shots.map((s) => Buffer.from(s.data, 'base64').toString()),
        ['image-1', 'image-2', 'image-3'],
      )
      assert.match(shots[0].caption, /Logo home link/)
      return {
        answer: {
          level: 'component',
          dimensions: [{ ...dim, values: ['Never observed'] }],
          regions: vision,
        },
      }
    })
  await assert.rejects(runAcceptance({ [a]: attrs('Symbol') }), /every report/)
  await assert.rejects(
    runAcceptance({
      [a]: { appearance: ['A', 'B'] },
      [b]: {},
      [c]: {},
      [d]: {},
    }),
    /Invalid values/,
  )
  assert.equal(get('version'), initial)
  assert.equal(
    one('select count(*) n from proposal_links where attrs is not null').n,
    0,
  )
  await runAcceptance({
    [a]: attrs('Symbol'),
    [b]: attrs('Symbol'),
    [c]: attrs('Wordmark'),
    [d]: {},
  })
  const entry = book().at(-1)
  assert.equal(entry.level, 'component')
  assert.deepEqual(entry.dims, [{ ...dim, values: ['Symbol', 'Wordmark'] }])
  assert.equal(book(initial).length + 1, book().length)
  assert.equal(active(1).length, 1)
  assert.deepEqual(active(1)[0].attrs, attrs('Symbol'))
  assert.deepEqual(active(2)[0].attrs, attrs('Wordmark'))
  assert.equal(active(2)[0].gap, undefined)
  assert.deepEqual(active(3)[0].attrs, {})
  assert.equal(active(4)[0].id, '?')
  assert.equal(one('select report from screens where id=1').report, original)
  assert.equal(
    JSON.parse(one('select labels from ratings where screen=1').labels)[0].id,
    '?',
  )
  assert.equal(grouped().find((g) => g.state === 'accepted').related.length, 3)
  run("insert into edits(screen,labels) values(1,'[]')")
  assert.deepEqual(active(1), [])
  const later = add(5, 'Clickable home brand')
  await processProposal({}, async () => ({ answer: { [later]: a } }))
  const reuse = one("select payload from jobs where target='Code new examples'")
  const acceptedVersion = get('version')
  await processProposal(JSON.parse(reuse.payload), async () => ({
    answer: { dimensions: [], regions: { [later]: attrs('Combined') } },
  }))
  assert.notEqual(get('version'), acceptedVersion)
  assert.equal(book().length, book(initial).length + 1)
  assert.equal(active(5)[0].id, entry.id)
  assert.deepEqual(book().at(-1).dims[0].values, [
    'Symbol',
    'Wordmark',
    'Combined',
  ])
  assert.deepEqual(entry.dims[0].values, ['Symbol', 'Wordmark'])
  review({ id: other, state: 'dismissed' })
  assert.equal(
    grouped().some((g) => g.state === 'open'),
    false,
  )
})

test('coding known values rechecks the group and leaves the accepted book untouched', async (t) => {
  // processProposal commits its own transactions, so clean up after the test.
  t.after(() => {
    db.exec(`delete from proposal_links where report in
      (select id from proposals where screen in (10,11,12));
      delete from proposals where screen in (10,11,12);
      delete from ratings where screen in (10,11,12);
      delete from screens where id in (10,11,12);
      delete from excluded where repo='hidden-pin';`)
    updateBook()
  })
  const id = add(10, 'Pin item')
  await processProposal(
    { id, level: 'component', name: 'Pin item', def: 'Keep an item on top' },
    async (prompt, s, f, shots) => ({
      answer: shots.length
        ? { dimensions: [dim], regions: { [id]: attrs('Icon') } }
        : [],
    }),
  )
  const version = get('version')
  const first = add(11, 'Pin left')
  const second = add(11, 'Pin right', 200)
  const hidden = add(12, 'Hidden pin')
  run("update screens set repo='hidden-pin' where id=12")
  run("insert into excluded(repo) values('hidden-pin')")
  for (const report of [first, second, hidden])
    run('insert into proposal_links(report,root) values(?,?)', report, id)
  const code = (during) =>
    processProposal({ id, existing: true }, async (prompt, s, f, shots) => {
      assert.equal(shots.length, 1)
      assert.match(shots[0].caption, /Pin left.*Pin right/)
      during?.()
      return {
        answer: {
          dimensions: [],
          regions: { [first]: attrs('Icon'), [second]: attrs('Icon') },
        },
      }
    })
  await assert.rejects(
    code(() =>
      run('update proposal_links set root=report where report=?', second),
    ),
    /membership changed/,
  )
  assert.equal(
    one('select attrs from proposal_links where report=?', first).attrs,
    null,
  )
  run('update proposal_links set root=? where report=?', id, second)
  await assert.rejects(
    code(() => run("update proposals set entry=entry || ' ' where id=?", id)),
    /Accepted entry changed/,
  )
  run('update proposals set entry=trim(entry) where id=?', id)
  db.exec(`create temp trigger no_rebuild before insert on books
    begin select raise(abort, 'Unexpected codebook rebuild'); end`)
  try {
    await code()
  } finally {
    db.exec('drop trigger no_rebuild')
  }
  assert.equal(get('version'), version)
  assert.deepEqual(
    active(11).map((l) => l.attrs),
    [attrs('Icon'), attrs('Icon')],
  )
  assert.equal(
    one('select state from proposals where id=?', hidden).state,
    'open',
  )
})

test('late dimensions trigger a second look at earlier screens and failed batches publish nothing', async () => {
  const ids = Array.from({ length: 9 }, (_, i) =>
    add(20 + i, 'Bookmark button'),
  )
  const [id] = ids
  await processProposal({}, async () => ({
    answer: Object.fromEntries(ids.map((i) => [i, id])),
  }))
  const payload = {
    id,
    level: 'component',
    name: 'Bookmark',
    def: 'Save a page',
  }
  const placement = { key: 'placement', name: 'Placement', sel: 'many' }
  let calls = 0
  const request = async (prompt, s, f, shots) => {
    if (!shots.length) return { answer: [] }
    calls++
    if (calls === 1)
      return {
        answer: {
          dimensions: [dim],
          regions: Object.fromEntries(
            ids.slice(0, 8).map((i) => [i, attrs('Icon')]),
          ),
        },
      }
    if (calls === 2)
      return {
        answer: {
          dimensions: [placement],
          regions: { [ids[8]]: { placement: ['Sidebar'] } },
        },
      }
    assert.match(prompt, /Use only the listed/)
    assert.equal(shots.length, 8)
    return {
      answer: {
        dimensions: [],
        regions: Object.fromEntries(
          ids
            .slice(0, 8)
            .map((i) => [
              i,
              { ...attrs('Icon'), placement: ['Header', 'Toolbar'] },
            ]),
        ),
      },
    }
  }
  const version = get('version')
  await assert.rejects(
    processProposal(payload, async (...args) => {
      if (calls === 1) throw Error('interrupted')
      return request(...args)
    }),
    /interrupted/,
  )
  assert.equal(get('version'), version)
  assert.equal(active(20)[0].id, '?')
  calls = 0
  await processProposal(payload, request)
  assert.equal(calls, 3)
  assert.deepEqual(active(20)[0].attrs.placement, ['Header', 'Toolbar'])
  assert.deepEqual(active(28)[0].attrs.placement, ['Sidebar'])
})

test('matching rechecks both reports and roots after the model responds', async (t) => {
  const lastJob = one('select max(id) id from jobs').id ?? 0
  t.after(() => {
    run('delete from jobs where id>?', lastJob)
    db.exec(`delete from proposal_links where report in
      (select id from proposals where screen between 31 and 35);
      delete from proposals where screen between 31 and 35;
      delete from ratings where screen between 31 and 35;
      delete from screens where id between 31 and 35;
      delete from excluded where repo='hidden-root';`)
  })
  const root = add(31, 'Pin')
  const hidden = add(32, 'Star')
  run("update screens set repo='hidden-root' where id=32")
  for (const id of [root, hidden])
    run('insert into proposal_links(report,root) values(?,?)', id, id)
  const pin = add(33, 'Pin item')
  const star = add(34, 'Star item')
  const dismissed = add(35, 'Pin post')
  await processProposal({}, async () => {
    run("update proposals set state='accepted' where id=?", root)
    run("insert into excluded(repo) values('hidden-root')")
    run("update proposals set state='dismissed' where id=?", dismissed)
    return { answer: { [pin]: root, [star]: hidden, [dismissed]: root } }
  })
  const link = (id) => one('select root from proposal_links where report=?', id)
  assert.equal(link(pin).root, root)
  assert.equal(link(star), undefined)
  assert.equal(link(dismissed), undefined)
  const reuse = one(
    "select payload from jobs where id>? and target='Code new examples'",
    lastJob,
  )
  assert.deepEqual(JSON.parse(reuse.payload), { id: root, existing: true })
})

async function startServer(t, respond) {
  mkdirSync(dir + '/bin', { recursive: true })
  writeFileSync(
    dir + '/bin/claude',
    `#!/usr/bin/env node
if(process.argv[2]==='auth'){console.log('{"loggedIn":true}');process.exit(0)}
const data=JSON.parse(require('fs').readFileSync(0,'utf8')).message.content
let result
${respond}
console.log(JSON.stringify({type:'result',modelUsage:{'claude-opus-5-5':{}},result:JSON.stringify(result)}))
`,
    { mode: 0o755 },
  )
  const child = spawn(process.execPath, ['server.mjs'], {
    env: {
      ...process.env,
      PORT: '0',
      UI_ONLY: '',
      PATH: dir + '/bin:' + process.env.PATH,
    },
    stdio: ['ignore', 'pipe', 'inherit'],
  })
  t.after(async () => {
    if (child.exitCode === null) {
      const exited = once(child, 'exit')
      child.kill()
      await exited
    }
  })
  return (await once(child.stdout, 'data'))[0].toString().trim()
}

test('server imports outstanding reports, runs acceptance, exports codings and rejects stale saves', async (t) => {
  run('delete from jobs')
  const a = add(101, 'Copy button'),
    b = add(102, 'Copy to clipboard')
  const origin = await startServer(t, `
if(data[0].text.includes('Incoming reports')) result={${a}:${a},${b}:${a}}
else if(data[0].text.includes('Find every equivalent')) result=[]
else if(data.length===5 && data[2].source.media_type==='image/jpeg') result={dimensions:[${json(dim)}],regions:{${a}:{appearance:['Icon']},${b}:{appearance:['Text']}}}
else throw Error('unexpected request')
  `)
  const cookie = await localSession(origin)
  const api = async (path, data) =>
    (
      await fetch(
        origin + '/' + path,
        data
          ? {
              method: 'POST',
              headers: { cookie, origin, 'content-type': 'application/json' },
              body: json(data),
            }
          : { headers: { cookie } },
      )
    ).json()
  for (let i = 0; i < 60 && (await api('state')).matching; i++) await wait(80)
  const groups = await api('proposals')
  assert.equal((await api('state')).open, 1)
  assert.equal(groups.find((g) => g.id === a).related[0].id, b)
  const { job } = await api('review', {
    state: 'accepted',
    id: a,
    name: 'Copy text',
    level: 'component',
    def: 'Copy the current value',
  })
  assert.ok(job)
  for (
    let i = 0;
    i < 60 && one('select stage from jobs where id=?', job).stage !== 'done';
    i++
  )
    await wait(80)
  const screen = await api('screen?id=102')
  assert.equal((await api('state')).graphs, true)
  assert.ok(Array.isArray(await api('patterns')))
  const graph = await api('graph?id=102')
  assert.equal(graph.nodes[0].entry, 'addition-' + a)
  assert.equal(graph.nodes[0].name, 'Copy text')
  assert.deepEqual(graph.nodes[0].p, screen.labels[0].p)
  assert.deepEqual(screen.labels[0].attrs, attrs('Text'))
  assert.equal(screen.ratings[0].labels[0].id, '?')
  assert.equal(screen.proposals[0].coding.id, 'addition-' + a)
  assert.deepEqual(screen.proposals[0].coding.labelModels, [
    { provider: 'claude', model: 'claude-opus-5-5', effort: 'medium' },
  ])
  assert.equal(
    (await api('labels')).find((r) => r.screen === 101).labels[0].id,
    'addition-' + a,
  )
  const examples = async () =>
    (await api('labels?evidence=1&compact=1')).find((r) => r.screen === 102)
  assert.equal((await examples()).labels[0].id, 'addition-' + a)
  const exported = (await (await fetch(origin + '/export', { headers: { cookie } })).text())
    .trim()
    .split('\n')
    .map(JSON.parse)
  assert.deepEqual(exported.find((s) => s.id === 102).labels, screen.labels)
  const edit = { id: 102, revision: 0, labels: [] }
  assert.match((await api('edit', edit)).error, /Proposal labels changed/)
  assert.deepEqual(
    await api('edit', { ...edit, codingRevision: screen.codingRevision }),
    {},
  )
  assert.deepEqual((await api('screen?id=102')).labels, [])
  assert.deepEqual(await api('graph?id=102'), { screen: 102, nodes: [], edges: [] })
  assert.deepEqual((await examples()).labels, [])
})

test('five proposal acceptances run together and the sixth waits for a slot', async (t) => {
  run('delete from jobs')
  const ids = Array.from({ length: 6 }, (_, i) => {
    const name = 'Parallel example ' + i
    const id = add(200 + i, name)
    run('insert into proposal_links(report,root) values(?,?)', id, id)
    review({ id, state: 'accepted', name, def: 'Example', level: 'component' })
    return id
  })
  const started = dir + '/started'
  writeFileSync(started, '')
  await startServer(
    t,
    `
if(data[0].text.includes('Find every equivalent')){
  const fs = require('fs')
  fs.appendFileSync(${json(started)}, 'x')
  for(let i=0;i<200 && !fs.existsSync('release');i++)
    Atomics.wait(new Int32Array(new SharedArrayBuffer(4)),0,0,50)
  result=[]
} else {
  const id=JSON.parse(data[1].text.split('evidence]: ')[1])[0][0]
  result={dimensions:[${json(dim)}],regions:{[id]:{appearance:['Icon']}}}
}
  `,
  )
  const count = (stage) =>
    one("select count(*) n from jobs where kind='proposal' and stage=?", stage)
      .n
  try {
    for (let i = 0; i < 100 && readFileSync(started).length < 5; i++)
      await wait(50)
    assert.equal(readFileSync(started).length, 5)
    assert.equal(count('running'), 5)
    assert.equal(count('queued'), 1)
  } finally {
    writeFileSync(dir + '/claude/release', '')
  }
  for (let i = 0; i < 100 && count('done') < 6; i++) await wait(50)
  assert.equal(count('done'), 6)
  assert.equal(readFileSync(started).length, 6)
  const entries = book()
  for (const id of ids)
    assert.ok(entries.some((e) => e.id === 'addition-' + id))
})

test('matching never invents a report or uses excluded examples, including during an acceptance', async () => {
  const first = add(401, 'Save selection')
  const second = add(402, 'Save current item')
  run("insert into repos(name) values('excluded-sample')")
  run("update screens set repo='excluded-sample' where id=402")
  run("insert into excluded(repo) values('excluded-sample')")
  await assert.rejects(
    processProposal({}, async (prompt) => {
      assert.doesNotMatch(prompt, /Save current item/)
      return { answer: { [first]: second } }
    }),
    /Invalid match/,
  )
  assert.equal(
    one('select * from proposal_links where report=?', first),
    undefined,
  )
  run("delete from excluded where repo='excluded-sample'")
  await processProposal({}, async () => ({
    answer: { [first]: first, [second]: first },
  }))
  const v = get('version')
  await assert.rejects(
    processProposal(
      {
        id: first,
        level: 'component',
        name: 'Save selection',
        def: 'Save an item',
      },
      async (prompt, s, f, shots) => {
        if (!shots.length) return { answer: [] }
        run("insert into excluded(repo) values('excluded-sample')")
        return {
          answer: {
            dimensions: [dim],
            regions: { [first]: attrs('Star'), [second]: attrs('Star') },
          },
        }
      },
    ),
    /membership changed/,
  )
  assert.equal(get('version'), v)
  assert.equal(active(401)[0].id, '?')
  assert.equal(grouped().find((g) => g.id === first).related.length, 0)
})

function link(report, root) {
  run('insert into proposal_links(report,root) values(?,?)', report, root)
}

test('review requires a visible, ready member even when its siblings are ready', (t) => {
  db.exec('begin')
  t.after(() => db.exec('rollback'))
  const root = add(501, 'Unmatched root')
  const child = add(502, 'Visible child')
  const hidden = add(503, 'Excluded child')
  run("update screens set repo='hidden' where id=503")
  run("insert into excluded(repo) values('hidden')")
  link(child, root)
  link(hidden, root)

  const dismiss = (id) => review({ id, state: 'dismissed' })
  for (const id of [root, hidden, String(child), null, undefined, {}, [child]])
    assert.throws(() => dismiss(id), /already reviewed or being processed/)
  run("update proposals set state='accepted' where id=?", root)
  assert.throws(() => dismiss(child), /already reviewed/)
  run("update screens set repo='hidden' where id=501")
  assert.throws(() => dismiss(child), /already reviewed/)
  run('delete from proposals where id=?', root)
  assert.throws(() => dismiss(root), /already reviewed/)
  dismiss(child)
  assert.equal(
    one('select root from proposal_links where report=?', child).root,
    child,
  )
  assert.equal(
    one('select state from proposals where id=?', hidden).state,
    'open',
  )
})

test('review follows one link even when the root belongs to another group', (t) => {
  db.exec('begin')
  t.after(() => db.exec('rollback'))
  const first = add(504, 'First visible member')
  const root = add(505, 'Linked elsewhere')
  const second = add(506, 'Second visible member')
  const other = add(507, 'Other group')
  link(root, other)
  link(other, other)
  link(first, root)
  link(second, root)

  review({ id: second, state: 'dismissed' })
  assert.equal(
    one('select root from proposal_links where report=?', second).root,
    first,
  )
  for (const id of [root, other])
    assert.equal(
      one('select state from proposals where id=?', id).state,
      'open',
    )
})

test('review checks the latest task per member, root first, and supersedes only the selected failure', (t) => {
  db.exec('begin')
  t.after(() => db.exec('rollback'))
  const child = add(508, 'Earlier member')
  const root = add(509, 'Later root')
  link(child, root)
  link(root, root)
  const task = (id, stage) =>
    run(
      "insert into jobs(kind,stage,payload) values('proposal',?,?)",
      stage,
      json({ id }),
    ).lastInsertRowid
  const dismiss = () => review({ id: child, state: 'dismissed' })
  const queued = task(child, 'queued')
  assert.throws(dismiss, /being processed/)
  task(root, 'running')
  const failed = task(root, 'failed')
  task(root, 'done')
  dismiss()
  const result = one('select stage,error from jobs where id=?', failed)
  assert.equal(result.stage, 'done')
  assert.equal(result.error, 'Superseded')
  assert.equal(one('select stage from jobs where id=?', queued).stage, 'queued')
  assert.equal(
    one('select root from proposal_links where report=?', child).root,
    root,
  )
})

test('acceptance picks up settled reports added during a group merge', async () => {
  const { save } = await import('./settle.mjs')
  const id = add(601, 'Brand mark link')
  const other = add(602, 'Wordmark link')
  link(id, id)
  link(other, other)
  const { job } = review({
    id,
    state: 'accepted',
    name: 'Brand mark link',
    def: 'Return home via the brand mark.',
    level: 'component',
  })
  run("update jobs set stage='running' where id=?", job)
  const payload = JSON.parse(
    one('select payload from jobs where id=?', job).payload,
  )
  const screen = one('select * from screens where id=602')
  const [original] = JSON.parse(screen.report).consensus
  await processProposal(payload, async (prompt, s, f, shots) => {
    if (!shots.length) return { answer: [other] }
    // The worker has already selected its examples. Settling still sees
    // the equivalent group as open until this acceptance commits.
    const labels = [200, 400].map((offset) => ({
      ...original,
      root: other,
      p: original.p.map(([x, y]) => [x + offset, y]),
    }))
    save(screen, { labels, usage: [], history: [] })
    return {
      answer: {
        dimensions: [dim],
        regions: { [id]: attrs('Symbol'), [other]: attrs('Wordmark') },
      },
    }
  })
  const jobs = all(
    "select payload from jobs where id>? and target='Code new examples'",
    job,
  ).map((j) => JSON.parse(j.payload))
  assert.deepEqual(jobs, [{ id, existing: true }])
  const late = all('select id from proposals where screen=602 and rater=-1')
  assert.equal(late.length, 2)
  await processProposal(jobs[0], async () => ({
    answer: {
      dimensions: [],
      regions: Object.fromEntries(late.map((r) => [r.id, attrs('Wordmark')])),
    },
  }))
  assert.deepEqual(
    active(602)
      .filter((l) => l.p[0][0] >= 200)
      .map((l) => [l.id, l.attrs]),
    late.map(() => ['addition-' + id, attrs('Wordmark')]),
  )
})
