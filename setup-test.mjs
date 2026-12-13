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
