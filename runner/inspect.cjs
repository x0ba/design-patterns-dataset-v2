const fs = require('node:fs'),
  { execFileSync } = require('node:child_process')
fs.mkdirSync('/tmp/source')
process.chdir('/tmp/source')
execFileSync('tar', ['xfz', '-', '--strip-components=1'], {
  stdio: ['inherit', 'ignore', 'inherit'],
})
const files = [],
  manifests = {},
  excerpts = {}
function walk(dir, depth) {
  if (depth > 12 || files.length >= 12000) return
  for (const entry of fs.readdirSync(dir || '.', { withFileTypes: true })) {
    if (files.length >= 12000) break
    const name = dir ? dir + '/' + entry.name : entry.name
    if (
      entry.name.startsWith('.') ||
      entry.name === 'node_modules' ||
      name.length > 240
    )
      continue
    if (entry.isDirectory()) walk(name, depth + 1)
    if (!entry.isFile()) continue
    if (
      /\.(html?|[cm]?[jt]sx?|vue|svelte|astro|css|json|md|py|php|rb|go|toml|yaml)$/i.test(
        name,
      )
    )
      files.push(name)
    if (
      entry.name === 'package.json' &&
      Object.keys(manifests).length < 60 &&
      fs.statSync(name).size < 200000
    ) {
      try {
        const { scripts, dependencies, devDependencies } = JSON.parse(
          fs.readFileSync(name, 'utf8'),
        )
        manifests[dir || '.'] = { scripts, dependencies, devDependencies }
      } catch {}
    }
  }
}
walk('', 0)
files.sort((a, b) => a.length - b.length)
for (const f of files.filter((f) =>
  /(^|\/)(main|app|index|page|\+page|readme|api|client|router|routes|vite.config|next.config|svelte.config)\./i.test(
    f,
  ),
)) {
  if (JSON.stringify(excerpts).length > 26000) break
  if (fs.statSync(f).size < 150000)
    excerpts[f] = fs.readFileSync(f, 'utf8').slice(0, 2500)
}
console.log(JSON.stringify({ files: files.slice(0, 600), manifests, excerpts }))
