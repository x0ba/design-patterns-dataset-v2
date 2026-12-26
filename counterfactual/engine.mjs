import fs from 'node:fs'
import { randomUUID } from 'node:crypto'
import { db, job, tx, all, one, run, json, get, set, cmd } from '../db.mjs'
import { pauseUntil } from '../resilience.mjs'
import { requester, selection, quotaKey, authStatus } from '../ai.mjs'
import { check, corpus, equal } from './corpus.mjs'
import { readRun, specification, matrix, resolve } from './spec.mjs'
import { folder, session, baseline, storeShot } from './render.mjs'
import { recipe } from './recipes.mjs'
import { implement, annotate } from './agent.mjs'
import { verify } from './verify.mjs'

export function event(screen, branch, kind, detail = {}) {
  check(
    [
      'select',
      'explore',
      'intervene',
      'compare',
      'branch',
      'review',
      'preview',
      'matrix',
    ].includes(kind) && json(detail).length < 10000,
    'Invalid activity',
  )
  run(
    'insert into cf_events(created,screen,branch,kind,detail) values(?,?,?,?,?)',
    Date.now(),
    screen,
    branch ?? null,
    kind,
    json(detail),
  )
}
export function enqueue(spec, batch = Date.now()) {
  const id = job(batch, 'counterfactual', spec.source.id, {
    engine: spec.engine,
  })
  run(
    'insert into cf_runs values(?,?,?,?,?,?,?)',
    id,
    spec.source.id,
    spec.parent,
    json(spec),
    'Queued',
    '{}',
    Date.now(),
  )
  event(spec.source.id, id, 'intervene', {
    parent: spec.parent,
    interventions: spec.interventions,
  })
  return id
}
export function submit(input, data = corpus(true)) {
  const { l } = resolve(input, data)
  const cells = input.axes ? matrix(input.axes) : [input.changes]
  const batch = Date.now()
  const ids = cells.map((cell) => {
    const changes = input.axes
      ? Object.fromEntries(
          Object.entries(cell).filter(([key, vs]) => !equal(vs, l.attrs[key])),
        )
      : cell
    if (input.axes && !Object.keys(changes).length) return null
    return enqueue(specification({ ...input, changes }, data), batch)
  })
  check(ids.some(Boolean), 'Choose a different value')
  if (input.axes)
    event(input.screen, input.parent, 'matrix', { axes: input.axes, ids })
  return { ids }
}
const active = new Map()
export function cancel(id) {
  check(
    run(
      "update jobs set stage='cancelled' where id=? and kind='counterfactual' and stage in ('queued','running')",
      id,
    ).changes,
    'Job already finished',
  )
  active.get(id)?.abort()
  return {}
}
export async function generate(id, { agent, open = session } = {}) {
  if (
    !run(
      "update jobs set stage='running',error='' where id=? and kind='counterfactual' and stage='queued'",
      id,
    ).changes
  )
    return
  const start = Date.now(),
    controller = new AbortController(),
    signal = controller.signal
  active.set(id, controller)
  const { spec, generation: previous } = readRun(id)
  const ai = spec.engine === 'recipe' ? null : selection()
  const quota = ai && quotaKey(ai)
  const generation = {
    provider: ai?.provider ?? null,
    model: ai?.model ?? null,
    configuration: {
      engine: spec.engine,
      condition: spec.condition,
      effort: spec.engine === 'recipe' ? null : 'medium',
      maxAttempts: spec.engine === 'recipe' ? 1 : 2,
    },
    attempts: previous?.attempts || [],
    usage: previous?.usage || [],
    started: start,
  }
  const record = { generation }
  let current = 'Starting'
  function save(phase) {
    current = phase
    generation.duration = Date.now() - start
    run(
      'update cf_runs set phase=?,record=?,updated=? where id=?',
      phase,
      json(record),
      Date.now(),
      id,
    )
  }
  function phase(name) {
    signal.throwIfAborted()
    save(name)
  }
  const container = 'atlas-cf-' + randomUUID()
  const stop = () => cmd('docker', ['rm', '-f', container]).catch(() => {})
  signal.addEventListener('abort', stop)
  const timer = setInterval(() => {
    if (one('select stage from jobs where id=?', id)?.stage === 'cancelled')
      controller.abort()
  }, 500)
  try {
    if (ai && !agent) {
      const status = await authStatus(ai.provider)
      if (!status.signedIn)
        throw Object.assign(Error(status.message), {
          until: Date.now() + 60000,
        })
    }
    if (ai) {
      const request = agent || requester(ai)
      agent = async (...args) => {
        try {
          return await request(...args)
        } catch (error) {
          error.until = pauseUntil('rate', error, Date.now())
          throw error
        }
      }
    }
    const s = spec.source
    check(
      !one('select 1 from excluded where repo=?', s.repo),
      'Source excluded',
    )
    const parent = spec.parent ? readRun(spec.parent) : null
    const prior = parent?.generation.patches || []
    await open(
      s,
      spec.region,
      async (project) => {
        generation.plan = project.plan
        generation.archiveHash = project.archiveHash
        generation.runner = project.image
        generation.sourceFiles = Object.keys(project.sources)
        phase('Replaying baseline')
        const original = await project.render(prior)
        record.before = storeShot(original)
        record.replay = parent
          ? {
              match: parent.result.image === record.before.image,
              generated: true,
            }
          : await baseline(s, original)
        check(
          record.replay.match,
          'Baseline changed since capture. Inspect the replay before editing this region.',
        )
        let repair
        for (let i = 0; i < generation.configuration.maxAttempts; i++) {
          const attempt = { started: Date.now() }
          generation.attempts.push(attempt)
          try {
            phase(i ? 'Repairing implementation' : 'Editing source')
            const change =
              spec.engine === 'recipe'
                ? { patches: recipe(spec, record.before) }
                : await implement(
                    spec,
                    record.before,
                    project,
                    prior,
                    generation.usage,
                    repair,
                    signal,
                    agent,
                  )
            Object.assign(attempt, change)
            const patches = prior.concat(change.patches)
            phase('Rendering alternative')
            const shot = storeShot(await project.render(patches))
            attempt.image = shot.image
            phase('Checking design and behavior')
            const result = {
              ...shot,
              ...(await annotate(spec, shot, generation.usage, signal, agent)),
            }
            const verification = verify(spec, record.before, result)
            attempt.verification = verification
            Object.assign(record, { result, verification })
            generation.patches = patches
            if (
              (verification.status === 'issues' ||
                verification.assessed_requests <
                  verification.requested_count) &&
              i + 1 < generation.configuration.maxAttempts
            ) {
              repair = {
                patches: change.patches,
                failed: verification.diff
                  .filter(
                    (d) =>
                      ['unexpected', 'failed'].includes(d.status) ||
                      (d.constraint === 'requested' &&
                        d.status === 'unverified'),
                  )
                  .map(
                    (d) =>
                      spec.region.entry.dims.find((k) => k.key === d.key)
                        ?.name || d.key,
                  ),
                content: verification.content,
                locality: verification.change_locality,
                tests: verification.functional_tests,
              }
              continue
            }
            break
          } catch (error) {
            attempt.error = error.message.slice(0, 2000)
            if (
              signal.aborted ||
              error.until ||
              i + 1 === generation.configuration.maxAttempts
            ) {
              if (record.result && !signal.aborted && !error.until) {
                generation.repairError = attempt.error
                break
              }
              throw error
            }
            repair = { patches: attempt.patches, error: attempt.error }
          } finally {
            attempt.duration = Date.now() - attempt.started
          }
        }
      },
      phase,
      container,
    )
    phase('Complete')
    run("update jobs set stage='done' where id=? and stage='running'", id)
  } catch (error) {
    const message = String(error.message).slice(0, 2000)
    const cancelled =
      signal.aborted ||
      one('select stage from jobs where id=?', id)?.stage === 'cancelled'
    const until = error.until || 0
    tx(() => {
      if (!cancelled) {
        run(
          'insert into job_failures(job,created,phase,error,retry,until) values(?,?,?,?,?,?)',
          id,
          Date.now(),
          current,
          message,
          Number(!!until),
          until,
        )
        if (until) {
          set(
            quota + 'Until',
            Math.max(until, Number(get(quota + 'Until') || 0)),
          )
          set(quota + 'Reason', message)
        }
        run(
          'update jobs set stage=?,error=?,tries=tries+1,due=0 where id=?',
          until ? 'queued' : 'failed',
          message,
          id,
        )
      }
      save(
        cancelled ? 'Cancelled' : until ? 'Waiting for model quota' : 'Failed',
      )
    })
  } finally {
    clearInterval(timer)
    active.delete(id)
  }
}

