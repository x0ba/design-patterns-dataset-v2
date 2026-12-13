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
export function resolveDependencies(plan, manifests, locks = {}) {
  const dependencies = Object.create(null)
  const links = Object.create(null)
  const overrides = Object.create(null)
  const seen = new Set()
  const fail = (msg) => {
    throw Error('Invalid setup plan: ' + msg)
  }
  function visit(dir) {
    if (seen.has(dir)) return
    seen.add(dir)
    const m = manifests[dir] || {}
    const specs = {
      ...m.dependencies,
      ...m.devDependencies,
      ...(dir === plan.root ? plan.extra : {}),
    }
    for (const [name, spec] of Object.entries(specs)) {
      if (plan.omit.includes(name)) continue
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
  const exact = /^\d+\.\d+\.\d+(?:-[\w.-]+)?(?:\+[\w.-]+)?$/
  const root = manifests[plan.root] || {}
  for (const [name, spec] of Object.entries(dependencies)) {
    const pin = locks[plan.root]?.[name]
    if (
      !pin ||
      typeof pin.version !== 'string' ||
      !exact.test(pin.version) ||
      Object.hasOwn(plan.extra, name) ||
      spec.startsWith('npm:') ||
      (root.devDependencies?.[name] ?? root.dependencies?.[name]) !== spec
    )
      continue
    dependencies[name] = pin.version
    const children = Object.create(null)
    for (const [key, value] of Object.entries(pin.children || {})) {
      if (
        pkg.test(key) &&
        typeof value === 'string' &&
        exact.test(value) &&
        !Object.hasOwn(plan.extra, key) &&
        !Object.hasOwn(links, key) &&
        !plan.omit.includes(key)
      )
        children[key] = value
    }
    if (Object.keys(children).length)
      overrides[name + '@' + pin.version] = children
  }
  return { dependencies, links, overrides }
}
