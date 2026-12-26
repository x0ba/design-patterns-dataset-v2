import { once } from 'node:events'
import { all, run, json } from '../db.mjs'
import { sendShot } from '../responses.mjs'
import { corpus, check, links, audit, withVotes } from './corpus.mjs'
import { specification, readRun } from './spec.mjs'
import { submit, event, cancel, records } from './engine.mjs'
import { folder } from './render.mjs'

export function history(screen) {
  return all(
    `select c.id,c.parent,c.phase,c.updated,j.stage,j.error,j.created,j.batch,json_extract(c.spec,'$.interventions') changes,json_extract(c.spec,'$.region.entry.name') entry,json_extract(c.spec,'$.engine') engine,json_extract(c.record,'$.result.image') image,json_extract(c.record,'$.verification.status') status from cf_runs c join jobs j on j.id=c.id where c.screen=? order by c.id`,
    screen,
  ).map((x) => ({ ...x, changes: JSON.parse(x.changes) }))
}
export function designIndex(labels) {
  const { screens } = corpus(true, labels)
  const available = screens.filter((s) =>
    s.labels.some((l) => l.entry?.dims.length),
  )
  const counts = {}
  for (const row of available)
    for (const l of row.labels)
      if (l.entry)
        for (const [key, vs] of Object.entries(l.attrs))
          for (const v of vs) {
            const k = json([l.version, l.id, key, v])
            counts[k] = (counts[k] || 0) + 1
          }

  return {
    // A completed branch can outlive its source's last editable label.
    // Resolve against all eligible screens, including those outside the picker.
    examples: { screens, loadVotes: labels ? withVotes : undefined },
    screens: available.map(({ id, repo, route, sha, replay }) => ({
      id,
      repo,
      route,
      pinned: !!sha,
      match: replay?.match,
    })),
    available,
    counts,
  }
}
// Controls offer every catalog value, including ones absent from this screen.
// Keep the corpus totals, keyed by each region's frozen book version.
function countsFor(regions, counts) {
  const subset = {}
  for (const region of regions)
    for (const dim of region.entry?.dims || [])
      for (const value of dim.values) {
        const key = json([region.version, region.id, dim.key, value])
        if (counts[key]) subset[key] = counts[key]
      }
  return subset
}
function branchRegion(run) {
  return { ...run.spec.region, ...run.result?.annotation }
}
export function design(screen, index = designIndex(), compact = false) {
  const { available, screens, counts } = index
  const selected = screen
    ? available.find((r) => r.id === screen)
    : available.find((r) => r.repo === 'gergely-nagy/react-pricing-table') ||
      available.find((r) => r.replay?.match) ||
      available[0]
  if (!selected) return { screens: [] }
  const s = withVotes(selected)
  const runs = history(s.id)
  // The default workspace opens the newest completed comparison. Send it in
  // the same snapshot so neither pane waits for another round trip.
  const latest = !screen && runs.find((run) => run.stage === 'done')
  const initialRun = latest ? readRun(latest.id) : undefined
  return {
    screens,
    s,
    counts: compact
      ? countsFor(
          initialRun ? [...s.labels, branchRegion(initialRun)] : s.labels,
          counts,
        )
      : counts,
    links,
    history: runs,
    initialRun,
  }
}
export function action(path, b, index) {
  switch (path) {
    case '/cf/examples':
      return specification(b, index?.examples, true)
    case '/cf/generate': {
      const data = index?.examples
      if (!data?.loadVotes || b.parent) return submit(b, data)
      // A new run freezes all source annotations. Branches inherit the
      // parent's source, and references load their own votes during ranking.
      const screens = data.screens.map((s) =>
        s.id === b.screen ? data.loadVotes(s) : s,
      )
      return submit(b, { ...data, screens })
    }
    case '/cf/cancel':
      return cancel(b.id)
    case '/cf/retry': {
      const old = readRun(b.id)
      check(
        ['failed', 'cancelled'].includes(old.stage),
        'Select a failed or cancelled job',
      )
      run("update jobs set stage='queued',due=0,error='' where id=?", b.id)
      return {}
    }
    case '/cf/event':
      check(
        ['select', 'explore', 'compare', 'branch', 'preview'].includes(b.kind),
        'Invalid event',
      )
      event(b.screen, b.branch, b.kind, b.detail)
      return {}
    case '/cf/review': {
      const row = readRun(b.id)
      check(
        row.stage === 'done' &&
          Number.isInteger(b.quality) &&
          b.quality >= 1 &&
          b.quality <= 5 &&
          ['yes', 'no', 'unsure'].includes(b.fidelity) &&
          typeof b.note === 'string' &&
          b.note.length <= 3000 &&
          typeof b.reviewer === 'string' &&
          b.reviewer.trim() &&
          b.reviewer.length < 100,
        'Provide a reviewer, fidelity rating and quality score',
      )
      event(row.screen, row.id, 'review', {
        quality: b.quality,
        fidelity: b.fidelity,
        note: b.note,
        reviewer: b.reviewer,
      })
      return {}
    }
    default:
      throw Error('Unknown design action')
  }
}
export async function read(url, res, send, getIndex) {
  const id = Number(url.searchParams.get('id'))
  switch (url.pathname) {
    case '/cf/history':
      return send(history(id))
    case '/cf/matrices':
      return send(
        all(
          "select id,branch,detail from cf_events where screen=? and kind='matrix' order by id desc",
          id,
        ).map((m) => ({ ...JSON.parse(m.detail), parent: m.branch, id: m.id })),
      )
    case '/cf/run': {
      const run = readRun(id)
      // A run may predate the current labels or arrive after Design loaded.
      // Polling unfinished jobs doesn't need the corpus index.
      if (
        url.searchParams.has('counts') &&
        run.stage === 'done' &&
        run.result?.annotation
      )
        run.counts = countsFor([branchRegion(run)], getIndex().counts)
      return send(run)
    }
    case '/cf/audit':
      return send(audit())
    case '/cf/patch': {
      const row = readRun(id)
      check(row.generation?.patches, 'Missing edits')
      res.setHeader(
        'Content-Disposition',
        'attachment; filename=atlas-' + id + '.json',
      )
      return send({
        repo: row.spec.source.repo,
        sha: row.spec.source.sha,
        root: row.generation.plan.root,
        setup: row.generation.plan,
        patches: row.generation.patches,
      })
    }
    case '/cf/export': {
      res.setHeader(
        'Content-Disposition',
        'attachment; filename=counterfactuals.jsonl',
      )
      res.setHeader('Content-Type', 'application/x-ndjson')
      for (const row of records(true)) {
        if (res.destroyed) return
        if (!res.write(json(row) + '\n')) await once(res, 'drain')
      }
      return res.end()
    }
    default: {
      const m = url.pathname.match(/^\/cf\/([a-f0-9]{64})\.jpg$/)
      check(m, 'Unknown design resource')
      return sendShot(res.req, res, folder + '/' + m[1] + '.jpg')
    }
  }
}
