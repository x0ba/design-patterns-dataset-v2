import { all, one, json } from './db.mjs'

export const proposalGuidance = `A design pattern is a reusable, proven solution to a common user interface problem.
For each region identify its visible role at its own level. A larger pattern may contain several independently recognizable components. Use visual structure, state and DOM semantics together. A caption, HTML tag or product topic alone does not establish a pattern.
For every recognizable role, match a catalogue definition or propose the missing pattern. Include familiar, simple components. If the specific purpose is unclear, step back to the most informative role the evidence supports. For example, a track with a draggable thumb can be recognized as a slider without knowing what the value controls. A row of choices could be tabs, a mode selector or a group of actions. Use the visible selection state and relationship to surrounding content to distinguish them.
Prefer an existing definition that covers the mechanism. A different subject, style or missing attribute value alone never warrants a proposal. For a missing reusable solution use "gap":["conventional pattern name","common user problem and how the visible structure or controls solve it"]. Both fields should still apply if the text, images and product domain change.
Recheck every "?" without a gap. Leave it unresolved only when the evidence cannot establish even a general reusable role. Never invent hidden behavior.`

// Match a proposal to its original rater observation. Human proposals stay separate.
export function grouped(screenId) {
  const rows = all(
    'select p.*,s.repo,s.image from proposals p join screens s on s.id=p.screen ' +
      (screenId
        ? 'where p.screen=? '
        : 'where s.repo not in (select repo from excluded) ') +
      'order by p.id desc',
    ...(screenId ? [screenId] : []),
  )
  const groups = new Map(),
    lookups = new Map()
  for (const p of rows) {
    if (!lookups.has(p.screen)) {
      const report = JSON.parse(
        one('select report from screens where id=?', p.screen).report,
      )
      const labels = all(
        'select labels from ratings where screen=? order by rater',
        p.screen,
      ).map((r) => JSON.parse(r.labels))
      const lookup = new Map()
      report?.units.forEach(({ indices }, unit) =>
        indices.forEach((i, r) => {
          if (i == null) return
          const l = labels[r][i]
          if (l?.gap) lookup.set(json([r + 1, l.p, l.gap]), unit)
        }),
      )
      lookups.set(p.screen, lookup)
    }
    const i = lookups
      .get(p.screen)
      .get(json([p.rater, JSON.parse(p.region), [p.name, p.reason]]))
    const key =
      i == null || p.state !== 'open' ? 'p' + p.id : p.screen + '/' + i
    if (!groups.has(key)) groups.set(key, { ...p, related: [] })
    else groups.get(key).related.push(p)
  }
  return [...groups.values()]
}
