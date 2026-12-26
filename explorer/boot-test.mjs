import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { after, before, test } from 'node:test'
import { chromium } from 'playwright-core'

const here = new URL('./', import.meta.url)
const app = readFileSync(new URL('Design Patterns Dataset.mrbl', here), 'utf8')
const drive = '/team/Design Patterns Dataset data/'
const files = {
  'manifest.json': { stamp: 'shared' },
  'core.json': {
    built: '2026-01-01',
    totals: { regions: 0 },
    book: [],
    screens: [],
    origins: [],
    batches: [],
  },
  'trees.json': { rep: [] },
  'labels.json': { labels: [] },
  'proposals.json': { groups: [] },
  'screens/1.json': {},
}
const boot = ['manifest.json', 'core.json', 'labels.json', 'trees.json']
let browser, standalone
before(async () => {
  const dir = mkdtempSync(join(tmpdir(), 'explorer-'))
  try {
    const out = join(dir, 'index.html')
    execFileSync('python3', ['-I', 'src/assemble.py', '--standalone', out], {
      cwd: here,
    })
    standalone = readFileSync(out, 'utf8')
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
  browser = await chromium.launch({
    executablePath: process.env.CHROME_PATH || undefined,
  })
})
after(() => browser?.close())

function connect() {
  window.marble = { app: '/team/Explorer.mrbl', pageOnly() {} }
  window.dispatchEvent(new Event('marble:ready'))
}

async function setup(t, body, intercept) {
  const page = await browser.newPage()
  const requests = [],
    errors = []
  page.on('pageerror', (error) => errors.push(error.message))
  t.after(async () => {
    await page.close()
    assert.deepEqual(errors, [])
  })
  // Keep the fallback timer frozen until the test explicitly advances it.
  await page.clock.install({ time: new Date(0) })
  await page.clock.pauseAt(new Date(60000))
  await page.route('**/*', async (route) => {
    const url = new URL(route.request().url())
    if (url.href === 'https://explorer.test/')
      return route.fulfill({ contentType: 'text/html', body })
    const path =
      url.pathname === '/drive/file'
        ? url.searchParams.get('path')
        : url.pathname
    requests.push(path)
    const name = path.slice(
      path.startsWith(drive) ? drive.length : '/data/'.length,
    )
    if (await intercept?.(route, name)) return
    if (!files[name]) return route.abort()
    return route.fulfill({ json: files[name] })
  })
  const open = () => page.goto('https://explorer.test/#v=overview')
  const ready = () =>
    page.waitForFunction(() => window.DPD.D.trees && window.DPD.D.labels)
  return { page, requests, open, ready }
}

function checkBoot(requests, prefix, expected = boot) {
  assert.deepEqual(
    requests.slice().sort(),
    expected.map((name) => prefix + name).sort(),
  )
  assert.equal(requests[0], prefix + 'manifest.json')
}

test('static HTML starts without a timer, and a ready carrier wins even on that copy', async (t) => {
  const { page, requests, open, ready } = await setup(t, standalone)
  await open()
  await ready()
  checkBoot(requests, '/data/')
  assert.equal(
    await page.locator('li.mark, ol[data-marble-field="tray"] > li').count(),
    0,
  )

  // Same browser, origin and stamp. Drive must not read the standalone shards from cache.
  const legacy = 'dpd-012345abcd'
  const unrelated = 'dpd-012345abcd-backup'
  const [staticCache] = await page.evaluate(() => caches.keys())
  await page.evaluate(
    async (names) => {
      for (const name of names) await caches.open(name)
    },
    [legacy, unrelated],
  )
  requests.length = 0
  await page.addInitScript(connect)
  await page.reload()
  await ready()
  checkBoot(requests, drive)
  const remaining = await page.evaluate(() => caches.keys())
  assert.ok(!remaining.includes(legacy))
  assert.ok(remaining.includes(staticCache))
  assert.ok(remaining.includes(unrelated))
})

test('a top-level page waits for a delayed carrier, even if search is pressed', async (t) => {
  const { page, requests, open, ready } = await setup(t, app)
  await open()
  await page.keyboard.press('/')
  await page.clock.fastForward(120)
  await page.evaluate(connect)
  await ready()
  await page.clock.fastForward(4000)
  await page.evaluate(() => {
    window.marble.app = '/other/Explorer.mrbl'
    return window.DPD.detail({ id: 1, detail: true })
  })
  checkBoot(requests, drive, [...boot, 'screens/1.json'])
})

test('an injected Marble marker waits for the carrier even on a static copy', async (t) => {
  const marked = standalone.replace(
    '<head>',
    '<head><meta name="marble-version" content="1">',
  )
  const { page, requests, open, ready } = await setup(t, marked)
  await open()
  await page.clock.fastForward(5000)
  await page.evaluate(connect)
  await ready()
  checkBoot(requests, drive)
})

test('unmarked fallback pins the source while a slow manifest is in flight', async (t) => {
  const hold = Promise.withResolvers()
  const { page, requests, open, ready } = await setup(
    t,
    app,
    async (_, name) => {
      if (name === 'manifest.json') await hold.promise
    },
  )
  await open()
  const manifest = page.waitForRequest('**/manifest.json')
  await page.clock.fastForward(4000)
  await manifest
  await page.evaluate(connect)
  hold.resolve()
  await ready()
  await page.evaluate(() => window.DPD.get('proposals.json'))
  checkBoot(requests, '/data/', [...boot, 'proposals.json'])
})

test('a dropped manifest and truncated core can be retried without changing sources', async (t) => {
  let attempt = 0
  const { page, requests, open, ready } = await setup(
    t,
    standalone,
    async (route, name) => {
      if (name === 'manifest.json' && ++attempt === 1) {
        await route.abort()
        return true
      }
      if (name === 'core.json' && attempt === 2) {
        await route.fulfill({ body: '{' })
        return true
      }
    },
  )
  await open()
  const retry = page.locator('[data-act="retry"]')
  await retry.waitFor()
  await page.evaluate(connect)
  const core = page.waitForResponse('**/data/core.json')
  await retry.evaluate((b) => b.click())
  assert.equal(await (await core).text(), '{')
  await retry.waitFor()
  assert.match(await page.locator('.top .status').textContent(), /JSON/)
  await retry.evaluate((b) => b.click())
  await ready()
  checkBoot(requests, '/data/', [
    'manifest.json',
    'manifest.json',
    'core.json',
    ...boot,
  ])
})
