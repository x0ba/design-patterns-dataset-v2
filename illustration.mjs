import { crc32, deflateSync } from 'node:zlib'
import { readFileSync } from 'node:fs'
import { thumbnailJpeg } from './jpeg.mjs'
import { dir } from './db.mjs'

const cache = new Map()
function pixels(image, w, h) {
  return thumbnailJpeg(readFileSync(dir + '/screens/' + image + '.jpg'), w, h)
}
function thumbnail(image) {
  if (!cache.has(image)) {
    if (cache.size >= 4096) cache.delete(cache.keys().next().value)
    cache.set(image, pixels(image, 16, 10))
  }
  return cache.get(image)
}
export function visualScore(a, b) {
  if (!a || !b) return 0
  try {
    const x = thumbnail(a),
      y = thumbnail(b)
    return Math.max(
      0,
      1 -
        x.reduce((sum, v, i) => sum + Math.abs(v - y[i]), 0) / (x.length * 85),
    )
  } catch {
    return 0
  }
}
function uint(n) {
  const b = Buffer.alloc(4)
  b.writeUInt32BE(n)
  return b
}
function chunk(type, bytes) {
  const data = Buffer.concat([Buffer.from(type), bytes])
  return Buffer.concat([uint(bytes.length), data, uint(crc32(data))])
}
// Two annotated copies in one RGB PNG. Coordinates stay in screenshot space
// in the prompt so the model can also inspect very small regions precisely.
export function illustration({ image, before, after }) {
  const w = 640,
    h = 400,
    stride = 1 + 6 * w
  const rgb = Buffer.from(pixels(image, w, h)),
    rows = Buffer.alloc(stride * h)
  for (const [side, label] of [before, after].entries()) {
    for (let y = 0; y < h; y++)
      rgb.copy(rows, y * stride + 1 + side * w * 3, y * w * 3, (y + 1) * w * 3)
    if (!label) continue
    const color = side ? [0, 145, 103] : [224, 53, 65]
    const p = label.p
    for (let i = 0; i < p.length; i++) {
      const [x, y] = p[i],
        [u, v] = p[(i + 1) % p.length]
      const steps = Math.max(1, Math.ceil(Math.hypot(u - x, v - y)))
      for (let j = 0; j <= steps; j++) {
        const a = Math.floor((x + ((u - x) * j) / steps) / 2),
          b = Math.floor((y + ((v - y) * j) / steps) / 2)
        for (let dx = -1; dx <= 1; dx++)
          for (let dy = -1; dy <= 1; dy++)
            if (a + dx >= 0 && a + dx < w && b + dy >= 0 && b + dy < h)
              rows.set(color, (b + dy) * stride + 1 + 3 * (side * w + a + dx))
      }
    }
  }
  return Buffer.concat([
    Buffer.from('89504e470d0a1a0a', 'hex'),
    chunk(
      'IHDR',
      Buffer.concat([uint(2 * w), uint(h), Buffer.from([8, 2, 0, 0, 0])]),
    ),
    chunk('IDAT', deflateSync(rows)),
    chunk('IEND', Buffer.alloc(0)),
  ]).toString('base64')
}
