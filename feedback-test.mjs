import test from 'node:test'
import { localSession } from './local-session.mjs'
import assert from 'node:assert/strict'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { spawn } from 'node:child_process'
import { createServer } from 'node:net'
import { once } from 'node:events'
import { setTimeout as delay } from 'node:timers/promises'

test(
  'review worker delivers visual guidance and preserves the independent export',
  { timeout: 15000 },
  async (t) => {
    const root = mkdtempSync(tmpdir() + '/atlas-review-')
    process.env.ATLAS_DATA = root
    const { db, run, one, job, get, json } = await import('./db.mjs')
    t.after(() => {
      db.close()
      rmSync(root, { recursive: true, force: true })
    })
    const listener = createServer()
    listener.listen(0, '127.0.0.1')
    await once(listener, 'listening')
    const port = listener.address().port
    await new Promise((resolve) => listener.close(resolve))
    const url = 'http://127.0.0.1:' + port
    const api = async (path, body) => {
      const res = await fetch(
        url + '/' + path,
        body
          ? {
              method: 'POST',
              body: json(body),
              headers: { cookie, Origin: url, 'Content-Type': 'application/json' },
            }
          : { headers: { cookie } },
      )
      const data = await res.text()
      assert.equal(res.status, 200, data.slice(0, 200))
      return path === 'export'
        ? data.trim().split('\n').map(JSON.parse)
        : JSON.parse(data)
    }
    const initial = {
      id: 'inbox',
      p: [
        [0, 0],
        [100, 0],
        [100, 100],
        [0, 100],
      ],
      attrs: {},
    }
    const replacement = { ...initial, id: 'form' }
    const report = { consensus: [initial], units: [], alpha: 1 }
    run("insert into repos values('example',1,'topic','MIT','sha','labeled',4)")
    for (const id of [1, 2, 3, 4]) {
      const image = String(id).repeat(64)
      writeFileSync(
        root + '/screens/' + image + '.jpg',
        Buffer.from(
          '/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAMCAgMCAgMDAwMEAwMEBQgFBQQEBQoHBwYIDAoMDAsKCwsNDhIQDQ4RDgsLEBYQERMUFRUVDA8XGBYUGBIUFRT/2wBDAQMEBAUEBQkFBQkUDQsNFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBT/wAARCAAUACADASIAAhEBAxEB/8QAFQABAQAAAAAAAAAAAAAAAAAAAAj/xAAUEAEAAAAAAAAAAAAAAAAAAAAA/8QAFgEBAQEAAAAAAAAAAAAAAAAAAAcI/8QAFBEBAAAAAAAAAAAAAAAAAAAAAP/aAAwDAQACEQMRAD8AnQBptJwAAAAAH//Z',
          'base64',
        ),
      )
      run(
        "insert into screens(id,repo,image,nodes,version,examples,report) values(?,'example',?,'[]',?,'[]',?)",
        id,
        image,
        get('version'),
        json(report),
      )
      for (const rater of [1, 2, 3])
        run(
          "insert into ratings values(?,?,?,?,'[]')",
          id,
          rater,
          json([initial]),
          json([initial]),
        )
    }
    mkdirSync(root + '/bin')
    writeFileSync(
      root + '/bin/claude',
      `#!/usr/bin/env node
const assert=require('node:assert/strict')
if(process.argv.includes('auth'))console.log('{"loggedIn":true}')
else{
const data=JSON.parse(require('node:fs').readFileSync(0,'utf8')).message.content
assert.match(data[0].text,/Approved test wording/)
assert.equal(data[1].source.media_type,'image/jpeg')
const examples=data.filter(x=>x.source?.media_type==='image/png')
assert.equal(examples.length,3)
assert.ok(examples.every(x=>x.source.data.startsWith('iVBOR')))
console.log(JSON.stringify({type:'result',modelUsage:{'claude-opus-5-5':{inputTokens:42}},result:JSON.stringify([{index:0,label:${json(replacement)}}])}))
}`,
      { mode: 0o755 },
    )

    const child = spawn(process.execPath, ['server.mjs'], {
      env: {
        ...process.env,
        PORT: port,
        UI_ONLY: '',
        PATH: root + '/bin:' + process.env.PATH,
      },
      stdio: ['ignore', 'pipe', 'inherit'],
    })
    t.after(async () => {
      if (child.exitCode === null && child.signalCode === null) {
        const finished = once(child, 'exit')
        child.kill()
        await finished
      }
    })
    await once(child.stdout, 'data')
    const cookie = await localSession(url)
    for (const id of [1, 2, 3])
      await api('edit', {
        id,
        revision: 0,
        labels: [replacement],
        origins: [0],
      })
    const [rule] = (await api('feedback')).rules
    await api('rule', {
      state: 'accepted',
      revision: 0,
      signature: rule.signature,
      instruction: 'Approved test wording',
    })
    const id = job(1, 'assist', 4)
    let status
    for (let i = 0; i < 100; i++) {
      status = one('select stage,error from jobs where id=?', id)
      if (status.stage === 'done' || status.error) break
      await delay(80)
    }
    assert.equal(status.stage, 'done', status.error)
    const screen = await api('screen?id=4')
    assert.deepEqual(screen.labels, [replacement])
    assert.equal(screen.assisted[0].context.examples.length, 3)
    assert.equal(
      screen.assisted[0].context.guidance[0].instruction,
      'Approved test wording',
    )
    assert.deepEqual((await api('labels')).find((r) => r.screen === 4).labels, [
      replacement,
    ])
    const exported = (await api('export')).find((r) => r.id === 4)
    assert.deepEqual(exported.report, report)
    assert.deepEqual(exported.labels, [replacement])
    assert.ok(exported.ratings.every((r) => r.labels[0].id === 'inbox'))
    // Simulate an editor opened before the assisted result arrived.
    await api('edit', {
      id: 4,
      revision: 0,
      assisted: 0,
      labels: [initial],
      origins: [0],
      holdout: true,
    })
    const saved = await api('screen?id=4')
    assert.deepEqual(saved.labels, [initial])
    assert.deepEqual(saved.changes[0].changes, [])
    assert.equal((await api('feedback')).paired, 1)
  },
)
