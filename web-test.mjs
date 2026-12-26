import test from 'node:test'
import { localSession } from './local-session.mjs'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { tmpdir } from 'node:os'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import sources from './runner/sources.cjs'
import { allowed, assetURL, documentation } from './runner/web.cjs'
import { policy } from './resilience.mjs'

process.env.ATLAS_DATA = fs.mkdtempSync(tmpdir() + '/atlas-web-')
const { db, tx, one, all, dir, hash, json, cmd } = await import('./db.mjs')
const { webBatch, collectWeb } = await import('./web.mjs')
const { scoreScreen, assess } = await import('./quality.mjs')
const { saveScreens } = await import('./collect.mjs')
test.after(() => {
  db.close()
  fs.rmSync(dir, { recursive: true, force: true })
})

test('at least 50 public applications have distinct starting pages', () => {
  const apps = sources.filter((s) => s.kind === 'application')
  const pages = apps.map((s) => new URL(s.pages[0]).href)
  assert.ok(apps.length >= 50)
  assert.equal(new Set(pages).size, apps.length)
})

test('the registry covers at least 50 companies with distinct, selectable sources', () => {
  const companies = new Set()
  const ids = new Set()
  for (const source of sources) {
    assert.match(source.id, /^[a-z0-9-]+$/)
    assert.ok(!ids.has(source.id), 'Duplicate source ID ' + source.id)
    ids.add(source.id)
    assert.ok(source.company.trim() && source.product.trim())
    companies.add(source.company.trim().toLowerCase())
    assert.ok(source.pages.length)
    assert.equal(new Set(source.pages).size, source.pages.length)
    for (const host of source.hosts || []) assert.match(host, /^[a-z0-9.-]+$/)
  }
  assert.ok(companies.size >= 50)
  db.exec('savepoint full_catalog')
  try {
    for (const kind of ['application', 'documentation']) {
      const selected = sources.filter((s) => s.kind === kind).map((s) => s.id)
      const batch = webBatch(kind, selected, 1)
      const rows = all(
        "select payload from jobs where kind='web' and batch=? order by id",
        batch,
      )
      assert.deepEqual(
        rows.map((row) => JSON.parse(row.payload).id),
        selected,
      )
    }
  } finally {
    db.exec('rollback to full_catalog; release full_catalog')
  }
})

test('only listed HTTPS sources, document paths and asset hosts are accepted', () => {
  for (const source of sources) {
    for (const page of source.pages) assert.ok(allowed(source, page, true))
    for (const api of source.post || []) assert.ok(allowed(source, api))
  }
  const source = sources.find((s) => s.id === 'linear-docs')
  for (const url of [
    'http://linear.app/docs/',
    'https://linear.app.evil.example/docs/',
    'https://linear.app:8080/docs/',
    'https://a@linear.app/docs/',
    'https://127.0.0.1/',
    'https://linear.app/docs/../secret',
    'https://webassets.linear.app/docs/',
  ])
    assert.equal(allowed(source, url, true), false)
  assert.equal(
    assetURL(
      source,
      '/_next/image?url=https%3A%2F%2Fexample.com%2Fphoto.png',
      source.pages[0],
    ),
    undefined,
  )
  assert.equal(
    assetURL(
      source,
      'https://webassets.linear.app/a.png?w=800',
      source.pages[0],
    ),
    'https://webassets.linear.app/a.png',
  )
  for (const ids of [
    [],
    ['linear-docs', 'linear-docs'],
    ['https://linear.app'],
    ['linear-demo'],
  ])
    assert.throws(() => tx(() => webBatch('documentation', ids, 2)))
  assert.throws(() => tx(() => webBatch('application', ['linear-demo'], 6)))
  assert.equal(one('select count(*) n from jobs').n, 0)
  assert.equal(policy('web', 0, Error('HTTP 429'), 1).retry, false)
})

