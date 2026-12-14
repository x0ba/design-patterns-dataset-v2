const fs = require('node:fs')
const semver = require('semver')

// Read lockfiles only in the offline inspector. Return version hints, never
// tarball URLs, install scripts, binary paths or a project-supplied npm config.
module.exports = function lockedVersions(files, manifests) {
  const locks = Object.create(null)
  let budget = 12000000
  for (const file of files) {
    if (!/(^|\/)package-lock\.json$/.test(file)) continue
    const dir = require('node:path').dirname(file)
    if (!Object.hasOwn(manifests, dir)) continue
    const size = fs.statSync(file).size
    if (size > 4000000 || size > budget) continue
    budget -= size
    try {
      const lock = JSON.parse(fs.readFileSync(file, 'utf8'))
      if (![1, 2, 3].includes(lock.lockfileVersion)) continue
      const manifest = manifests[dir]
      const direct = { ...manifest.dependencies, ...manifest.devDependencies }
      // Resolve from the requesting package up to the root, as Node does.
      const get = (name, parent) => {
        for (let from = parent; ; from = from.parent) {
          const path = (from ? from.path + '/' : '') + 'node_modules/' + name
          const item = lock.packages
            ? lock.packages[path]
            : (from?.item || lock).dependencies?.[name]
          if (item) return { item, path, parent: from }
          if (!from) return
        }
      }
      const matches = (item, range) =>
        typeof range === 'string' &&
        range.length <= 120 &&
        !item?.link &&
        semver.valid(item?.version) &&
        (semver.satisfies(item.version, range) ||
          (!semver.validRange(range) && /^[a-z][\w.-]*$/i.test(range)))
      const pins = Object.create(null)
      let remaining = 1500
      for (const [name, range] of Object.entries(direct)) {
        const root = get(name)
        if (matches(root?.item, range))
          pins[name] = {
            version: root.item.version,
            children: Object.create(null),
          }
      }
      // Prefer the closest pins first. A framework and its plugins can depend
      // on matching releases several levels below the project's manifest.
      const queue = Object.keys(pins).map((name) => ({
        node: get(name),
        pin: pins[name],
        seen: new Set(),
      }))
      for (const { node, pin, seen } of queue) {
        if (remaining <= 0) break
        if (seen.has(node.path)) continue
        seen.add(node.path)
        const requires = lock.packages
          ? node.item.dependencies
          : node.item.requires
        for (const [key, spec] of Object.entries(requires || {})) {
          if (--remaining < 0) break
          const child = get(key, node)
          if (!matches(child?.item, spec)) continue
          if (spec !== child.item.version)
            pin.children[key] ??= child.item.version
          queue.push({ node: child, pin, seen })
        }
      }
      locks[dir] = pins
    } catch {
      // Missing or malformed locks leave normal registry resolution in place.
    }
  }
  return locks
}
