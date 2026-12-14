const { execFileSync } = require('node:child_process'),
  fs = require('node:fs')
const input = fs.readFileSync(0)
let offset = input.indexOf(10) + 1
const header = JSON.parse(input.subarray(0, offset))
const { manifest = header, patches = [] } = header
fs.mkdirSync('/tmp/site')
process.chdir('/tmp/site')
function unpack(path, input) {
  fs.mkdirSync(path, { recursive: true })
  execFileSync('tar', ['xfz', '-', '--strip-components=1', '-C', path], {
    input,
  })
}
for (const [key, n] of Object.entries(manifest)) {
  unpack(key, input.subarray(offset, offset + n))
  offset += n
}
unpack('.', input.subarray(offset))
require('./setup.cjs').applyPatches('/tmp/site', '/tmp/site', patches)
execFileSync(
  'node',
  [
    'node_modules/vite/bin/vite.js',
    'build',
    '--mode',
    'site',
    '--outDir',
    '/tmp/output',
  ],
  { timeout: 65000, stdio: ['ignore', 'ignore', 'inherit'] },
)
execFileSync('tar', ['czf', '-', '-C', '/tmp', 'output'], {
  stdio: ['ignore', 'inherit', 'inherit'],
})