test('bounded documentation discovery skips seen assets and off-site links', async () => {
  const root = 'https://example.org'
  const source = { path: '/docs/', pages: [root + '/docs/1'] }
  const visited = []
  const read = async (_, url, document) => {
    visited.push(url)
    return {
      url,
      body: Buffer.from(document ? url : 'image'),
      headers: new Headers({ 'content-type': 'image/png' }),
    }
  }
  const page = {
    evaluate: async (fn, input) => {
      if (fn.name === 'normalize')
        return { image: 'jpeg', width: 900, height: 500 }
      const n = Number(input.split('/').at(-1))
      return {
        title: 'Test',
        images: [{ src: '/image' + n }, { src: 'https://example.net/a' }],
        links: ['/outside', 'https://example.net/docs/', '/docs/' + (n + 1)],
      }
    },
  }
  const result = await documentation(page, source, 2, [root + '/image1'], read)
  assert.deepEqual(
    result.map((s) => s.source.asset),
    [root + '/image2', root + '/image3'],
  )
  assert.equal(visited.length, 5)
  assert.deepEqual(result[0].nodes, [])
  assert.equal(result[0].dom, undefined)
  visited.length = 0
  await assert.rejects(
    documentation(
      page,
      source,
      2,
      Array.from({ length: 6 }, (_, i) => root + '/image' + (i + 1)),
      read,
    ),
    /6 pages/,
  )
  assert.equal(visited.length, 6)
})

test('product review holds illustrations and uneven screens independently of GitHub', () => {
  const answer = {
    polish: 2,
    content: 2,
    completeness: 2,
    reason: 'Visible controls',
    productUI: false,
  }
  assert.equal(assess(answer, true).state, 'held')
  assert.equal(assess(answer).state, 'passed')
  assert.equal(
    assess({ ...answer, polish: 1, productUI: true }, true).state,
    'held',
  )
  assert.equal(
    assess({ ...answer, content: 1, productUI: true }, true).state,
    'passed',
  )
  assert.throws(() => assess({ ...answer, productUI: undefined }, true))
})

test('web batches preserve provenance, gate exports, and keep repeat runs separate', async () => {
  const child = spawn(process.execPath, ['server.mjs'], {
    env: { ...process.env, PORT: '0', UI_ONLY: '1' },
    stdio: ['ignore', 'pipe', 'inherit'],
  })
  try {
    const origin = String((await once(child.stdout, 'data'))[0]).trim()
    const cookie = await localSession(origin)
    const read = (path) => fetch(origin + path, { headers: { cookie } })
    const post = async (path, data) =>
      fetch(origin + path, {
        method: 'POST',
        headers: { cookie, Origin: origin, 'Content-Type': 'application/json' },
        body: json(data),
      })
    const exported = async () =>
      (await (await read('/export')).text())
        .trim()
        .split('\n')
        .map(JSON.parse)
        .filter((row) => row.id)
    const create = async (kind, id) => {
      const res = await post('/batch', { kind, sources: [id], limit: 2 })
      assert.equal(res.status, 200)
      return one('select * from jobs where batch=?', (await res.json()).batch)
    }
    const app = await create('application', 'linear-demo')
    const doc = await create('documentation', 'linear-docs')
    const state = await (await read('/state')).json()
    assert.deepEqual(
      state.batches.map((b) => b.kind),
      ['documentation', 'application'],
    )
    const asset = 'https://webassets.linear.app/image.png'
    for (const j of [app, doc]) {
      const raw = Buffer.from('original')
      const { kind, id } = JSON.parse(j.payload)
      const source = {
        kind,
        id,
        url: sources.find((s) => s.id === id).pages[0],
        ...(j === doc && { asset }),
      }
      const s = {
        nodes: [],
        route: '/',
        title: 'Screen',
        source,
        ...(j === doc ? { raw: raw.toString('base64') } : { dom: [['D0']] }),
      }
      const shot = {
        s,
        image: hash(kind),
        bytes: Buffer.from(kind),
        pixels: Buffer.alloc(7680, j === doc ? 0 : 255),
      }
      assert.match(
        saveScreens(j, { name: j.target }, [shot, shot]),
        /Kept 1 screens, skipped 1/,
      )
    }
    assert.equal(one('select count(*) n from screen_dom').n, 1)
    assert.equal(
      fs.readFileSync(dir + '/originals/' + hash('original'), 'utf8'),
      'original',
    )
    assert.deepEqual(await exported(), [])
    for (const j of all("select * from jobs where kind='quality'")) {
      await scoreScreen(j, async (prompt) => {
        assert.match(prompt, /productUI/)
        return {
          answer: {
            productUI: j.batch === doc.batch,
            reason: 'Product',
            polish: 2,
            content: 2,
            completeness: 2,
          },
          usage: {},
        }
      })
    }
    const [row] = await exported()
    assert.equal(row.batch, doc.batch)
    assert.equal(row.source.originalHash, hash('original'))
    assert.equal(row.sha, null)
    assert.equal(row.license, null)
    assert.equal(one("select count(*) n from jobs where kind='rate'").n, 3)
    const repeat = await create('documentation', 'linear-docs')
    assert.notEqual(repeat.target, doc.target)
    await assert.rejects(
      collectWeb(
        repeat,
        JSON.parse(repeat.payload),
        async (bin, args, input) => {
          assert.deepEqual(JSON.parse(input).seen, [asset])
          return json([{ source: { url: 'https://example.com' } }])
        },
      ),
      /Invalid public capture/,
    )
    assert.equal(
      (await post('/exclude', { id: row.id, reason: 'Exclude source' })).status,
      200,
    )
    assert.deepEqual(await exported(), [])
    db.exec("insert into repos(name,batch,status) values ('legacy/sample',123,'labeled')")
    const updated = await (await read('/state')).json()
    assert.deepEqual(updated.batches.at(-1), {
      batch: 123,
      kind: 'legacy',
      requests: null,
      selected: 1,
      ready: 1,
      labeled: 1,
    })
    assert.equal(updated.batches.find((b) => b.batch === doc.batch).labeled, 0)
  } finally {
    child.kill()
  }
})

