// Only sanitized registry dependency names and versions reach this container.
const fs = require('node:fs'),
  { execFileSync } = require('node:child_process')
process.chdir('/opt/deps')
fs.mkdirSync('node_modules', { recursive: true })
fs.writeFileSync('package.json', fs.readFileSync(0))
execFileSync(
  'npm',
  [
    'install',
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
