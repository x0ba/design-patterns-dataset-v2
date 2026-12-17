import test from 'node:test'
import assert from 'node:assert/strict'
import http from 'node:http'
import fs from 'node:fs'
import { tmpdir } from 'node:os'
import { once } from 'node:events'
import { spawn } from 'node:child_process'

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
    res.resume()
    await once(res, 'end')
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
  const second = (await login(passcode)).headers['set-cookie'][0].split(';')[0]
  assert.notEqual(cookie, second)
  await stop()
  await start()
  assert.equal((await state()).statusCode, 200)
  assert.equal((await request('/logout', { cookie }, '{}')).statusCode, 303)
  assert.equal((await state()).statusCode, 401)
  assert.equal(
    (
      await request('/state', {
        ...conditional,
        'if-none-match': changed.headers.etag,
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
