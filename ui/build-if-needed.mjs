import { createHash } from 'node:crypto'
import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'

const require = createRequire(import.meta.url)
const stamp = 'ui/.next/atlas-export'
function digest(files) {
  const hash = createHash('sha256')
  for (const file of files.sort()) {
    const data = readFileSync(file)
    hash.update(JSON.stringify([file, data.length])).update(data)
  }
  return hash.digest('hex')
}

function files(dir, skip = []) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    if (skip.includes(entry.name)) return []
    const path = dir + '/' + entry.name
    return entry.isDirectory() ? files(path) : [path]
  })
}

function inputs() {
  const key = JSON.stringify([
    process.version,
    require('next/package.json').version,
    Object.entries(process.env)
      .filter(([key]) => /^(NODE_ENV$|NEXT_PUBLIC_)/.test(key))
      .sort(),
    digest([
      'package.json',
      'package-lock.json',
      ...files('ui', ['out', '.next', 'node_modules']).filter(
        (p) => !p.endsWith('-test.mjs'),
      ),
    ]),
  ])
  return createHash('sha256').update(key).digest('hex')
}

const before = inputs()
const outputs = () => digest(files('ui/out'))
if (
  existsSync(stamp) &&
  existsSync('ui/out/index.html') &&
  readFileSync(stamp, 'utf8') === before + outputs()
) {
  console.log('Reusing verified dashboard export')
} else {
  execFileSync('npm', ['run', 'build'], { stdio: 'inherit' })
  if (before !== inputs())
    throw Error('UI changed during build. Run the check again.')
  writeFileSync(stamp, before + outputs())
}
