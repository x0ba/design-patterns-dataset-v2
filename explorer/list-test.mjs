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
    const heading = page.locator(detail + ' h2')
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
    assert.equal(await heading.textContent(), names[1])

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
    assert.equal(await heading.textContent(), names[0])

    // The host can clear transient content without changing any view values.
    const selected = rows.locator('[aria-current] button')
    const original = await selected.textContent()
    await rows.evaluate((list, view) => {
      list.replaceChildren()
      if (view === 'trees')
        document.querySelector('.repdetail').replaceChildren()
      window.DPD.views[view].show()
    }, view)
    assert.deepEqual(await selected.allTextContents(), [original], view)
    assert.deepEqual(await heading.allTextContents(), [names[0]], view)

    // Replace just the backing data, keeping the same search and selected ID.
    const updated = names[0] + ' updated'
    await page.evaluate(
      ({ view, updated }) => {
        const { D, views } = window.DPD
        if (view === 'codebook') {
          const entry = { ...D.book[0], name: updated }
          D.book = D.book.with(0, entry)
          D.byEntry.set(entry.id, entry)
        } else if (view === 'trees') {
          const rep = D.trees.rep.with(0, [updated, 77, 1, [0]])
          D.trees = { ...D.trees, rep }
        } else {
          D.props = D.props.with(0, D.props[0].with(1, updated))
        }
        views[view].show()
      },
      { view, updated },
    )
    if (view === 'trees') {
      assert.equal(await selected.locator('.rc b').textContent(), '77')
    } else {
      assert.ok((await selected.textContent()).includes(updated), view)
    }
    assert.equal(await heading.textContent(), updated, view)

    await page.evaluate(() => window.DPD.set({ search: 'no match' }))
    assert.equal(await rows.locator('li.empty').count(), 1)
  }
  assert.deepEqual(errors, [])
})
