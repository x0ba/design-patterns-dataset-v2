const sources = require('./sources.cjs')
const snapshot = require('./dom.cjs')
const ready = require('./ready.cjs')

function allowed(source, value, document = false) {
  try {
    const url = new URL(value)
    if (url.protocol !== 'https:' || url.port || url.username || url.password)
      return false
    const root = new URL(source.pages[0])
    if (document)
      return (
        url.origin === root.origin &&
        (!source.path || url.pathname.startsWith(source.path))
      )
    return url.origin === root.origin || !!source.hosts?.includes(url.hostname)
  } catch {
    return false
  }
}

// Fetch documentation without executing page scripts. Check every redirect.
async function load(source, url, document) {
  for (let i = 0; i < 5 && allowed(source, url, document); i++) {
    const response = await fetch(url, {
      redirect: 'manual',
      signal: AbortSignal.timeout(12000),
    })
    if ([301, 302, 303, 307, 308].includes(response.status)) {
      await response.body?.cancel()
      url = new URL(response.headers.get('location'), url).href
      continue
    }
    if (!response.ok) {
      await response.body?.cancel()
      throw Error('HTTP ' + response.status + ' from ' + new URL(url).hostname)
    }
    const parts = []
    let size = 0
    for await (const chunk of response.body || []) {
      size += chunk.length
      if (size > 12000000) throw Error('Response too large')
      parts.push(chunk)
    }
    return {
      url,
      body: Buffer.concat(parts),
      headers: response.headers,
      status: response.status,
    }
  }
  throw Error('Outside approved destinations or too many redirects')
}

function article(html) {
  const doc = new DOMParser().parseFromString(html, 'text/html')
  const root =
    doc.querySelector('article') || doc.querySelector('main') || doc.body
  const images = []
  for (const img of root.querySelectorAll('img')) {
    if (
      img.closest('header,nav,footer,aside') ||
      /^more$/i.test(img.alt.trim()) ||
      /\/images\/icons\//i.test(img.getAttribute('src') || '') ||
      /\b(icon|logo|illustration|avatar|hero)\b/i.test(img.alt)
    )
      continue
    if ((img.width && img.width < 280) || (img.height && img.height < 150))
      continue
    const srcset =
      img.getAttribute('srcset') || img.getAttribute('data-srcset') || ''
    const variants = srcset
      .split(/(?<=[wx]),\s*/)
      .map((v) => v.trim().split(/\s+/))
      .sort((a, b) => parseFloat(b[1]) - parseFloat(a[1]))
    const src =
      variants[0][0] || img.getAttribute('data-src') || img.getAttribute('src')
    if (src && !/^(data:|blob:)|\.svg(\?|$)|[-_]dark\./i.test(src))
      images.push({ src, alt: img.alt.slice(0, 200) })
  }
  return {
    images,
    title: doc.title.slice(0, 120),
    links: [...root.querySelectorAll('a[href]')]
      .map((a) => a.getAttribute('href'))
      .slice(0, 250),
  }
}

function assetURL(source, src, base) {
  const url = new URL(src, base)
  if (!allowed(source, url)) return
  if (url.pathname.endsWith('/_next/image') && url.searchParams.has('url')) {
    const original = new URL(url.searchParams.get('url'), base)
    if (!allowed(source, original)) return
    return original.href
  }
  if (['webassets.linear.app', 'images.ctfassets.net'].includes(url.hostname))
    url.search = ''
  if (
    url.pathname.startsWith('/cdn-cgi/image/') &&
    url.pathname.includes('/_astro/')
  )
    url.pathname = url.pathname.slice(url.pathname.indexOf('/_astro/'))
  url.hash = ''
  return url.href
}

// Use a blank, offline canvas so no documentation chrome or DOM is attached
// to a product image. The retained image and annotations share one transform.
async function normalize(base64) {
  const blob = new Blob([Uint8Array.from(atob(base64), (c) => c.charCodeAt(0))])
  const bitmap = await createImageBitmap(blob)
  const { width, height } = bitmap
  try {
    if (
      width < 700 ||
      height < 320 ||
      width / height < 0.8 ||
      width / height > 4 ||
      width * height > 32000000
    )
      return
    const canvas = document.createElement('canvas')
    canvas.width = 1280
    canvas.height = 800
    const ctx = canvas.getContext('2d')
    ctx.fillStyle = '#fff'
    ctx.fillRect(0, 0, 1280, 800)
    const scale = Math.min(1280 / width, 800 / height)
    const w = Math.round(width * scale),
      h = Math.round(height * scale)
    const bounds = [Math.floor((1280 - w) / 2), Math.floor((800 - h) / 2), w, h]
    ctx.imageSmoothingQuality = 'high'
    ctx.drawImage(bitmap, ...bounds)
    return {
      width,
      height,
      bounds,
      image: canvas.toDataURL('image/jpeg', 0.94).split(',')[1],
    }
  } finally {
    bitmap.close()
  }
}

