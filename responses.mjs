import { readFile, stat } from 'node:fs/promises'
import { gzip } from 'node:zlib'
import { promisify } from 'node:util'
import { hash, json } from './db.mjs'
import { splitState } from './ui/state.mjs'

const compress = promisify(gzip)

// Keep both encodings with the snapshot. Concurrent readers share one
// compression job, and replacing the snapshot releases both buffers.
export function representation(value) {
  const bytes = Buffer.isBuffer(value) ? value : Buffer.from(json(value))
  const tag = `W/"${hash(bytes)}"`
  let compressed
  async function respond(req, res) {
    res.setHeader('ETag', tag)
    res.appendHeader('Vary', 'Accept-Encoding')
    if (req.headers['if-none-match'] === tag) {
      res.statusCode = 304
      return res.end()
    }
    if (bytes.length > 1024 && acceptsGzip(req)) {
      compressed ??= compress(bytes, { level: 1 })
      const body = await compressed
      res.setHeader('Content-Encoding', 'gzip')
      return res.end(body)
    }
    res.end(bytes)
  }
  return Object.assign(respond, { etag: tag })
}

// Keep exactly two representations per snapshot. Polls always condition on
// the full state, even after receiving a smaller body with its own ETag.
export function stateRepresentation(value) {
  const full = representation(value)
  const { base, rest } = splitState(value)
  const token = hash(json(base))
  const update = representation({ reuse: token, etag: full.etag, state: rest })
  return (req, res) => {
    res.setHeader('Vary', 'Atlas-State-Base')
    res.setHeader('Atlas-State-Base', token)
    if (
      req.headers['if-none-match'] === full.etag ||
      req.headers['atlas-state-base'] !== token
    )
      return full(req, res)
    return update(req, res)
  }
}

function acceptsGzip(req) {
  return req.headers['accept-encoding']?.split(',').some((item) => {
    const [name, q = '1'] = item.trim().split(/\s*;\s*q=/i)
    return name.toLowerCase() === 'gzip' && Number(q) > 0
  })
}

export async function sendFile(req, res, file, type, immutable = false) {
  res.setHeader('Content-Type', type)
  const bytes = await readFile(file)
  if (immutable)
    res.setHeader('Cache-Control', 'private, max-age=31536000, immutable')
  if (type.startsWith('font/')) return res.end(bytes)
  return representation(bytes)(req, res)
}

async function resize(file, width) {
  const { default: sharp } = await import('sharp')
  return sharp(file).resize(width).jpeg({ quality: 78 }).toBuffer()
}

// Share work across authorized requests, including concurrent misses. Keep
// at most 128 previews of up to 64 KiB each (8 MiB of completed JPEGs).
const previews = new Map()
async function preview(file, width) {
  // The path is a content hash, but files can still be removed or replaced.
  // Let Sharp report its usual error if we can't stat the source.
  const source = await stat(file, { bigint: true }).catch(() => null)
  if (!source?.isFile()) return resize(file, width)
  const { dev, ino, size, mtimeNs, ctimeNs } = source
  const key = `${file}:${width}:${dev}:${ino}:${size}:${mtimeNs}:${ctimeNs}`
  if (previews.has(key)) return previews.get(key)

  const pending = resize(file, width)
  if (previews.size >= 128) previews.delete(previews.keys().next().value)
  previews.set(key, pending)
  let bytes
  try {
    bytes = await pending
    return bytes
  } finally {
    if ((!bytes || bytes.length > 64 * 1024) && previews.get(key) === pending)
      previews.delete(key)
  }
}

export async function sendShot(req, res, file, width = 0) {
  const tag = `"${file.split('/').at(-1)}-${width}"`
  let bytes
  if (req.headers['if-none-match'] === tag) res.statusCode = 304
  else if (width) bytes = await preview(file, width)
  else bytes = await readFile(file)
  res.setHeader('Content-Type', 'image/jpeg')
  res.setHeader('Cache-Control', 'private, no-cache')
  res.setHeader('ETag', tag)
  res.end(bytes)
}
