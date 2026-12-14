// node layout-audit.mjs before | after (requires Playwright Core and preview.mjs)
import { createRequire } from 'node:module'
import { localSession } from './local-session.mjs'
import fs from 'node:fs'
const { chromium } = createRequire(import.meta.url)('playwright-core')
const dir = 'out/layout-shift/' + process.argv[2]
fs.mkdirSync(dir, { recursive: true })
async function launchBrowser() {
  if (process.env.CHROME_PATH)
    return chromium.launch({ executablePath: process.env.CHROME_PATH })
  const candidates = [
    { channel: 'chrome' },
    { channel: 'chromium' },
    {},
    ...[
      '/usr/bin/chromium',
      '/usr/bin/chromium-browser',
      '/usr/bin/google-chrome',
    ]
      .filter((p) => fs.existsSync(p))
      .map((executablePath) => ({ executablePath })),
  ]
  let lastError
  for (const opts of candidates) {
    try {
      return await chromium.launch(opts)
    } catch (e) {
      lastError = e
    }
  }
  throw lastError
}
const cookie = await localSession('http://127.0.0.1:4317')
const browser = await launchBrowser()
const rows = [],
  details = []
const state = await fetch('http://127.0.0.1:4318/state', {
  headers: { cookie },
})
const { screens } = await state.json()
const screen = screens.find((s) => s.done && !s.excluded)
async function run(route, width) {
  const mobile = width === 390,
    name = route + '-' + width
  const context = await browser.newContext({
    viewport: { width, height: mobile ? 844 : 900 },
    isMobile: mobile,
    hasTouch: mobile,
    recordVideo: { dir },
  })
  const [cookieName, value] = cookie.split('=')
  await context.addCookies([
    { name: cookieName, value, url: 'http://127.0.0.1:4318', httpOnly: true },
  ])
  const p = await context.newPage()
  p.setDefaultTimeout(30000)
  await p.addInitScript(() => {
    window.shifts = []
    new PerformanceObserver((list) => {
      for (const e of list.getEntries()) {
        const sources = e.sources.map((s) => {
          const rect = s.currentRect
          const el = document.createElement('div')
          el.style.cssText =
            'position:fixed;pointer-events:none;z-index:100;outline:3px solid red;left:' +
            rect.x +
            'px;top:' +
            rect.y +
            'px;width:' +
            rect.width +
            'px;height:' +
            rect.height +
            'px'
          document.body.append(el)
          setTimeout(() => el.remove(), 1000)
          let node = s.node?.nodeType === 1 ? s.node : s.node?.parentElement
          const interactive = !!node?.closest(
            'a,button,input,select,textarea,summary',
          )
          const path = []
          for (let i = 0; node && i < 3; i++, node = node.parentElement)
            path.unshift(
              node.tagName +
                '#' +
                node.id +
                '.' +
                [...node.classList].slice(0, 3).join('.'),
            )
          return {
            path: path.join(' > '),
            interactive,
            from: s.previousRect,
            to: rect,
          }
        })
        window.shifts.push({
          t: e.startTime,
          value: e.value,
          input: e.hadRecentInput,
          flow: !!window.flow,
          sources,
        })
      }
    }).observe({ type: 'layout-shift', buffered: true })
  })
  const c = await context.newCDPSession(p)
  await c.send('Network.enable')
  await c.send('Network.setCacheDisabled', { cacheDisabled: true })
  await c.send('Network.emulateNetworkConditions', {
    offline: false,
    latency: 562.5,
    downloadThroughput: 180000,
    uploadThroughput: 84375,
  })
  if (mobile) await c.send('Emulation.setCPUThrottlingRate', { rate: 4 })
  try {
    await p.goto(
      'http://127.0.0.1:4318/#' +
        route +
        (route === 'screen' ? '/' + screen.id : ''),
    )
    await p.waitForSelector('main>*')
    if (route === 'design')
      await p
        .locator('.stageTools, .design:not(.work) .blank a')
        .first()
        .waitFor()
    if (route === 'pipeline') await p.getByLabel('Job status').waitFor()
    await p.waitForLoadState('networkidle', { timeout: 12000 }).catch(() => {})
    await p.waitForTimeout(3000)
    await p.evaluate(() => (window.flow = true))
    const click = (label) =>
      p.getByRole('button', { name: label, exact: true }).first().click()
    if (route === 'screens') {
      await click('List view')
      await p.waitForTimeout(1500)
      await click('Grid view')
      await p.getByRole('searchbox').fill('no-such-screen')
      await p.getByRole('searchbox').fill('')
      await p
        .locator('.library .listing')
        .evaluate((el) => el.scrollBy(0, el.clientHeight))
      await click('New batch')
      await click('Queue batch')
    }
    if (route === 'screen') {
      await click('Zoom in')
      await click('Polygon')
      await click('Box')
      await click('Save review')
      await click('Save revision')
    }
    if (route === 'codebook') {
      if (mobile) await p.locator('.browse button.dataRow').first().click()
      await click('Entry details')
    }
    if (route === 'agreement') await click('How it works')
    if (route === 'pipeline')
      await p.getByLabel('Job status').selectOption('failed')
    if (route === 'proposals') {
      const groups = p.locator('.browse button.dataRow')
      const n = await groups.count()
      if (n) await groups.nth(Math.min(1, n - 1)).click()
    }
    if (route === 'feedback') await click('Evaluation')
    if (route === 'design' && (await p.getByLabel('Zoom in').count()))
      await click('Zoom in')
    await p.waitForLoadState('networkidle', { timeout: 12000 }).catch(() => {})
    await p.waitForTimeout(3000)
    const events = await p.evaluate(() => window.shifts)
    let start = -Infinity,
      last = -Infinity,
      sum = 0,
      cls = 0
    for (const e of events.filter((e) => !e.input && !e.flow)) {
      if (e.t - last >= 1000 || e.t - start > 5000) {
        sum = 0
        start = e.t
      }
      last = e.t
      cls = Math.max(cls, (sum += e.value))
    }
    const row = [
      name,
      cls.toFixed(5),
      events.length,
      events.filter((e) => e.sources.some((s) => s.interactive)).length,
      events.filter((e) => e.input).length,
    ]
    console.log(...row)
    rows.push(row.join(' | '))
    fs.writeFileSync(dir + '/' + name + '.json', JSON.stringify(events))
    details.push('### ' + name + '\n\n    ' + JSON.stringify(events))
  } catch (e) {
    console.error(name, e.message)
    process.exitCode = 1
  }
  await context.close()
  await p.video().saveAs(dir + '/' + name + '.webm')
  await p.video().delete()
}
const checks = [
  'screens',
  'pipeline',
  'feedback',
  'design',
  'agreement',
  'proposals',
  'codebook',
  'screen',
]
  .filter((r) => process.argv.length === 3 || process.argv.slice(3).includes(r))
  .flatMap((r) => [390, 1440].map((w) => () => run(r, w)))
// Bound video encoding and mobile CPU emulation on small machines.
await Promise.all(
  Array.from({ length: 6 }, async () => {
    while (checks.length) await checks.shift()()
  }),
)
await browser.close()
fs.writeFileSync(
  dir + '/report.md',
  [
    'View | Load CLS | Shifts | Interactive | Recent input',
    '---|---|---|---|---',
    ...rows.sort(),
    '',
    '',
    ...details.sort(),
  ].join('\n'),
)
