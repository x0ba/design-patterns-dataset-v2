import { selection, quotaKey } from './ai.mjs'
import fs from 'node:fs'
import { once } from 'node:events'
import { json, tx, get, run, one } from './db.mjs'
import {
  audit,
  corpus,
  check,
  evidence,
  repository,
} from './counterfactual/corpus.mjs'
import { readRun, specification } from './counterfactual/spec.mjs'
import { generate, submit, records, enqueue } from './counterfactual/engine.mjs'
import { session, baseline } from './counterfactual/render.mjs'

import { collection, metrics } from './counterfactual/research.mjs'
import { auditSummary } from './counterfactual/summary.mjs'
import { verify } from './counterfactual/verify.mjs'
const [action, ...args] = process.argv.slice(2)
function input(value, data) {
  const s = data.screens.find((s) => s.id === value.screen)
  check(s, 'Unknown eligible screen')
  const instance = value.instance || s.labels[value.index]?.instance
  return { ...value, instance }
}
const write = async (row) => {
  if (!process.stdout.write(json(row) + '\n'))
    await once(process.stdout, 'drain')
}
async function execute(ids) {
  let failed = false
  for (const id of ids.filter(Boolean)) {
    const { spec } = readRun(id)
    const quota = quotaKey(selection())
    if (spec.engine !== 'recipe' && Number(get(quota + 'Until')) > Date.now()) {
      await write({ id, stage: 'queued', reason: get(quota + 'Reason') })
      continue
    }
    await generate(id)
    const { stage, error, verification, result } = readRun(id)
    await write({ id, stage, error, verification, image: result?.image })
    if (stage === 'failed') failed = true
  }
  if (failed) process.exitCode = 1
}
async function main() {
  if (action === 'rescore') {
    for (const id of args.map(Number))
      tx(() => {
        const r = readRun(id)
        check(
          r.stage === 'done' && r.result,
          'Only completed alternatives can be scored',
        )
        const record = JSON.parse(
          one('select record from cf_runs where id=?', id).record,
        )
        const revised = verify(r.spec, r.before, r.result)
        if (json(revised) === json(r.verification)) return
        ;(record.previousReports ??= []).push({
          replaced: Date.now(),
          verification: r.verification,
        })
        record.verification = revised
        run(
          'update cf_runs set record=?,updated=? where id=?',
          json(record),
          Date.now(),
          id,
        )
      })
    return
  }
  if (action === 'audit')
    return write(args[0] === 'summary' ? auditSummary() : audit())
  if (action === 'collect')
    return write(collection(Number(args[0] || 10), args.includes('--queue')))
  if (action === 'export' || action === 'metrics') {
    for (const row of action === 'metrics' ? metrics() : records(true))
      await write(row)
    return
  }
  if (action === 'run') return execute(args.map(Number))
  if (action === 'show') return write(readRun(Number(args[0])))
  const data = corpus(true)
  if (action === 'replay') {
    for (const id of args.map(Number)) {
      const s = data.screens.find((x) => x.id === id)
      try {
        const l =
          s.labels.find(
            (l) => l.id === 'plan-picker' || l.id === 'text-field',
          ) || s.labels[0]
        const detail = await session(
          { ...s, ...evidence(id) },
          l,
          async ({ render }) => baseline(s, await render()),
        )
        await write({ id, ...detail })
      } catch (e) {
        await write({ id, error: e.message })
        process.exitCode = 1
      }
    }
    return
  }
  if (action === 'regions') {
    const s = data.screens.find((x) => x.id === Number(args[0]))
    check(s, 'Unknown eligible screen')
    return write(
      s.labels.map(({ index, instance, id, attrs }) => ({
        index,
        instance,
        id,
        attrs,
      })),
    )
  }
  const read = () =>
    JSON.parse(
      args[0]?.startsWith('{') ? args[0] : fs.readFileSync(args[0], 'utf8'),
    )
  if (action === 'benchmark') {
    const config = read(),
      { tasks, repeats = 1 } = config
    check(
      Array.isArray(tasks) &&
        tasks.length &&
        Number.isInteger(repeats) &&
        repeats >= 1 &&
        repeats <= 20,
      'Expected tasks and 1–20 repeats',
    )
    const exclude = [
      ...new Set(
        [
          ...tasks.map(
            (t) => data.screens.find((s) => s.id === t.screen)?.repo,
          ),
          ...(config.exclude || []),
        ].map(repository),
      ),
    ]
    const prepared = tasks.map((task) => {
      check(
        !task.parent && !task.references,
        'Benchmark a root intervention with automatic retrieval',
      )
      return specification(
        { ...input(task, data), exclude, engine: 'ai' },
        data,
      )
    })
    if (args.includes('--dry-run'))
      return write({
        exclude,
        runs: prepared.length * repeats * 4,
        tasks: prepared.map((spec) => ({
          screen: spec.source.id,
          instance: spec.region.instance,
          interventions: spec.interventions,
          references: spec.references.map((r) => r.repo),
        })),
      })
    const ids = tx(() => {
      const batch = Date.now(),
        ids = []
      for (let trial = 0; trial < repeats; trial++)
        for (const spec of prepared) {
          for (const condition of ['A', 'B', 'C', 'D'])
            ids.push(
              enqueue(
                { ...spec, condition, experiment: { batch, trial, config } },
                batch,
              ),
            )
        }
      return ids
    })
    await write({ ids, exclude })
    if (!args.includes('--queue')) await execute(ids)
    return
  }
  if (['generate', 'examples', 'spec'].includes(action)) {
    const task = input(read(), data)
    if (action !== 'generate')
      return write(specification(task, data, action === 'examples'))
    const { ids } = tx(() => submit(task, data))
    await write({ ids })
    if (!args.includes('--queue')) await execute(ids)
    return
  }
  throw Error(
    'Use audit [summary], replay ID..., regions ID, spec|examples|generate|benchmark JSON, run ID..., show ID or export',
  )
}
main().catch((e) => {
  console.error(e.message)
  process.exitCode = 1
})
