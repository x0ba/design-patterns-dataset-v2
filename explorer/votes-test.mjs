import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { chromium } from 'playwright-core'

const app = readFileSync(
  new URL('./Design Patterns Dataset.mrbl', import.meta.url),
)
const box = (x) => [0, x, 12, 100, 40]
const detail = {
  raters: [[box(10), box(30)], [box(11)], [box(32)]],
  units: [
    [0, 0, -2, 0, 0, -1],
    [0, -2, 0, 1, -1, 0],
  ],
  nodes: [[0, 0, 10, 12, 110, 52]],
}
const files = {
  'manifest.json': { stamp: 'test' },
  'core.json': {
    // id, origin, batch, repo, route, title, image, topic, quality, score, flags
    screens: [1, 2, 3].map((id) => [id, 0, 0, 0, '/', '', 'img', 0, 1, 1, 50]),
    batches: [[0, 'test']],
    repos: ['test'],
    topics: ['test'],
    origins: ['test'],
    book: [['form', 'Form', 1, '', '', []]],
    entryRegions: [1],
    entryScreens: [1],
  },
  'labels.json': { labels: [[box(10)], [], []] },
  'trees.json': {},
  'screens/1.json': detail,
  'screens/2.json': detail,
  'screens/3.json': {},
}

test('Votes preserves drawing layers on hover and resets pins on navigation', async (t) => {
  const browser = await chromium.launch({
    executablePath: process.env.CHROME_PATH || undefined,
  })
  t.after(() => browser.close())
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  const delayed = Promise.withResolvers()
  await page.route('**/*', async (route) => {
    const path = new URL(route.request().url()).pathname
    if (path === '/')
      return route.fulfill({ contentType: 'text/html', body: app })
    const file = path.slice('/data/'.length)
    if (file === 'screens/2.json') await delayed.promise
    return files[file] ? route.fulfill({ json: files[file] }) : route.abort()
  })
  await page.goto(
    'https://explorer.test/#v=screen&screen=1&panel=votes&region=0',
  )
  const first = page.locator('button[data-act="sv-unit"][data-u="0"]')
  const second = page.locator('button[data-act="sv-unit"][data-u="1"]')
  const layers = page.locator('.v-screen .ovs')
  const highlight = layers.locator('.ov.unit')
  const boxes = () =>
    highlight
      .locator('rect')
      .evaluateAll((rects) =>
        rects.map((r) => [r.dataset.r, r.getAttribute('x')]),
      )
  const a = [
    ['0', '10'],
    ['1', '11'],
  ]
  const b = [
    ['0', '30'],
    ['2', '32'],
  ]
  const leave = () => page.locator('.v-screen .shead').hover()
  const control = (action) =>
    page.locator(`.v-screen [data-marble-do="${action}"]`)
  await first.waitFor()
  await page.evaluate(() => window.DPD.ready.shapes)
  const selected = await layers.locator('.main rect[data-sel]').elementHandle()
  await first.hover()
  assert.deepEqual(await boxes(), a)
  await second.hover()
  assert.deepEqual(await boxes(), b)
  await leave()
  assert.equal(await highlight.count(), 0)
  assert.ok(await selected.evaluate((el) => el.isConnected))

  await first.click()
  await second.hover()
  await leave()
  assert.deepEqual(await boxes(), a)
  assert.equal(await page.locator('li[data-u="0"][data-sel]').count(), 1)
  await second.click()
  assert.deepEqual(await boxes(), b)
  await second.click()
  assert.equal(await highlight.count(), 0)
  assert.ok(await selected.evaluate((el) => el.isConnected))

  await control('toggle names').click()
  await control('set draw=rater-1').click()
  const raterLayers = await layers.locator('svg').elementHandles()
  assert.equal(raterLayers.length, 3)
  await first.hover()
  assert.deepEqual(await boxes(), a)
  for (const layer of raterLayers)
    assert.ok(await layer.evaluate((el) => el.isConnected))
  await control('toggle patterns').click()
  assert.equal(await layers.locator('rect, text').count(), 0)
  await control('set draw=browser').click()
  const dom = await layers.locator('.dom rect').elementHandle()
  await second.hover()
  assert.deepEqual(await boxes(), b)
  assert.ok(await dom.evaluate((el) => el.isConnected))
  await second.click()
  assert.equal(await layers.locator('.main').count(), 1)
  assert.deepEqual(await boxes(), b)
  await control('set draw=rater-1').click()
  assert.deepEqual(await boxes(), b)
  await control('set draw=labels').click()
  await control('toggle patterns').click()
  assert.equal(await layers.locator('.main rect[data-sel]').count(), 1)
  assert.deepEqual(await boxes(), b)

  // Navigate past a slow report to a screen with no votes.
  await page.evaluate(() => window.DPD.set({ screen: 2, region: null }))
  await page.evaluate(() => window.DPD.set({ screen: 3 }))
  await page.getByText('No completed three-rater report.').waitFor()
  delayed.resolve()
  await page.evaluate(() => window.DPD.detail(window.DPD.D.byId.get(2)))
  assert.equal(await first.count(), 0)
  assert.equal(await highlight.count(), 0)
  await page.evaluate(() => window.DPD.set({ screen: 1 }))
  await first.waitFor()
  assert.equal(await page.locator('li[data-u][data-sel]').count(), 0)
  assert.equal(await highlight.count(), 0)
  assert.deepEqual(errors, [])
})
