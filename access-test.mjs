import test from 'node:test'
import assert from 'node:assert/strict'
import http from 'node:http'
import fs from 'node:fs'
import { tmpdir } from 'node:os'
import { once } from 'node:events'
import { spawn } from 'node:child_process'
import { buffer } from 'node:stream/consumers'
import { gunzipSync } from 'node:zlib'
import { DatabaseSync } from 'node:sqlite'
import { sameScreenInputs, stateResponse } from './ui/state.mjs'

test('Funnel requires an unlocked browser for all dashboard reads and actions', async (t) => {
  const dir = fs.mkdtempSync(tmpdir() + '/atlas-access-')
  const file = dir + '/.atlas-passcode'
  const host = 'atlas.example.ts.net'
  const origin = 'https://' + host
  let server, port
  async function start() {
    server = spawn(process.execPath, ['server.mjs'], {
      env: {
        ...process.env,
        ATLAS_DATA: dir,
        ATLAS_PUBLIC_ORIGIN: origin,
        PORT: '0',
        UI_ONLY: '1',
      },
      stdio: ['ignore', 'pipe', 'inherit'],
    })
    port = new URL(String((await once(server.stdout, 'data'))[0])).port
  }
  async function stop() {
    if (server?.exitCode === null && !server.signalCode) {
      const done = once(server, 'exit')
      server.kill()
      await done
    }
  }
  t.after(async () => {
    await stop()
    fs.rmSync(dir, { recursive: true, force: true })
  })
  // Emulate the proxy's HTTPS Host and Origin over the loopback connection.
  async function request(path, headers = {}, body) {
    const req = http.request({
      hostname: '127.0.0.1',
      port,
      path,
      method: body ? 'POST' : 'GET',
      headers: { host, origin, 'content-type': 'application/json', ...headers },
    })
    req.end(body)
    const [res] = await once(req, 'response')
    res.body = await buffer(res)
    return res
  }
  const login = (passcode, headers) =>
    request(
      '/',
      {
        'content-type': 'application/x-www-form-urlencoded',
        ...headers,
      },
      new URLSearchParams({ passcode }).toString(),
    )

  await start()
  const passcode = fs.readFileSync(file, 'utf8').trim()
  assert.equal(fs.statSync(file).mode & 0o077, 0)
  for (const path of [
    '/state',
    '/graph?id=15',
    '/patterns',
    '/screens/' + 'a'.repeat(64) + '.jpg',
    '/export',
    '/cf/export',
    '/app.js',
  ]) {
    assert.equal((await request(path)).statusCode, 401, path)
  }
  assert.equal((await request('/ai/status', {}, '{}')).statusCode, 401)
  assert.equal((await request('/batch', {}, '{}')).statusCode, 401)
  assert.equal(
    (await login(passcode, { origin: 'http://' + host })).statusCode,
    400,
  )
  assert.equal((await login('wrong')).statusCode, 401)
  const signedIn = await login(passcode)
  assert.equal(signedIn.statusCode, 303)
  const header = signedIn.headers['set-cookie'][0]
  assert.match(header, /^__Host-atlas=/)
  for (const flag of [
    'Secure',
    'HttpOnly',
    'SameSite=Lax',
    'Path=/',
    'Max-Age=31536000',
  ])
    assert.ok(header.split('; ').includes(flag))
  const cookie = header.split(';')[0]
  const state = () => request('/state', { cookie })
  const response = await state()
  assert.equal(response.statusCode, 200)
  assert.match(response.headers['cache-control'], /no-store/)
  const conditional = {
    cookie,
    'if-none-match': response.headers.etag,
    'accept-encoding': 'gzip',
  }
  assert.equal((await request('/state', conditional)).statusCode, 304)
  const compressed = await request('/state', {
    cookie,
    'accept-encoding': 'gzip',
  })
  assert.equal(compressed.headers['content-encoding'], 'gzip')
  assert.equal(compressed.headers.etag, response.headers.etag)
  assert.equal(
    (await request('/pause', { cookie, origin: 'https://other.ts.net' }, '{}'))
      .statusCode,
    400,
  )
  assert.equal(
    (await request('/pause', { cookie }, '{"pause":true}')).statusCode,
    200,
  )
  const changed = await request('/state', conditional)
  assert.equal(changed.statusCode, 200)
  assert.notEqual(changed.headers.etag, response.headers.etag)
  await t.test('polls reuse only the matching snapshot fields', async () => {
    const previous = stateResponse(
      JSON.parse(response.body),
      new Headers(response.headers),
    )
    assert.ok(previous.base)
    const legacy = stateResponse(previous.data, new Headers(), previous)
    assert.equal(legacy.base, null)
    assert.equal(legacy.data, previous.data)
    const poll = { ...conditional, 'atlas-state-base': previous.base }
    const update = await request('/state', poll)
    assert.match(update.headers.vary, /Atlas-State-Base/i)
    assert.match(update.headers.vary, /Accept-Encoding/i)
    assert.equal(update.statusCode, 200)
    assert.notEqual(update.headers.etag, changed.headers.etag)
    const value = JSON.parse(gunzipSync(update.body))
    assert.equal(value.state.screens, undefined)
    const headers = new Headers(update.headers)
    assert.throws(() =>
      stateResponse(value, headers, { ...previous, base: 'wrong' }),
    )
    const next = stateResponse(value, headers, previous)
    assert.equal(next.data.screens, previous.data.screens)
    assert.equal(next.data.paused, true)
    assert.deepEqual(next.data, JSON.parse(gunzipSync(changed.body)))
    assert.equal(next.etag, changed.headers.etag)
    poll['if-none-match'] = next.etag
    assert.equal((await request('/state', poll)).statusCode, 304)

    const db = new DatabaseSync(dir + '/atlas.sqlite')
    db.exec(`insert into repos(name,topic) values ('fixture','maps');
      insert into screens(id,repo,title) values (1,'fixture','Map')`)
    db.close()
    const fresh = await request('/state', poll)
    assert.notEqual(fresh.headers['atlas-state-base'], previous.base)
    const full = JSON.parse(gunzipSync(fresh.body))
    assert.equal(full.screens[0].title, 'Map')
    assert.deepEqual(full, JSON.parse((await state()).body))
    assert.ok(!sameScreenInputs(next.data, full))
    assert.ok(!sameScreenInputs(full, { ...full, catalog: [] }))
  })
  const second = (await login(passcode)).headers['set-cookie'][0].split(';')[0]
  assert.notEqual(cookie, second)
  await stop()
  await start()
  const current = await state()
  assert.equal(current.statusCode, 200)
  assert.equal((await request('/logout', { cookie }, '{}')).statusCode, 303)
  assert.equal((await state()).statusCode, 401)
  assert.equal(
    (
      await request('/state', {
        ...conditional,
        'atlas-state-base': current.headers['atlas-state-base'],
        'if-none-match': current.headers.etag,
      })
    ).statusCode,
    401,
  )
  assert.equal((await request('/state', { cookie: second })).statusCode, 200)
  await stop()
  fs.unlinkSync(file)
  await start()
  assert.equal((await request('/state', { cookie: second })).statusCode, 401)
  assert.equal((await login(passcode)).statusCode, 401)
  for (let i = 0; i < 7; i++) await login('wrong')
  const limited = await login('wrong')
  assert.equal(limited.statusCode, 429)
  assert.ok(Number(limited.headers['retry-after']) > 0)
})

