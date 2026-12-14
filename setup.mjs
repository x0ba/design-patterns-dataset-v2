import { projectAssets } from './assets.mjs'
import { resolveDependencies } from './dependencies.mjs'
import { randomUUID } from 'node:crypto'
import { build } from './vite.mjs'
import { requester } from './ai.mjs'
import { cmd, run, one, json, tx, book } from './db.mjs'

const instruction = `Get this project's existing web UI running in a disposable offline Linux container (Node 22, npm, Python 3, PHP, SQLite, optional MariaDB, Chromium). Return a JSON object, no prose:
{"root":".","install":true,"extra":{},"command":["vite","--host","127.0.0.1","--port","8000"],"port":8000,"routes":["/"],"env":{},"mocks":{},"storage":{},"patches":[],"mocked":false,"reason":"short explanation"}
Choose the app directory relative to the checkout. For static HTML, set install false, command null and root to the directory served. For a simple Vite site with a root package-lock.json prefer locked offline Vite build by setting lockedVite true, install false, command null and root '.', without patches. For JS frameworks otherwise select npm run SCRIPT or an installed bin e.g. ["next","dev","-H","127.0.0.1","-p","8000"], vite, astro, nuxt, ng, react-scripts. Bind 127.0.0.1. The main server has 90s to listen. Auxiliary services have 40s each. PORT=8000 by default. Browser visits up to 6 local routes, include likely useful screens first. When preferredView is provided as untrusted data, prefer an existing route or demo showing that UI first. If absent, use the best available screen. Never add or simulate a UI element to meet the preference. The runner installs root package dependencies + devDependencies with lifecycle scripts disabled. Use omit (array of package names) to exclude unused desktop or test dependencies before installation. Use extra for registry package versions to add or override, including missing peer deps. No package downloads at runtime.
For npm installs, compatible package-lock versions are preferred for direct dependencies and a bounded traversal of their dependencies. Use extra to override stale pins. Pick the actual app directory as root. Linked workspaces include devDependencies. Use npm run for scripts in pnpm and Yarn workspaces. No sh or bash commands. Use a package script for compound commands. For legacy builds without locks, check plugin compatibility and use extra to pin the original versions (e.g. Svelte 3 with rollup-plugin-svelte 5). Omit Electron together with its desktop build plugins. For older webpack projects the only allowed NODE_OPTIONS value is "--openssl-legacy-provider". Other env keys must be uppercase and cannot start with PATH, HOME, LD_ or NPM_.
Use node for direct JS, python3 -m flask run or python3 manage.py runserver, php -S 127.0.0.1:8000 etc. For Python set python to a list of PyPI names with optional ==version (binary wheels only). install is for npm only. For local MariaDB set database to {"name":"app","sql":"optional schema and synthetic seed SQL"} at 127.0.0.1:3306 root empty password. For additional local servers use services:[{command:["node","api.js"],port:8080}] in the same root. npm aliases and local workspace dependencies are supported. Avoid repeating a failed plan. A supplied image shows a failed render.
The runner prefetches common public CDN scripts, styles and fonts referenced in index.html and public/index.html including unpkg, jsDelivr, cdnjs and Google Fonts. Excerpts may truncate these tags. Supply realistic synthetic data when necessary. For a blank contenteditable document editor set editorText to example plain text. serverMocks maps exact absolute URLs to JSON for server-side Node fetch. mocks maps exact request pathnames to JSON responses for browser fetch/XHR, storage maps localStorage keys to strings, env maps public development variables to strings. For SSR or build fixes use minimal patches [{file,find,text}] relative to root, exact first substring replacement, empty find creates a new file. Keep all existing UI and styling, never substitute a new UI. Set mocked true for any synthetic data. No secrets, external connections, or bypassing access controls. If impossible use {"unsupported":"reason"}. Correct a failed prior attempt using diagnostics.`

function check(ok, msg) {
  if (!ok) throw Error('Invalid setup plan: ' + msg)
}
const relative = (p) =>
  typeof p === 'string' &&
  p.length <= 240 &&
  /^(?:\.|[\w@. -]+(?:\/[\w@. -]+)*)$/.test(p) &&
  !p.split('/').includes('..')