// Exercise the real Chromium DOM parser, image decoder, keyboard and clipping
// without visiting a website. Playwright fulfills only the fixture URL.
test(
  'offline Chromium captures both source types through the web worker',
  { skip: !process.env.ATLAS_TEST_WEB_RUNNER },
  async () => {
    const execute = async (bin, args, input, timeout) => {
      if (args[0] !== 'run') return cmd(bin, args, input, timeout)
      const script = `
      const assert=require('node:assert/strict')
      const { chromium }=require('playwright-core')
      const { documentation, application }=require('./web.cjs')
      const {id,limit}=JSON.parse(require('fs').readFileSync(0))
      const source=require('./sources.cjs').find(s=>s.id===id)
      ;(async()=>{
        const browser=await chromium.launch({args:['--disable-dev-shm-usage']})
        try {
          const page=await browser.newPage({viewport:{width:1280,height:800}})
          if(source.path) {
            const image=await page.evaluate(()=>{
              const canvas=document.createElement('canvas')
              canvas.width=1600
              canvas.height=800
              const ctx=canvas.getContext('2d')
              ctx.fillStyle='#2454d8'
              ctx.fillRect(0,0,1600,800)
              return canvas.toDataURL().split(',')[1]
            })
            const read=async(_,url,document)=>{
              if(document)return {url,body:Buffer.from('<main><img alt="logo" src="/logo.png"><img alt="more" src="/arrow.png"><img src="/images/icons/next.png"><img alt="Filters" srcset="/sm.png 400w, /lg.png 1600w"></main>')}
              assert.equal(url,'https://vercel.com/lg.png')
              return {url,body:Buffer.from(image,'base64'),headers:new Headers({'content-type':'image/png'})}
            }
            console.log(JSON.stringify(await documentation(page,source,limit,[],read)))
          } else {
            await page.route(source.pages[0],r=>r.fulfill({contentType:'text/html',body:'<main><h1>Active issues</h1><button>New issue</button><ul><li>Testing dashboard</li></ul></main><script>onkeydown=e=>{if(e.ctrlKey) document.body.style.background="purple"}</script>'}))
            console.log(JSON.stringify(await application(page,source,limit)))
          }
        } finally {await browser.close()}
      })().catch(e=>{console.error(e);process.exitCode=1})
    `
      return cmd(
        bin,
        [
          ...args.slice(0, -3),
          '--network=none',
          args.at(-3),
          'node',
          '-e',
          script,
        ],
        input,
        timeout,
      )
    }
    for (const [kind, id] of [
      ['application', 'linear-demo'],
      ['documentation', 'vercel-docs'],
    ]) {
      const b = tx(() => webBatch(kind, [id], 2))
      const j = one('select * from jobs where batch=?', b)
      await collectWeb(j, JSON.parse(j.payload), execute)
      const rows = all(
        'select s.id,metadata,s.nodes,d.snapshot from screens s join screen_sources m on m.screen=s.id left join screen_dom d on d.screen=s.id where s.repo=?',
        j.target,
      )
      const meta = JSON.parse(rows[0].metadata)
      assert.equal(meta.reuse, 'unreviewed')
      assert.equal(meta.id, id)
      assert.equal(meta.domAvailable, kind === 'application')
      assert.equal(
        one("select count(*) n from jobs where batch=? and kind='quality'", b)
          .n,
        rows.length,
      )
      if (kind === 'application') {
        assert.equal(rows.length, 2)
        assert.match(rows[0].snapshot, /Active issues/)
        assert.equal(JSON.parse(rows[1].metadata).interaction.key, 'Control+k')
      } else {
        assert.deepEqual(meta.bounds, [0, 80, 1280, 640])
        assert.equal(rows[0].nodes, '[]')
        assert.equal(rows[0].snapshot, null)
        assert.ok(fs.existsSync(dir + '/originals/' + meta.originalHash))
      }
    }
  },
)

