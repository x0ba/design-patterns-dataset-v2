import { all, one, book, json } from '../db.mjs'
import {
  check,
  corpus,
  source,
  repository,
  equal,
  evidence,
  profile,
  inside,
  bounds,
} from './corpus.mjs'
import { visualScore } from '../illustration.mjs'

export function readRun(id) {
  const row = one(
    'select c.*,j.stage,j.error,j.created,j.tries from cf_runs c join jobs j on c.id=j.id where c.id=?',
    id,
  )
  check(row, 'Unknown alternative')
  return {
    ...row,
    spec: JSON.parse(row.spec),
    ...JSON.parse(row.record),
    record: undefined,
  }
}
function components(s, l) {
  return new Set(
    s.labels
      .filter(
        (x) =>
          x.index !== l.index &&
          x.entry?.level === 'component' &&
          inside(x.box, l.box),
      )
      .map((x) => x.id),
  )
}
export function references(s, l, changes, screens, exclude = [], loadVotes) {
  const blocked = new Set(
    [
      s.repo,
      ...exclude,
      ...all(
        'select distinct repo from screens join holdouts on screen=id',
      ).map((r) => r.repo),
    ].map(repository),
  )
  const nested = components(s, l),
    pool = []
  const tags = (rows) => new Set(rows.map((r) => r[2] + (r[4] ? ' text' : '')))
  const context = tags(evidence(s.id).dom.filter((r) => inside(r[3], l.box)))
  const similarity = (a, b) =>
    [...a].filter((x) => b.has(x)).length /
    Math.max(1, new Set([...a, ...b]).size)
  for (const other of screens) {
    let snapshot
    if (blocked.has(repository(other.repo)) || other.image === s.image) continue
    let rated
    for (const candidate of other.labels) {
      if (
        candidate.id !== l.id ||
        !candidate.entry ||
        json(candidate.entry.dims) !== json(l.entry.dims)
      )
        continue
      const matches = Object.entries(changes)
        .filter(([key, vs]) => equal(vs, candidate.attrs[key]))
        .map(([k]) => k)
      if (!matches.length) continue
      // Load votes once per matching screen, leaving the shared picker intact.
      if (loadVotes && other.origin === 'consensus') rated ??= loadVotes(other)
      const region = rated ? rated.labels[candidate.index] : candidate
      const shared = Object.keys(l.attrs).filter(
        (k) =>
          !Object.hasOwn(changes, k) && equal(l.attrs[k], candidate.attrs[k]),
      )
      const composition = similarity(nested, components(other, candidate))
      const dom = (snapshot ??= evidence(other.id).dom).filter((r) =>
        inside(r[3], candidate.box),
      )
      const structure = similarity(context, tags(dom))
      const confidence =
        matches.reduce(
          (a, k) =>
            a +
            region.votes.filter((v) => equal(v[k], candidate.attrs[k]))
              .length /
              3,
          0,
        ) / matches.length
      // visualScore is at most 1. Use the same addition order for the
      // upper bound and the final score, including floating-point rounding.
      const score = (visual) =>
        matches.length * 100 +
        shared.length * 5 +
        composition * 2 +
        structure +
        visual +
        confidence +
        (other.score || 0) / 10
      pool.push({
        order: pool.length,
        bound: score(1),
        score,
        screen: other.id,
        repo: other.repo,
        sha: other.sha,
        route: other.route,
        setup: other.setup,
        image: other.image,
        origin: other.origin,
        region: { ...region, entry: undefined },
        matches,
        shared,
        composition,
        structure,
        confidence,
        dom,
        why:
          'Matches ' +
          matches.join(', ') +
          (shared.length ? ' and shares ' + shared.join(', ') : ''),
      })
    }
  }
  const best = []
  const rank = (a, b) => b.score - a.score || a.order - b.order
  pool.sort((a, b) => b.bound - a.bound)
  for (const { bound, order, score, ...ref } of pool) {
    // An equal bound can still win a tie in the original traversal order.
    if (best.length === 3 && bound < best[2].score) break
    const key = repository(ref.repo)
    const i = best.findIndex((r) => r.key === key)
    if (i >= 0 && bound < best[i].score) continue
    const value = score(visualScore(s.image, ref.image))
    const item = { key, order, score: value, ref }
    if (i >= 0) {
      if (rank(item, best[i]) >= 0) continue
      best[i] = item
    } else best.push(item)
    best.sort(rank)
    if (best.length > 3) best.pop()
  }
  return best.map(({ score, ref }) => ({ score, ...ref }))
}
export function resolve(input, data = corpus(true)) {
  const s = data.screens.find((s) => s.id === input.screen)
  check(s, 'Screen is not eligible')
  let l = s.labels.find((l) => l.instance === input.instance)
  let parent
  if (input.parent) {
    parent = readRun(input.parent)
    check(
      parent.screen === s.id &&
        parent.stage === 'done' &&
        parent.result?.annotation,
      'Choose a completed branch with a located region',
    )
    const region = parent.result.annotation
    const entry = book(parent.spec.region.version).find(
      (e) => e.id === region.id,
    )
    l = {
      ...region,
      index: parent.spec.region.index,
      version: parent.spec.region.version,
      box: bounds(region.p),
      entry,
      votes: [],
      instance: 'generated/' + parent.id + '/' + parent.result.image,
    }
    check(input.instance === l.instance, 'Stale generated region')
  }
  check(l?.entry, 'Region or revision changed. Reopen the screen.')
  return { s, l, parent, data }
}
export function specification(input, data, inspect = false) {
  const { s, l, parent, data: corpusData } = resolve(input, data)
  const {
    changes,
    locks = [],
    allow = [],
    exclude = [],
    intent = '',
    condition = 'D',
  } = input
  check(
    (s.sha || inspect) && l.entry,
    'Only pinned repositories can be modified',
  )
  check(
    changes &&
      Object.keys(changes).length &&
      typeof intent === 'string' &&
      intent.length <= 1500,
    'Choose a change and limit additional intent to 1500 characters',
  )
  check(
    [locks, allow, exclude].every(
      (a) => Array.isArray(a) && a.every((k) => typeof k === 'string'),
    ) && ['A', 'B', 'C', 'D'].includes(condition),
    'Invalid constraints or condition',
  )
  const dimensions = new Map(l.entry.dims.map((d) => [d.key, d]))
  const interventions = Object.entries(changes).map(([key, to]) => {
    const d = dimensions.get(key)
    check(
      d &&
        Array.isArray(to) &&
        to.length &&
        to.every((v) => d.values.includes(v)) &&
        new Set(to).size === to.length &&
        (d.sel === 'many' || to.length === 1) &&
        !(to.length > 1 && to.includes('None')),
      'Invalid choice for ' + key,
    )
    check(inspect || !equal(to, l.attrs[key]), 'Already selected ' + key)
    const { level, dependencies } = profile(l.id, key, to.join(' '))
    return { key, from: l.attrs[key] ?? null, to, level, dependencies }
  })
  check(
    [...locks, ...allow].every(
      (k) => dimensions.has(k) && !Object.hasOwn(changes, k),
    ) && !locks.some((k) => allow.includes(k) || !l.attrs[k]),
    'Only known, unchanged properties can be locked. A lock cannot be dependent.',
  )
  const refs = references(
    s,
    l,
    changes,
    corpusData.screens,
    exclude,
    corpusData.loadVotes,
  )
  if (inspect) return refs
  const hard = Object.keys(l.attrs).filter(
    (k) =>
      !Object.hasOwn(changes, k) && !allow.includes(k) && locks.includes(k),
  )
  const soft = Object.keys(l.attrs).filter(
    (k) =>
      !Object.hasOwn(changes, k) && !allow.includes(k) && !locks.includes(k),
  )
  const recipe = recipeFor(s, l, changes)
  // Older clients used "claude" to force model generation.
  const engine =
    input.engine === 'claude'
      ? 'ai'
      : input.engine || (!intent && recipe ? 'recipe' : 'ai')
  check(
    engine === 'ai' ||
      (engine === 'recipe' && recipe && !intent && condition === 'D'),
    'No matching offline transformation. Use the project AI model for this intervention.',
  )
  const selected = input.references
  check(
    selected === undefined ||
      (Array.isArray(selected) &&
        selected.every((id) => refs.some((x) => x.region.instance === id))),
    'Reference selection changed. Refresh examples.',
  )
  return {
    schema: 1,
    source: parent?.spec.source || { ...source(s), ...evidence(s.id) },
    parent: parent?.id ?? null,
    region: l,
    interventions,
    preserve: {
      hard,
      soft,
      allow,
      content: true,
      user_task: true,
      interaction_behavior: true,
      external_regions: true,
      composition: interventions.some((i) => i.level === 'structural')
        ? 'dependent'
        : 'preserve',
    },
    references: refs.filter(
      (x) => !selected || selected.includes(x.region.instance),
    ),
    intent,
    condition,
    exclude,
    engine,
  }
}
export function recipeFor(s, l, changes) {
  if (
    s.repo === 'gergely-nagy/react-pricing-table' &&
    s.sha === '107076841d6b2652b672f2b1dbfe18338601d4f1' &&
    l.id === 'plan-picker' &&
    Object.entries(changes).every(([k, v]) =>
      ({
        presentation: ['Comparison table', 'Tier cards side by side'],
        recommendation: ['None', 'Most popular highlight'],
      })[k]?.includes(v[0]),
    )
  )
    return 'pricing'
  if (
    !s.setup &&
    s.sha &&
    ['card', 'text-field'].includes(l.id) &&
    Object.keys(changes).join() === 'style'
  )
    return l.id
}
export function matrix(axes) {
  check(axes && Object.keys(axes).length, 'Choose at least one dimension')
  let rows = [{}]
  for (const [key, options] of Object.entries(axes)) {
    check(
      Array.isArray(options) &&
        options.length &&
        options.every(Array.isArray) &&
        rows.length * options.length <= 24,
      'Use 1–24 matrix cells with arrays of choices',
    )
    rows = rows.flatMap((row) => options.map((to) => ({ ...row, [key]: to })))
  }
  return rows
}
