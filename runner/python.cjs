// Only normalized package names and optional exact versions. No repository files.
const { execFileSync } = require('node:child_process')
const packages = JSON.parse(require('node:fs').readFileSync(0))
execFileSync(
  'python3',
  [
    '-m',
    'pip',
    '--isolated',
    'install',
    '--target=/opt/deps/python',
    '--only-binary=:all:',
    '--no-cache-dir',
    '--disable-pip-version-check',
    '--index-url=https://pypi.org/simple',
    ...packages,
  ],
  { timeout: 150000, stdio: ['ignore', 'ignore', 'inherit'] },
)
