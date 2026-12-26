import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { chromium } from 'playwright-core'

const app = readFileSync(
  new URL('./Design Patterns Dataset.mrbl', import.meta.url),
)
// 60 initial matches, one full page, one final match, then two near misses.
const ids = Array.from({ length: 183 }, (_, i) => i + 1)
const files = {
  'manifest.json': { stamp: 'test' },
  'core.json': {
    screens: ids.map((id) => [id, 0, 0, 0, '/', 'Screen ' + id, id, 0]),
    batches: [[0, 'test']],
    origins: ['test'],
    repos: ['test'],
    topics: ['test'],
    book: [['card', 'Card', 1, '', '', []]],
    entryRegions: [547],
    entryScreens: [183],
  },
  'labels.json': {
    labels: ids.map((id) =>
      Array.from({ length: id <= 181 ? 3 : 2 }, (_, k) => [
        0,
        k,
        k,
        100,
        100,
        [],
        -1,
      ]),
    ),
  },
  'trees.json': { par: ids.map((id) => (id <= 181 ? [-1, 0, 1] : [-1, 0])) },
}

test('Find appends matches before near misses and retries a dropped thumbnail', async (t) => {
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
    if (path === '/data/img/m/60.jpg' && ++attempts === 1) return route.abort()
    if (path.startsWith('/data/img/'))
      return route.fulfill({
        contentType: 'image/svg+xml',
        body: '<svg xmlns="http://www.w3.org/2000/svg" width="1" height="1"/>',
      })
    const file = files[path.slice('/data/'.length)]
    return file ? route.fulfill({ json: file }) : route.abort()
  })
  const query = JSON.stringify([0, [[0, [[0, []]]]]])
  await page.goto(
    'https://explorer.test/#v=trees&tab=find&query=' +
      encodeURIComponent(query),
  )
  const find = page.locator('.t-find')
  const more = find.locator('.more')
  const tiles = find.locator('.fres .tgrid:first-child .tile')
  await more.waitFor()
  await find.getByText('Include near misses').click()
  assert.equal(await tiles.count(), 60)
  const old = await find.evaluateHandle((el) => [
    ...el.querySelectorAll('.fres .tile'),
  ])
  const dropped = page.waitForEvent('requestfailed', (req) =>
    req.url().endsWith('/60.jpg'),
  )
  await more.evaluate((btn) => btn.scrollIntoView({ block: 'center' }))
  await dropped
  const top = await find.evaluate((el) => el.scrollTop)
  await more.press('Enter')
  await tiles.nth(59).locator('img[data-ok]').waitFor()
  assert.equal(attempts, 2)
  assert.equal(await find.evaluate((el) => el.scrollTop), top)
  assert.ok(await tiles.nth(60).evaluate((el) => document.activeElement === el))
  assert.equal(await tiles.count(), 180)
  await more.click()
  assert.equal(await more.count(), 0)
  assert.equal(await tiles.count(), 181)
  assert.ok(
    await old.evaluate((nodes) => nodes.every((node) => node.isConnected)),
  )
  assert.deepEqual(
    await find
      .locator('.fres .tile')
      .evaluateAll((nodes) =>
        nodes.map((el) => [
          +el.dataset.s,
          el.querySelectorAll('.hl [data-k]').length,
        ]),
      ),
    ids.map((id) => [id - 1, id <= 181 ? 3 : 2]),
  )
  await find.getByTitle('Remove this part').last().click()
  assert.equal(await tiles.count(), 60)
  assert.deepEqual(errors, [])
})
