import { randomUUID } from 'node:crypto'
import fs from 'node:fs'
import { hash, dir, cmd, json, one, run } from '../db.mjs'
import { captureTimeout, execute, validatePlan } from '../setup.mjs'
import { build } from '../vite.mjs'
import { projectAssets } from '../assets.mjs'
import { check, inside, bounds, evidence } from './corpus.mjs'
import {
  sourceArchive,
  readInputs,
  freezeInputs,
  bindInputs,
} from '../preparation.mjs'
import { fingerprint, similar } from '../similarity.mjs'
export const folder = dir + '/counterfactuals'
fs.mkdirSync(folder, { recursive: true })
export function storeShot(shot) {
  const bytes = Buffer.from(shot.image, 'base64')
  const image = hash(bytes)
  fs.writeFileSync(folder + '/' + image + '.jpg', bytes)
  return { ...shot, image }
}
async function compare(s, shot) {
  const original = fs.readFileSync(dir + '/screens/' + s.image + '.jpg')
  const bytes = Buffer.from(shot.image, 'base64')
  const exact = hash(bytes) === s.image
  const match =
    exact || similar(await fingerprint(original), await fingerprint(bytes))
  return { match, exact, render: hash(bytes) }
}
export async function baseline(s, shot) {
  const detail = await compare(s, shot)
  run(
    'insert or replace into cf_replays values(?,?,?,?,?)',
    s.id,
    s.sha,
    s.image,
    json(detail),
    Date.now(),
  )
  return detail
}
export function validatePatch(patches) {
  check(
    Array.isArray(patches) &&
      patches.length > 0 &&
      patches.length <= 40 &&
      json(patches).length <= 160000,
    'Expected 1–40 bounded source edits',
  )
  for (const p of patches)
    check(
      typeof p?.file === 'string' &&
        /^[\w@.\[\]() +,-]+(?:\/[\w@.\[\]() +,-]+)*\.(?:html?|css|s?css|less|[cm]?[jt]sx?|vue|astro|svelte|py|php|ejs)$/i.test(
          p.file,
        ) &&
        !p.file
          .split('/')
          .some((x) => ['..', '.', 'node_modules', '.git'].includes(x)) &&
        typeof p.find === 'string' &&
        typeof p.text === 'string' &&
        p.text !== p.find,
      'Invalid source edit',
    )
  return patches
}
export async function session(
  s,
  l,
  work,
  phase = () => {},
  name = 'atlas-cf-' + randomUUID(),
) {
  const repo = { name: s.repo, sha: s.sha }
  const flags = [
    'run',
    '--rm',
    '-i',
    '--name',
    name,
    '--network=none',
    '--memory=1600m',
    '--cpus=2',
    '--read-only',
    '--tmpfs',
    '/tmp:rw,nosuid,nodev,size=512m',
    '--cap-drop=ALL',
    '--security-opt=no-new-privileges',
    '--pids-limit=256',
    '-e',
    'SCREENS=1',
    '-e',
    'ATLAS_FOCUS=' + (s.focus || ''),
  ]
  phase('Resolving source')
  const archive = await sourceArchive(repo)
  const saved = s.setup
    ? JSON.parse(
        one('select plan from setups where id=? and repo=?', s.setup, s.repo)
          .plan,
      )
    : {}
  const box = bounds(l.p)
  const words = [
    ...new Set(
      [
        l.id,
        ...(s.dom || evidence(s.id).dom)
          .filter((r) => inside(r[3], box))
          .flatMap((r) => [r[4], r[5].placeholder])
          .filter(Boolean),
      ]
        .flatMap((x) => x.toLowerCase().split(/[^\p{L}\d]+/u))
        .filter((w) => w.length > 2),
    ),
  ].slice(0, 32)
  const info = JSON.parse(
    await cmd(
      'docker',
      [
        ...flags,
        '-e',
        'ATLAS_LOCALIZE=' + json(words),
        '-e',
        'ATLAS_ROOT=' + (saved.root || '.'),
        process.env.ATLAS_RUNNER || 'atlas-capture',
        'node',
        'inspect.cjs',
      ],
      archive,
    ),
  )
  const { plan, dependencies, overrides } = validatePlan(
    { ...saved, routes: [s.route] },
    info.manifests,
    info.locks,
  )

  const prefix = plan.root === '.' ? '' : plan.root + '/'
  const frozen = readInputs(s)
  const inputs = frozen || {
    setup: s.setup,
    assets: await projectAssets(repo, info, plan.root),
  }
  const request = {
    card: l.id === 'card',
    static: !s.setup,
    route: s.route,
    box,
    price:
      s.repo === 'gergely-nagy/react-pricing-table' && l.id === 'plan-picker',
    field: l.id === 'text-field',
  }
  const sources = Object.fromEntries(
    Object.entries(info.sources || {})
      .filter(([file]) => file.startsWith(prefix))
      .map(([file, text]) => [file.slice(prefix.length), text]),
  )
  return execute(
    plan,
    { private: true, dependencies, overrides },
    info.viteLock,
    archive,
    flags,
    phase,
    inputs,
    async ({ offline, image }) => {
      async function bundle(patches, assets = inputs.assets) {
        if (patches.length) validatePatch(patches)
        const site = plan.lockedVite
          ? await build(info.viteLock, archive, flags, patches)
          : archive
        const setup = plan.lockedVite
          ? plan
          : { ...plan, patches: plan.patches.concat(patches) }
        return Buffer.concat([
          Buffer.from(json({ ...assets, setup, intervention: request }) + '\n'),
          site,
        ])
      }
      async function capture(patches, assets) {
        const result = JSON.parse(
          await cmd(
            'docker',
            [...offline, image],
            await bundle(patches, assets),
            captureTimeout(plan),
          ),
        )
        if (!result[0]?.evidence)
          throw Error(
            'Render failed. ' +
              json(result.failure || 'Rebuild the Atlas runner').slice(0, 1200),
          )
        return result[0]
      }
      async function render(patches = []) {
        const shot = await capture(patches)
        if (frozen || patches.length || !s.image || !s.id) return shot

        // Older captures did not record which CDN requests succeeded. Try
        // browser fallback fonts only if the normal replay actually drifted.
        // Keep the same visual gate for both and reuse the winning inputs.
        let chosen = shot
        if (!(await compare(s, shot)).match) {
          const assets = Object.fromEntries(
            Object.entries(inputs.assets).filter(
              ([url]) =>
                !/^https:\/\/fonts\.(googleapis|gstatic)\.com\//.test(url),
            ),
          )
          if (Object.keys(assets).length === Object.keys(inputs.assets).length)
            return shot
          const fallback = await capture(patches, assets)
          if (!(await compare(s, fallback)).match) return shot
          chosen = fallback
          inputs.assets = assets
        }
        bindInputs(s.id, s.sha, freezeInputs(inputs))
        return chosen
      }
      return work({
        render,
        bundle,
        offline,
        image,
        plan,
        sources,
        files: info.files
          .filter((f) => f.startsWith(prefix))
          .map((f) => f.slice(prefix.length))
          .slice(0, 800),
        archiveHash: hash(archive),
        request,
      })
    },
  )
}
