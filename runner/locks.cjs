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
      const get = (name, parent) => {
        if (lock.packages) {
          const key = 'node_modules/' + name
          if (!parent) return lock.packages[key]
          return (
            lock.packages['node_modules/' + parent + '/' + key] ??
            lock.packages[key]
          )
        }
        if (!parent) return lock.dependencies[name]
        return (
          lock.dependencies[parent]?.dependencies?.[name] ??
          lock.dependencies[name]
        )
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
        const item = get(name)
        if (!matches(item, range)) continue
        const children = Object.create(null)
        // Pin the next level too. Old toolchains frequently depend on a
        // prerelease plugin via a range that also admits today's stable build.
        const requires = lock.packages ? item.dependencies : item.requires
        for (const [key, spec] of Object.entries(requires || {})) {
          if (--remaining < 0) break
          const child = get(key, name)
          if (matches(child, spec)) children[key] = child.version
        }
        pins[name] = { version: item.version, children }
      }
      locks[dir] = pins
    } catch {
      // Missing or malformed locks leave normal registry resolution in place.
    }
  }
  return locks
}
