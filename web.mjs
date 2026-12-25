import sources from './runner/sources.cjs'
import curatedIds from './curated-sources.json' with { type: 'json' }
import { allowed } from './runner/web.cjs'
import { all, one, run, job, cmd, json } from './db.mjs'
import { queueRatings } from './quality.mjs'
import { nextBatch, ingest } from './collect.mjs'

export const catalog = sources.map(({ id, kind, company, product, pages }) => ({
  id,
  kind,
  company,
  product,
  url: pages[0],
}))

// Discovery works on an empty dataset. Only the saved counts depend on
// local imports that were kept for manual review.
function curatedGroups() {
  const screens = all(`select s.id, json_extract(m.metadata,'$.id') source,
      (s.report is null
       and not exists (select 1 from edits where screen=s.id)
       and not exists (select 1 from assisted where screen=s.id)
       and not exists (select 1 from ratings where screen=s.id)
       and not exists (select 1 from curated_batch_screens where screen=s.id)
       and s.id not in (select cast(target as integer) from jobs where kind='rate')) available
    from screens s join screen_sources m on m.screen=s.id
    join quality q on q.screen=s.id join jobs j on j.id=q.job
    where q.state in ('approved','passed')
      and json_extract(j.payload,'$.automaticRatings')=0
      and json_extract(m.metadata,'$.kind')='documentation'
      and s.repo not in (select repo from excluded)
    order by s.id`)
  const groups = Map.groupBy(screens, (s) => s.source)
  return catalog
    .filter(
      (s) =>
        s.kind === 'documentation' &&
        (curatedIds.includes(s.id) || groups.has(s.id)),
    )
    .map((s) => ({
      ...s,
      screens: (groups.get(s.id) || []).filter((r) => r.available),
    }))
}

export function curatedSources() {
  return curatedGroups().map(({ screens, ...s }) => ({
    ...s,
    available: screens.length,
  }))
}

function selectProducts(kind, ids, limit, saved) {
  const curated = kind === 'curated'
  const candidates = curated
    ? curatedGroups()
    : catalog.filter((s) => s.kind === kind)
  const products = new Map(candidates.map((s) => [s.id, s]))
  if (
    !Array.isArray(ids) ||
    !ids.length ||
    new Set(ids).size !== ids.length ||
    !ids.every(
      (id) => products.has(id) && (!saved || products.get(id).screens.length),
    ) ||
    !([1, 2, 3, 4, 5].includes(limit) || (saved && limit === 'all'))
  )
    throw Error('Select available sources and a valid screen limit')
  return ids.map((id) => products.get(id))
}

export function savedScreens(ids, limit) {
  return selectProducts('curated', ids, limit, true).flatMap(({ screens }) =>
    limit === 'all' ? screens : screens.slice(0, limit),
  )
}

// Recheck eligibility inside the transaction to avoid duplicate votes.
export function webBatch(kind, ids, limit, mode) {
  const curated = kind === 'curated'
  if (curated ? !['saved', 'discover'].includes(mode) : mode !== undefined)
    throw Error('Choose saved screens or new screenshots for a curated batch')
  const batch = nextBatch()
  if (curated && mode === 'saved') {
    for (const { id } of savedScreens(ids, limit)) {
      run(
        'insert into curated_batch_screens(screen,batch) values(?,?)',
        id,
        batch,
      )
      queueRatings({ id, batch })
    }
    return batch
  }
  for (const product of selectProducts(kind, ids, limit, false)) {
    const { id } = product
    const target = 'web/' + id + '/' + batch
    run(
      "insert into repos(name,batch,topic,status,limitN) values(?,?,?,'queued',?)",
      target,
      batch,
      product.kind,
      limit,
    )
    job(batch, 'web', target, {
      id,
      kind: product.kind,
      collection: curated ? kind : undefined,
    })
  }
  return batch
}

export async function collectWeb(j, { id, kind }, execute = cmd) {
  const source = sources.find((s) => s.id === id && s.kind === kind)
  const repo = one(
    'select * from repos where name=? and batch=?',
    j.target,
    j.batch,
  )
  if (
    !source ||
    !repo ||
    repo.topic !== kind ||
    j.target !== 'web/' + id + '/' + j.batch
  )
    throw Error('Unknown public source')
  const seen = source.path
    ? all(
        `select json_extract(metadata,'$.asset') asset
    from screen_sources where json_extract(metadata,'$.id')=?`,
        id,
      ).map((r) => r.asset)
    : []
  const name = 'atlas-web-' + process.pid + '-' + j.id
  let result
  try {
    result = JSON.parse(
      await execute(
        'docker',
        [
          'run',
          '--rm',
          '-i',
          '--name',
          name,
          '--memory=1600m',
          '--cpus=2',
          '--read-only',
          '--tmpfs',
          '/tmp:rw,nosuid,nodev,size=512m',
          '--cap-drop=ALL',
          '--security-opt=no-new-privileges',
          '--pids-limit=256',
          process.env.ATLAS_RUNNER || 'atlas-capture',
          'node',
          'web.cjs',
        ],
        json({ id, limit: repo.limitN, seen }),
        150000,
      ),
    )
  } catch (e) {
    await execute('docker', ['rm', '-f', name]).catch(() => {})
    throw e
  }
  if (!Array.isArray(result) || !result.length || result.length > repo.limitN)
    throw Error('Invalid capture count')
  for (const s of result) {
    const meta = s.source
    if (
      !meta ||
      !allowed(source, meta.url, true) ||
      !Array.isArray(s.nodes) ||
      (source.path
        ? !allowed(source, meta.asset) ||
          !allowed(source, meta.originalUrl) ||
          !s.raw ||
          s.dom ||
          s.nodes.length
        : !s.dom?.length || s.raw)
    )
      throw Error('Invalid public capture')
    s.source = {
      ...meta,
      id,
      kind,
      company: source.company,
      product: source.product,
      domAvailable: !!s.dom,
      reuse: 'unreviewed',
    }
  }
  return ingest(j, repo, result)
}
