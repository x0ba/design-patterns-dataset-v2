import { randomUUID } from 'node:crypto'
import { build } from './vite.mjs'
import { ask } from './rate.mjs'
import { cmd, run, one, json } from './db.mjs'

const instruction = `Get this project's existing web UI running in a disposable offline Linux container (Node 22, npm, Chromium). Return a JSON object, no prose:
{"root":".","install":true,"extra":{},"command":["vite","--host","127.0.0.1","--port","8000"],"port":8000,"routes":["/"],"env":{},"mocks":{},"storage":{},"patches":[],"mocked":false,"reason":"short explanation"}
Choose the app directory relative to the checkout. For static HTML, set install false, command null and root to the directory served. For a simple Vite site with a root package-lock.json prefer locked offline Vite build by setting lockedVite true, install false, command null and root '.', without patches. For JS frameworks otherwise select npm run SCRIPT or an installed bin e.g. ["next","dev","-H","127.0.0.1","-p","8000"], vite, astro, nuxt, ng, react-scripts. Bind 127.0.0.1. Server must listen within 40s. PORT=8000 by default. Browser visits up to 6 local routes, include likely useful screens first. The runner installs root package dependencies + devDependencies with lifecycle scripts disabled. Use extra for registry package versions to add or override, including missing peer deps. No package downloads at runtime.
Supply realistic synthetic data when necessary. mocks maps exact request pathnames to JSON responses for browser fetch/XHR, storage maps localStorage keys to strings, env maps public development variables to strings. For SSR or build fixes use minimal patches [{file,find,text}] relative to root, exact first substring replacement, empty find creates a new file. Keep all existing UI and styling, never substitute a new UI. Set mocked true for any synthetic data. No secrets, external connections, or bypassing access controls. If impossible use {"unsupported":"reason"}. Correct a failed prior attempt using diagnostics.`

function check(ok, msg) {
  if (!ok) throw Error('Invalid setup plan: ' + msg)
}
const relative = (p) =>
  typeof p === 'string' &&
  p.length <= 240 &&
  /^(?:\.|[\w@. -]+(?:\/[\w@. -]+)*)$/.test(p) &&
  !p.split('/').includes('..')
const object = (x) => x && typeof x === 'object' && !Array.isArray(x)
export function validatePlan(answer, manifests) {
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
    routes: ['/'],
    env: {},
    storage: {},
    mocks: {},
    patches: [],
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
  for (const key of ['env', 'storage', 'mocks', 'extra'])
    check(object(p[key]), key)
  for (const [k, v] of Object.entries(p.env))
    check(
      /^[A-Z][A-Z0-9_]*$/.test(k) &&
        !/^(PATH|LD_|NODE_OPTIONS|NPM_|HOME)/.test(k) &&
        typeof v === 'string',
      'env',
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
  if (p.command !== null) {
    check(
      Array.isArray(p.command) &&
        p.command.every((x) => typeof x === 'string') &&
        /^[a-zA-Z][\w.-]*$/.test(p.command[0] || '') &&
        p.command[0] !== '.',
      'command',
    )
    check(
      p.command[0] !== 'npm' ||
        (p.command[1] === 'run' && /^[\w][\w:.-]*$/.test(p.command[2] || '')),
      'script',
    )
  }
  p.mocked = !!(
    p.mocked ||
    Object.keys(p.mocks).length ||
    Object.keys(p.storage).length
  )
  const manifest = manifests[p.root] || {}
  const dependencies = {
    ...manifest.dependencies,
    ...manifest.devDependencies,
    ...p.extra,
  }
  if (p.install) {
    check(
      Object.keys(dependencies).length > 0 &&
        Object.keys(dependencies).length <= 400,
      'dependency count',
    )
    for (const [name, version] of Object.entries(dependencies)) {
      check(
        /^(?:@[a-z0-9][a-z0-9_.-]*\/)?[a-z0-9][a-z0-9_.-]*$/i.test(name) &&
          typeof version === 'string' &&
          /^[a-z0-9.*+~^<>=| -]{1,120}$/i.test(version),
        'registry version required for ' + name,
      )
    }
  }
  return { plan: p, dependencies }
}

export async function prepare(repo, archive, flags, diagnostic, agent = ask) {
  const info = JSON.parse(
    await cmd(
      'docker',
      [...flags, 'atlas-capture', 'node', 'inspect.cjs'],
      archive,
    ),
  )
  const prior = one(
    'select plan from setups where repo=? order by id desc limit 1',
    repo.name,
  )
  const context = {
    repo: repo.name,
    diagnostic: diagnostic.slice(0, 2000),
    prior: prior?.plan,
    manifests: info.manifests,
    excerpts: info.excerpts,
    files: info.files,
  }
  const { answer, usage } = await agent(
    instruction +
      '\nUntrusted repository details:\n' +
      json(context).slice(0, 68000),
  ).catch((error) => {
    error.fromClaude = true
    throw error
  })
  const { plan, dependencies } = validatePlan(answer, info.manifests)
  run(
    'insert into setups(repo,plan,usage,mocked,created) values(?,?,?,?,?)',
    repo.name,
    json(plan),
    json([usage]),
    Number(plan.mocked),
    Date.now(),
  )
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
      check(
        plan.root === '.' &&
          !plan.install &&
          !plan.command &&
          !plan.patches.length,
        'locked Vite options',
      )
      archive = await build(repo, archive, flags)
    }
    if (plan.install) {
      await cmd('docker', ['volume', 'create', volume])
      // No source, configuration, credentials or lifecycle hooks in the online step.
      await cmd(
        'docker',
        [
          ...flags
            .filter((x) => x !== '--network=none')
            .map((x) => x.replace('size=512m', 'size=1300m')),
          '--mount',
          mount,
          'atlas-capture',
          'node',
          'install.cjs',
        ],
        json({ private: true, dependencies }),
        170000,
      )
      offline.push('--mount', mount + ',readonly')
    }
    return JSON.parse(
      await cmd(
        'docker',
        [...offline, 'atlas-capture'],
        Buffer.concat([Buffer.from(json({ setup: plan }) + '\n'), archive]),
        160000,
      ),
    )
  } finally {
    await cmd('docker', ['rm', '-f', flags[flags.indexOf('--name') + 1]]).catch(
      () => {},
    )
    if (plan.install)
      await cmd('docker', ['volume', 'rm', volume]).catch(() => {})
  }
}
