import { readFile } from 'node:fs/promises'
import { gzip } from 'node:zlib'
import { promisify } from 'node:util'
import { hash, json } from './db.mjs'

const compress = promisify(gzip)

// Keep both encodings with the snapshot. Concurrent readers share one
// compression job, and replacing the snapshot releases both buffers.
export function representation(value) {
  const bytes = Buffer.isBuffer(value) ? value : Buffer.from(json(value))
  const tag = `W/"${hash(bytes)}"`
  let compressed
  return async (req, res) => {
    res.setHeader('ETag', tag)
    res.setHeader('Vary', 'Accept-Encoding')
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

// Screenshot URLs are content hashes. Revalidate access before reuse, without
// reading or resizing the file a second time.
export async function sendShot(req, res, file, width = 0) {
  const tag = `"${file.split('/').at(-1)}-${width}"`
  let bytes
  if (req.headers['if-none-match'] === tag) res.statusCode = 304
  else if (width) {
    const { default: sharp } = await import('sharp')
    bytes = await sharp(file).resize(width).jpeg({ quality: 78 }).toBuffer()
  } else bytes = await readFile(file)
  res.setHeader('Content-Type', 'image/jpeg')
  res.setHeader('Cache-Control', 'private, no-cache')
  res.setHeader('ETag', tag)
  res.end(bytes)
}