// The queue index orders jobs with due=0 by id. Comparing 0 directly to :now
// lets SQLite stop at the first eligible id there. Compare the minimum ids
// on either side of zero as well to keep FIFO across retries.
const designQueue = db.prepare(`with eligible as not materialized (
  select id,due from jobs where kind='counterfactual' and stage='queued'
    and (json_extract(payload,'$.engine')='recipe' or :until<=:now)
)
select min(id) as id from (
  select min(id) as id from eligible where due=0 and 0<=:now
  union all select min(id) from eligible where due<0 and due<=:now
  union all select min(id) from eligible where due>0 and due<=:now
) having min(id) is not null`)

export function nextDesignJob() {
  return designQueue.get({
    now: Date.now(),
    until: Number(get(quotaKey(selection()) + 'Until') || 0),
  })
}
export async function worker() {
  for (;;) {
    await new Promise((r) => setTimeout(r, 800))
    const row = nextDesignJob()
    if (row) await generate(row.id)
  }
}
export function* records(images = false) {
  const included = new Set()
  for (const { id } of all('select id from cf_runs order by id')) {
    const record = readRun(id)
    if (images)
      for (const image of [
        record.before?.image,
        record.result?.image,
        ...(record.generation?.attempts || []).map((a) => a.image),
      ]) {
        if (!image || included.has(image)) continue
        included.add(image)
        yield {
          type: 'jpeg',
          image,
          data: fs.readFileSync(folder + '/' + image + '.jpg', 'base64'),
        }
      }
    yield {
      type: 'counterfactual',
      ...record,
      failures: all('select * from job_failures where job=?', id),
      reviews: all(
        "select created,detail from cf_events where branch=? and kind='review'",
        id,
      ).map((r) => ({ ...r, detail: JSON.parse(r.detail) })),
    }
  }
  for (const e of all('select * from cf_events order by id'))
    yield { type: 'activity', ...e, detail: JSON.parse(e.detail) }
}
