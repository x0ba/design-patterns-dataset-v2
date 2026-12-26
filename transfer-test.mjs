import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { tmpdir } from 'node:os'
import { DatabaseSync } from 'node:sqlite'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { Readable } from 'node:stream'
import { setImmediate } from 'node:timers/promises'
import sharp from 'sharp'
import { localSession } from './local-session.mjs'

test('a collaborator labels an assignment on an independent dashboard and sends results back', async (t) => {
  const root = fs.mkdtempSync(tmpdir() + '/atlas-transfer-')
  const previous = process.env.ATLAS_DATA
  t.after(() => {
    if (previous === undefined) delete process.env.ATLAS_DATA
    else process.env.ATLAS_DATA = previous
    fs.rmSync(root, { recursive: true, force: true })
  })
  async function dashboard(name) {
    const dir = root + '/' + name
    process.env.ATLAS_DATA = dir
    const child = spawn(process.execPath, ['server.mjs'], {
      env: { ...process.env, PORT: '0', UI_ONLY: '1' },
      stdio: ['ignore', 'pipe', 'inherit'],
    })
    const origin = String((await once(child.stdout, 'data'))[0]).trim()
    const cookie = await localSession(origin)
    const db = new DatabaseSync(dir + '/atlas.sqlite')
    t.after(() => {
      db.close()
      child.kill()
    })
    return {
      dir,
      one: (sql, ...args) => db.prepare(sql).get(...args),
      run: (sql, ...args) => db.prepare(sql).run(...args),
      read: async (path) => fetch(origin + path, { headers: { cookie } }),
      upload: async (kind, body) =>
        fetch(origin + '/batch-import?kind=' + kind, {
          method: 'POST',
          headers: { cookie, origin, 'Content-Type': 'application/x-ndjson' },
          body,
        }),
    }
  }
  const owner = await dashboard('owner')
  const helper = await dashboard('helper')
  const { hash, json, book, all, one, db } = await import('./db.mjs')
  const { rate } = await import('./rate.mjs')
  t.after(() => db.close())
  const fresh = await (await helper.read('/state')).json()
  assert.ok(fresh.curatedSources.length >= 113)
  assert.equal(
    fresh.curatedSources.reduce((n, s) => n + s.available, 0),
    0,
  )
  const entries = [
    ...book(),
    {
      id: 'extra-widget',
      name: 'Extra widget',
      def: 'One extra widget 🧩',
      level: 'component',
      dims: [],
    },
  ]
  const version = hash(json(entries))
  owner.run('insert into books values(?,?)', version, json(entries))
  owner.run("update settings set value=? where key='version'", version)
  const repo = 'web/linear-docs/7'
  owner.run(
    "insert into repos values(?,7,'documentation',null,null,'ready',2)",
    repo,
  )
  for (const id of [11, 12]) {
    const bytes = await sharp({
      create: {
        width: 1280,
        height: 800,
        channels: 3,
        background: id === 11 ? 'red' : 'blue',
      },
    })
      .jpeg()
      .toBuffer()
    const image = hash(bytes)
    fs.writeFileSync(owner.dir + '/screens/' + image + '.jpg', bytes)
    const asset = 'https://webassets.linear.app/' + id + '.png'
    const source = {
      id: 'linear-docs',
      kind: 'documentation',
      url: 'https://linear.app/docs/issues',
      asset,
      originalUrl: asset,
      originalHash: image,
      type: 'image/png',
      bounds: [0, 0, 1280, 800],
      width: 1280,
      height: 800,
      capturedAt: 123,
    }
    owner.run(
      "insert into screens(id,repo,title,image,nodes) values(?,?,?,?,'[]')",
      id,
      repo,
      'Saved ' + id,
      image,
    )
    owner.run('insert into screen_sources values(?,?)', id, json(source))
    owner.run(
      "insert into jobs(id,batch,kind,stage,target,payload) values(?,7,'quality','done',?,?)",
      id,
      String(id),
      json({ review: 'visual-selection', automaticRatings: false }),
    )
    owner.run(
      "insert into quality(screen,job,state) values(?,?,'approved')",
      id,
      id,
    )
  }
  const download = await owner.read(
    '/batch-export?source=linear-docs&limit=all',
  )
  assert.equal(download.status, 200)
  const assignment = await download.text()
  const { importBatch } = await import('./transfer.mjs')
  const upload = (chunks) =>
    importBatch(
      Readable.from(chunks, { objectMode: false, highWaterMark: 1 }),
      'assignment',
    )
  await t.test('failed streams discard staged screens and jobs', async () => {
    await assert.rejects(upload([]), /Incomplete batch file/)
    await assert.rejects(upload([assignment, '\n']), /Invalid JSON/)
    await assert.rejects(upload([assignment, '{', 'x}\n']), /Invalid JSON/)
    await assert.rejects(
      upload([assignment, '{', '}']),
      /Incomplete batch file/,
    )
    async function* dropped() {
      yield assignment
      yield '{'
      throw Error('upload dropped')
    }
    await assert.rejects(upload(dropped()), /upload dropped/)
    assert.equal(one('select count(*) n from jobs').n, 0)
    assert.equal(one('select count(*) n from screens').n, 0)
    assert.deepEqual(fs.readdirSync(helper.dir + '/screens'), [])
    assert.ok(
      !fs.readdirSync(helper.dir).some((f) => f.startsWith('.transfer-')),
    )
  })
  await t.test('fragmented records enforce the line limit', async () => {
    const spaces = ' '.repeat(8 * 1024 * 1024 - 1)
    await assert.rejects(upload([spaces, '0', '\n']), /Invalid batch header/)
    await assert.rejects(upload([spaces, '00']), /Batch record too large/)
    await assert.rejects(upload([spaces, '00\n']), /Batch record too large/)
  })
  assert.equal(owner.one("select count(*) n from jobs where kind='rate'").n, 0)
  assert.equal((await helper.upload('results', assignment)).status, 400)
  const broken = assignment.trim().split('\n').map(JSON.parse)
  broken.at(-1).image = '0'.repeat(64)
  assert.equal(
    (await helper.upload('assignment', broken.map(json).join('\n') + '\n'))
      .status,
    400,
  )
  assert.equal(
    (await helper.upload('assignment', assignment.slice(0, -30))).status,
    400,
  )
  assert.equal(one('select count(*) n from screens').n, 0)
  assert.deepEqual(fs.readdirSync(helper.dir + '/screens'), [])
  const received = await (await helper.upload('assignment', assignment)).json()
  assert.equal(received.added, 2, json(received))
  await t.test('a slow stream can split UTF-8 inside a codebook', async () => {
    const bytes = Buffer.from(assignment)
    const end = bytes.indexOf('🧩') + Buffer.byteLength('🧩')
    assert.ok(end > 2048)
    async function* fragments() {
      let i = 0
      for (; i + 4096 < end - 2048; i += 4096) yield bytes.subarray(i, i + 4096)
      await setImmediate()
      let drained = false
      setImmediate().then(() => {
        drained = true
      })
      for (; i < end; i++) yield bytes.subarray(i, i + 1)
      assert.ok(
        drained,
        'stream callbacks should run during a fragmented record',
      )
      yield bytes.subarray(i)
    }
    assert.equal((await upload(fragments())).skipped, 2)
  })
  assert.equal(
    (await (await helper.upload('assignment', assignment)).json()).skipped,
    2,
  )
  const jobs = all("select * from jobs where kind='rate'")
  assert.equal(jobs.length, 6)
  assert.equal(book().length, entries.length - 1)
  assert.equal(
    (await helper.read('/batch-export?batch=' + received.batch)).status,
    400,
  )
  for (const j of jobs) {
    await rate(j, JSON.parse(j.payload), async (prompt) => {
      assert.match(prompt, /extra-widget/)
      return {
        answer: [
          { id: 'extra-widget', p: [10, 10, 100, 100] },
          {
            id: '?',
            p: [120, 100, 200, 200],
            gap: ['Other widget', 'Another control'],
          },
        ],
        usage: {
          model: 'test-model',
          provider: 'codex',
          effort: 'medium',
          inputTokens: 321,
        },
      }
    })
  }
  // A close review of one screen travels with its votes.
  const { save } = await import('./settle.mjs')
  const reviewed = one('select * from screens order by id limit 1')
  save(reviewed, {
    labels: [
      {
        id: 'extra-widget',
        p: [
          [10, 10],
          [90, 10],
          [90, 90],
          [10, 90],
        ],
        attrs: {},
      },
      {
        id: '?',
        gap: ['Other widget', 'Another control'],
        p: [
          [300, 100],
          [380, 100],
          [380, 200],
          [300, 200],
        ],
        attrs: {},
      },
    ],
    usage: [
      {
        provider: 'claude',
        model: 'test-model',
        effort: 'medium',
        inputTokens: 5,
      },
    ],
    history: [
      { step: 'decide', regions: 2 },
      { step: 'sweep', listed: 4, added: 0, regions: 2 },
    ],
  })
  // The collaborator's codebook lacks this entry, but its name still shows.
  for (const query of ['', '&compact=1']) {
    const s = await (
      await helper.read('/screen?id=' + reviewed.id + query)
    ).json()
    assert.deepEqual(s.names, { 'extra-widget': 'Extra widget' })
    assert.equal(s.labels[1].gap[0], 'Other widget')
  }
  const result = await (
    await helper.read('/batch-export?batch=' + received.batch)
  ).text()
  assert.ok(!result.includes('inputTokens'))
  const rows = result.trim().split('\n').map(JSON.parse)
  rows.at(-1).ratings[0].labels[0].p = []
  assert.equal(
    (await owner.upload('results', rows.map(json).join('\n') + '\n')).status,
    400,
  )
  assert.equal(owner.one('select count(*) n from ratings').n, 0)
  const forged = result.trim().split('\n').map(JSON.parse)
  forged.find((r) => r.settled).settled.labels[0].id = 'missing-entry'
  assert.equal(
    (await owner.upload('results', forged.map(json).join('\n') + '\n')).status,
    400,
  )
  owner.run("insert into edits(screen,labels,note) values(12,'[]','keep')")
  const merged = await (await owner.upload('results', result)).json()
  assert.equal(merged.matched, 1, json(merged))
  assert.equal(merged.skipped, 1)
  assert.equal(owner.one('select count(*) n from screens').n, 2)
  assert.equal(owner.one('select count(*) n from ratings where screen=11').n, 3)
  assert.equal(owner.one('select note from edits where screen=12').note, 'keep')
  assert.equal(owner.one('select report from screens where id=12').report, null)
  const screen = await (await owner.read('/screen?id=11')).json()
  assert.equal(screen.batch, 7)
  assert.equal(screen.report.consensus[0].id, 'extra-widget')
  assert.equal(screen.ratings[0].labelModels[0].model, 'test-model')
  // Three from the raters, and the settled region nobody else had proposed.
  assert.equal(screen.proposals.length, 4)
  assert.equal(screen.labelSource, 'assisted')
  assert.equal(screen.assisted[0].labels.length, 2)
  assert.equal(screen.assisted[0].labelModels[0].model, 'test-model')
  assert.equal(screen.assisted[0].context.method, 'settle')
  assert.equal(
    owner.one("select count(*) n from jobs where stage='queued'").n,
    0,
  )
  const state = await (await owner.read('/state')).json()
  assert.equal(state.batches[0].kind, 'results')
  assert.equal(
    state.screens.find((s) => s.id === 11).transferBatch,
    merged.batch,
  )
  assert.equal(
    (await (await owner.upload('results', result)).json()).skipped,
    2,
  )
  const recipient = await dashboard('recipient')
  assert.equal(
    (await (await recipient.upload('results', result)).json()).incompatible,
    2,
  )
  recipient.run('insert into books values(?,?)', version, json(entries))
  recipient.run("update settings set value=? where key='version'", version)
  const added = await (await recipient.upload('results', result)).json()
  assert.equal(added.added, 2, json(added))
  assert.equal(recipient.one('select count(*) n from ratings').n, 6)
  assert.equal(
    recipient.one("select count(*) n from jobs where stage='queued'").n,
    0,
  )
})
