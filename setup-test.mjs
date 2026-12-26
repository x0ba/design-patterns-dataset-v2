// Optional Docker integration tests. Use a deterministic planner, never a paid API.
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import { execFileSync } from 'node:child_process'
const dir = fs.mkdtempSync(os.tmpdir() + '/atlas-setup-')
process.env.ATLAS_DATA = dir
const { prepare } = await import('./setup.mjs')
const { db, one } = await import('./db.mjs')
test.after(() => {
  db.close()
  fs.rmSync(dir, { recursive: true, force: true })
})
const vite = { vite: '6.4.1' }
const index =
  '<div id="app"></div><script type="module" src="/main.jsx"></script>'
const react = { react: '19.2.4', 'react-dom': '19.2.4' }
const cases = [
  [
    'react',
    { ...vite, ...react },
    {
      'index.html': index,
      'main.jsx': `import React from 'react';import {createRoot} from 'react-dom/client';fetch('/api').then(r=>r.json()).then(data=>createRoot(document.getElementById('app')).render(<h1>{data.title}</h1>))`,
    },
  ],
  [
    'svelte',
    { ...vite, svelte: '5.38.0', '@sveltejs/vite-plugin-svelte': '5.1.1' },
    {
      'index.html': index,
      'main.jsx':
        "import {mount} from 'svelte';import App from './App.svelte';mount(App,{target:document.getElementById('app')})",
      'App.svelte': '<h1>Atlas svelte</h1>',
      'vite.config.js':
        "import {svelte} from '@sveltejs/vite-plugin-svelte';export default {plugins:[svelte()]};",
    },
  ],
  [
    'next',
    { ...react, next: '15.5.12' },
    {
      'pages/index.jsx':
        'export default function Page(){return <h1>Atlas next</h1>}',
    },
  ],
]
for (const [name, deps, files] of cases)
  test(name + ' setup', async () => {
    const base = dir + '/' + name + '/web'
    fs.mkdirSync(base, { recursive: true })
    fs.writeFileSync(
      base + '/package.json',
      JSON.stringify({ type: 'module', dependencies: deps }),
    )
    for (const [f, code] of Object.entries(files)) {
      fs.mkdirSync(base + '/' + f.split('/').slice(0, -1).join('/'), {
        recursive: true,
      })
      fs.writeFileSync(base + '/' + f, code)
    }
    const archive = execFileSync('tar', ['czf', '-', '-C', dir, name])
    const flags = [
      'run',
      '--rm',
      '-i',
      '--name',
      'atlas-test-' + process.pid + '-' + name,
      '--network=none',
      '--memory=1600m',
      '--cpus=2',
      '--read-only',
      '--tmpfs',
      '/tmp:rw,nosuid,nodev,size=512m',
      '--cap-drop=ALL',
      '--security-opt=no-new-privileges',
      '--pids-limit=256',
    ]
    const result = await prepare(
      { name },
      archive,
      flags,
      '',
      async (prompt) => {
        assert.match(prompt, /web\/package.json/)
        return {
          answer: {
            install: true,
            root: 'web',
            command:
              name === 'next'
                ? ['next', 'dev', '-p', '8000', '-H', '127.0.0.1']
                : ['vite', '--port', '8000', '--host', '127.0.0.1'],
            mocks: name === 'react' ? { '/api': { title: 'Atlas react' } } : {},
          },
          usage: {},
        }
      },
    )
    assert.ok(result[0].text.includes('Atlas ' + name), result[0].text)
    assert.ok(
      result[0].dom.some(
        ([, , tag, , text]) => tag === 'h1' && text === 'Atlas ' + name,
      ),
    )
    assert.equal(
      one('select mocked from setups where repo=?', name).mocked,
      Number(name === 'react'),
    )
  })