test('capture samples visible nodes and crawl links independently in document order', async (t) => {
  const { chromium } = await import('playwright-core')
  const { default: metadata } = await import('./runner/metadata.cjs')
  const browser = await chromium
    .launch({ args: ['--no-sandbox'] })
    .catch(() => null)
  if (!browser) return t.skip('Chromium is not installed')
  t.after(() => browser.close())
  const page = await browser.newPage({
    viewport: { width: 1280, height: 800 },
    offline: true,
  })
  await page.route('https://fixture.test/', (route) =>
    route.fulfill({ contentType: 'text/html', body: '<body></body>' }),
  )
  await page.goto('https://fixture.test/')
  const indices = Array.from({ length: 100 }, (_, i) => i)
  const controls = indices.map((i) => `<button>${i}</button>`).join('')
  const links = indices.slice(0, 22).map((i) => `/page${i}.html`)
  const anchors = links.map((url) => `<a href="${url}">${url}</a>`).join('')
  const style = `<style>
    button, a { position:fixed; left:10px; top:20px; width:80px; height:25px }
  </style>`
  const buttons = indices.map((i) => ['button', String(i), 10, 20, 90, 45])
  await page.setContent(`${style}<title>${'T'.repeat(130)}</title>
    <nextjs-portal><a href="/tools/">Tools</a></nextjs-portal>
    <a style="visibility:hidden" href="/hidden/">Hidden</a>
    <a style="top:800px" href="/below/">Below</a>
    ${controls}<button id="extra">Extra</button>
    <a style="opacity:0" href="/transparent/">Transparent</a>
    <a href="/file.html" download="file.html">Download</a>
    <a href="https://other.test/">External</a>
    <a href="/repo/1">Dynamic</a>
    <a style="left:-79px" href="/dir/?q=1#top">Partial</a>
    ${anchors}<a id="last" href="/last/">Last</a>
    <p>${'X'.repeat(500)}</p>`)
  // Fail on layout reads beyond the samples, even if the output is sliced.
  await page.evaluate(() => {
    for (const el of document.querySelectorAll('#extra, #last'))
      el.getBoundingClientRect = () => {
        throw Error('Unexpected layout read for ' + el.id)
      }
  })
  const text = await page.evaluate(() =>
    document.body.innerText.trim().slice(0, 500),
  )
  for (const dynamic of [false, true]) {
    const routes = dynamic ? ['/repo/1', '/dir/#top'] : ['/dir/#top']
    assert.deepEqual(await page.evaluate(metadata, dynamic), {
      nodes: buttons,
      links: routes.concat(links).slice(0, 20),
      title: 'T'.repeat(120),
      text,
    })
  }
  await page.setContent(style + anchors + controls)
  const early = await page.evaluate(metadata, true)
  assert.deepEqual(early.links, links.slice(0, 20))
  assert.deepEqual(early.nodes, [
    ...links.map((url) => ['a', url, 10, 20, 90, 45]),
    ...buttons.slice(0, 100 - links.length),
  ])
  await page.setContent(`${style}
    <form style="position:fixed;top:795px;left:1278px;width:80px;height:25px">
      <input name="matches" hidden>
    </form>${controls}`)
  const none = await page.evaluate(metadata, false)
  assert.deepEqual(none.nodes, [
    ['form', '', 1278, 795, 1280, 800],
    ...buttons.slice(0, 99),
  ])
  assert.deepEqual(none.links, [])
})

