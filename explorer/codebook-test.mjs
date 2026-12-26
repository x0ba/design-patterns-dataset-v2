import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { chromium } from 'playwright-core'

const app = readFileSync(
  new URL('./Design Patterns Dataset.mrbl', import.meta.url),
)
const region = [0, 0, 0, 800, 500, []]
const files = {
  'manifest.json': { stamp: 'test' },
  'core.json': {
    screens: [
      [2, 0, 0, 0, '', 'First', 'first'],
      [1, 0, 0, 0, '', 'Rest', 'rest'],
    ],
    book: [['card', 'Card', 2, '', '', []]],
    entryRegions: [75],
    entryScreens: [2],
    origins: ['Test'],
    batches: [[0, 'test']],
    repos: ['test'],
    topics: [],
  },
  'trees.json': {},
  'agreement.json': { entries: [] },
}

function image(route, width = 10) {
  return route.fulfill({
    contentType: 'image/svg+xml',
    body: `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="10"/>`,
  })
}

async function openCodebook(t, firstRegion, serveFirst) {
  const browser = await chromium.launch({
    executablePath: process.env.CHROME_PATH || undefined,
  })
  t.after(() => browser.close())
  const page = await browser.newPage()
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  const labels = [[firstRegion], Array(74).fill(region)]
  await page.route('**/*', (route) => {
    const path = new URL(route.request().url()).pathname
    if (path === '/')
      return route.fulfill({ contentType: 'text/html', body: app })
    const file = path.slice('/data/'.length)
    if (file === 'labels.json') return route.fulfill({ json: { labels } })
    if (files[file]) return route.fulfill({ json: files[file] })
    if (!file.endsWith('.jpg')) return route.abort()
    if (file.endsWith('/first.jpg')) return serveFirst(route, file)
    return image(route)
  })
  await page.goto('https://explorer.test/#v=codebook')
  const figs = page.locator('.exbody figure')
  const more = page.locator('[data-act="cb-more"]')
  await more.waitFor()
  await page.waitForFunction(() => !!window.DPD.D.agree)
  assert.equal(await figs.count(), 24)
  await figs.first().scrollIntoViewIfNeeded()
  await figs.nth(1).locator('img[src]').waitFor()
  await page.waitForFunction(
    () => !document.querySelector('.exbody figure').hasAttribute('data-w'),
  )
  const first = await figs.first().elementHandle()
  return { page, figs, more, first, errors }
}

test('Codebook appends examples, keeps tray edits and retries failed crops', async (t) => {
  let attempts = 0
  const { page, figs, more, first, errors } = await openCodebook(
    t,
    region,
    (route) => {
      if (++attempts === 1) return route.abort('connectionreset')
      return image(route)
    },
  )
  const picks = figs.locator('[data-act="cb-basket"]')
  const loaded = await figs.nth(1).locator('img').elementHandle()
  await picks.nth(1).click()
  // Add a region outside the current slice, as a restored tray can do.
  await page.evaluate(() =>
    window.marbleRecords.do({
      do: 'add',
      collection: 'tray',
      values: { screen: 1, region: 30 },
    }),
  )
  await more.click()
  assert.equal(await figs.count(), 72)
  assert.equal(await more.textContent(), 'Show 3 more of 3')
  assert.equal(
    await loaded.evaluate((img) => img.isConnected && !!img.src),
    true,
  )
  await first.scrollIntoViewIfNeeded()
  await page.waitForFunction(
    (fig) => fig.querySelector('img').naturalWidth,
    first,
  )
  assert.equal(attempts, 2)
  assert.deepEqual(
    await figs
      .locator('.exo')
      .evaluateAll((els) =>
        els.map((el) => [+el.dataset.n, +el.dataset.s, +el.dataset.k]),
      ),
    Array.from({ length: 72 }, (_, n) => [n, n ? 1 : 0, n ? n - 1 : 0]),
  )
  assert.deepEqual(
    await page
      .locator('.exbody [data-in] .exo')
      .evaluateAll((els) => els.map((el) => +el.dataset.n)),
    [1, 31],
  )
  await picks.nth(31).click()
  await more.click()
  assert.equal(await figs.count(), 75)
  assert.equal(await more.count(), 0)
  assert.equal(await picks.nth(31).getAttribute('aria-pressed'), 'false')
  assert.equal(await picks.nth(1).getAttribute('aria-pressed'), 'true')
  assert.equal(await figs.last().getAttribute('data-w'), '')
  assert.deepEqual(errors, [])
})

test('Show more keeps the medium preview while retrying a failed large crop', async (t) => {
  const smallRegion = [0, 0, 0, 100, 80, []]
  const release = Promise.withResolvers()
  let medium = 0,
    large = 0
  const { page, first, more, errors } = await openCodebook(
    t,
    smallRegion,
    async (route, file) => {
      if (file === 'img/m/first.jpg') {
        medium++
        return image(route)
      }
      if (++large === 1) return route.abort('connectionreset')
      await release.promise
      return image(route, 20)
    },
  )
  const img = await first.$('img[data-size="l"]')
  await page.waitForFunction((el) => el.naturalWidth === 10, img)
  const preview = await img.getAttribute('src')
  assert.equal(large, 1)

  // Hold the second response so a blank or replaced preview cannot go unnoticed.
  const retry = page.waitForRequest('**/img/l/first.jpg')
  await more.click()
  await first.scrollIntoViewIfNeeded()
  await retry
  assert.equal(
    await img.evaluate((el) => el.isConnected && el.naturalWidth),
    10,
  )
  assert.equal(await img.getAttribute('src'), preview)
  release.resolve()
  await page.waitForFunction((el) => el.naturalWidth === 20, img)
  assert.equal(medium, 1)
  assert.equal(large, 2)
  assert.deepEqual(errors, [])
})