async function fixture(
  name,
  files,
  plan,
  agent = async () => ({ answer: plan, usage: {} }),
  focus,
) {
  const base = dir + '/' + name
  for (const [file, body] of Object.entries(files)) {
    fs.mkdirSync(base + '/' + file.split('/').slice(0, -1).join('/'), {
      recursive: true,
    })
    fs.writeFileSync(base + '/' + file, body)
  }
  const archive = execFileSync('tar', ['czf', '-', '-C', dir, name])
  const flags = [
    'run',
    '--rm',
    '-i',
    '--name',
    'atlas-fixture-' + process.pid + '-' + name,
    '--network=none',
    '--memory=1600m',
    '--cpus=2',
    '--read-only',
    '--tmpfs',
    '/tmp:rw,nosuid,nodev,size=512m',
    '--cap-drop=ALL',
    '--security-opt=no-new-privileges',
    '--pids-limit=256',
  ]
  if (focus) flags.push('-e', 'ATLAS_FOCUS=' + focus, '-e', 'SCREENS=2')
  return prepare({ name, focus }, archive, flags, '', agent)
}
test('workspace starts using system Node, waits for delayed UI and sets locale', async () => {
  const [screen] = await fixture(
    'workspace',
    {
      'web/package.json': JSON.stringify({
        dependencies: { widget: 'workspace:*' },
        scripts: { dev: 'node server.js' },
      }),
      'lib/package.json': JSON.stringify({ name: 'widget', main: 'index.js' }),
      'lib/index.js': "module.exports='Hydrated'",
      'web/server.js': `require('http').createServer((req,res)=>{res.setHeader('Content-Type','text/html');res.end('<main>Loading</main><script>setTimeout(()=>document.querySelector("main").innerText="'+require('widget')+' "+navigator.language,3200)</script>')}).listen(8000)`,
    },
    { root: 'web', install: true, command: ['yarn', 'dev'] },
  )
  assert.equal(screen.text, 'Hydrated en-US')
})

test('capture and edits keep incompatible nested versions and the original setup', async () => {
  const { capture } = await import('./collect.mjs')
  const { job, run } = await import('./db.mjs')
  const { readInputs } = await import('./preparation.mjs')
  const { session, folder, baseline } =
    await import('./counterfactual/render.mjs')
  const repo = 'test/nested'
  const sha = 'b'.repeat(40)
  const root = dir + '/nested/web'
  fs.mkdirSync(root, { recursive: true })
  fs.writeFileSync(
    root + '/package.json',
    JSON.stringify({
      dependencies: { 'eslint-scope': '^5.1.0' },
    }),
  )
  // eslint-scope needs estraverse 4 while its child esrecurse needs 5.
  fs.writeFileSync(
    root + '/package-lock.json',
    JSON.stringify({
      lockfileVersion: 2,
      packages: {
        'node_modules/eslint-scope': {
          version: '5.1.1',
          dependencies: { estraverse: '^4.1.1', esrecurse: '^4.3.0' },
        },
        'node_modules/estraverse': { version: '4.2.0' },
        'node_modules/esrecurse': { version: '4.3.0' },
      },
    }),
  )
  fs.writeFileSync(
    root + '/server.js',
    `
    const load = require('node:module').createRequire
    const outer = load(require.resolve('eslint-scope'))
    const inner = load(outer.resolve('esrecurse'))
    const versions = [outer,inner].map(r=>r('estraverse/package.json').version)
    let cold = true
    require('http').createServer((req,res)=>{
      if (cold) { cold = false; res.writeHead(503); return res.end('Building') }
      res.setHeader('Content-Type','text/html')
      res.end('<h1>'+versions.join(' ')+'</h1><input placeholder="Search">')
    }).listen(8000)
  `,
  )
  execFileSync('tar', ['czf', folder + '/' + sha + '.tgz', '-C', dir, 'nested'])
  run('insert into repos(name,sha,limitN) values(?,?,1)', repo, sha)
  const id = job(1, 'setup', repo)
  await capture(one('select * from jobs where id=?', id), {}, async () => ({
    answer: { root: 'web', install: true, command: ['node', 'server.js'] },
    usage: {},
  }))
  run("insert into setups(repo,plan) values(?, '{}')", repo)
  const s = one(
    `select s.*,p.setup from screens s join screen_setups p on p.screen=s.id
    where s.repo=?`,
    repo,
  )
  s.sha = sha
  assert.ok(readInputs(s).npmLock.length)
  await session(
    s,
    {
      id: 'text-field',
      p: [
        [0, 0],
        [400, 200],
      ],
    },
    async ({ render, sources }) => {
      const before = await render()
      assert.match(before.text, /^4\.2\.0 5\./)
      assert.equal((await baseline(s, before)).exact, true)
      assert.match(sources['server.js'], /Search/)
      const after = await render([
        { file: 'server.js', find: 'Search', text: 'Filter' },
      ])
      assert.equal(after.evidence.field.placeholder, 'Filter')
      assert.equal(after.evidence.typed, true)
    },
  )
})