test('DOM snapshots keep late controls, shadow content and native inputs behind custom controls', async (t) => {
  const { chromium } = await import('playwright-core')
  const { default: snapshot } = await import('./runner/dom.cjs')
  const browser = await chromium
    .launch({ args: ['--no-sandbox'] })
    .catch(() => null)
  if (!browser) return t.skip('Chromium is not installed')
  try {
    const page = await browser.newPage({
      viewport: { width: 1280, height: 800 },
    })
    await page.setContent(`<body style="margin:0">
      <div id="cells" style="position:absolute;inset:0"></div>
      <label style="position:absolute;top:10px;left:10px;width:120px;height:30px">
        <input type="radio" checked style="position:absolute;opacity:0;width:1px;height:1px">Private</label>
      <div style="opacity:0"><input type="checkbox" aria-label="Unseen"></div>
      <x-field style="position:absolute;top:60px;left:10px"></x-field>
      <div role="dialog" aria-modal="true" style="position:absolute;top:200px;left:300px;width:400px;height:200px">
        <input role="combobox" aria-autocomplete="list" placeholder="Type a command"></div>
      <script>
        cells.innerHTML='<div style="width:9px;height:9px;float:left"></div>'.repeat(2500)
        document.querySelector('x-field').attachShadow({mode:'open'}).innerHTML='<button>Inside</button>'
      </script>`)
    const rows = await page.evaluate(snapshot)
    assert.equal(rows.length, 1500)
    assert.ok(JSON.stringify(rows).length <= 96000)
    rows.forEach(([id, parent], i) => {
      assert.equal(id, 'D' + i)
      assert.ok(parent === null || +parent.slice(1) < i)
    })
    const find = (test) => rows.find(([, , tag, , text, a]) => test(tag, text, a))
    const field = find((_, __, a) => a.placeholder === 'Type a command')
    const dialog = find((_, __, a) => a.role === 'dialog')
    assert.equal(field[1], dialog[0])
    assert.equal(field[5]['aria-autocomplete'], 'list')
    const inside = find((tag, text) => tag === 'button' && text === 'Inside')
    assert.equal(inside[1], find((tag) => tag === 'x-field')[0])
    const radio = find((_, __, a) => a.type === 'radio')
    assert.deepEqual(radio[3], [10, 10, 130, 40])
    assert.equal(radio[5].proxy, true)
    assert.equal(radio[5].checked, true)
    assert.ok(!find((_, __, a) => a['aria-label'] === 'Unseen'))
    const small = await page.evaluate(snapshot, { elements: 1500, chars: 700 })
    assert.ok(JSON.stringify(small).length <= 700)
    assert.ok(small.some((r) => r[5].role === 'combobox'))
  } finally {
    await browser.close()
  }
})