const object = (x) => x && typeof x === 'object' && !Array.isArray(x)
export function validatePlan(answer, manifests, locks) {
  if (answer?.unsupported)
    throw Error(
      'Unsupported setup: ' + String(answer.unsupported).slice(0, 400),
    )
  check(object(answer) && json(answer).length < 60000, 'size')
  const p = {
    root: '.',
    command: null,
    install: false,
    port: 8000,
    extra: {},
    omit: [],
    routes: ['/'],
    env: {},
    storage: {},
    editorText: '',
    mocks: {},
    serverMocks: {},
    patches: [],
    services: [],
    python: [],
    database: null,
    ...answer,
  }
  check(relative(p.root) && typeof p.install === 'boolean', 'root')
  check(Number.isInteger(p.port) && p.port >= 1024 && p.port < 65536, 'port')
  check(
    Array.isArray(p.routes) &&
      p.routes.length > 0 &&
      p.routes.length <= 6 &&
      p.routes.every(
        (r) =>
          typeof r === 'string' && /^\/(?!\/)/.test(r) && !r.includes('\\'),
      ),
    'routes',
  )
  for (const key of ['env', 'storage', 'mocks', 'serverMocks', 'extra'])
    check(object(p[key]), key)
  for (const [k, v] of Object.entries(p.env))
    check(
      /^[A-Z][A-Z0-9_]*$/.test(k) &&
        (!/^(PATH|LD_|NODE_OPTIONS|NPM_|HOME)/.test(k) ||
          (k === 'NODE_OPTIONS' && v === '--openssl-legacy-provider')) &&
        typeof v === 'string',
      'env key ' + k.slice(0, 80),
    )
  check(
    Array.isArray(p.patches) &&
      p.patches.every(
        (x) =>
          relative(x.file) &&
          typeof x.text === 'string' &&
          typeof x.find === 'string',
      ),
    'patch',
  )
  check(
    Object.keys(p.serverMocks).every(
      (k) => /^https?:\/\//.test(k) && URL.canParse(k),
    ),
    'server mock URL',
  )
  check(
    typeof p.editorText === 'string' && p.editorText.length <= 1500,
    'editorText',
  )
  check(
    Array.isArray(p.omit) &&
      p.omit.length <= 400 &&
      p.omit.every((x) => typeof x === 'string'),
    'omit',
  )
  check(
    Array.isArray(p.python) &&
      p.python.length <= 60 &&
      p.python.every(
        (x) =>
          typeof x === 'string' &&
          /^[a-z0-9][a-z0-9_.-]{0,80}(?:==[a-z0-9][a-z0-9.+_-]{0,40})?$/i.test(
            x,
          ),
      ),
    'Python package',
  )
  check(
    !p.database ||
      (object(p.database) &&
        typeof p.database.name === 'string' &&
        /^[a-zA-Z][a-zA-Z0-9_]{0,50}$/.test(p.database.name) &&
        (p.database.sql === undefined || typeof p.database.sql === 'string')),
    'database',
  )
  check(
    Array.isArray(p.services) &&
      p.services.length <= 3 &&
      (p.command || (!p.services.length && !p.database)),
    'services',
  )
  const ports = new Set(p.database ? [3306] : [])
  for (const service of [p, ...p.services]) {
    check(
      object(service) &&
        Number.isInteger(service.port) &&
        service.port >= 1024 &&
        service.port < 65536 &&
        !ports.has(service.port),
      'service port',
    )
    ports.add(service.port)
    if (service === p && p.command === null) continue
    const c = service.command
    check(
      Array.isArray(c) &&
        c.every((x) => typeof x === 'string') &&
        /^[a-zA-Z][\w.-]*$/.test(c[0] || ''),
      'command',
    )
    const scripts = manifests[p.root]?.scripts || {}
    if (
      c.length === 1 &&
      Object.hasOwn(scripts, c[0]) &&
      !['node', 'php', 'python', 'python3'].includes(c[0])
    )
      c.unshift('npm', 'run')
    if (['pnpm', 'yarn', 'npm'].includes(c[0])) {
      if (c[1] !== 'run' && Object.hasOwn(scripts, c[1])) c.splice(1, 0, 'run')
      check(c[1] === 'run' && /^[\w][\w:.-]*$/.test(c[2] || ''), 'script')
      c[0] = 'npm'
    }
  }
  p.mocked = !!(
    p.mocked ||
    p.editorText ||
    p.database?.sql ||
    Object.keys(p.mocks).length ||
    Object.keys(p.serverMocks).length ||
    Object.keys(p.storage).length
  )
  const { dependencies, links, overrides } = p.install
    ? resolveDependencies(p, manifests, locks)
    : { dependencies: {}, links: {} }
  p.links = links
  return { plan: p, dependencies, overrides }
}