test('static edits preserve generated content and detect a field frame around a clear button', async () => {
  const { session, folder } = await import('./counterfactual/render.mjs')
  const sha = 'c'.repeat(40)
  fs.mkdirSync(dir + '/wrapped')
  fs.writeFileSync(
    dir + '/wrapped/index.html',
    `<style>body{margin:0}div{width:240px;height:40px}input{border:0}</style>
     <div><input placeholder="Search"><button>Clear</button></div>
     <output></output><script>document.querySelector("output").innerText=Math.random()</script>`,
  )
  execFileSync('tar', [
    'czf',
    folder + '/' + sha + '.tgz',
    '-C',
    dir,
    'wrapped',
  ])
  await session(
    { repo: 'test/wrapped', sha, route: '/', dom: [] },
    {
      id: 'text-field',
      p: [
        [0, 0],
        [240, 40],
      ],
    },
    async ({ render }) => {
      const before = await render()
      const after = await render([
        {
          file: 'index.html',
          find: '<div>',
          text: '<div style="outline:1px solid">',
        },
      ])
      assert.equal(after.text, before.text)
      assert.equal(before.evidence.field.outlined, false)
      assert.equal(after.evidence.field.outlined, true)
      assert.equal(after.evidence.typed, true)
    },
  )
})

test('cold navigation allows a 60s bundle and 36s mount within one browser budget', async (t) => {
  const { browserDeadline, navigate } = await import('./runner/navigation.cjs')
  t.mock.timers.enable({ apis: ['Date'], now: 0 })
  const deadline = browserDeadline(true)
  let stable = 0
  const page = {
    async goto(url, { timeout }) {
      assert.equal(timeout, 105000)
      t.mock.timers.tick(60000)
      return { status: () => 200 }
    },
    async addStyleTag() {},
    async waitForTimeout(ms) {
      t.mock.timers.tick(ms)
    },
    async evaluate() {
      if (Date.now() < 96000) return null
      stable++
      return 'mounted'
    },
  }
  await navigate(page, '/menu', {}, true, deadline)
  assert.equal(deadline, 150000)
  assert.equal(stable, 4)
  assert.ok(Date.now() < deadline)
})

test('server replays wait for a cold bundle and a late-mounted field', async () => {
  const { session, folder } = await import('./counterfactual/render.mjs')
  const repo = 'test/cold-start'
  const sha = 'a'.repeat(40)
  const setup = db
    .prepare('insert into setups(repo,plan) values(?,?)')
    .run(
      repo,
      JSON.stringify({ command: ['node', 'server.js'] }),
    ).lastInsertRowid
  fs.mkdirSync(dir + '/cold-start')
  // Cover real script loading and a late mount here. The clock test above
  // crosses the old 45s navigation and 95s overall limits on every run.
  const slow = process.env.ATLAS_TEST_COLD_START === '1'
  fs.writeFileSync(
    dir + '/cold-start/server.js',
    `require('http').createServer((req, res) => {
      if (req.url === '/bundle.js') {
        res.setHeader('Content-Type', 'text/javascript')
        const bundle = 'setTimeout(() => document.body.innerHTML = "<input placeholder=Search>", ${slow ? 36000 : 750})'
        setTimeout(() => res.end(bundle), ${slow ? 60000 : 500})
      } else {
        res.setHeader('Content-Type', 'text/html')
        res.end('<div id="root"></div><script defer src="/bundle.js"></script>')
      }
    }).listen(8000)`,
  )
  execFileSync('tar', [
    'czf',
    folder + '/' + sha + '.tgz',
    '-C',
    dir,
    'cold-start',
  ])
  const screen = await session(
    { repo, sha, setup, route: '/menu', dom: [] },
    {
      id: 'text-field',
      p: [
        [0, 0],
        [300, 100],
      ],
    },
    ({ render }) => render(),
  )
  assert.equal(screen.route, '/menu')
  assert.equal(screen.evidence.field.placeholder, 'Search')
  assert.equal(screen.evidence.typed, true)
})

