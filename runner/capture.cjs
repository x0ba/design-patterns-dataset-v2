const { chromium } = require('playwright-core'),
  fs = require('fs'),
  http = require('http'),
  path = require('path')
let root = '/tmp/app'
fs.mkdirSync(root)
function readBundle() {
  if (!process.env.ATLAS_INTERACTIVE) return fs.readFileSync(0)
  const bytes = Buffer.alloc(Number(process.env.ATLAS_INTERACTIVE))
  for (let offset = 0; offset < bytes.length;) {
    const n = fs.readSync(0, bytes, offset, bytes.length - offset, null)
    if (!n) throw Error('Incomplete preview bundle')
    offset += n
  }
  return bytes
}
const input = readBundle(),
  split = input.indexOf(10),
  assets = JSON.parse(input.subarray(0, split))
require('child_process').execFileSync(
  'tar',
  ['xfz', '-', '--strip-components=1', '-C', root],
  { input: input.subarray(split + 1) },
)
const plan = assets.intervention?.static ? null : assets.setup
async function main() {
  const service = assets.setup
    ? await require('./setup.cjs')(root, assets.setup)
    : {}
  if (service.root) root = service.root
  const types = {
    '.js': 'text/javascript',
    '.mjs': 'text/javascript',
    '.css': 'text/css',
    '.htm': 'text/html',
    '.html': 'text/html',
    '.woff2': 'font/woff2',
    '.json': 'application/json',
    '.svg': 'image/svg+xml',
    '.wasm': 'application/wasm',
  }
  const server = http.createServer((req, res) => {
    try {
      let file = fs.realpathSync(
        root +
          decodeURIComponent(new URL(req.url, 'http://localhost').pathname),
      )
      if (fs.statSync(file).isDirectory())
        file = fs.realpathSync(
          file +
            (fs.existsSync(file + '/index.html')
              ? '/index.html'
              : '/index.htm'),
        )
      if (!file.startsWith(root + '/') || !fs.statSync(file).isFile())
        throw Error()
      res.setHeader(
        'Content-Type',
        types[path.extname(file).toLowerCase()] || 'application/octet-stream',
      )
      fs.createReadStream(file)
        .on('error', () => res.destroy())
        .pipe(res)
    } catch {
      res.writeHead(404)
      res.end()
    }
  })
  if (!service.child)
    await new Promise((resolve) => server.listen(8000, '127.0.0.1', resolve))
  const base = 'http://127.0.0.1:' + (service.child ? plan.port : 8000)
  // Keep client-generated demo data stable across fresh offline renders.
  const browser = await chromium.launch({
    args: ['--disable-dev-shm-usage', '--js-flags=--random-seed=4317'],
  })
  const page = await browser.newPage({
    viewport: { width: 1280, height: 800 },
    locale: 'en-US',
    timezoneId: 'UTC',
    colorScheme: 'light',
    reducedMotion: 'reduce',
    serviceWorkers: 'block',
  })
  if (plan)
    await page.addInitScript((values) => {
      for (const [key, v] of Object.entries(values))
        localStorage.setItem(key, v)
    }, plan.storage)
  let missing = []
  await page.route('**/*', (route) => {
    const req = route.request(),
      url = req.url()
    if (plan && ['fetch', 'xhr'].includes(req.resourceType())) {
      const key = new URL(url).pathname
      if (Object.hasOwn(plan.mocks, key))
        return route.fulfill({
          json: plan.mocks[key],
          headers: { 'access-control-allow-origin': '*' },
        })
    }
    if (url.startsWith(base + '/')) {
      const body = assets[url.split('?')[0]]
      if (!body) return route.continue()
      return route.fulfill({
        body: Buffer.from(body, 'base64'),
        contentType:
          req.resourceType() === 'stylesheet'
            ? 'text/css'
            : req.resourceType() === 'font'
              ? 'font/woff'
              : 'text/javascript',
      })
    }
    if (assets[url])
      return route.fulfill({
        body: Buffer.from(assets[url], 'base64'),
        contentType:
          req.resourceType() === 'stylesheet'
            ? 'text/css'
            : req.resourceType() === 'font'
              ? 'font/' +
                (new URL(url).pathname.match(/\.(woff2?|ttf|otf)$/i)?.[1] ||
                  'woff2')
              : 'text/javascript',
        headers: { 'access-control-allow-origin': '*' },
      })
    return route.abort()
  })
  page.on('response', (r) => {
    if (
      r.status() >= 400 &&
      ['script', 'stylesheet'].includes(r.request().resourceType())
    )
      missing.push(r.url())
  })
  page.on('dialog', (d) => d.dismiss())
  const queue = assets.intervention
      ? [assets.intervention.route]
      : plan
        ? [...plan.routes]
        : ['/'],
    screens = [],
    errors = []
  const record = (msg, important = false) => {
    const detail = msg.slice(0, 350)
    if (errors.includes(detail)) return
    if (important) errors.unshift(detail)
    else errors.push(detail)
    if (errors.length > 15) errors.pop()
  }
  page.on('pageerror', (e) => record(e.stack || e.message, true))
  page.on('console', (m) => {
    if (m.type() === 'error') record(m.text())
  })
  page.on('requestfailed', (r) => record('Failed ' + r.url().split('?')[0]))
  page.on('response', (r) => {
    if (r.status() >= 400) record(r.status() + ' ' + r.url().split('?')[0])
  })
  let last, lastRoute
  // Both setup and replay can pay for the first build and lazy route chunks.
  const deadline = Date.now() + (service.child ? 150000 : 95000)
  for (
    let i = 0;
    Date.now() < deadline &&
    i < Math.min(queue.length, 6) &&
    screens.length < Number(process.env.SCREENS || 1);
    i++
  ) {
    try {
      missing = []
      const route = (lastRoute = queue[i])
      // Some development servers bind immediately and return a temporary
      // HTTP error while the first bundle compiles (notably Nuxt).
      const cold = service.child && i === 0
      const until = Math.min(deadline, Date.now() + (cold ? 105000 : 45000))
      let response
      for (let delay = 500; ; delay = Math.min(3000, delay * 2)) {
        response = await page.goto(base + route, {
          waitUntil: 'domcontentloaded',
          timeout: plan ? Math.max(1, until - Date.now()) : 9000,
        })
        if (
          !cold ||
          ![502, 503, 504].includes(response?.status()) ||
          Date.now() + delay >= until
        )
          break
        await page.waitForTimeout(delay)
      }
      if (plan && response?.status() >= 400)
        throw Error('HTTP ' + response.status())
      if (plan)
        await page
          .addStyleTag({
            content:
              '#__vue-devtools-container__, #vue-inspector-container, nuxt-devtools, #nuxt-devtools-container {display:none!important}',
          })
          .catch(() => {})
      if (plan)
        await require('./ready.cjs')(
          page,
          cold ? deadline : Math.min(deadline, Date.now() + 15000),
        )
      else await page.waitForTimeout(1600)
      if (
        plan &&
        (await page
          .locator(
            'vite-error-overlay, nextjs-portal [data-nextjs-dialog-overlay]',
          )
          .count())
      )
        throw Error('Framework error overlay')
      if (plan) {
        for (const frame of page.frames().slice(1, 6)) {
          const text = await frame
            .evaluate(() => document.body?.innerText.slice(0, 450))
            .catch(() => null)
          if (
            /^Failed to compile|Module not found:|Uncaught runtime errors:/i.test(
              text,
            )
          )
            throw Error(text)
        }
      }
      if (plan?.editorText) {
        const editor = page.locator('[contenteditable=true]:visible').first()
        if (
          (await editor.count()) &&
          !(await editor.innerText({ timeout: 1500 })).trim()
        ) {
          await editor.fill(plan.editorText, { timeout: 2000 })
          await editor.blur({ timeout: 1500 })
        }
      }
      if (missing.length >= 3)
        throw Error('Missing ' + missing.length + ' scripts or stylesheets')
      const interaction = await require('./reveal.cjs')(
        page,
        process.env.ATLAS_FOCUS,
      ).catch(() => undefined)
      const info = (last = await page.evaluate((dynamic) => {
        const nodes = [],
          links = []
        for (const el of document.querySelectorAll(
          'button,input,textarea,select,a,summary,[role],[tabindex],canvas,svg,img,video,nav,header,aside,main,form,ul,ol,h1,h2,label,[contenteditable], [onclick]',
        )) {
          if (
            el.closest(
              'nextjs-portal,#__vue-devtools-container__,#nuxt-devtools-container',
            )
          )
            continue
          const { x, y, right, bottom, width, height } =
            el.getBoundingClientRect()
          if (
            width < 5 ||
            height < 5 ||
            x >= 1280 ||
            y >= 800 ||
            right <= 0 ||
            bottom <= 0 ||
            !el.checkVisibility({
              checkOpacity: true,
              checkVisibilityCSS: true,
            })
          )
            continue
          if (
            el.tagName === 'A' &&
            el.origin === location.origin &&
            (dynamic || /\.html?$|\/$/.test(el.pathname)) &&
            !el.download
          )
            links.push(el.pathname + el.hash)
          nodes.push([
            el.getAttribute('role') ||
              (el.isContentEditable ? 'textbox' : el.localName),
            (el.ariaLabel || el.placeholder || el.alt || el.innerText || '')
              .trim()
              .slice(0, 35),
            ...[
              Math.max(0, x),
              Math.max(0, y),
              Math.min(1280, right),
              Math.min(800, bottom),
            ].map(Math.round),
          ])
        }
        return {
          nodes: nodes.slice(0, 100),
          links: links.slice(0, 20),
          title: document.title.slice(0, 120),
          text: document.body.innerText.trim().slice(0, 500),
        }
      }, !!service.child))
      // Some charts and grids render every label and clickable cell as a
      // div or span. Require multiple visible text boxes in that case.
      let dom
      if (plan && !info.nodes.length && info.text) {
        dom = await page.evaluate(require('./dom.cjs')).catch(() => null)
        const labels = dom?.filter(([, , , , text]) => text)
        if (labels?.length >= 3)
          info.nodes = labels
            .slice(0, 100)
            .map(([, , tag, box, text]) => [tag, text.slice(0, 35), ...box])
      }
      if (
        !info.nodes.length ||
        (!info.text &&
          !info.nodes.some((n) =>
            /canvas|svg|input|button|textarea|video|textbox/.test(n[0]),
          )) ||
        (/^(loading[. …]*|404|cannot get|application error|just a moment)/i.test(
          info.text.slice(0, 40),
        ) &&
          info.text.length < 60)
      )
        continue
      for (const link of info.links) if (!queue.includes(link)) queue.push(link)
      if (
        screens.some(
          (s) =>
            s.text === info.text &&
            JSON.stringify(info.nodes) === JSON.stringify(s.nodes),
        )
      )
        continue
      dom ??= await page.evaluate(require('./dom.cjs')).catch(() => null)
      const image = await page.screenshot({
        type: 'jpeg',
        quality: 91,
        animations: 'disabled',
        timeout: 5000,
      })
      if (process.env.ATLAS_INTERACTIVE) {
        await require('./intervention.cjs').interact(page)
        return
      }
      const evidence =
        assets.intervention &&
        (await require('./intervention.cjs').probe(page, assets.intervention))
      screens.push({
        evidence,
        route,
        interaction,
        title: info.title,
        nodes: info.nodes,
        dom,
        text: info.text,
        image: image.toString('base64'),
      })
    } catch (e) {
      record(e.message, true)
    }
  }
  if (!screens.length && plan) {
    const summary = await page
      .evaluate(() => ({
        text: document.body?.innerText.slice(0, 500),
        tags: Array.from(document.querySelectorAll('body *'))
          .slice(0, 40)
          .map((el) => el.localName),
      }))
      .catch(() => null)
    const shot = await page
      .screenshot({ type: 'jpeg', quality: 55, timeout: 2000 })
      .catch(() => null)
    console.log(
      JSON.stringify({
        failure: {
          route: lastRoute,
          errors,
          summary,
          nodes: last?.nodes.slice(0, 12),
          server: service.logs?.(),
        },
        screenshot: shot?.toString('base64'),
      }),
    )
    await browser.close()
    service.stop?.()
    return
  }
  await browser.close()
  if (service.child) service.stop()
  else server.close()
  if (!screens.length)
    throw Error(
      'No usable local interface. ' +
        errors.slice(0, 2).join(' ') +
        (service.logs?.() || ''),
    )
  console.log(JSON.stringify(screens))
}
main()
  .then(() => process.stdout.write('', () => process.exit(0)))
  .catch((error) => {
    console.error(error.message)
    process.exit(1)
  })
