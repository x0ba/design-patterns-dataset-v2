import { cmd, dir, hash } from './db.mjs'
import { createHash } from 'node:crypto'
import fs from 'node:fs'
const pathPattern =
  /^(?:node_modules\/(?:@[\w.-]+\/)?[\w.-]+\/)*node_modules\/((?:@[\w.-]+\/)?[\w.-]+)$/
export async function build(repo, archive, flags) {
  const url =
    'https://raw.githubusercontent.com/' +
    repo.name +
    '/' +
    repo.sha +
    '/package-lock.json'
  const lock = JSON.parse(
    await cmd('curl', [
      '-fsS',
      '--max-time',
      '15',
      '--max-filesize',
      '3000000',
      url,
    ]),
  )
  if (!lock.packages?.['node_modules/vite'])
    throw Error('Requires a Vite npm lockfile v2 or v3')
  const cpu =
    String(
      await cmd('docker', [
        'image',
        'inspect',
        'atlas-capture',
        '--format',
        '{{.Architecture}}',
      ]),
    ).trim() === 'arm64'
      ? 'arm64'
      : 'x64'
  const items = Object.entries(lock.packages).filter(
    ([key, d]) =>
      key &&
      (!d.cpu || d.cpu.includes(cpu)) &&
      (!d.os || d.os.includes('linux')) &&
      (!d.libc || d.libc.includes('glibc')),
  )
  if (items.length > 800) throw Error('Dependency limit exceeded')
  const cache = dir + '/packages/'
  fs.mkdirSync(cache, { recursive: true })
  const files = {},
    manifest = {}
  let size = 0
  for (let i = 0; i < items.length; i += 8)
    await Promise.all(
      items.slice(i, i + 8).map(async ([key, d]) => {
        const pkg = pathPattern.exec(key)?.[1]
        if (
          !pkg ||
          key.split('/').some((x) => x === '.' || x === '..') ||
          !/^\d+\.\d+\.\d+[\w.+-]*$/.test(d.version)
        )
          throw Error('Unsupported dependency ' + key)
        const url =
          /^https:\/\/codeload\.github\.com\/[\w.-]+\/[\w.-]+\/tar\.gz\/[a-f0-9]{40}$/.test(
            d.resolved,
          )
            ? d.resolved
            : 'https://registry.npmjs.org/' +
              pkg +
              '/-/' +
              pkg.split('/').at(-1) +
              '-' +
              d.version +
              '.tgz'
        const filename = cache + hash(url)
        const bytes = fs.existsSync(filename)
          ? fs.readFileSync(filename)
          : await cmd('curl', [
              '-fsS',
              '--max-time',
              '25',
              '--max-filesize',
              '16000000',
              url,
            ])
        if (d.integrity) {
          const [alg, expected] = d.integrity.split('-')
          if (
            !['sha1', 'sha256', 'sha512'].includes(alg) ||
            createHash(alg).update(bytes).digest('base64') !== expected
          )
            throw Error('Integrity mismatch ' + key)
        }
        fs.writeFileSync(filename, bytes)
        size += bytes.length
        if (size > 110000000) throw Error('Dependency bundle too large')
        files[key] = bytes
        manifest[key] = bytes.length
      }),
    )
  return cmd(
    'docker',
    [
      ...flags.map((x) => x.replace('rw,nosuid', 'rw,exec,nosuid')),
      'atlas-capture',
      'node',
      'build.cjs',
    ],
    Buffer.concat([
      Buffer.from(JSON.stringify(manifest) + '\n'),
      ...Object.values(files),
      archive,
    ]),
    90000,
  )
}
