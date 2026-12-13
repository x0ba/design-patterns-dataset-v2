const fs = require('node:fs'),
  path = require('node:path'),
  { spawn, execFileSync } = require('node:child_process')
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))
module.exports = async function setup(root, plan) {
  const cwd = fs.realpathSync(path.resolve(root, plan.root))
  if (cwd !== root && !cwd.startsWith(root + '/'))
    throw Error('Invalid project directory')
  if (plan.install) {
    fs.rmSync(cwd + '/node_modules', { force: true, recursive: true })
    execFileSync('cp', ['-a', '/opt/deps/node_modules', cwd + '/node_modules'])
  }
  for (const patch of plan.patches) {
    const file = path.resolve(cwd, patch.file)
    if (!file.startsWith(root + '/')) throw Error('Invalid patch path')
    fs.mkdirSync(path.dirname(file), { recursive: true })
    if (patch.find) {
      const source = fs.readFileSync(file, 'utf8')
      if (!source.includes(patch.find))
        throw Error('Patch target missing: ' + patch.file)
      fs.writeFileSync(
        file,
        source.replace(patch.find, () => patch.text),
      )
    } else fs.writeFileSync(file, patch.text, { flag: 'wx' })
  }
  if (!plan.command) return { root: cwd }
  const [bin, ...args] = plan.command
  const child = spawn(
    bin === 'npm' ? 'npm' : cwd + '/node_modules/.bin/' + bin,
    args,
    {
      cwd,
      stdio: ['ignore', 'pipe', 'pipe'],
      env: {
        ...process.env,
        HOME: '/tmp',
        PORT: '8000',
        HOST: '127.0.0.1',
        BROWSER: 'none',
        NEXT_TELEMETRY_DISABLED: '1',
        ASTRO_TELEMETRY_DISABLED: '1',
        npm_config_offline: 'true',
        ...plan.env,
      },
    },
  )
  let log = ''
  const collect = (data) => {
    log = (log + data).slice(-2400)
  }
  child.stdout.on('data', collect)
  child.stderr.on('data', collect)
  let failure
  child.on('error', (err) => {
    failure = err
  })
  for (let i = 0; i < 100 && child.exitCode === null && !failure; i++) {
    const up = await new Promise((resolve) => {
      const socket = require('node:net').connect(plan.port, '127.0.0.1')
      socket.on('connect', () => {
        socket.destroy()
        resolve(true)
      })
      socket.on('error', () => resolve(false))
    })
    if (up) return { root: cwd, child, logs: () => log }
    await sleep(400)
  }
  throw Error('Server failed: ' + (failure?.message || log))
}
