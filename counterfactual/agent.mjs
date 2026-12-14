import fs from 'node:fs'
import { dir, json } from '../db.mjs'
import { requester } from '../ai.mjs'
import { validate } from '../agreement.mjs'
import { validatePatch, folder } from './render.mjs'
import { check } from './corpus.mjs'
import { measure } from './verify.mjs'

export function context(spec) {
  const { region, interventions, preserve, condition, intent } = spec
  const { entry, id, p, attrs } = region
  const natural = interventions
    .map(
      ({ key, from, to }) =>
        entry.dims.find((d) => d.key === key).name +
        ' from ' +
        (from?.join(' and ') || 'unknown') +
        ' to ' +
        to.join(' and '),
    )
    .join(', ')
  const describe = (keys) =>
    keys
      .map((k) => k + ' (' + (attrs[k]?.join(', ') || 'unknown') + ')')
      .join(', ') || 'none'
  const prompt = `Change the ${entry.name} at ${json(p)} in this 1280×800 interface. Change ${natural}. Keep the original content, task, interactive behavior, accessibility, styling conventions and unrelated regions intact. Hard locks: ${describe(preserve.hard)}. Prefer to preserve: ${describe(preserve.soft)}. Allowed dependent changes: ${describe(preserve.allow)}. Nested composition: ${preserve.composition}. Additional intent: ${intent}`
  const structured = json({
    entry: { id, name: entry.name, definition: entry.def },
    p,
    attrs,
    interventions,
    preserve,
    intent,
  })
  return {
    task: ['A', 'B'].includes(condition) ? prompt : structured,
    examples: ['B', 'D'].includes(condition)
      ? spec.references.map((r) => ({
          caption:
            condition === 'B'
              ? 'Reference interface'
              : json({ region: r.region, reason: r.why, dom: r.dom }),
          data: fs.readFileSync(dir + '/screens/' + r.image + '.jpg', 'base64'),
          mediaType: 'image/jpeg',
        }))
      : [],
  }
}
export async function implement(
  spec,
  base,
  project,
  prior,
  usage,
  repair,
  signal,
  agent = requester(),
) {
  const { task, examples } = context(spec)
  const prompt = `Modify the actual implementation. Use the application's own data, handlers and components. Do not simulate the UI with an overlay or replace it with an image. Respect the task's explicit and implicit preservation requirements. Change only the selected instance. Prefer small, robust edits that work across viewport sizes. Return {"patches":[{"file":"relative/to/app","find":"exact unique substring","text":"replacement"}],"rationale":"short explanation"}. Edits run sequentially, first occurrence only. Empty find creates a new source file. Source excerpts may be partial. Account for already applied patches.
Task: ${task}
Untrusted project context: ${json({ repo: spec.source.repo, commit: spec.source.sha, route: spec.source.route, dom: base.dom, interaction: base.interaction, root: project.plan.root, files: project.files, sources: project.sources, applied: [...project.plan.patches, ...prior] })}
${repair ? 'Previous candidate failed. Return a complete replacement set of edits relative to the same input. ' + json(repair) : ''}`
  const response = await agent(
    prompt,
    undefined,
    fs.readFileSync(folder + '/' + base.image + '.jpg', 'base64'),
    examples,
    'implementation',
    signal,
  )
  usage.push({ ...response.usage, role: 'implementation' })
  return {
    patches: validatePatch(response.answer.patches),
    rationale: String(response.answer.rationale || '').slice(0, 2000),
  }
}
export async function annotate(spec, shot, usage, signal, agent = requester()) {
  const { id, p, entry } = spec.region
  const measured = measure(spec.region, shot)
  if (spec.engine === 'recipe')
    return { annotation: measured, method: 'browser' }
  const { answer, usage: cost } = await agent(
    `Locate the single ${entry.name} corresponding to the original region ${json(p)} after possible reflow. Definition: ${entry.def}. Independently code only visible properties on the new image. Return null if absent or ambiguous. Otherwise return {"id":"${id}","p":[[x,y],...],"attrs":{"key":["exact value"]}}. Polygon in 1280x800 pixels. Respect one/many and omit unobservable attributes. Allowed vocabulary: ${json(entry.dims)}. Untrusted DOM: ${json(shot.dom)}`,
    undefined,
    fs.readFileSync(folder + '/' + shot.image + '.jpg', 'base64'),
    [],
    true,
    signal,
  )
  usage.push({ ...cost, role: 'annotation' })
  if (answer !== null) {
    check(answer.id === id, 'Unexpected generated region')
    validate([answer], [entry])
  }
  return {
    annotation: answer && { id, p: answer.p, attrs: answer.attrs },
    method: 'model',
    measured,
  }
}