async function documentation(page, source, limit, seen, read = load) {
  const queue = new Set(source.pages)
  const shots = []
  const deadline = Date.now() + 115000
  let attempts = 0,
    bytes = 0,
    lastError
  const known = new Set(seen)
  const visited = new Set()
  pages: for (const url of queue) {
    if (
      Date.now() >= deadline ||
      visited.size >= 6 ||
      attempts >= 24 ||
      shots.length >= limit
    )
      break
    if (visited.has(url)) continue
    visited.add(url)
    try {
      const result = await read(source, url, true)
      const base = result.url
      const doc = await page.evaluate(article, result.body.toString())
      for (const link of doc.links) {
        try {
          const next = new URL(link, base)
          next.hash = ''
          if (
            allowed(source, next, true) &&
            !next.search &&
            !/\.(md|pdf|png|jpg)$/i.test(next.pathname)
          )
            queue.add(next.href)
        } catch {}
      }
      for (const { src, alt } of doc.images) {
        if (Date.now() >= deadline || attempts >= 24 || shots.length >= limit)
          break
        try {
          const asset = assetURL(source, src, base)
          if (!asset || known.has(asset)) continue
          known.add(asset)
          attempts++
          const original = await read(source, asset, false)
          const type = original.headers.get('content-type')?.split(';')[0]
          if (
            !/^image\/(jpeg|webp|png|avif)$/.test(type) ||
            bytes + original.body.length > 24000000
          )
            continue
          const raw = original.body.toString('base64')
          const normalized = await page.evaluate(normalize, raw)
          if (!normalized) continue
          const { image, ...geometry } = normalized
          bytes += original.body.length
          shots.push({
            image,
            raw,
            route: new URL(base).pathname,
            title: alt || doc.title,
            nodes: [],
            source: {
              url: base,
              asset,
              originalUrl: original.url,
              type,
              ...geometry,
              capturedAt: Date.now(),
            },
          })
        } catch (e) {
          lastError = e.message
          if (/^HTTP (401|403|429)/.test(lastError)) break pages
        }
      }
    } catch (e) {
      lastError = e.message
      if (/^HTTP (401|403|429)/.test(lastError)) break
    }
  }
  if (!shots.length)
    throw Error(
      'No new qualifying documentation images in ' +
        visited.size +
        ' pages (' +
        attempts +
        ' candidates). ' +
        (lastError || ''),
    )
  return shots
}

// Chromium can follow HTTP redirects without calling Playwright's route
// handler again. Limit TLS tunnels as well, including redirected requests.
async function browserProxy(source) {
  const proxy = require('node:http').createServer((req, res) =>
    res.writeHead(403).end(),
  )
  proxy.on('connect', (req, client, head) => {
    const host = req.url.split(':')[0]
    if (
      source.path ||
      !/^[a-z0-9.-]+:443$/.test(req.url) ||
      !allowed(source, 'https://' + host)
    )
      return client.destroy()
    const upstream = require('node:net').connect(443, host, () => {
      client.write('HTTP/1.1 200 Connection Established\r\n\r\n')
      if (head.length) upstream.write(head)
      upstream.pipe(client).pipe(upstream)
    })
    client.on('error', () => upstream.destroy())
    client.on('close', () => upstream.destroy())
    upstream.on('error', () => client.destroy())
    upstream.on('close', () => client.destroy())
  })
  await new Promise((resolve, reject) =>
    proxy.once('error', reject).listen(0, '127.0.0.1', resolve),
  )
  return proxy
}

