import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { setImmediate } from 'node:timers/promises'

const source = readFileSync(
  new URL('./src/js-core.js', import.meta.url),
  'utf8',
)

// Hold all three fetch slots so scrolling and request order are deterministic.
function gallery(drop) {
  const window = {}
  const document = { readyState: 'loading', addEventListener() {} }
  const started = []
  const gate = Promise.withResolvers()
  const fetch = async (url) => {
    const key = url.slice('data/img/'.length, -4)
    started.push(key)
    await gate.promise
    if (key === drop) {
      drop = null
      throw new Error('Connection reset')
    }
    return { ok: true, blob: () => url }
  }
  const URL = { createObjectURL: (url) => url, revokeObjectURL() {} }
  new Function(
    'window',
    'document',
    'addEventListener',
    'fetch',
    'URL',
    source,
  )(window, document, () => {}, fetch, URL)
  const A = window.DPD
  const busy = ['a', 'b', 'c'].map((img) => A.img({ img }))
  const drain = async () => {
    gate.resolve()
    await Promise.all(busy)
    await setImmediate()
    return started.slice(3)
  }
  return { A, started, drain }
}

const tile = (img, prio = 3) => ({
  img: { dataset: {}, isConnected: true, removeAttribute() {} },
  s: { img },
  prio,
})

test('scroll promotes retained tiles, drops departed tiles and drains overscan', async () => {
  const { A, drain } = gallery()
  const old = tile('old')
  const next = tile('next', 1)
  A.galleryImages([old, tile('gone'), next])
  old.prio = 1
  next.prio = 3
  A.galleryImages([old, next, tile('new')])
  assert.deepEqual(await drain(), ['m/next', 'm/new', 'm/old'])
  assert.ok(next.img.src)
  assert.ok(old.img.src)
})

test('reversing immediately can request a discarded key again and share a running fetch', async () => {
  const { A, drain } = gallery()
  A.galleryImages([tile('back')])
  A.galleryImages([tile('away')])
  const back = tile('back')
  const running = tile('a')
  A.galleryImages([back, running])
  await Promise.resolve() // let the discarded request's rejection settle
  const shared = A.img(back.s)
  assert.deepEqual(await drain(), ['m/back'])
  assert.equal(back.img.src, await shared)
  assert.equal(running.img.src, A.imgNow(running.s))
})

test('leaving the gallery preserves other consumers and their priority', async () => {
  const { A, drain } = gallery()
  const first = A.img({ img: 'first' }, 'm', 1)
  A.galleryImages([tile('first'), tile('second'), tile('gone')])
  const second = A.img({ img: 'second' }, 'm', 2)
  const large = A.img({ img: 'gone' }, 'l', 4)
  A.galleryImages([])
  assert.deepEqual(await drain(), ['l/gone', 'm/second', 'm/first'])
  await Promise.all([first, second, large])
})

test('a dropped visible thumbnail retries on the next render of the same tile', async () => {
  const { A, drain, started } = gallery('m/lost')
  const lost = tile('lost')
  const last = tile('last')
  const tiles = [lost, tile('one'), tile('two'), last]
  A.galleryImages(tiles)
  await drain()
  assert.ok(last.img.src)
  assert.equal(lost.img.src, undefined)
  const attempts = () => started.filter((key) => key === 'm/lost').length
  assert.equal(attempts(), 1)
  A.galleryImages(tiles)
  A.galleryImages(tiles)
  await drain()
  assert.equal(attempts(), 2)
  assert.ok(lost.img.src)
})

test('a failed tile skips detached renders and can join another consumer’s retry', async () => {
  const { A, drain, started } = gallery('m/lost')
  const lost = tile('lost')
  A.galleryImages([lost])
  await drain()
  lost.img.isConnected = false
  A.galleryImages([lost])
  await drain()
  assert.equal(started.length, 4)
  lost.img.isConnected = true
  const retry = A.img(lost.s)
  A.galleryImages([lost])
  await drain()
  assert.equal(started.length, 5)
  assert.equal(lost.img.src, await retry)
})

test('cache pressure settles evictions and keeps active requests shared', async () => {
  const { A, started, drain } = gallery()
  const pending = Array.from({ length: 700 }, (_, i) =>
    A.img({ img: String(i) }),
  )
  const results = Promise.allSettled(pending)
  const running = A.img({ img: 'a' })
  assert.equal(started.length, 3)
  await drain()
  assert.equal((await results).filter((r) => r.status === 'rejected').length, 3)
  assert.equal(started.filter((key) => key === 'm/a').length, 1)
  assert.equal(await running, A.imgNow({ img: 'a' }))
})
