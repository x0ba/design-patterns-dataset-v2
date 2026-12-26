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
  'labels.json': { labels: [[region], Array(74).fill(region)] },
  'trees.json': {},
  'agreement.json': { entries: [] },
}

test('Codebook appends examples, keeps tray edits and retries failed crops', async (t) => {
  const browser = await chromium.launch({
    executablePath: process.env.CHROME_PATH || undefined,
  })
  t.after(() => browser.close())
  const page = await browser.newPage()
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  let attempts = 0
  await page.route('**/*', (route) => {
    const path = new URL(route.request().url()).pathname
    if (path === '/')
      return route.fulfill({ contentType: 'text/html', body: app })
    const file = path.slice('/data/'.length)
    if (files[file]) return route.fulfill({ json: files[file] })
    if (!file.endsWith('.jpg')) return route.abort()
    if (file === 'img/m/first.jpg' && ++attempts === 1)
      return route.abort('connectionreset')
    return route.fulfill({
      contentType: 'image/svg+xml',
      body: '<svg xmlns="http://www.w3.org/2000/svg" width="10" height="10"/>',
    })
  })
  await page.goto('https://explorer.test/#v=codebook')
  const figs = page.locator('.exbody figure')
  const more = page.locator('[data-act="cb-more"]')
  const picks = figs.locator('[data-act="cb-basket"]')
  await more.waitFor()
  await page.waitForFunction(() => !!window.DPD.D.agree)
  assert.equal(await figs.count(), 24)
  await figs.first().scrollIntoViewIfNeeded()
  await figs.nth(1).locator('img[src]').waitFor()
  await page.waitForFunction(
    () => !document.querySelector('.exbody figure').hasAttribute('data-w'),
  )
  const first = await figs.first().elementHandle()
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
