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
