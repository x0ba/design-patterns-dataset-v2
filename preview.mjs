// Run alongside Atlas Lab. Only forward dashboard reads, never mutations.
import http from 'node:http'
import fs from 'node:fs'

const modes = {
  demo: 'Demo data',
  worst: 'Worst case',
  empty: 'Empty',
  one: 'One',
  huge: '1,000',
}
function fixtures(path, data, mode) {
  const repo =
    'northwind-industries/customer_relationship_management_enterprise_onboarding_dashboard'
  const name = 'Benachrichtigungseinstellungen'
  const titles = [
    '👩🏽‍💻 Aleksandra Wiśniewska-Kowalczyk — Project workspace',
    '',
    'J',
    '王秀英',
    'نور الهدى',
    'Đặng Thị Ngọc Hân',
    'R&D <beta>',
  ]
  function rows(items, transform) {
    const n = { empty: 0, one: 1, huge: 1000 }[mode] ?? items.length
    return items.length
      ? Array.from({ length: n }, (_, i) =>
          transform({ ...items[i % items.length] }, i),
        )
      : []
  }
  if (path === '/state') {
    data.open = { empty: 0, one: 1, huge: 1000 }[mode] ?? 12840
    data.screens = rows(data.screens, (s, i) => ({
      ...s,
      title: titles[i] ?? s.title,
      repo: i ? s.repo : repo,
      ...(i === 1 && { image: '0'.repeat(64), done: 0, raters: 1 }),
      ...(i === 2 && { edits: 1 }),
      ...(i === 3 && { done: 0, raters: 0 }),
    }))
    if (mode === 'empty') data.batches = data.jobs = []
    else data.until = Date.now() + 3600000
  }
  if (path === '/book')
    return rows(data, (e, i) => ({
      ...e,
      name: i ? e.name : name,
      dims: e.dims.slice(0, 1),
    }))
  if (path === '/proposals')
    return rows(data, (p, i) => ({
      ...p,
      ...(i === 0 && {
        name,
        repo,
        reason:
          'See https://example.com/workspaces/acme/projects/q3-launch/docs/9f8e7d6c5b4a?tab=comments&filter=unresolved',
      }),
    }))
  if (path === '/jobs')
    return rows(data, (j, i) =>
      i
        ? j
        : {
            ...j,
            stage: 'failed',
            error: 'Missing file: ' + repo + '/public/assets/index.html',
          },
    )
  if (path === '/screen') Object.assign(data, { repo, title: titles[0] })
  return data
}

const loopback = /^(127\.0\.0\.1|localhost|\[::1\])(:\d+)?$/i

http
  .createServer(async (req, res) => {
    try {
      const reqHost = req.headers.host?.toLowerCase()
      if (req.method !== 'GET' || !loopback.test(reqHost || ''))
        throw Error('Read-only preview')
      const origin = 'http://' + reqHost
      const url = new URL(req.url, origin)
      const path = url.pathname
      if (path === '/') {
        const links = Object.entries(modes)
          .map(
            ([key, label]) =>
              `<a href="?data=${key}" style="padding:5px;border-radius:6px;background:${key === (url.searchParams.get('data') || 'demo') ? 'white' : 'transparent'}">${label}</a>`,
          )
          .join('')
        res.setHeader('Content-Type', 'text/html')
        return res.end(
          fs.readFileSync('public/index.html', 'utf8').replace(
            '</body>',
            `
        <aside style="display:flex;position:fixed;bottom:4px;left:50%;transform:translateX(-50%);padding:3px;border-radius:8px;background:#ddd;font:11px system-ui;white-space:nowrap;z-index:10">${links}</aside>
        <script>for(const a of document.querySelectorAll('aside a')) a.onclick=()=>a.hash=location.hash</script></body>`,
          ),
        )
      }
      if (
        !/^\/(state|jobs|book|labels|diagram|proposals|agreement|feedback|screen|screens\/[a-f0-9]{64}\.jpg|app\.js|style\.css|icons\.svg|inter\.woff2)$/.test(
          path,
        )
      )
        throw Error('Preview only')
      const r = await fetch('http://127.0.0.1:4317' + path + url.search)
      res.setHeader('Content-Type', r.headers.get('content-type'))
      res.statusCode = r.status
      const mode = new URL(req.headers.referer || origin).searchParams.get(
        'data',
      )
      if (
        r.ok &&
        mode &&
        mode !== 'demo' &&
        r.headers.get('content-type').includes('json')
      )
        return res.end(JSON.stringify(fixtures(path, await r.json(), mode)))
      res.end(Buffer.from(await r.arrayBuffer()))
    } catch (error) {
      res.writeHead(400, { 'Content-Type': 'application/json' })
      res.end(JSON.stringify({ error: error.message }))
    }
  })
  .listen(4318, '127.0.0.1')
