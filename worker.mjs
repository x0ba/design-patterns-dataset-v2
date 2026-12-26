import { collectWeb } from './web.mjs'
import { assist } from './feedback.mjs'
import { settle } from './settle.mjs'
import { ratingPhase } from './coverage.mjs'
import { scoreScreen } from './quality.mjs'
import { requester, selection, quotaKey, authStatus } from './ai.mjs'
import { queueMatching } from './proposals.mjs'
import { processProposal } from './proposal-worker.mjs'
import { policy } from './resilience.mjs'
import { nextCapture } from './discovery.mjs'
import { db, get, set, run, one, all, tx } from './db.mjs'
import { discover, capture, recoverSetups } from './collect.mjs'

// The queue index orders equal due times by id. Seek straight to the first
// due=0 job, then compare it with the oldest eligible id on either side of zero.
// Comparing 0 directly to :now keeps SQLite's min(id) shortcut for that group.
const fifo = db.prepare(`with queued as not materialized (
  select id,due from jobs where stage='queued' and kind=:kind
)
select * from jobs where id=(
  select min(id) from (
    select min(id) as id from queued where due=0 and 0<=:now
    union all select min(id) from queued where due<0 and due<=:now
    union all select min(id) from queued where due>0 and due<=:now
  )
)`)

const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const proposalConcurrency = 5

export function nextJob(kind, now = Date.now()) {
  if (kind !== 'setup' && kind !== 'capture') {
    const j = fifo.get({ kind, now })
    // Matching can regroup any report. Let it run alone, and serialize
    // updates to the same proposal while independent groups run together.
    if (
      j &&
      kind === 'proposal' &&
      one(
        `select 1 from jobs where kind='proposal' and stage='running'
         and (target='Match reports' or ?='Match reports'
           or json_extract(payload,'$.id')=json_extract(?,'$.id')) limit 1`,
        j.target,
        j.payload,
      )
    )
      return
    return j
  }
  const queue = all(
    `select j.*,r.topic from jobs j join repos r on j.target=r.name
      where j.stage='queued' and j.kind=? and j.due<=?
        and r.name not in (select repo from excluded) order by j.id`,
    kind,
    now,
  )
  const j = nextCapture(queue.filter((row) => row.batch === queue[0].batch))
  if (j?.focus)
    j.payload = JSON.stringify({ ...JSON.parse(j.payload), focus: j.focus })
  return j
}

// Count only the directly updated row of an autocommitted claim. Trigger
// writes and changes in a transaction still invalidate the full dashboard.
export let jobClaims = 0
export function claimJob(j) {
  const { changes } = run(
    "update jobs set stage='running',payload=? where id=? and stage='queued'",
    j.payload,
    j.id,
  )
  if (!db.isTransaction) jobClaims += changes
  return changes
}

export async function loop(kind, handler) {
  while (true) {
    await sleep(kind === 'discover' ? 2200 : 600)
    const ai = ['rate', 'setup', 'quality', 'assist', 'proposal'].includes(kind)
      ? selection()
      : null
    const quota = ai ? quotaKey(ai) : kind
    if (get('paused') === '1' || Number(get(quota + 'Until')) > Date.now())
      continue
    const j = nextJob(kind)
    if (!j || !claimJob(j)) continue
    if (ai) {
      const status = await authStatus(ai.provider)
      if (!status.signedIn) {
        run("update jobs set stage='queued' where id=?", j.id)
        set(
          quota + 'Until',
          Math.max(Number(get(quota + 'Until') || 0), Date.now() + 60000),
        )
        set(quota + 'Reason', status.message)
        continue
      }
    }
    let payload
    try {
      payload = JSON.parse(j.payload)
      const msg = await handler(j, payload, ai ? requester(ai) : undefined)
      run("update jobs set stage='done',error=? where id=?", msg || '', j.id)
    } catch (e) {
      const error = e.message.slice(0, 800)
      console.error(j.target, error)
      const now = Date.now()
      const { retry, until, tries, due } = policy(kind, j.tries, e, now)
      tx(() => {
        let phase = kind
        if (kind === 'rate' && payload?.rater != null)
          phase = ratingPhase(j.target, payload.rater)
        run(
          'insert into job_failures(job,created,phase,error,retry,until) values(?,?,?,?,?,?)',
          j.id,
          now,
          phase,
          error,
          Number(retry),
          until,
        )
        if (until) {
          set(
            quota + 'Until',
            Math.max(until, Number(get(quota + 'Until') || 0)),
          )
          set(quota + 'Reason', error)
        }
        run(
          'update jobs set stage=?,tries=?,due=?,error=? where id=?',
          retry ? 'queued' : 'failed',
          tries,
          due,
          error,
          j.id,
        )
        if (!retry && ['capture', 'setup', 'web'].includes(kind))
          run("update repos set status='failed' where name=?", j.target)
      })
    }
  }
}
export function start(rate) {
  run("update jobs set stage='queued' where stage='running'")
  if (rate) recoverSetups()
  loop('discover', discover)
  loop('web', collectWeb)
  loop('capture', capture)
  loop('capture', capture)
  if (rate) {
    queueMatching()
    for (let i = 0; i < proposalConcurrency; i++)
      loop('proposal', (j, payload, ask) => processProposal(payload, ask))
    loop('setup', capture)
    for (let i = 0; i < 3; i++)
      loop('assist', (j, payload, ask) =>
        payload.settle ? settle(j, ask) : assist(j, ask),
      )
    loop('quality', (j, _, ask) => scoreScreen(j, ask))
    loop('rate', rate)
  }
}
