const fs = require('node:fs'),
  path = require('node:path'),
  { execFileSync } = require('node:child_process')

module.exports = async function setup(root, plan) {
  const cwd = fs.realpathSync(path.resolve(root, plan.root))
  if (cwd !== root && !cwd.startsWith(root + '/'))
    throw Error('Invalid project directory')
  if (plan.install) {
    fs.rmSync(cwd + '/node_modules', { force: true, recursive: true })
    execFileSync('cp', ['-a', '/opt/deps/node_modules', cwd + '/node_modules'])
    // A relative import outside the app (e.g. ../common) resolves packages
    // from its ancestors, even if it isn't declared as a workspace.
    if (cwd !== root && !fs.existsSync(root + '/node_modules'))
      fs.symlinkSync(cwd + '/node_modules', root + '/node_modules')
  }
  for (const [name, dir] of Object.entries(plan.links || {})) {
    const target = fs.realpathSync(path.resolve(root, dir))
    if (target !== root && !target.startsWith(root + '/'))
      throw Error('Invalid workspace path')
    const link = path.join(cwd, 'node_modules', name)
    fs.mkdirSync(path.dirname(link), { recursive: true })
    fs.rmSync(link, { recursive: true, force: true })
    fs.symlinkSync(target, link)
    // Sibling packages need access to the same offline dependencies.
    if (target !== cwd && !fs.existsSync(target + '/node_modules'))
      fs.symlinkSync(cwd + '/node_modules', target + '/node_modules')
  }
  applyPatches(root, cwd, plan.patches)
  // Frameworks such as Vue CLI discover plugins by reading package.json.
  // Keep their view of the disposable app in sync with omitted packages.
  const manifest = cwd + '/package.json'
  if (plan.install && plan.omit.length && fs.existsSync(manifest)) {
    const data = JSON.parse(fs.readFileSync(manifest, 'utf8'))
    for (const name of plan.omit) {
      delete data.dependencies?.[name]
      delete data.devDependencies?.[name]
    }
    fs.writeFileSync(manifest, JSON.stringify(data))
  }
  // Linked SvelteKit sources can extend generated config even when the
  // entry app itself is plain Vite. Generate it only in the offline runner.
  const kit = cwd + '/node_modules/.bin/svelte-kit'
  if (fs.existsSync(kit)) {
    for (const dir of new Set(Object.values(plan.links || {}))) {
      const target = path.resolve(root, dir)
      const config = target + '/tsconfig.json'
      if (
        fs.existsSync(config) &&
        fs.statSync(config).size < 100000 &&
        !fs.existsSync(target + '/.svelte-kit/tsconfig.json') &&
        /"extends"\s*:\s*"\.\/\.svelte-kit\/tsconfig\.json"/.test(
          fs.readFileSync(config, 'utf8'),
        )
      )
        execFileSync(kit, ['sync'], {
          cwd: target,
          timeout: 15000,
          stdio: ['ignore', 'ignore', 'inherit'],
        })
    }
  }
  if (!plan.command) return { root: cwd }
  return require('./services.cjs')(plan, cwd)
}

function applyPatches(root, cwd, patches) {
  for (const patch of patches) {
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
}
module.exports.applyPatches = applyPatches
