import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { chromium } from 'playwright-core'

const app = readFileSync(
  new URL('./Design Patterns Dataset.mrbl', import.meta.url),
)
const names = Array.from({ length: 50 }, (_, i) => 'Item ' + (100 + i))
const files = {
  'manifest.json': { stamp: 'test' },
  'core.json': {
    screens: [],
    batches: [],
    origins: [],
    entryRegions: [10],
    entryScreens: [10],
    book: names.map((name, i) => ['id-' + i, name, 1, '', '', []]),
  },
  'labels.json': { labels: [] },
  'trees.json': { rep: names.map((name, i) => [name, 50 - i, 1, [i]]) },
  'agreement.json': { entries: [[10, 1, 9, 0]] },
  'proposals.json': {
    groups: names.map((name, i) => [i + 1, name, '', 'open', -1, 50 - i, []]),
  },
}

test('Explorer keeps list rows on selection and redraws them on input changes', async (t) => {
  const browser = await chromium.launch({
    executablePath: process.env.CHROME_PATH || undefined,
  })
  t.after(() => browser.close())
  const page = await browser.newPage()
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  const agreement = Promise.withResolvers()
  await page.route('**/*', async (route) => {
    const path = new URL(route.request().url()).pathname
    if (path === '/')
      return route.fulfill({ contentType: 'text/html', body: app })
    const file = path.slice('/data/'.length)
    if (file === 'agreement.json') await agreement.promise
    return files[file] ? route.fulfill({ json: files[file] }) : route.abort()
  })
  await page.goto('https://explorer.test/#v=codebook')
  await page.waitForSelector('.cbrows button')
  assert.equal(await page.locator('.cbrows [data-h="split"]').count(), 0)
  agreement.resolve()
  await page.waitForSelector('.cbrows [data-h="split"]')

  for (const [view, list, detail] of [
    ['codebook', '.cbrows', '.cbpage'],
    ['trees', '.reps', '.repdetail'],
    ['proposals', '.prows', '.pdetail'],
  ]) {
    await page.evaluate((v) => window.DPD.go(v), view)
    const rows = page.locator(list)
    const buttons = rows.locator('button')
    await buttons.first().waitFor()
    const first = await buttons.first().elementHandle()
    const second = buttons.nth(1)
    await second.press('Enter')
    assert.equal(await first.evaluate((el) => el.isConnected), true, view)
    assert.equal(
      await second.evaluate((el) => el === document.activeElement),
      true,
      view,
    )
    assert.equal(await rows.locator('[aria-current]').count(), 1)
    assert.equal(await page.locator(detail + ' h2').textContent(), names[1])

    // A selection from another view can be far outside the visible pane.
    await buttons.last().evaluate((el) => el.click())
    assert.ok(
      await rows.locator('li:last-child[aria-current]').evaluate((el) => {
        const pane = el.closest('.pane').getBoundingClientRect()
        const row = el.getBoundingClientRect()
        return row.top >= pane.top && row.bottom <= pane.bottom + 1
      }),
      view,
    )
    await page.evaluate((search) => window.DPD.set({ search }), names[0])
    assert.equal(await buttons.count(), 1)
    assert.equal(await rows.locator('[aria-current]').count(), 0)
    await buttons.first().click()
    assert.equal(await page.locator(detail + ' h2').textContent(), names[0])
    await page.evaluate(() => window.DPD.set({ search: 'no match' }))
    assert.equal(await rows.locator('li.empty').count(), 1)
  }
  assert.deepEqual(errors, [])
})