async function application(page, source, limit) {
  const shots = []
  let lastError,
    requests = 0
  await page.context().routeWebSocket('**/*', (socket) => socket.close())
  await page.context().route('**/*', async (route) => {
    const req = route.request()
    const main = req.isNavigationRequest()
    const demoData =
      req.method() === 'POST' && source.post?.includes(req.url().split('?')[0])
    if (
      (!demoData && !['GET', 'OPTIONS'].includes(req.method())) ||
      ++requests > 800 ||
      !allowed(source, req.url(), main) ||
      (main && req.frame() !== page.mainFrame())
    )
      return route.abort()
    await route.continue()
  })
  async function capture(interaction) {
    if (source.ready && !interaction)
      await page
        .getByText(source.ready, { exact: true })
        .first()
        .waitFor({ timeout: 25000 })
    await ready(page, Date.now() + 9000)
    const url = new URL(page.url())
    if (
      !allowed(source, url, true) ||
      /\/(login|sign[-_]?in|auth|signup)(\/|$)/i.test(url.pathname)
    )
      return
    const { title, text, blocked } = await page.evaluate(() => ({
      title: document.title.slice(0, 120),
      text: document.body.innerText.trim().slice(0, 500),
      blocked: !!document.querySelector('input[type=password]'),
    }))
    if (
      blocked ||
      /error loading your workspace|problem loading data|^error loading|^setting up linear demo|time for an upgrade|an unknown error has occurred/i.test(
        text,
      ) ||
      /^(loading[. …]*$|just a moment|access denied|before you continue|verify you are human|sign in to continue)/i.test(
        text,
      ) ||
      /^(just a moment|access denied|sign in|log in|error\b|page not found)/i.test(
        title,
      )
    )
      return
    const dom = await page.evaluate(snapshot)
    if (dom.length < 5 || text.length < 20) return
    const nodes = dom
      .filter(
        ([, , tag, , label, attrs]) =>
          !attrs.proxy &&
          (label ||
            attrs.role ||
            /^(button|input|textarea|select|a|canvas|img|svg)$/.test(tag)),
      )
      .slice(0, 100)
      .map(([, , tag, box, label, attrs]) => [
        attrs.role || tag,
        (attrs['aria-label'] || label || attrs.alt || '').slice(0, 35),
        ...box,
      ])
    const image = (
      await page.screenshot({
        type: 'jpeg',
        quality: 91,
        animations: 'disabled',
        timeout: 5000,
      })
    ).toString('base64')
    if (shots.some((s) => s.image === image)) return
    const label = interaction?.button || interaction?.input || interaction?.key
    shots.push({
      image,
      route: url.pathname,
      title: label ? title + ' · ' + label : title,
      dom,
      nodes,
      source: { url: url.href, interaction, capturedAt: Date.now() },
    })
  }
  for (const url of source.pages) {
    if (shots.length >= limit) break
    try {
      const res = await page.goto(url, {
        waitUntil: 'domcontentloaded',
        timeout: 25000,
      })
      if (res && !res.ok()) {
        lastError = 'HTTP ' + res.status()
        if ([401, 403, 429].includes(res.status())) break
        continue
      }
      await capture(null)
      if (url !== source.pages[0] || !shots.length) continue
      for (const action of source.actions || []) {
        if (shots.length >= limit) break
        try {
          if (action.key) await page.keyboard.press(action.key)
          else if (action.input)
            await page
              .locator('input[aria-label="' + action.input + '"]')
              .first()
              .click({ timeout: 2000 })
          else {
            const button = page
              .getByRole('button', { name: action.button, exact: true })
              .first()
            if (
              !(await button.count()) ||
              (await button.evaluate((el) => !!el.closest('form,a')))
            )
              continue
            await button.click({ timeout: 2000 })
          }
          await capture(action)
          await page.keyboard.press('Escape')
        } catch (e) {
          lastError = e.message
        }
      }
    } catch (e) {
      lastError = lastError || e.message
    }
  }
  if (!shots.length)
    throw Error('No usable public application view. ' + (lastError || ''))
  return shots
}

async function main() {
  const { id, limit, seen } = JSON.parse(
    require('node:fs').readFileSync(0, 'utf8'),
  )
  const source = sources.find((s) => s.id === id)
  if (!source || ![1, 2, 3, 4, 5].includes(limit))
    throw Error('Invalid source or screen limit')
  const proxy = await browserProxy(source)
  const browser = await require('playwright-core').chromium.launch({
    args: [
      '--disable-dev-shm-usage',
      '--proxy-server=http://127.0.0.1:' + proxy.address().port,
      '--proxy-bypass-list=<-loopback>',
    ],
  })
  try {
    const page = await browser.newPage({
      viewport: { width: 1280, height: 800 },
      locale: 'en-US',
      timezoneId: 'UTC',
      colorScheme: 'light',
      reducedMotion: 'reduce',
      serviceWorkers: 'block',
      acceptDownloads: false,
    })
    page.on('popup', (popup) => popup.close().catch(() => {}))
    page.on('dialog', (dialog) => dialog.dismiss().catch(() => {}))
    const result = source.path
      ? await documentation(page, source, limit, seen)
      : await application(page, source, limit)
    console.log(JSON.stringify(result))
  } finally {
    await browser.close()
    proxy.close()
  }
}
module.exports = { allowed, assetURL, documentation, application }
if (require.main === module)
  main().catch((e) => {
    console.error(e.message)
    process.exit(1)
  })
