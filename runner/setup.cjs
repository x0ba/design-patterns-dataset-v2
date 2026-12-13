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
  return require('./services.cjs')(plan, cwd)
}
