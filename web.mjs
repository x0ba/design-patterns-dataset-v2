import sources from './runner/sources.cjs'
import { allowed } from './runner/web.cjs'
import { all, one, run, job, cmd, json } from './db.mjs'
import { nextBatch, ingest } from './collect.mjs'

export const catalog = sources.map(({ id, kind, company, product, pages }) => ({
  id,
  kind,
  company,
  product,
  url: pages[0],
}))

// A source in one batch owns its screens just like a pinned repository.
// Repeating a source must not move earlier screens into the new batch.
export function webBatch(kind, ids, limit) {
  if (
    !['application', 'documentation'].includes(kind) ||
    !Array.isArray(ids) ||
    !ids.length ||
    new Set(ids).size !== ids.length ||
    !ids.every((id) => catalog.some((s) => s.kind === kind && s.id === id)) ||
    ![1, 2, 3, 4, 5].includes(limit)
  )
    throw Error('Select one or more listed sources and 1–5 screens per source')
  const batch = nextBatch()
  for (const id of ids) {
    const target = 'web/' + id + '/' + batch
    run(
      "insert into repos(name,batch,topic,status,limitN) values(?,?,?,'queued',?)",
      target,
      batch,
      kind,
      limit,
    )
    job(batch, 'web', target, { id, kind })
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
