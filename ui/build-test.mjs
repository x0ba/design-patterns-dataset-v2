import assert from 'node:assert/strict'
import { execFileSync, spawnSync } from 'node:child_process'
import fs from 'node:fs'
import { tmpdir } from 'node:os'
import test from 'node:test'

function fixture(t) {
  const cwd = fs.mkdtempSync(tmpdir() + '/atlas-ui-')
  t.after(() => fs.rmSync(cwd, { recursive: true, force: true }))
  const path = (file) => cwd + '/' + file
  const write = (file, content = '') => fs.writeFileSync(path(file), content)
  fs.mkdirSync(path('ui'))
  fs.mkdirSync(path('node_modules/.bin'), { recursive: true })
  fs.copyFileSync('build-ui.mjs', path('build-ui.mjs'))
  write('package.json', '{}')
  write('package-lock.json', '{}')
  write('node_modules/.package-lock.json', '{}')
  write('ui/page.jsx', 'first')
  write(
    'node_modules/.bin/next',
    `#!/usr/bin/env node
    const fs = require('node:fs')
    console.log('building', ...process.argv.slice(2))
    if (fs.existsSync('abort')) process.kill(process.pid, 'SIGTERM')
    if (fs.existsSync('edit')) fs.writeFileSync('ui/page.jsx', 'edited')
    fs.mkdirSync('ui/out', { recursive: true })
    fs.writeFileSync('ui/out/index.html', 'index')
    fs.writeFileSync('ui/out/app.js', 'chunk')
  `,
  )
  fs.chmodSync(path('node_modules/.bin/next'), 0o755)
  // A test invoked from a Git hook must never commit to the caller's repository.
  const baseEnv = Object.fromEntries(Object.entries(process.env).filter(([key]) => !key.startsWith('GIT_')))
  const git = (...args) => execFileSync('git', args, { cwd, stdio: 'pipe', env: baseEnv })
  git('init', '-q')
  const commit = () =>
    git(
      '-c',
      'user.name=Test',
      '-c',
      'user.email=test@example.com',
      'commit',
      '--allow-empty',
      '--no-gpg-sign',
      '-m',
      'fixture',
    )
  commit()
  function run(expected, args = ['--if-needed'], env = {}) {
    const result = spawnSync(process.execPath, ['build-ui.mjs', ...args], {
      cwd,
      encoding: 'utf8',
      env: { ...baseEnv, ...env },
    })
    assert.equal(result.status === 0, expected !== 'fail', result.stderr)
    if (expected !== 'fail')
      assert.match(
        result.stdout,
        expected === 'build' ? /building build ui --webpack/ : /Reusing verified dashboard export/,
      )
  }
  return { commit, run, write, path }
}

test('only a verified, unchanged export skips Next on launch', (t) => {
  const { commit, run, write, path } = fixture(t)
  run('build')
  run('reuse')
  run('build', ['--force'])
  run('reuse')
  write('ui/page.jsx', 'other')
  run('build')
  write('ui/.env.production', 'NEXT_PUBLIC_LABEL=x')
  run('build')
  write('package-lock.json', '{"changed":true}')
  run('build')
  write('node_modules/.package-lock.json', '{"changed":true}')
  run('build')
  write('node_modules/dependency.js', 'abc')
  run('build')
  write('node_modules/dependency.js', 'def')
  run('build')
  write('ui/out/app.js', 'wrong')
  run('build')
  fs.unlinkSync(path('ui/out/index.html'))
  run('build')
  fs.unlinkSync(path('ui/out/app.js'))
  run('build')
  write('.atlas-ui-build', 'damaged')
  run('build')
  commit()
  run('build')
  run('build', undefined, { NEXT_PUBLIC_LABEL: 'y' })
  run('reuse', undefined, { NEXT_PUBLIC_LABEL: 'y' })
})

test('abort, mid-build edits and external symlinks cannot authorize reuse', (t) => {
  const { run, write, path } = fixture(t)
  run('build')
  write('abort')
  run('fail', ['--force'])
  fs.unlinkSync(path('abort'))
  run('build')
  write('edit')
  run('fail', ['--force'])
  fs.unlinkSync(path('edit'))
  run('build')
  run('reuse')
  fs.symlinkSync('../../package.json', path('ui/out/link'))
  run('build')
  run('build')
  fs.unlinkSync(path('ui/out/link'))
  fs.symlinkSync('../package.json', path('ui/link'))
  run('build')
  run('build')
})
