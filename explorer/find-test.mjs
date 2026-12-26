import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { chromium } from 'playwright-core'

const app = readFileSync(
  new URL('./Design Patterns Dataset.mrbl', import.meta.url),
)
const region = (entry) => [entry, 0, 0, 100, 100, [], -1]
const files = {
  'manifest.json': { stamp: 'test' },
  'core.json': {
    screens: [1, 2].map((id) => [id, 0, 0, 0, '/', 'Screen ' + id, id, 0]),
    batches: [[0, 'test']],
    repos: ['test'],
    topics: ['test'],
    origins: ['test'],
    entryRegions: [2, 2, 1],
    entryScreens: [2, 2, 1],
    book: ['Page', 'Card', 'Badge'].map((name, i) => [
      name.toLowerCase(),
      name,
      i,
      '',
      '',
      [],
    ]),
  },
  'labels.json': { labels: [[0, 1, 2].map(region), [0, 1].map(region)] },
  'trees.json': {
    par: [
      [-1, 0, 1],
      [-1, 0],
    ],
  },
}

test('Find keeps native entry menus across result changes and same-shape query edits', async (t) => {
  const browser = await chromium.launch({
    executablePath: process.env.CHROME_PATH || undefined,
  })
  t.after(() => browser.close())
  const page = await browser.newPage()
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.route('**/*', (route) => {
    const path = new URL(route.request().url()).pathname
    if (path === '/')
      return route.fulfill({ contentType: 'text/html', body: app })
    const file = files[path.slice('/data/'.length)]
    return file ? route.fulfill({ json: file }) : route.abort()
  })
  const query = JSON.stringify([0, [[1, [[2, []]]]]])
  await page.goto(
    'https://explorer.test/#v=trees&tab=find&query=' +
      encodeURIComponent(query),
  )
  const find = page.locator('.t-find')
  const entries = find.getByRole('combobox', { name: 'Entry' })
  const values = () => entries.evaluateAll((els) => els.map((el) => el.value))
  const lastEntry = () =>
    entries.last().evaluate((el) => ({
      value: el.value,
      defaults: [...el.options]
        .filter((o) => o.defaultSelected)
        .map((o) => o.value),
      level: el.parentElement.querySelector('.lv').dataset.l,
    }))
  await entries.last().waitFor()
  assert.deepEqual(await values(), ['0', '1', '2'])
  const menus = await find.evaluateHandle((el) => [
    ...el.querySelectorAll('.qtree select, .qtree option'),
  ])
  assert.deepEqual(
    await entries.evaluateAll((els) => els.map((el) => el.options.length)),
    [5, 5, 5],
  )
  await entries.last().focus()
  await find.getByText('Lined up').evaluate((button) => button.click())
  assert.ok(
    await entries.last().evaluate((el) => document.activeElement === el),
  )
  assert.equal(await find.locator('.aligned figure').count(), 1)
  await find.getByText('Include near misses').click()
  assert.equal(await find.locator('.fres .tile').count(), 1)
  await find.getByText('Screens', { exact: true }).click()
  assert.equal(await find.locator('.fres .tile').count(), 2)
  assert.ok(
    await menus.evaluate((nodes) => nodes.every((node) => node.isConnected)),
  )

  await find.locator('.star').click()
  await entries.last().focus()
  await entries.last().selectOption('-1')
  assert.ok(
    await entries.last().evaluate((el) => document.activeElement === el),
  )
  assert.deepEqual(await lastEntry(), {
    value: '-1',
    defaults: ['-1'],
    level: '3',
  })
  assert.equal(
    await find.locator('.d-found b').textContent(),
    'No screen has this exact shape',
  )
  const anywhere = find.getByText('anywhere inside').last()
  await anywhere.click()
  assert.equal(await anywhere.getAttribute('aria-pressed'), 'true')
  assert.ok(await anywhere.evaluate((el) => document.activeElement === el))
  assert.ok(
    await menus.evaluate((nodes) => nodes.every((node) => node.isConnected)),
  )
  await find.getByTitle('Remove this part').last().click()
  await find.getByText('Holds…').last().click()
  assert.deepEqual(await values(), ['0', '1', '-9'])
  await anywhere.click()

  await page.evaluate(() => window.DPD.go('marks'))
  await page.locator('.mark[data-kind="search"] .mk-open').first().click()
  assert.deepEqual(await values(), ['0', '1', '2'])
  assert.deepEqual(await lastEntry(), {
    value: '2',
    defaults: ['2'],
    level: '2',
  })
  assert.equal(await anywhere.getAttribute('aria-pressed'), 'false')
  assert.equal(await find.locator('.star').getAttribute('aria-pressed'), 'true')
  await page.goBack()
  await page.goBack()
  assert.deepEqual(await values(), ['0', '1', '-9'])
  assert.equal(await anywhere.getAttribute('aria-pressed'), 'true')
  await page.goForward()
  await page.goForward()
  assert.deepEqual(await values(), ['0', '1', '2'])

  await find.locator('.qtree').evaluate((el) => {
    el.replaceChildren()
    window.DPD.views.trees.show()
  })
  assert.deepEqual(await values(), ['0', '1', '2'])
  await page.evaluate(() => {
    const { D, views } = window.DPD
    D.book = D.book.with(2, { ...D.book[2], name: 'Tag' })
    views.trees.show()
  })
  assert.equal(
    await entries.last().locator('option:checked').textContent(),
    'Tag',
  )
  assert.deepEqual(errors, [])
})
