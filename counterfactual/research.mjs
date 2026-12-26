import { job, tx, all } from '../db.mjs'
import { nextBatch } from '../collect.mjs'
import { check, collectionOpportunities } from './corpus.mjs'
import { records } from './engine.mjs'

// Opt in to searches by entry + rare value. Collection still uses normal
// preflight, setup, duplicate checks, quality screening and independent ratings.
export function collection(limit, enqueue = false) {
  check(
    Number.isInteger(limit) && limit > 0 && limit <= 100,
    'Choose 1–100 requests',
  )
  const opportunities = collectionOpportunities()
  const counts = new Map()
  for (const row of all(
    "select target,count(*) n from jobs where kind='discover' group by target",
  ))
    counts.set(row.target, row.n)
  const seen = new Set()
  const candidates = opportunities.flatMap(
    ({
      entry_id,
      dimension_key,
      target,
      repositories,
      terms,
      entry_regions,
    }) => {
      const term = terms[0]
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .slice(0, 50)
        .replace(/-$/, '')
      if (!term || seen.has(term) || /^(none|other|no|yes)$/i.test(target))
        return []
      seen.add(term)
      return [
        {
          term,
          focus: entry_id,
          dimension: dimension_key,
          value: target,
          repositories,
          entry_regions,
          attempts: counts.get(term) || 0,
        },
      ]
    },
  )
  const plan = []
  while (candidates.length && plan.length < limit) {
    const score = (c) =>
      ((1 + c.repositories) *
        (1 + c.attempts) *
        (1 + plan.filter((p) => p.focus === c.focus).length) ** 2) /
      Math.log2(2 + c.entry_regions)
    candidates.sort((a, b) => score(a) - score(b))
    plan.push(candidates.shift())
  }
  if (!enqueue) return { plan }
  return tx(() => {
    const batch = nextBatch()
    for (const { term, focus, dimension, value } of plan)
      job(batch, 'discover', term, {
        limit: 3,
        focus,
        keyword: true,
        dimension,
        value,
      })
    return { batch, plan }
  })
}
export function* metrics() {
  for (const r of records()) {
    if (r.type !== 'counterfactual') continue
    const g = r.generation,
      v = r.verification
    const cost = g?.usage.map((u) => u.costUSD)
    yield {
      id: r.id,
      screen: r.screen,
      repository: r.spec.source.repo,
      experiment: r.spec.experiment?.batch,
      trial: r.spec.experiment?.trial,
      condition: r.spec.condition,
      engine: r.spec.engine,
      provider: g?.provider,
      model: g?.model,
      stage: r.stage,
      error: r.error,
      fidelity: v?.intervention_fidelity,
      preservation: v?.semantic_preservation,
      unverified: v?.unverified,
      content: v?.content,
      locality: v?.change_locality,
      functional: v?.functional_tests,
      unexpected: v?.diff
        .filter((d) => d.status === 'unexpected')
        .map((d) => d.key),
      human: r.reviews,
      duration_ms: g?.duration,
      cost_usd:
        cost?.length && cost.every(Number.isFinite)
          ? cost.reduce((a, b) => a + b, 0)
          : null,
      attempts: g?.attempts.length,
    }
  }
}
