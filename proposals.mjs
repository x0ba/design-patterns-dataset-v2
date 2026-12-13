import { all, one, json } from './db.mjs'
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
