import { all, one, json } from './db.mjs'

export const proposalGuidance = `A design pattern is a reusable, proven solution to a common user interface problem. A region can be unclassified ("?") without a proposal. Omit gap by default, even for partially covered regions.
Propose only an established solution visible here that the catalogue cannot express. Check existing definitions and prefer an existing pattern or combination of patterns. A missing attribute value, styling choice, or different subject matter alone never warrants a proposal.
Mentally replace the text, images, data and product domain with unrelated content. Would the same user problem, solution and name still apply? If unsure, omit gap. Use content to recognize a control's role, then leave instance details out of both fields.
For a qualifying gap use ["short conventional pattern name","common user problem and how the visible structure or controls solve it"]. Keep the distinguishing mechanism. For example, an install command beside a copy control and an invitation URL beside a copy control share "Copy to clipboard". The adjacent control lets users reuse an exact value without manually selecting it. A command shown as plain text alone provides no evidence of that mechanism. Never infer hidden behavior.`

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
