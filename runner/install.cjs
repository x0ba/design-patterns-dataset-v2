// Only sanitized registry specs and locks generated here reach this container.
const fs = require('node:fs'),
  { execFileSync } = require('node:child_process')
process.chdir('/opt/deps')
fs.mkdirSync('node_modules', { recursive: true })
const { atlasLock, ...manifest } = JSON.parse(fs.readFileSync(0))
// npm applies a bare override throughout the parent's subtree. Only match
// ranges that accept the pin, e.g. Angular needs middleware 4 while its
// webpack-dev-server needs a nested copy of middleware 3.
for (const [parent, pins] of Object.entries(manifest.overrides || {})) {
  manifest.overrides[parent] = Object.fromEntries(
    Object.entries(pins).map(([name, version]) => [
      name + '@' + version,
      version,
    ]),
  )
}
fs.writeFileSync('package.json', JSON.stringify(manifest))
if (atlasLock) fs.writeFileSync('package-lock.json', JSON.stringify(atlasLock))
execFileSync(
  'npm',
  [
    atlasLock ? 'ci' : 'install',
    '--ignore-scripts',
    '--loglevel=error',
    '--no-audit',
    '--no-fund',
    '--legacy-peer-deps',
    '--no-update-notifier',
    '--fetch-retries=1',
    '--cache=/tmp/npm',
    '--registry=https://registry.npmjs.org',
  ],
  { timeout: 235000, stdio: ['ignore', 'ignore', 'inherit'] },
)
if (!atlasLock) process.stdout.write(fs.readFileSync('package-lock.json'))
