import {
  createHash,
  createHmac,
  randomBytes,
  timingSafeEqual,
} from 'node:crypto'
import fs from 'node:fs'
import { db, dir, one, run } from './db.mjs'

const loopback = /^(127\.0\.0\.1|localhost|\[::1\])(:\d+)?$/i
const day = 86400
const lifetime = 365 * day
const page = fs.readFileSync(
  new URL('./public/unlock.html', import.meta.url),
  'utf8',
)
const digest = (text) => createHash('sha256').update(text).digest()

function loadPasscode() {
  const file = dir + '/.atlas-passcode'
  if (!fs.existsSync(file)) {
    fs.writeFileSync(file, randomBytes(24).toString('base64url') + '\n', {
      flag: 'wx',
      mode: 0o600,
    })
    console.error(`Atlas Lab generated a private dashboard passcode in ${file}`)
  }
  const stat = fs.lstatSync(file)
  if (!stat.isFile() || stat.mode & 0o077)
    throw Error(`Use a private file for ${file} (chmod 600)`)
  const code = fs.readFileSync(file, 'utf8').trim()
  if (code.length < 16 || code.length > 256 || /[\r\n]/.test(code))
    throw Error(`${file} must contain a single passcode of 16–256 characters`)
  return digest(code)
}

const configured = process.env.ATLAS_PUBLIC_ORIGIN
const external = configured && new URL(configured)
if (
  external &&
  (external.protocol !== 'https:' ||
    external.origin !== configured.replace(/\/$/, '') ||
    loopback.test(external.host))
)
  throw Error(
    'ATLAS_PUBLIC_ORIGIN must be an HTTPS origin, e.g. https://machine.tailnet.ts.net',
  )

const key = loadPasscode()
db.exec(
  'create table if not exists web_sessions(id text primary key, expires integer not null)',
)
// Session bookkeeping shares the worker connection, but does not change
// dashboard data. Account for actual rows (including expired sessions).
export let sessionChanges = 0
function updateSessions(sql, ...params) {
  sessionChanges += run(sql, ...params).changes
}

// One budget per listener type. Never take client identity from forwarded headers.
const localFailures = [],
  publicFailures = []

function unlock(res, status, error = '') {
  res.writeHead(status, { 'Content-Type': 'text/html; charset=utf-8' })
  res.end(page.replace('<!-- error -->', error))
}

// Only authenticated application requests get a URL back.
export async function authorize(req, res) {
  const host = req.headers.host?.toLowerCase()
  const secure = !!external && host === external.host
  if (!secure && !loopback.test(host || '')) throw Error('Invalid host')
  const origin = secure ? external.origin : 'http://' + host
  const url = new URL(req.url, origin)
  if (url.origin !== origin) throw Error('Invalid request')
  const post = req.method === 'POST'
  if (post && req.headers.origin?.toLowerCase() !== origin)
    throw Error('Invalid origin')

  const name = secure ? '__Host-atlas' : 'atlas-local'
  const cookie = (token, age) =>
    res.setHeader(
      'Set-Cookie',
      `${name}=${token}; Path=/; Max-Age=${age}; HttpOnly; SameSite=Lax${secure ? '; Secure' : ''}`,
    )
  // A database copy contains neither bearer tokens nor the passcode. Rotating
  // the passcode changes the lookup key, invalidating every browser at once.
  const sessionId = (token) =>
    createHmac('sha256', key)
      .update(origin + '\n' + token)
      .digest('hex')
  const home = url.pathname === '/' || url.pathname === '/index.html'
  if (post && home) {
    if (req.headers['content-type'] !== 'application/x-www-form-urlencoded')
      throw Error('Invalid form')
    let raw = ''
    req.setEncoding('utf8')
    for await (const chunk of req) {
      raw += chunk
      if (raw.length > 4096) throw Error('Invalid form')
    }
    const failures = secure ? publicFailures : localFailures
    const now = Date.now()
    while (failures.length && failures[0] <= now - 60000) failures.shift()
    if (failures.length >= 8) {
      res.setHeader(
        'Retry-After',
        Math.ceil((failures[0] + 60000 - now) / 1000),
      )
      return unlock(res, 429, 'Too many attempts. Try again in a minute.')
    }
    const code = new URLSearchParams(raw).get('passcode') || ''
    if (!timingSafeEqual(digest(code), key)) {
      failures.push(now)
      return unlock(res, 401, 'Incorrect passcode. Try again.')
    }
    const token = randomBytes(32).toString('base64url')
    updateSessions('delete from web_sessions where expires<=?', now)
    updateSessions(
      'insert into web_sessions values(?,?)',
      sessionId(token),
      now + lifetime * 1000,
    )
    cookie(token, lifetime)
    res.writeHead(303, { Location: '/' })
    res.end()
    return
  }

  const token = req.headers.cookie
    ?.split(/;\s*/)
    .find((item) => item.startsWith(name + '='))
    ?.slice(name.length + 1)
  const id = token && sessionId(token)
  const session = id && one('select expires from web_sessions where id=?', id)
  const now = Date.now()
  if (!session || session.expires <= now) {
    if (home && req.method === 'GET') return unlock(res, 401)
    res.writeHead(401, { 'Content-Type': 'application/json' })
    res.end(JSON.stringify({ error: 'Unlock Atlas Lab to continue.' }))
    return
  }
  if (post && url.pathname === '/logout') {
    updateSessions('delete from web_sessions where id=?', id)
    cookie('', 0)
    res.writeHead(303, { Location: '/' })
    res.end()
    return
  }
  if (session.expires - now < (lifetime - day) * 1000) {
    updateSessions(
      'update web_sessions set expires=? where id=?',
      now + lifetime * 1000,
      id,
    )
    cookie(token, lifetime)
  }
  return url
}