test('only local worker claims preserve dataset responses and the screen index', async (t) => {
  const dir = fs.mkdtempSync(tmpdir() + '/atlas-claims-')
  const previous = process.env.ATLAS_DATA
  process.env.ATLAS_DATA = dir
  const { DatabaseSync } = await import('node:sqlite')
  const { db, job, run } = await import('./db.mjs')
  t.after(() => {
    db.close()
    if (previous === undefined) delete process.env.ATLAS_DATA
    else process.env.ATLAS_DATA = previous
    fs.rmSync(dir, { recursive: true, force: true })
  })
  // Capture the real request handler without starting a listener or workers.
  const create = t.mock.method(http, 'createServer')
  const { prepare, state } = await import('./server.mjs')
  const [handle] = create.mock.calls.at(-1).arguments
  create.mock.restore()
  const { claimJob } = await import('./worker.mjs')
  const queue = (kind) => ({ id: job(1, kind, 'fixture'), payload: '{}' })
  const proposal = queue('proposal')
  const quality = queue('quality')
  const rate = queue('rate')
  const retry = queue('rate')
  run("insert into repos(name) values ('fixture')")
  run("insert into screens(id,repo,title) values (1,'fixture','Old')")
  run("insert into quality(screen,job,state) values (1,?,'pending')", quality.id)

  let current
  const read = () => prepare('/state', cache => (current = state(cache)))
  await read()
  const screens = current.screens
  assert.equal(current.proposalTasks[0].stage, 'queued')
  const stable = ['/patterns', '/agreement', '/book']
  for (const votes of [false, true])
    for (const models of [false, true]) stable.push('/labels' + votes + models)
  const live = ['/jobs', '/cf/design', '/proposals', '/feedback', '/setup-report']
  const load = key => prepare(key, () => key)
  const responses = new Map([...stable, ...live].map(key => [key, load(key)]))
  await Promise.all(responses.values())
  assert.equal(claimJob(proposal), 1)
  const running = read()
  await running
  assert.equal(current.proposalTasks[0].stage, 'running')
  assert.equal(current.screens, screens)
  assert.equal(claimJob(proposal), 0)
  assert.equal(read(), running)
  for (const key of stable) assert.equal(load(key), responses.get(key))
  for (const key of live) assert.notEqual(load(key), responses.get(key))

  // A claim mixed with any dataset write must still refresh everything.
  run("update screens set title='New' where id=1")
  claimJob(quality)
  await read()
  for (const key of stable) assert.notEqual(load(key), responses.get(key))
  assert.equal(current.screens[0].title, 'New')
  assert.equal(current.screens[0].quality, 'pending')
  run("update jobs set stage='failed' where id=?", quality.id)
  await read()
  assert.equal(current.screens[0].quality, 'failed')

  const other = new DatabaseSync(db.location())
  other.exec("update screens set title='External' where id=1")
  other.close()
  claimJob(rate)
  await read()
  assert.equal(current.screens[0].title, 'External')

  const before = load('/book')
  db.exec('begin')
  claimJob(retry)
  db.exec('rollback')
  assert.notEqual(load('/book'), before)
  await read()
  db.exec(`create trigger edit after update on jobs begin
    update screens set title='Trigger' where id=1;
  end`)
  assert.equal(claimJob(retry), 1)
  await read()
  assert.equal(current.screens[0].title, 'Trigger')

  db.exec('drop trigger edit')
  const last = queue('rate')
  const slow = Promise.withResolvers()
  const pending = prepare('/patterns', () => slow.promise)
  const stale = prepare('/jobs', () => slow.promise)
  await Promise.resolve()
  claimJob(last)
  assert.equal(load('/patterns'), pending)
  const fresh = load('/jobs')
  assert.notEqual(fresh, stale)
  slow.reject(Error('retry'))
  await assert.rejects(pending, /retry/)
  await assert.rejects(stale, /retry/)
  assert.notEqual(load('/patterns'), pending)
  assert.equal(load('/jobs'), fresh)

  await t.test('retained route bodies and ETags match a fresh read after a claim', async () => {
    const { Readable } = await import('node:stream')
    const passcode = fs.readFileSync(dir + '/.atlas-passcode', 'utf8').trim()
    const login = Readable.from([new URLSearchParams({ passcode }).toString()])
    login.method = 'POST'
    login.url = '/'
    login.headers = {
      host: 'localhost',
      origin: 'http://localhost',
      'content-type': 'application/x-www-form-urlencoded',
    }
    const auth = new http.ServerResponse(login)
    auth.end = () => {}
    await handle(login, auth)
    assert.equal(auth.statusCode, 303)
    const cookie = auth.getHeader('set-cookie').split(';')[0]
    async function get(url) {
      const req = { method: 'GET', url, headers: { host: 'localhost', cookie } }
      const res = new http.ServerResponse(req)
      let body
      res.end = bytes => { body = bytes }
      await handle(req, res)
      assert.equal(res.statusCode, 200, url)
      const etag = res.getHeader('etag')
      assert.ok(etag && body.length, url)
      return { body, etag }
    }

    const consensus = [
      { id: 'card', p: [[0, 0], [100, 0], [100, 100], [0, 100]], attrs: {} },
      { id: 'button', p: [[10, 10], [40, 10], [40, 30], [10, 30]], attrs: {} },
    ]
    const units = consensus.map(({ id }) => ({ votes: [id, id, id] }))
    const report = JSON.stringify({ consensus, units, dimensions: {} })
    for (const id of [2, 3])
      run("insert into screens(id,repo,report) values(?,'fixture',?)", id, report)
    const next = { id: job(1, 'rate', 2, { rater: 1 }), payload: '{"rater":1}' }
    const retained = [
      '/patterns', '/agreement', '/book', '/labels', '/labels?compact',
      '/labels?evidence', '/labels?compact&evidence',
    ]
    const sensitive = ['/jobs', '/state']
    async function readAll() {
      const results = new Map()
      for (const path of [...retained, ...sensitive]) results.set(path, await get(path))
      return results
    }
    const warm = await readAll()
    assert.equal(JSON.parse(warm.get('/patterns').body)[0].count, 2)
    const cached = new Map(stable.map(key => [key, prepare(key, assert.fail)]))
    await Promise.all(cached.values())
    assert.equal(claimJob(next), 1)
    const claimed = await readAll()
    for (const key of stable) assert.equal(prepare(key, assert.fail), cached.get(key), key)
    for (const path of retained)
      assert.deepEqual(claimed.get(path), warm.get(path), path)
    for (const path of sensitive) {
      assert.notEqual(claimed.get(path).etag, warm.get(path).etag, path)
      assert.notDeepEqual(claimed.get(path).body, warm.get(path).body, path)
    }

    // Force a full invalidation without changing the claimed job or dataset.
    run('update screens set title=title where id=2')
    const rebuilt = await readAll()
    for (const key of stable) assert.notEqual(prepare(key, assert.fail), cached.get(key), key)
    for (const [path, result] of rebuilt)
      assert.deepEqual(claimed.get(path), result, path)
  })
})
