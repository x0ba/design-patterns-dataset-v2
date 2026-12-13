import fs from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import { cmd, dir, all } from './db.mjs'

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
  const tmp = await fs.mkdtemp(path.join(os.tmpdir(), 'atlas-thumb-'))
  try {
    const input = path.join(tmp, 'screen.jpg'),
      output = path.join(tmp, 'thumb.bmp')
    await fs.writeFile(input, bytes)
    await cmd('/usr/bin/sips', [
      '-z',
      '40',
      '64',
      '-s',
      'format',
      'bmp',
      input,
      '--out',
      output,
    ])
    const bmp = await fs.readFile(output)
    const pixels = bmp.subarray(bmp.readUInt32LE(10))
    if (bmp.readUInt16LE(28) !== 24 || pixels.length !== 64 * 40 * 3)
      throw Error('Unexpected screenshot thumbnail format')
    return pixels
  } finally {
    await fs.rm(tmp, { recursive: true, force: true })
  }
}

const cache = new Map()
export async function indexScreens() {
  for (const { image } of all('select distinct image from screens')) {
    if (cache.has(image)) continue
    try {
      cache.set(
        image,
        await fingerprint(
          await fs.readFile(dir + '/screens/' + image + '.jpg'),
        ),
      )
    } catch (error) {
      if (error.code !== 'ENOENT') throw error
    }
  }
}

export function signature(pixels, nodes) {
  return { pixels, roles: JSON.stringify(nodes.map((node) => node[0])) }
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