test('Python wheel service and PHP connect to an ephemeral MariaDB', async () => {
  const [screen] = await fixture(
    'services',
    {
      'api.py':
        "from flask import Flask\napp=Flask(__name__)\n@app.route('/')\ndef index(): return 'Python'\napp.run(port=8100)",
      'index.php': `<h1><?php echo file_get_contents('http://127.0.0.1:8100/').' '.(new mysqli('127.0.0.1','root','','app'))->query('SELECT title FROM docs')->fetch_row()[0]; ?></h1>`,
    },
    {
      python: ['flask==3.1.0'],
      services: [{ command: ['python3', 'api.py'], port: 8100 }],
      database: {
        name: 'app',
        sql: "CREATE TABLE docs(title text); INSERT INTO docs VALUES ('MariaDB');",
      },
      command: ['php', '-S', '127.0.0.1:8000'],
    },
  )
  assert.equal(screen.text, 'Python MariaDB')
})
test('records rejected plans and passes render evidence to subsequent attempts', async () => {
  const files = {
    'index.html':
      '<vite-error-overlay></vite-error-overlay><script>throw Error("bad render")</script>',
    '.assets/example.png': 'fixture',
  }
  await assert.rejects(
    fixture('diagnostics', files, { command: ['npm', 'install'] }),
    /script/,
  )
  assert.equal(
    one("select phase from setup_attempts where repo='diagnostics'").phase,
    'validation',
  )
  await assert.rejects(
    fixture('diagnostics', files, {}, async (prompt) => {
      assert.match(prompt, /Invalid setup plan/)
      assert.match(prompt, /\.assets\/example.png/)
      return { answer: {}, usage: {} }
    }),
    /No usable/,
  )
  await assert.rejects(
    fixture('diagnostics', files, {}, async (prompt, screen, shot) => {
      assert.match(prompt, /bad render/)
      assert.ok(shot.length > 100)
      throw Error('checked evidence')
    }),
    /checked evidence/,
  )
})
test('Node server fetch mocks stay offline and only seed an empty editor', async () => {
  const [screen] = await fixture(
    'editor',
    {
      'server.js': `require('http').createServer(async(req,res)=>{
      if (!process.env.NODE_OPTIONS.includes('--openssl-legacy-provider')) throw Error('Missing legacy provider')
      const data=await (await fetch('https://example.org/data')).json()
      res.setHeader('Content-Type','text/html')
      res.end('<h1>'+data.title+'</h1><div contenteditable="true"></div>')
    }).listen(8000)`,
    },
    {
      command: ['node', 'server.js'],
      env: { NODE_OPTIONS: '--openssl-legacy-provider' },
      serverMocks: { 'https://example.org/data': { title: 'Notes' } },
      editorText: 'Example document',
    },
  )
  assert.match(screen.text, /Notes/)
  assert.match(screen.text, /Example document/)
  assert.equal(one("select mocked from setups where repo='editor'").mocked, 1)
})

test('static .htm pages recover when reduced motion leaves the body transparent', async () => {
  const [screen] = await fixture(
    'motion',
    {
      'index.htm':
        '<style>@media (prefers-reduced-motion: reduce) {body {opacity:0}}</style><button>Open editor</button>',
    },
    {},
  )
  assert.equal(screen.text, 'Open editor')
})

test('offline installs use compatible lock versions and omit auto-loaded plugins', async () => {
  for (const version of [1, 3]) {
    const locked = {
      version: '7.5.4',
      resolved: 'https://example.invalid/ignored.tgz',
    }
    const [screen] = await fixture(
      'locked-' + version,
      {
        'client/package.json': JSON.stringify({
          dependencies: { semver: '^7.5.0' },
          devDependencies: { 'unused-plugin': '1.0.0' },
        }),
        'client/package-lock.json': JSON.stringify({
          lockfileVersion: version,
          ...(version === 1
            ? { dependencies: { semver: locked } }
            : { packages: { 'node_modules/semver': locked } }),
        }),
        'shared/version.cjs':
          "module.exports = require('semver/package.json').version",
        'client/server.cjs': `const version = require('../shared/version.cjs')
        if (require('./package.json').devDependencies['unused-plugin']) throw Error('Plugin still declared')
        require('http').createServer((req,res)=>{res.setHeader('Content-Type','text/html');res.end('<h1>'+version+'</h1>')}).listen(8000)`,
      },
      {
        root: 'client',
        install: true,
        command: ['node', 'server.cjs'],
        omit: ['unused-plugin'],
      },
    )
    assert.equal(screen.text, '7.5.4')
  }
})

test('capture opens only a matching demo before recording DOM and pixels', async () => {
  const [demo, form] = await fixture(
    'reveal',
    {
      'index.html': `<button onclick="document.querySelector('output').textContent='Saved'">Show toast</button><output></output>`,
      'form.html': `<form><button type="button" onclick="this.textContent='Clicked'">Show toast</button></form>`,
    },
    {},
    async (prompt) => {
      assert.match(prompt, /"preferredView":\{"name":"Toast"/)
      return { answer: { routes: ['/', '/form.html'] }, usage: {} }
    },
    'toast',
  )
  assert.deepEqual(demo.interaction, { method: 'click', label: 'Show toast' })
  assert.match(demo.text, /Saved/)
  assert.ok(demo.dom.some(([, , , , text]) => text === 'Saved'))
  assert.equal(form.interaction, undefined)
  assert.doesNotMatch(form.text, /Clicked/)
})
