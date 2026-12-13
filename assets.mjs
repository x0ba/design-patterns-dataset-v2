import { cmd, dir, hash } from './db.mjs'
import fs from 'node:fs'
const allowed = new Set(
  'cdn.tailwindcss.com cdn.jsdelivr.net cdnjs.cloudflare.com unpkg.com use.fontawesome.com fonts.googleapis.com fonts.gstatic.com code.jquery.com stackpath.bootstrapcdn.com maxcdn.bootstrapcdn.com'.split(
    ' ',
  ),
)
export async function bundle(repo, archive) {
  const html = String(
    await cmd('curl', [
      '-fsS',
      '--max-time',
      '15',
      '--max-filesize',
      '2000000',
      'https://raw.githubusercontent.com/' +
        repo.name +
        '/' +
        repo.sha +
        '/index.html',
    ]),
  )
  return Buffer.concat([
    Buffer.from(JSON.stringify(await collectAssets(repo, html)) + '\n'),
    archive,
  ])
}
export async function collectAssets(repo, html) {
  const assets = {},
    cache = dir + '/assets/'
  fs.mkdirSync(cache, { recursive: true })
  const queue = new Set()
  function add(url) {
    try {
      const u = new URL(url)
      if (
        u.protocol === 'https:' &&
        allowed.has(u.host) &&
        !u.username &&
        !u.password &&
        u.href.length < 1024 &&
        queue.size < 20
      )
        queue.add(u.href)
    } catch {}
  }
  for (const m of html.matchAll(/["'](https:\/\/[^"'\s<>]+)["']/g))
    add(m[1].replaceAll('&amp;', '&'))
  if (html.includes('bower_components/'))
    await bower(repo, html, assets, cache).catch(() => {})
  let total = 0
  for (const url of queue) {
    if (total > 10000000) break
    try {
      const path = cache + hash(url)
      const bytes = fs.existsSync(path)
        ? fs.readFileSync(path)
        : await cmd('curl', [
            '-gfsS',
            '--max-time',
            '8',
            '--max-filesize',
            '3500000',
            url === 'https://cdn.tailwindcss.com/' ? url + '3.4.17' : url,
          ])
      if (!bytes.length) continue
      fs.writeFileSync(path, bytes)
      assets[url] = bytes.toString('base64')
      total += bytes.length
      if (url.includes('.css') || url.includes('fonts.googleapis.com/'))
        for (const m of String(bytes).matchAll(
          /url\(['"]?([^)'"]+\.woff2)['"]?\)/g,
        ))
          add(new URL(m[1], url))
    } catch {}
  }
  return assets
}

// Resolve versioned, browser-distributed legacy packages without executing installers.
async function bower(repo, html, assets, cache) {
  const deps = JSON.parse(
    await cmd('curl', [
      '-fsS',
      '--max-time',
      '10',
      '--max-filesize',
      '100000',
      'https://raw.githubusercontent.com/' +
        repo.name +
        '/' +
        repo.sha +
        '/bower.json',
    ]),
  ).dependencies
  const paths = [
    ...new Set(
      [
        ...html.matchAll(
          /(?:src|href)=["'](?:\.\/)?bower_components\/([a-z0-9-]+\/[\w./-]+)["']/gi,
        ),
      ].map((m) => m[1]),
    ),
  ].slice(0, 40)
  if (deps['font-awesome'])
    paths.push('font-awesome/fonts/fontawesome-webfont.woff')
  for (let i = 0; i < paths.length; i += 5)
    await Promise.all(
      paths.slice(i, i + 5).map(async (path) => {
        const [pkg, ...rest] = path.split('/')
        if (rest.includes('..')) return
        const v = (deps[pkg] || '').match(/\d+\.\d+\.\d+/)?.[0]
        if (!v && pkg !== 'jquery') return
        const url =
          {
            jquery: 'https://code.jquery.com/jquery-2.2.4.min.js',
            modernizr:
              'https://cdnjs.cloudflare.com/ajax/libs/modernizr/2.8.3/modernizr.min.js',
            highlightjs:
              'https://cdnjs.cloudflare.com/ajax/libs/highlight.js/8.0/' +
              (rest[0] === 'styles' ? rest.join('/') : 'highlight.min.js'),
          }[pkg] ||
          'https://cdn.jsdelivr.net/npm/' +
            (pkg === 'normalize-css' ? 'normalize.css' : pkg) +
            '@' +
            v +
            '/' +
            rest.join('/')
        try {
          const filename = cache + hash(url)
          const bytes = fs.existsSync(filename)
            ? fs.readFileSync(filename)
            : await cmd('curl', [
                '-fsS',
                '--max-time',
                '10',
                '--max-filesize',
                '800000',
                url,
              ])
          fs.writeFileSync(filename, bytes)
          assets['http://127.0.0.1:8000/bower_components/' + path] =
            bytes.toString('base64')
        } catch {}
      }),
    )
}
