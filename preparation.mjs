// Capture and Design use the same pinned archive and immutable render inputs.
// Only the networked installer produces npm locks. Repository locks remain
// untrusted hints inspected in the offline container.
import fs from 'node:fs'
import { cmd, dir, hash, json, one, run } from './db.mjs'

export async function sourceArchive(repo) {
  if (!/^[\w.-]+\/[\w.-]+$/.test(repo.name) || !/^[a-f0-9]{40}$/.test(repo.sha))
    throw Error('A pinned source repository is required')
  const folder = dir + '/counterfactuals'
  const path = folder + '/' + repo.sha + '.tgz'
  if (fs.existsSync(path)) return fs.readFileSync(path)
  const archive = await cmd('curl', [
    '-fsSL',
    '--max-time',
    '55',
    '--max-filesize',
    '40000000',
    'https://codeload.github.com/' + repo.name + '/tar.gz/' + repo.sha,
  ])
  fs.mkdirSync(folder, { recursive: true })
  fs.writeFileSync(path, archive)
  return archive
}

const cache = dir + '/preparations/'
function store(bytes) {
  const id = hash(bytes)
  fs.mkdirSync(cache, { recursive: true })
  if (!fs.existsSync(cache + id)) fs.writeFileSync(cache + id, bytes)
  return id
}
function load(id) {
  if (!/^[a-f0-9]{64}$/.test(id)) throw Error('Invalid preparation digest')
  const bytes = fs.readFileSync(cache + id)
  if (hash(bytes) !== id) throw Error('Damaged preparation cache: ' + id)
  return bytes
}

export function freezeInputs({ setup, assets, npmLock }) {
  return {
    setup: setup ?? null,
    assets: json(
      Object.fromEntries(
        Object.entries(assets).map(([url, data]) => [
          url,
          store(Buffer.from(data, 'base64')),
        ]),
      ),
    ),
    npm: npmLock ? store(npmLock) : null,
  }
}

export function bindInputs(screen, sha, { setup, assets, npm }) {
  run(
    'insert or ignore into screen_inputs(screen,sha,setup,assets,npm) values(?,?,?,?,?)',
    screen,
    sha,
    setup,
    assets,
    npm,
  )
}

export function readInputs(s) {
  if (!s.id) return
  const row = one(
    'select * from screen_inputs where screen=? and sha=? and setup is ?',
    s.id,
    s.sha,
    s.setup ?? null,
  )
  if (!row) return
  return {
    setup: row.setup,
    assets: Object.fromEntries(
      Object.entries(JSON.parse(row.assets)).map(([url, id]) => [
        url,
        load(id).toString('base64'),
      ]),
    ),
    npmLock: row.npm ? load(row.npm) : null,
  }
}
