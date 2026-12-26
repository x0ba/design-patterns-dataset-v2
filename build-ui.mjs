import { execFileSync, spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import fs from 'node:fs'

const stamp = '.atlas-ui-build'

// Hash source and export bytes. For the much larger installed tree, track
// every entry's identity and change time, including in-place edits.
function add(hash, path, modules) {
  const stat = fs.lstatSync(path, { bigint: true })
  // Next creates and replaces .next and out directly under ui.
  if (path !== 'ui')
    hash.update(JSON.stringify([path, String(stat.ino), String(stat.ctimeNs), String(stat.size)]))
  if (stat.isDirectory()) {
    for (const name of fs.readdirSync(path).sort()) {
      if (path === 'ui' && (name === '.next' || name === 'out')) continue
      add(hash, path + '/' + name, modules)
    }
  } else if (stat.isFile()) {
    if (!modules) hash.update(fs.readFileSync(path))
  } else if (modules && stat.isSymbolicLink() && fs.realpathSync(path).startsWith(modules + '/')) {
    hash.update(fs.readlinkSync(path))
  } else {
    throw Error('Untracked UI input or output: ' + path)
  }
}

function inputs() {
  try {
    const hash = createHash('sha256')
    const modules = fs.realpathSync('node_modules')
    add(hash, modules, modules)
    add(hash, fs.realpathSync(process.execPath), modules)
    for (const path of ['package.json', 'package-lock.json', 'build-ui.mjs', 'ui']) add(hash, path)
    for (const name of fs.readdirSync('.').sort()) {
      if (/^(?:\.env|\.npmrc|\.?browserslist|\.?postcss|\.?babel)/.test(name)) add(hash, name)
    }
    const head = execFileSync('git', ['rev-parse', '--verify', 'HEAD'], { encoding: 'utf8', stdio: 'pipe' })
    // Ignore shell and npm invocation details that differ between launchers.
    const ignore = new Set([
      '_',
      'SHLVL',
      'OLDPWD',
      'TERM_SESSION_ID',
      'ITERM_SESSION_ID',
      'npm_command',
      'npm_lifecycle_event',
      'npm_lifecycle_script',
    ])
    const env = Object.entries(process.env)
      .filter(([name]) => !ignore.has(name))
      .sort()
    hash.update(
      JSON.stringify([
        process.cwd(),
        head,
        process.execPath,
        process.versions,
        process.platform,
        process.arch,
        env,
      ]),
    )
    return hash.digest('hex')
  } catch {
    return null
  }
}

function outputs() {
  try {
    const index = fs.lstatSync('ui/out/index.html')
    if (!index.isFile() || !index.size) return null
    const hash = createHash('sha256')
    add(hash, 'ui/out')
    return hash.digest('hex')
  } catch {
    return null
  }
}

function current(input) {
  try {
    const output = outputs()
    return output && fs.lstatSync(stamp).isFile() && fs.readFileSync(stamp, 'utf8') === input + output
  } catch {
    return false
  }
}

const [mode, ...args] = process.argv.slice(2)
const before = args.length ? null : inputs()
if (mode === '--if-needed' && before && current(before)) {
  console.log('Reusing verified dashboard export')
} else {
  // Unlink before invoking Next, even for forced builds. An interruption
  // leaves no valid digest. A concurrent rebuild unlinks our descriptor too.
  fs.rmSync(stamp, { force: true })
  const fd = fs.openSync(stamp, 'wx', 0o600)
  const result = spawnSync('node_modules/.bin/next', ['build', 'ui', '--webpack', ...args], {
    stdio: 'inherit',
  })
  if (result.error) throw result.error
  if (result.status !== 0) process.exit(result.status ?? 1)
  if (before) {
    if (inputs() !== before) throw Error('UI inputs changed during build. Run the build again.')
    const output = outputs()
    if (output) fs.writeFileSync(fd, before + output)
  }
  fs.closeSync(fd)
}
