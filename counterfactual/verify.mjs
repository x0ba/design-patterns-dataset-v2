import { json } from '../db.mjs'
import { equal, inside, bounds } from './corpus.mjs'
import { validate } from '../agreement.mjs'

const polygon = ([x, y, r, b]) => [
  [x, y],
  [r, y],
  [r, b],
  [x, b],
]
const same = (a, b) => json(a) === json(b)
function classifyField(field) {
  const [t, r, b, l] = field.borders
  if (field.outlined ?? (t && r && b && l)) return 'Outlined'
  if (!t && !r && b && !l) return 'Underline only'
  if (!t && !r && !b && !l)
    return field.background === 'rgba(0, 0, 0, 0)'
      ? 'Borderless inline'
      : 'Filled'
}
function tierData(plans) {
  return plans?.map(({ title, details }) => ({ title, details }))
}
function highlighted(plans) {
  if (plans?.length !== 4) return
  const unique = plans.filter(
    (p) => plans.filter((q) => q.background === p.background).length === 1,
  )
  if (unique.length === 1) return unique[0].title
  if (new Set(plans.map((p) => p.background)).size === 1) return null
}
// Only code properties for which the browser supplied evidence. In particular,
// a button label and an alert cannot establish a subscription commitment.
export function measure(region, shot) {
  const { plans, layout, field, box, card } = shot.evidence
  const attrs = {}
  let p
  if (region.id === 'plan-picker' && plans?.length === 4 && box) {
    p = polygon(box)
    if (layout) attrs.presentation = [layout]
    if (highlighted(plans) !== undefined)
      attrs.recommendation = [
        highlighted(plans) ? 'Most popular highlight' : 'None',
      ]
    if (plans.every((p) => p.details.length === 6))
      attrs.disclosure = ['Highlights per tier']
  }
  if (region.id === 'card' && card) {
    attrs.style = [
      card.shadow !== 'none'
        ? 'Elevated'
        : card.width && card.border !== 'rgba(0, 0, 0, 0)'
          ? 'Outlined'
          : card.background !== 'rgba(0, 0, 0, 0)'
            ? 'Filled'
            : 'Borderless',
    ]
    p = region.p
  }
  if (region.id === 'text-field' && field && shot.evidence.fields === 1) {
    const style = classifyField(field)
    if (style) attrs.style = [style]
    if (field.type === 'password') attrs.inputType = ['Obscured entry']
    if (['number', 'email', 'tel', 'url'].includes(field.type))
      attrs.inputType = ['Specialized keyboard']
    p = region.p
  }
  if (!p) return null
  const label = { id: region.id, p, attrs }
  validate([label], [region.entry])
  return label
}
function exterior(shot, p) {
  const box = bounds(p)
  return (shot.dom || [])
    .filter(
      (r) =>
        !inside(r[3], box) &&
        (r[4] || ['input', 'select', 'textarea', 'button', 'a'].includes(r[2])),
    )
    .map((r) => json([r[2], r[4], r[5]]))
    .sort()
}
export function verify(spec, before, result) {
  const a = before.evidence,
    b = result.evidence
  const annotation = result.annotation
  const old = spec.region.attrs,
    next = annotation?.attrs || {}
  const { hard, soft, allow } = spec.preserve
  const requests = new Map(spec.interventions.map((i) => [i.key, i.to]))
  const diff = [
    ...new Set([...requests.keys(), ...Object.keys(old), ...Object.keys(next)]),
  ].map((key) => {
    const from = old[key] ?? null,
      to = requests.get(key),
      actual = next[key] ?? null
    const constraint = to
      ? 'requested'
      : hard.includes(key)
        ? 'hard'
        : allow.includes(key)
          ? 'dependent'
          : soft.includes(key)
            ? 'soft'
            : 'unknown'
    let status = !actual
      ? 'unverified'
      : to
        ? equal(actual, to)
          ? 'realized'
          : 'failed'
        : !from
          ? 'unverified'
          : equal(from, actual)
            ? 'preserved'
            : allow.includes(key)
              ? 'dependent'
              : 'unexpected'
    const measured = result.measured?.attrs[key]
    if (measured && actual && !equal(measured, actual)) status = 'unverified'
    return { key, from, to, actual, measured, status, constraint }
  })
  const tests = []
  if (a.plans?.length === 4) {
    for (const [i, plan] of a.plans.entries()) {
      const orig = a.clicks?.[i],
        generated = b.clicks?.[i]
      tests.push({
        name: plan.title + ' demo alert',
        before: orig,
        after: generated,
        pass: !orig?.dialog
          ? null
          : same(orig, generated) && b.plans?.[i]?.title === plan.title,
      })
    }
    if (!requests.has('recommendation') && highlighted(a.plans) !== undefined) {
      const row = diff.find((d) => d.key === 'recommendation')
      if (
        row &&
        row.status === 'preserved' &&
        highlighted(a.plans) !== highlighted(b.plans)
      )
        row.status = 'unexpected'
    }
    if (a.layout && b.layout && a.layout !== b.layout)
      diff.push({
        key: 'Tier structure',
        from: [a.layout],
        actual: [b.layout],
        status:
          spec.preserve.composition === 'dependent'
            ? 'dependent'
            : 'unexpected',
      })
  }
  if (a.typed === true)
    tests.push({
      name: 'Enter a test value in the field',
      pass:
        b.typed === true &&
        a.field.type === b.field?.type &&
        a.field.name === b.field.name &&
        a.field.placeholder === b.field.placeholder,
    })
  const content = a.plans
    ? same(tierData(a.plans), tierData(b.plans))
    : a.text?.length && a.text.length < 50000
      ? same(a.text, b.text)
      : null
  const outside = exterior(before, spec.region.p)
  const after = annotation && exterior(result, annotation.p)
  const locality =
    annotation && before.dom && result.dom && (outside.length || after.length)
      ? same(outside, after)
      : null
  const requested = diff.filter((d) => d.constraint === 'requested'),
    kept = diff.filter((d) => ['hard', 'soft'].includes(d.constraint))
  const fraction = (rows, status) =>
    rows.length
      ? rows.filter((r) => r.status === status).length / rows.length
      : null
  const measured = kept.filter((r) => r.status !== 'unverified')
  const fidelity = requested.filter((r) => r.status !== 'unverified')
  const failure =
    diff.some((d) => ['unexpected', 'failed'].includes(d.status)) ||
    content === false ||
    locality === false ||
    tests.some((t) => t.pass === false)
  return {
    version: 2,
    diff,
    intervention_fidelity: fraction(fidelity, 'realized'),
    requested_count: requested.length,
    assessed_requests: fidelity.length,
    semantic_preservation: fraction(measured, 'preserved'),
    preserve_count: kept.length,
    assessed_preservation: measured.length,
    content,
    change_locality: locality,
    external_nodes: outside.length,
    functional_tests: tests,
    user_task: null,
    unverified: diff.filter((d) => d.status === 'unverified').map((d) => d.key),
    status: failure
      ? 'issues'
      : requested.every((d) => d.status === 'realized')
        ? 'partial'
        : 'unverified',
  }
}
