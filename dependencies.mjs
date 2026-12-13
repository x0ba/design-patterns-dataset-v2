import path from 'node:path'
const pkg = /^(?:@[a-z0-9][a-z0-9_.-]*\/)?[a-z0-9][a-z0-9_.-]*$/i
const version = /^[a-z0-9.*+~^<>=| -]{1,120}$/i

function registry(spec) {
  if (typeof spec !== 'string') return false
  if (!spec.startsWith('npm:')) return version.test(spec)
  const alias = spec.slice(4)
  const i = alias.lastIndexOf('@')
  return (
    i > 0 && pkg.test(alias.slice(0, i)) && version.test(alias.slice(i + 1))
  )
}

// Flatten only reachable local packages. Never pass local paths to the online installer.
export function resolveDependencies(plan, manifests) {
  const dependencies = Object.create(null)
  const links = Object.create(null)
  const seen = new Set()
  const fail = (msg) => {
    throw Error('Invalid setup plan: ' + msg)
  }
  function visit(dir) {
    if (seen.has(dir)) return
    seen.add(dir)
    const m = manifests[dir] || {}
    const specs =
      dir === plan.root
        ? { ...m.dependencies, ...m.devDependencies, ...plan.extra }
        : m.dependencies || {}
    for (const [name, spec] of Object.entries(specs)) {
      if (dir === plan.root && plan.omit.includes(name)) continue
      if (!pkg.test(name) || typeof spec !== 'string')
        fail('invalid dependency ' + name)
      if (/^(workspace:|file:|link:)/.test(spec)) {
        const ref = spec.slice(spec.indexOf(':') + 1)
        const local =
          spec.startsWith('workspace:') && !ref.startsWith('.')
            ? Object.keys(manifests).find((k) => manifests[k].name === name)
            : path.posix.normalize(path.posix.join(dir, ref)).replace(/\/$/, '')
        if (
          !local ||
          !Object.hasOwn(manifests, local) ||
          local.startsWith('..') ||
          ref.startsWith('/') ||
          /[\\\0]/.test(local) ||
          (links[name] && links[name] !== local)
        )
          fail('unresolved workspace dependency ' + name)
        links[name] = local
        visit(local)
      } else {
        if (!registry(spec)) fail('registry version required for ' + name)
        if (dir === plan.root || !dependencies[name]) dependencies[name] = spec
      }
    }
  }
  visit(plan.root)
  for (const name in links) delete dependencies[name]
  if (Object.keys(dependencies).length + Object.keys(links).length > 400)
    fail('dependency count')
  return { dependencies, links }
}