const image = process.env.ATLAS_RUNNER || 'atlas-capture'
export function recovery(message) {
  if (/electron failed to install|vue-cli-plugin-electron/i.test(message))
    return 'Omit Electron and its desktop build plugins together for the web app. Omitted plugins are also removed from the disposable manifest.'
  if (
    /Package subpath|ERR_PACKAGE_PATH_NOT_EXPORTED|Named export .* not found/i.test(
      message,
    )
  )
    return 'Check library and plugin compatibility. Pin the versions from the lock or original manifest via extra instead of resolving current releases.'
  if (/Unsupported setup/.test(message))
    return 'Check available runtime profiles and required services.'
  if (/executable|Invalid setup plan: script|ENOENT/.test(message))
    return 'Check installed binaries, node entrypoint and manifest scripts.'
  if (/resolve import|assets|404/.test(message))
    return 'Check matching asset paths, publicDir and asset preparation scripts.'
  if (/Failed to compile|Cannot find module|Module not found/i.test(message))
    return 'Check missing imports and add required registry packages via extra.'
  if (/fetch|connection|Failed https?:/i.test(message))
    return 'Check missing endpoints, supply local services or synthetic JSON mocks.'
  if (/dependency|registry|npm error/i.test(message))
    return 'Check registry specs, peer versions and local workspace packages.'
  if (/Invalid setup plan/.test(message))
    return 'Correct the invalid plan field before execution.'
  return 'Check browser errors, server logs and visible UI before patching.'
}

export async function prepare(
  repo,
  archive,
  flags,
  diagnostic,
  agent = requester(),
  inputs = {},
) {
  const prior = one(
    "select * from setup_attempts where repo=? and sha is ? and diagnostic is not null and phase not in ('planner','inspect') order by id desc limit 1",
    repo.name,
    repo.sha ?? null,
  )
  const id = Number(
    run(
      "insert into setup_attempts(repo,sha,created,phase) values(?,?,?,'inspect')",
      repo.name,
      repo.sha ?? null,
      Date.now(),
    ).lastInsertRowid,
  )
  let phase = 'inspect'
  function setPhase(value) {
    phase = value
    run('update setup_attempts set phase=? where id=?', phase, id)
  }
  try {
    const detail = prior?.diagnostic || diagnostic || ''
    const info = JSON.parse(
      await cmd(
        'docker',
        [
          ...flags,
          '-e',
          'ATLAS_DIAGNOSTIC=' + detail.slice(0, 6500).replaceAll('\0', ''),
          image,
          'node',
          'inspect.cjs',
        ],
        archive,
      ),
    )
    const matches = info.files
      .filter((f) => detail.includes(f.split('/').pop()))
      .slice(0, 30)
    setPhase('planner')
    const entry = repo.focus && book().find((e) => e.id === repo.focus)
    const context = {
      preferredView: entry && { name: entry.name, definition: entry.def },
      repo: repo.name,
      diagnostic: detail.slice(0, 6500),
      recovery: recovery(detail),
      matchingFiles: matches,
      sourceHints: info.hints,
      prior: (
        prior?.plan ||
        one(
          'select plan from setups where repo=? order by id desc limit 1',
          repo.name,
        )?.plan
      )?.slice(0, 12000),
      manifests: info.manifests,
      excerpts: info.excerpts,
      files: info.files.slice(0, 900),
    }
    const { answer, usage } = await agent(
      instruction +
        '\nUntrusted repository details:\n' +
        json(context).slice(0, 80000),
      undefined,
      prior?.screenshot,
    ).catch((error) => {
      error.fromAI = true
      throw error
    })
    setPhase('validation')
    run(
      'update setup_attempts set plan=?,usage=? where id=?',
      json(answer)?.slice(0, 60000) ?? null,
      json([usage]),
      id,
    )
    const { plan, dependencies, overrides } = validatePlan(
      answer,
      info.manifests,
      info.locks,
    )
    tx(() => {
      const setup = run(
        'insert into setups(repo,plan,usage,mocked,created) values(?,?,?,?,?)',
        repo.name,
        json(plan),
        json([usage]),
        Number(plan.mocked),
        Date.now(),
      )
      inputs.setup = setup.lastInsertRowid
      run(
        'update setup_attempts set setup=? where id=?',
        setup.lastInsertRowid,
        id,
      )
    })
    setPhase('assets')
    inputs.assets = await projectAssets(repo, info, plan.root)
    const result = await execute(
      plan,
      { private: true, dependencies, overrides },
      info.viteLock,
      archive,
      flags,
      setPhase,
      inputs,
    )
    setPhase('complete')
    return result
  } catch (error) {
    run(
      'update setup_attempts set phase=?, diagnostic=?, screenshot=? where id=?',
      phase,
      (error.detail || error.message).slice(0, 10000),
      error.screenshot || null,
      id,
    )
    throw error
  }
}
// Bound the whole container separately from staging, startup and navigation.
// Large node_modules trees can spend over a minute copying under I/O load.
export function captureTimeout(plan) {
  if (!plan.command) return plan.install ? 220000 : 130000
  return 360000 + 40000 * plan.services.length + (plan.database ? 75000 : 0)
}

