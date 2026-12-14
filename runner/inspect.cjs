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
      ['.git', '.ssh', '.aws', '.npm', '.cache', '.venv'].includes(
        entry.name,
      ) ||
      entry.name === 'node_modules' ||
      name.length > 240
    )
      continue
    if (entry.isDirectory()) walk(name, depth + 1)
    if (!entry.isFile()) continue
    if (
      /\.(html?|[cm]?[jt]sx?|vue|svelte|astro|css|json|md|py|php|rb|go|toml|ya?ml|lock|sql|png|webp|jpe?g|svg|gif|ico|woff2?|ttf|otf|avif|txt)$/i.test(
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
        const {
          name: packageName,
          workspaces,
          scripts,
          dependencies,
          devDependencies,
        } = JSON.parse(fs.readFileSync(name, 'utf8'))
        manifests[dir || '.'] = {
          name: packageName,
          workspaces,
          scripts,
          dependencies,
          devDependencies,
        }
      } catch {}
    }
  }
}
walk('', 0)
files.sort((a, b) => a.length - b.length)
for (const f of files.filter((f) =>
  /(^|\/)(main|app|index|page|\+page|readme|server|example[.]config|api|client|router|routes|requirements|pnpm-workspace|vite(?:[.]shared)?.config|next.config|svelte.config)\./i.test(
    f,
  ),
)) {
  if (JSON.stringify(excerpts).length > 26000) break
  if (
    /\.(?:html?|[cm]?[jt]sx?|vue|svelte|astro|md|json|py|php|txt|ya?ml)$/i.test(
      f,
    ) &&
    fs.statSync(f).size < 150000
  )
    excerpts[f] = fs.readFileSync(f, 'utf8').slice(0, 2500)
}
// Include small source fragments around errors even when a file missed the initial excerpt budget.
const hints = []
const diagnostic = process.env.ATLAS_DIAGNOSTIC || ''
if (diagnostic) {
  let budget = 3000000
  for (const file of files) {
    if (hints.length >= 10 || budget <= 0) break
    if (!/\.(?:[cm]?[jt]sx?|vue|svelte|html?|py|php)$/i.test(file)) continue
    const referenced =
      diagnostic.includes(file) ||
      diagnostic.includes('/' + file.split('/').pop() + ':')
    const attributeError =
      diagnostic.includes('not a valid attribute name') &&
      /\.(vue|svelte|html?)$/i.test(file)
    if (!referenced && !attributeError) continue
    const bytes = fs.statSync(file).size
    if (bytes > 150000) continue
    budget -= bytes
    const lines = fs.readFileSync(file, 'utf8').split('\n')
    const line = diagnostic.split(file + ':')[1]?.match(/^\d+/)?.[0]
    const i = line
      ? Number(line) - 1
      : attributeError
        ? lines.findIndex((s) => /["']\\\s*$/.test(s))
        : 0
    if (i < 0 || i >= lines.length) continue
    hints.push({
      file,
      line: i + 1,
      source: lines
        .slice(Math.max(0, i - 2), i + 3)
        .join('\n')
        .slice(0, 650),
    })
  }
}
const locks = require('./locks.cjs')(files, manifests)
// CDN tags are often below the planner's excerpt cutoff, or in a framework's
// public template. Keep a separate bounded list for asset collection.
const assetRefs = {}
let budget = 2000000
for (const file of files) {
  if (!/(^|\/)index\.html?$/i.test(file)) continue
  const size = fs.statSync(file).size
  if (size > budget) continue
  budget -= size
  const refs = fs
    .readFileSync(file, 'utf8')
    .match(/["']https:\/\/[^"'\s<>]{1,1024}["']/g)
  if (refs) assetRefs[file] = refs.slice(0, 50)
}
// Use the archive's own lock for the dedicated Vite build. This is separate
// from the sanitized dependency hints sent to the npm installer.
let viteLock
if (
  files.includes('package-lock.json') &&
  fs.statSync('package-lock.json').size <= 3000000
) {
  try {
    const lock = JSON.parse(fs.readFileSync('package-lock.json', 'utf8'))
    if (lock.packages?.['node_modules/vite']) viteLock = lock
  } catch {}
}
const sources = {}
if (process.env.ATLAS_LOCALIZE) {
  const words = JSON.parse(process.env.ATLAS_LOCALIZE)
  const root = process.env.ATLAS_ROOT || '.'
  const prefix = root === '.' ? '' : root + '/'
  let remaining = 5000000
  const candidates = []
  for (const file of files) {
    if (
      remaining <= 0 ||
      !file.startsWith(prefix) ||
      !/\.(?:[cm]?[jt]sx?|css|s?css|vue|svelte|html?|py|php|astro)$/i.test(
        file,
      ) ||
      /\.min\./.test(file)
    )
      continue
    const size = fs.statSync(file).size
    if (size > 300000) continue
    remaining -= size
    const text = fs.readFileSync(file, 'utf8')
    const lower = text.toLowerCase()
    const hits = words.filter((w) => lower.includes(w))
    const score =
      hits.length * 5 +
      words.filter((w) => file.toLowerCase().includes(w)).length * 3 +
      Number(/index|app|main/i.test(file))
    candidates.push({
      file,
      score,
      text,
      at: hits.length ? lower.indexOf(hits[0]) : 0,
    })
  }
  let budget = 80000
  for (const { file, text, at } of candidates.sort(
    (a, b) => b.score - a.score,
  )) {
    if (budget <= 0) break
    const start = Math.max(0, at - 6000)
    sources[file] = text.slice(start, start + Math.min(budget, 18000))
    budget -= sources[file].length
  }
}
console.log(
  JSON.stringify({
    files,
    manifests,
    excerpts,
    hints,
    locks,
    viteLock,
    assetRefs,
    sources,
  }),
)
