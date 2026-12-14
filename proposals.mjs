import { all, one, json, run, job, book } from './db.mjs'

export const proposalGuidance = `A design pattern is a reusable, proven solution to a common user interface problem.
For each region identify its visible role at its own level. A larger pattern may contain several independently recognizable components. Use visual structure, state and DOM semantics together. A caption, HTML tag or product topic alone does not establish a pattern.
For every recognizable role, match a catalogue definition or propose the missing pattern. Include familiar, simple components. If the specific purpose is unclear, step back to the most informative role the evidence supports. For example, a track with a draggable thumb can be recognized as a slider without knowing what the value controls. A row of choices could be tabs, a mode selector or a group of actions. Use the visible selection state and relationship to surrounding content to distinguish them.
Prefer an existing definition that covers the mechanism. A different subject, style or missing attribute value alone never warrants a proposal. For a missing reusable solution use "gap":["conventional pattern name","common user problem and how the visible structure or controls solve it"]. Both fields should still apply if the text, images and product domain change.
Recheck every "?" without a gap. Leave it unresolved only when the evidence cannot establish even a general reusable role. Never invent hidden behavior.`

const visible = 's.repo not in (select repo from excluded)'
export function reports(screenId) {
  return all(
    `select p.*,s.repo,s.image,l.root,l.attrs from proposals p
    join screens s on s.id=p.screen left join proposal_links l on l.report=p.id
    where ${screenId ? 'p.screen=?' : visible} order by p.id`,
    ...(screenId ? [screenId] : []),
  )
}

export function grouped(screenId, readyOnly = false) {
  const groups = new Map()
  for (const p of reports(screenId)) {
    if (p.state === 'open' && !p.root && readyOnly) continue
    // Reports remain addressable while a new batch is being matched.
    const key =
      p.root ?? (p.state === 'open' ? p.name.trim().toLowerCase() : p.id)
    const group = groups.get(key)
    if (!group) groups.set(key, { ...p, related: [] })
    else if (p.id === key) {
      const { related, ...first } = group
      groups.set(key, { ...p, related: [first, ...related] })
    } else group.related.push(p)
  }
  const tasks = all(
    "select id,target,stage,error,payload from jobs where kind='proposal' and stage!='done' order by id",
  )
  const pending = new Map()
  for (const task of tasks) {
    const { id } = JSON.parse(task.payload)
    if (id) pending.set(id, task)
  }
  const result = [...groups.values()].reverse()
  for (const p of result) {
    p.task = [p, ...p.related].map((r) => pending.get(r.id)).find(Boolean)
    if (p.state === 'merged' || (p.root && p.root !== p.id)) {
      const parent = one('select state,entry from proposals where id=?', p.root)
      if (parent && parent.state !== 'open') Object.assign(p, parent)
    }
  }
  return result
}

// Edited and assisted label sets can repeat a report from an earlier pass.
export function recordReports(screen, rater, labels) {
  let added = false
  for (const l of labels) {
    if (!l.gap) continue
    const region = json(l.p)
    if (
      rater <= 0 &&
      one(
        'select 1 from proposals where screen=? and region=? and name=?',
        screen,
        region,
        l.gap[0],
      )
    )
      continue
    run(
      'insert into proposals(screen,rater,region,name,reason) values(?,?,?,?,?)',
      screen,
      rater,
      region,
      ...l.gap,
    )
    added = true
  }
  if (added) queueMatching()
}

export function queueMatching() {
  if (
    one(`select 1 from proposals p join screens s on s.id=p.screen
    where p.state='open' and ${visible} and not exists
    (select 1 from proposal_links where report=p.id) limit 1`) &&
    !one(
      "select 1 from jobs where kind='proposal' and target='Match reports' and stage in ('queued','failed')",
    )
  )
    job(0, 'proposal', 'Match reports')
}

export function review({ id, state, name, def, level = 'Auto' }) {
  const group = grouped(null, true).find(
    (p) => p.id === id || p.related.some((r) => r.id === id),
  )
  if (group?.state !== 'open' || (group.task && group.task.stage !== 'failed'))
    throw Error('Proposal already reviewed or being processed')
  if (group.task)
    run(
      "update jobs set stage='done',error='Superseded' where id=?",
      group.task.id,
    )
  if (state === 'dismissed') {
    for (const r of [group, ...group.related]) {
      run("update proposals set state='dismissed' where id=?", r.id)
      run(
        'insert or replace into proposal_links(report,root) values(?,?)',
        r.id,
        group.id,
      )
    }
    return {}
  }
  name = name?.trim()
  def = def?.trim()
  if (
    state !== 'accepted' ||
    !name ||
    !def ||
    !['Auto', 'component', 'pattern', 'archetype'].includes(level) ||
    book().some((e) => e.name.toLowerCase() === name.toLowerCase())
  )
    throw Error('Choose a unique entry name, definition and level')
  return {
    job: job(0, 'proposal', 'Accept ' + name, {
      id: group.id,
      name,
      def,
      level,
    }),
  }
}
