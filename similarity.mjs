import fs from 'node:fs/promises'
import { dir, all, hash } from './db.mjs'
import { thumbnailJpeg } from './jpeg.mjs'

// Compare downsampled color and layout. High local differences matter even
// when most of both pages is empty background.
export function similar(a, b) {
  let total = 0,
    changed = 0
  for (let i = 0; i < a.length; i++) {
    const d = Math.abs(a[i] - b[i])
    total += d
    if (d > 20) changed++
    if (total > a.length * 1.5 || changed > a.length * 0.005) return false
  }
  return true
}

export async function fingerprint(bytes) {
  const pixels = thumbnailJpeg(bytes, 64, 40)
  if (pixels.length !== 64 * 40 * 3)
    throw Error('Unexpected screenshot thumbnail format')
  return pixels
}

const cache = new Map()
const pending = new Map()
export const roles = (nodes) => JSON.stringify(nodes.map((node) => node[0]))

// This disposable cache lives outside the database so warming it doesn't
// invalidate dashboard responses. Bump the version if thumbnailJpeg changes.
const folder = dir + '/fingerprints-v1'
async function load(image, decode) {
  const bytes = await fs.readFile(dir + '/screens/' + image + '.jpg')
  const key = hash(bytes)
  const path = folder + '/' + key
  const checksum = (pixels) => hash(Buffer.concat([Buffer.from(key), pixels]))
  try {
    const saved = await fs.readFile(path)
    const pixels = saved.subarray(64)
    if (
      pixels.length === 7680 &&
      saved.toString('utf8', 0, 64) === checksum(pixels)
    )
      return pixels
  } catch {
    // A missing or unreadable cache must not block collection.
  }
  const pixels = await decode(bytes)
  try {
    await fs.mkdir(folder, { recursive: true })
    await fs.writeFile(
      path,
      Buffer.concat([Buffer.from(checksum(pixels)), pixels]),
    )
  } catch {
    // Read-only or full cache. The in-memory index still works.
  }
  return pixels
}

// Exact matches use image hashes alone. Only a matching role sequence can
// produce a near duplicate, including the empty sequence for documentation.
export async function indexScreens(wanted, decode = fingerprint) {
  for (const { image, nodes } of all('select image,nodes from screens')) {
    if (cache.has(image) || !wanted.has(roles(JSON.parse(nodes) || [])))
      continue
    if (!pending.has(image))
      pending.set(
        image,
        load(image, decode).finally(() => pending.delete(image)),
      )
    try {
      cache.set(image, await pending.get(image))
    } catch (error) {
      if (error.code !== 'ENOENT') throw error
    }
  }
}

export function signature(pixels, nodes) {
  return { pixels, roles: roles(nodes) }
}
export function duplicate(known, image, candidate) {
  if (known.has(image)) return true
  for (const other of known.values()) {
    if (
      other.pixels &&
      candidate.roles === other.roles &&
      similar(candidate.pixels, other.pixels)
    )
      return true
  }
  return false
}
// Re-read inside the capture transaction to include concurrent inserts and exclusions.
export function retained() {
  return new Map(
    all(
      'select image,nodes from screens where repo not in (select repo from excluded)',
    ).map(({ image, nodes }) => [
      image,
      signature(cache.get(image), JSON.parse(nodes) || []),
    ]),
  )
}
export function remember(image, pixels) {
  cache.set(image, pixels)
}
