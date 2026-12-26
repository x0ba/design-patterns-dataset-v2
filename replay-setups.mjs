// Read the original queue once. All plans, shots and quality jobs go into a fresh database.
import { DatabaseSync } from 'node:sqlite'
import fs from 'node:fs'
import path from 'node:path'

const source = process.env.ATLAS_DATA || 'data'
const original = new DatabaseSync(path.join(source, 'atlas.sqlite'), {
  readOnly: true,
})
const failures = original
  .prepare(
    `select r.*, j.error,
  (select plan from setups where repo=r.name order by id desc limit 1) prior
  from repos r join jobs j on r.name=j.target
  where j.kind='setup' and j.stage='failed' and r.status='failed' group by r.name`,
  )
  .all()
const settings = original
  .prepare(
    "select * from settings where key in ('aiModel', 'rateUntil', 'codexUntil') or key glob 'capacity:*Until'",
  )
  .all()
original.close()
process.env.ATLAS_DATA = fs.mkdtempSync(path.join(source, 'replay-'))
console.log('Replay directory', process.env.ATLAS_DATA)
const { all, run, job, set } = await import('./db.mjs')
for (const { key, value } of settings) set(key, value)
const { requester, selection, modelPause } = await import('./ai.mjs')
const ai = selection()
const { until } = modelPause(ai)
if (until > Date.now())
  throw Error(ai.label + ' paused until ' + new Date(until).toISOString())
const ask = requester(ai)
const { capture } = await import('./collect.mjs')
const { scoreScreen } = await import('./quality.mjs')
const { policy } = await import('./resilience.mjs')
const { setupReport } = await import('./setup-report.mjs')
const batch = Date.now()
for (const repo of failures) {
  run(
    'insert into repos values(?,?,?,?,?,?,?)',
    repo.name,
    batch,
    repo.topic,
    repo.license,
    repo.sha,
    'queued',
    repo.limitN,
  )
  const id = job(batch, 'setup', repo.name)
  run('update jobs set error=? where id=?', repo.error, id)
  if (repo.prior)
    run(
      "insert into setups(repo,plan,usage,created) values(?,?,'[]',?)",
      repo.name,
      repo.prior,
      batch,
    )
  // Baseline evidence is not a new model call.
  run(
    "insert into setup_attempts(repo,sha,created,phase,plan,diagnostic) values(?,?,?,'baseline',?,?)",
    repo.name,
    repo.sha,
    batch,
    repo.prior,
    repo.error,
  )
}
for (const kind of ['setup', 'quality']) {
  for (const j of all('select * from jobs where kind=?', kind)) {
    for (let tries = 0; ; tries++) {
      try {
        const result =
          kind === 'setup' ? await capture(j) : await scoreScreen(j, ask)
        console.log(j.target, result)
        break
      } catch (error) {
        const decision = policy(kind, tries, error, Date.now())
        j.error = error.message.slice(0, 800)
        run(
          'update jobs set stage=?,error=?,tries=? where id=?',
          decision.retry ? 'queued' : 'failed',
          j.error,
          decision.tries,
          j.id,
        )
        if (decision.until) throw error
        if (!decision.retry) {
          console.error(j.target, j.error)
          if (kind === 'setup')
            run("update repos set status='failed' where name=?", j.target)
          break
        }
      }
    }
  }
}
console.table(
  setupReport().rows.map(
    ({ repo, attempts, phase, passed, input, output }) => ({
      repo,
      attempts,
      phase,
      passed,
      input,
      output,
    }),
  ),
)
