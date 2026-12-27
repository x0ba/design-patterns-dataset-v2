import { prepare } from './setup.mjs'
import { projectAssets } from './assets.mjs'
import { bindInputs, freezeInputs, sourceArchive } from './preparation.mjs'
import { all, cmd, run, one, job, tx, json, hash, dir } from './db.mjs'
import fs from 'node:fs'
import {
  topics,
  defaultTopics,
  planRequests,
  searches,
  shuffle,
} from './discovery.mjs'
import {
  fingerprint,
  signature,
  duplicate,
  indexScreens,
  roles,
  retained,
  remember,
} from './similarity.mjs'
export { topics }
export function nextBatch() {
  return Math.max(Date.now(), (one('select max(batch) n from jobs').n || 0) + 1)
}
export function batch(n, terms = defaultTopics(), limit = 1) {
  const b = nextBatch()
  const order = planRequests(n, terms)
  const first = Math.random() < 0.5 ? 0 : 1
  order.forEach(({ term, focus }, i) =>
    job(b, 'discover', term, { limit, focus, keyword: (i + first) % 2 === 1 }),
  )
  return b
}
const gh = async (path) => JSON.parse(await cmd('gh', ['api', path]))
// A source file, framework shell or generated test report alone is not a
// launchable app. Still consider independent demos and compiled web builds.
export function hasWebEntry(tree) {
  const files = new Set(
    (tree || []).filter((f) => f.type === 'blob').map((f) => f.path),
  )
  for (const file of files) {
    if (/(^|\/)(node_modules|playwright-report|coverage)\//.test(file)) continue
    const flutter = file.match(/^(.*\/)?web\/index\.html?$/i)
    if (flutter) {
      const root = flutter[1] || ''
      if (
        files.has(root + 'pubspec.yaml') &&
        !files.has(root + 'web/main.dart.js')
      )
        continue
    }
    if (files.has('.meteor/release') && /^(client|public)\//.test(file))
      continue
    if (
      /^vite\.config\.[cm]?[jt]s$/.test(file) &&
      files.has('composer.json') &&
      !files.has('artisan')
    )
      continue
    if (
      /(^|\/)(index\.html?|index\.php|(?:manage|streamlit_app|app)\.py|(?:next|svelte|nuxt|astro|vite)\.config\.[cm]?[jt]s|angular\.json|(?:app|main|page|index|\+page)\.(?:[jt]sx|svelte|vue|astro)|(?:src|public|pages|app|templates|views)\/.+\.(?:[jt]sx|svelte|vue|astro|html?|ejs)|(?:templates|views)\/.+\.php)$/i.test(
        file,
      )
    )
      return true
  }
  return false
}
export async function discover(
  j,
  { limit, keyword = false, focus },
  api = gh,
  fetch = cmd,
) {
  let seen = 0
  const tried = new Set(),
    exhausted = new Set()
  for (const { path, q } of searches(j.target, keyword)) {
    if (exhausted.has(q)) continue
    const { items } = await api(path)
    if (items.length < 50) exhausted.add(q)
    for (const item of shuffle(items)) {
      const name = item.full_name
      if (tried.has(name)) continue
      tried.add(name)
      if (
        !/^(MIT|Apache-2.0|BSD-[23]-Clause|[AL]?GPL-[23].0(-only|-or-later)?|ISC|MPL-2.0|Unlicense|AGPL-3.0|CC0-1.0)$/.test(
          item.license?.spdx_id,
        ) ||
        one('select 1 from repos where name=?', name)
      )
        continue
      seen++
      let html
      try {
        html = String(
          await fetch('curl', [
            '-fsSL',
            '--max-time',
            '10',
            '--max-filesize',
            '2000000',
            'https://raw.githubusercontent.com/' + name + '/HEAD/index.html',
          ]),
        )
      } catch {
        html = ''
      }
      if (
        /verify to reveal|one verified command|desktop setup command/i.test(
          html,
        )
      )
        continue
      const setup =
        !/<(script|input|button|canvas|form|nav|textarea|select)\b/i.test(
          html,
        ) ||
        /%PUBLIC_URL%|<base href="https?:|src=["'][^"']*\.(tsx?|jsx)["']|type=["']module["']/i.test(
          html,
        )
      if (!html) {
        const { tree } = await api(
          'repos/' + name + '/git/trees/HEAD?recursive=1',
        )
        if (!hasWebEntry(tree)) continue
      }
      const { sha } = await api('repos/' + name + '/commits/HEAD')
      if (!/^[0-9a-f]{40}$/.test(sha)) throw Error('Missing commit')
      const message =
        'Selected ' +
        name +
        ' via ' +
        q +
        ' after ' +
        seen +
        ' eligible candidates'
      tx(() => {
        run(
          'insert into repos values(?,?,?,?,?,?,?)',
          name,
          j.batch,
          j.target,
          item.license.spdx_id,
          sha,
          'queued',
          limit,
        )
        job(j.batch, setup ? 'setup' : 'capture', name, { focus })
        run("update jobs set stage='done',error=? where id=?", message, j.id)
      })
      return message
    }
  }
  throw Error(
    'No new browser-ready or setup candidate among ' +
      seen +
      ' licensed results',
  )
}
export async function capture(j, { focus } = {}, ask) {
  const repo = one('select * from repos where name=?', j.target)
  repo.focus = focus
  const archive = await sourceArchive(repo)
  const inputs = {}
  const name = 'atlas-' + process.pid + '-' + j.id
  let result
  try {
    const flags = [
      'run',
      '--rm',
      '-i',
      '--name',
      name,
      '--network=none',
      '--memory=1600m',
      '--cpus=2',
      '--read-only',
      '--tmpfs',
      '/tmp:rw,nosuid,nodev,size=512m',
      '--cap-drop=ALL',
      '--security-opt=no-new-privileges',
      '--pids-limit=256',
      '-e',
      'SCREENS=' + repo.limitN,
      '-e',
      'ATLAS_FOCUS=' + (focus || ''),
    ]
    if (j.kind === 'setup') {
      result = await prepare(
        repo,
        archive,
        flags,
        j.error || JSON.parse(j.payload).diagnostic || '',
        ask,
        inputs,
      )
    } else {
      const image = process.env.ATLAS_RUNNER || 'atlas-capture'
      try {
        const info = JSON.parse(
          await cmd(
            'docker',
            [...flags, image, 'node', 'inspect.cjs'],
            archive,
          ),
        )
        inputs.assets = await projectAssets(repo, info, '.')
        result = JSON.parse(
          await cmd(
            'docker',
            [...flags, image],
            Buffer.concat([Buffer.from(json(inputs.assets) + '\n'), archive]),
            65000,
          ),
        )
      } catch (error) {
        if (!/No usable local interface/.test(error.message)) throw error
        return queueSetup(j, error.message)
      }
    }
  } catch (e) {
    await cmd('docker', ['rm', '-f', name]).catch(() => {})
    throw e
  }
  return ingest(j, repo, result, freezeInputs(inputs))
}

export async function ingest(j, repo, result, inputs) {
  if (!Array.isArray(result) || !result.length) throw Error('No screens')
  await indexScreens(new Set(result.map((s) => roles(s.nodes))))
  const shots = []
  for (const s of result) {
    const bytes = Buffer.from(s.image, 'base64')
    shots.push({
      s,
      bytes,
      image: hash(bytes),
      pixels: await fingerprint(bytes),
    })
  }
  return saveScreens(j, repo, shots, inputs)
}

export function saveScreens(j, repo, shots, inputs) {
  return tx(() => {
    const known = retained()
    let kept = 0
    for (const { s, bytes, image, pixels } of shots) {
      const candidate = signature(pixels, s.nodes)
      if (duplicate(known, image, candidate)) continue
      known.set(image, candidate)
      remember(image, pixels)
      kept++
      fs.writeFileSync(dir + '/screens/' + image + '.jpg', bytes)
      const id = Number(
        run(
          'insert into screens(repo,route,title,image,nodes) values(?,?,?,?,?)',
          repo.name,
          s.route,
          s.title,
          image,
          json(s.nodes),
        ).lastInsertRowid,
      )
      if (inputs) bindInputs(id, repo.sha, inputs)
      if (j.kind === 'web') {
        if (s.raw) {
          const original = Buffer.from(s.raw, 'base64')
          s.source.originalHash = hash(original)
          fs.mkdirSync(dir + '/originals', { recursive: true })
          fs.writeFileSync(
            dir + '/originals/' + s.source.originalHash,
            original,
          )
        }
        run('insert into screen_sources values(?,?)', id, json(s.source))
      }
      if (repo.focus)
        run(
          'insert into capture_context(screen,focus,interaction) values(?,?,?)',
          id,
          repo.focus,
          json(s.interaction || null),
        )
      if (s.dom?.length)
        run(
          'insert into screen_dom(screen,snapshot) values(?,?)',
          id,
          json(s.dom),
        )
      run(
        "insert into quality(screen,job,state) values(?,?,'pending')",
        id,
        job(j.batch, 'quality', id),
      )
    }
    const message =
      'Kept ' +
      kept +
      ' screens, skipped ' +
      (shots.length - kept) +
      ' visual duplicates'
    run(
      'update repos set status=? where name=?',
      kept ? 'ready' : 'duplicate',
      j.target,
    )
    run("update jobs set stage='done',error=? where id=?", message, j.id)
    return message
  })
}

function queueSetup(j, diagnostic) {
  return tx(() => {
    job(j.batch, 'setup', j.target, {
      focus: JSON.parse(j.payload)?.focus,
      diagnostic: diagnostic.slice(0, 800),
    })
    const message = 'Queued AI setup after static capture failed'
    run("update repos set status='queued' where name=?", j.target)
    run("update jobs set stage='done',error=? where id=?", message, j.id)
    return message
  })
}

export function recoverSetups() {
  const failures = all(`select j.* from jobs j join repos r on r.name=j.target
    where j.kind='capture' and j.stage='failed' and r.status='failed'
      and j.error like '%No usable local interface%'
      and not exists(select 1 from jobs where target=j.target and kind='setup')
      and not exists(select 1 from screens where repo=j.target)
      and not exists(select 1 from excluded where repo=j.target)`)
  for (const j of failures) queueSetup(j, j.error)
  return failures.length
}
