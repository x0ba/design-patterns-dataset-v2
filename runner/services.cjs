const fs = require('node:fs')
const path = require('node:path')
const { spawn, execFileSync } = require('node:child_process')
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

async function launch(command, port, cwd, env, logs, seconds = 40) {
  const [bin, ...args] = command
  const system = {
    node: process.execPath,
    npm: path.join(path.dirname(process.execPath), 'npm'),
    php: '/usr/bin/php',
    python: '/usr/bin/python3',
    python3: '/usr/bin/python3',
    mariadbd: '/usr/sbin/mariadbd',
  }
  const file = Object.hasOwn(system, bin)
    ? system[bin]
    : path.join(cwd, 'node_modules/.bin', bin)
  try {
    fs.accessSync(file, fs.constants.X_OK)
  } catch {
    throw Error('Missing executable: ' + file)
  }
  const child = spawn(file, args, {
    cwd,
    env,
    stdio: ['ignore', 'pipe', 'pipe'],
  })
  child.stdout.on('data', logs)
  child.stderr.on('data', logs)
  let failure
  child.on('error', (err) => {
    failure = err
  })
  const deadline = Date.now() + seconds * 1000
  while (
    Date.now() < deadline &&
    child.exitCode === null &&
    !child.signalCode &&
    !failure
  ) {
    const up = await new Promise((resolve) => {
      const socket = require('node:net').connect(port, '127.0.0.1')
      socket.on('connect', () => {
        socket.destroy()
        resolve(true)
      })
      socket.on('error', () => resolve(false))
    })
    if (up) return child
    await sleep(400)
  }
  const reason =
    failure?.message ||
    (child.signalCode
      ? 'terminated by ' + child.signalCode
      : child.exitCode !== null
        ? 'exited with code ' + child.exitCode
        : 'timed out waiting ' + seconds + 's for the port to open')
  child.kill()
  throw Error('Server failed: ' + bin + ' on ' + port + ' ' + reason)
}

module.exports = async function services(plan, cwd) {
  let log = ''
  const collect = (data) => {
    log = (log + data).slice(-4000)
  }
  const env = {
    ...process.env,
    HOME: '/tmp',
    PORT: String(plan.port),
    HOST: '127.0.0.1',
    BROWSER: 'none',
    NEXT_TELEMETRY_DISABLED: '1',
    ASTRO_TELEMETRY_DISABLED: '1',
    npm_config_offline: 'true',
    PYTHONPATH: '/opt/deps/python',
    PYTHONDONTWRITEBYTECODE: '1',
    ...plan.env,
  }
  if (Object.keys(plan.serverMocks || {}).length) {
    env.ATLAS_FETCH_MOCKS = JSON.stringify(plan.serverMocks)
    env.NODE_OPTIONS = [env.NODE_OPTIONS, '--require=/opt/atlas/mock-fetch.cjs']
      .filter(Boolean)
      .join(' ')
  }
  const children = []
  try {
    if (plan.database) {
      execFileSync(
        'mariadb-install-db',
        [
          '--no-defaults',
          '--datadir=/tmp/db',
          '--auth-root-authentication-method=normal',
          '--skip-test-db',
        ],
        { env, timeout: 20000 },
      )
      children.push(
        await launch(
          [
            'mariadbd',
            '--no-defaults',
            '--datadir=/tmp/db',
            '--socket=/tmp/db.sock',
            '--pid-file=/tmp/db.pid',
            '--bind-address=127.0.0.1',
            '--port=3306',
          ],
          3306,
          cwd,
          env,
          collect,
        ),
      )
      execFileSync(
        'mariadb',
        [
          '--no-defaults',
          '--socket=/tmp/db.sock',
          '--default-character-set=utf8mb4',
          '-uroot',
        ],
        {
          env,
          timeout: 15000,
          input:
            'CREATE DATABASE ' +
            plan.database.name +
            ' CHARACTER SET utf8mb4; USE ' +
            plan.database.name +
            ';\n' +
            (plan.database.sql || ''),
        },
      )
    }
    for (const service of plan.services || []) {
      children.push(
        await launch(
          service.command,
          service.port,
          cwd,
          { ...env, PORT: String(service.port) },
          collect,
        ),
      )
    }
    // The main server can compile its entire browser bundle before binding.
    const child = await launch(plan.command, plan.port, cwd, env, collect, 90)
    return {
      root: cwd,
      child,
      logs: () => log,
      stop: () => {
        for (const c of [...children, child]) c.kill()
      },
    }
  } catch (e) {
    for (const c of children) c.kill()
    // The host keeps the first 1200 characters. Keep the final diagnostic
    // within that window even if the build emitted pages of warnings.
    const lines = log.trim().split('\n')
    const cause = lines.findLastIndex((line) =>
      /\b(error|exception|fatal)\b/i.test(line),
    )
    const detail =
      cause < 0
        ? log.trim().slice(-1000)
        : lines.slice(cause).join('\n').slice(0, 1000)
    throw Error([e.message, detail].filter(Boolean).join('\n'))
  }
}