export async function execute(
  plan,
  manifest,
  viteLock,
  archive,
  flags,
  setPhase,
  inputs,
  session,
) {
  const volume = 'atlas-deps-' + randomUUID()
  const mount = 'type=volume,src=' + volume + ',dst=/opt/deps'
  const offline = flags.map((x) =>
    x
      .replace('rw,nosuid', 'rw,exec,nosuid')
      .replace('size=512m', 'size=2200m')
      .replace('1600m', '3500m'),
  )
  try {
    if (plan.lockedVite) {
      setPhase('build')
      check(
        plan.root === '.' &&
          !plan.install &&
          !plan.command &&
          !plan.patches.length,
        'locked Vite options',
      )
      if (!session) archive = await build(viteLock, archive, flags)
    }
    if (plan.install || plan.python.length) {
      setPhase('install')
      await cmd('docker', ['volume', 'create', volume])
      // No source, configuration, credentials or lifecycle hooks in the online step.
      for (const [script, input] of [
        ...(plan.install ? [['install.cjs', manifest]] : []),
        ...(plan.python.length ? [['python.cjs', plan.python]] : []),
      ]) {
        const npm = script === 'install.cjs'
        const output = await cmd(
          'docker',
          [
            ...flags
              .filter((x) => x !== '--network=none')
              .map((x) => x.replace('size=512m', 'size=1300m')),
            '--mount',
            mount,
            image,
            'node',
            script,
          ],
          npm && inputs.npmLock
            ? json({ ...input, atlasLock: JSON.parse(inputs.npmLock) })
            : json(input),
          250000,
        )
        if (npm && output.length) inputs.npmLock = output
      }
      offline.push('--mount', mount + ',readonly')
    }
    setPhase('launch')
    if (session) return await session({ offline, image, archive })
    const result = JSON.parse(
      await cmd(
        'docker',
        [...offline, image],
        Buffer.concat([
          Buffer.from(json({ ...inputs.assets, setup: plan }) + '\n'),
          archive,
        ]),
        captureTimeout(plan),
      ),
    )
    if (result.failure) {
      setPhase('render')
      const detail = json({
        ...result.failure,
        server: result.failure.server?.slice(-2000),
      })
      throw Object.assign(
        Error('No usable local interface. ' + detail.slice(0, 750)),
        { detail, screenshot: result.screenshot },
      )
    }
    if (!Array.isArray(result) || !result.length) throw Error('No screens')
    return result
  } finally {
    await cmd('docker', ['rm', '-f', flags[flags.indexOf('--name') + 1]]).catch(
      () => {},
    )
    if (plan.install || plan.python.length)
      await cmd('docker', ['volume', 'rm', volume]).catch(() => {})
  }
}
