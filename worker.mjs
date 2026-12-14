import { collectWeb } from './web.mjs'
import { assist } from './feedback.mjs'
import { scoreScreen } from './quality.mjs'
import { requester, selection, quotaKey, authStatus } from './ai.mjs'
import { queueMatching } from './proposals.mjs'
import { processProposal } from './proposal-worker.mjs'
import { policy } from './resilience.mjs'
import { nextCapture } from './discovery.mjs'
import { get, set, run, one, all, tx } from './db.mjs'
import { discover, capture, recoverSetups } from './collect.mjs'
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

function nextJob(kind) {
  const now = Date.now()
  if (kind !== 'setup' && kind !== 'capture')
    return one(
      "select * from jobs where stage='queued' and kind=? and due<=? order by id limit 1",
      kind,
      now,
    )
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
    if (!j) continue
    if (
      !run(
        "update jobs set stage='running',payload=? where id=? and stage='queued'",
        j.payload,
        j.id,
      ).changes
    )
      continue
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
          phase = one(
            'select 1 from ratings where screen=? and rater=?',
            j.target,
            payload.rater,
          )
            ? 'dimensions'
            : 'detection'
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
    loop('proposal', (j, payload, ask) => processProposal(payload, ask))
    loop('setup', capture)
    loop('assist', (j, _, ask) => assist(j, ask))
    loop('quality', (j, _, ask) => scoreScreen(j, ask))
    loop('rate', rate)
  }
}
