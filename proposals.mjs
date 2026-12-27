import { all, one, json, run, job, book } from './db.mjs'

export const fieldGuidance = `An in-field placeholder, including a hint about what to type or which key to press, is a dimension of the text input. Code it as "Placeholder" under text-field.supporting. Never give the placeholder its own region or proposal. Distinguish it from an entered value and from separate contextual help outside the input.`

export const controlGuidance = `Declared DOM roles, input types and states are evidence of a control's identity, not hidden behavior. An editable input with role "combobox" or aria-autocomplete is an Autocomplete as well as a Text field, even while its suggestions are closed. Label both on the same box. A node marked "proxy" is a transparent or tiny native input. Its box is a container, so find the drawn switch, checkbox or radio button inside it and label that.`

export const proposalGuidance = `A design pattern is a reusable, proven solution to a common user interface problem.
Work from the whole surface down through each nested component. Keep the parent and give each independently recognizable control or information pattern its own tight region, even when regions overlap or share bounds. A parent's dimensions can describe a child without replacing the child's label. Repeat this check inside every instance, including unselected and disabled options.
For example, a choice control can contain multiple selectable cards. Within EACH card, separately label the radio button, the identity avatar (initials or logo), and the stacked label and description as one text block, wherever visible. Similarly, label the switch within a settings row and the actual text input within a composite field. These roles may need proposals even if the enclosing pattern is in the catalogue.
${fieldGuidance}
Use visual structure, state and DOM semantics together. Avoid splitting ordinary text into individual strings or controls into decorative parts. A caption, HTML tag or product topic alone does not establish a pattern.
For every recognizable role, match a catalogue definition or propose the missing pattern. Include familiar, simple components. If the specific purpose is unclear, step back to the most informative role the evidence supports. For example, a track with a draggable thumb can be recognized as a slider without knowing what the value controls. A row of choices could be tabs, a mode selector or a group of actions. Use the visible selection state and relationship to surrounding content to distinguish them.
Prefer an existing definition that covers the mechanism. A different subject, style or missing attribute value alone never warrants a proposal. For a missing reusable solution use "gap":["conventional pattern name","common user problem and how the visible structure or controls solve it"]. Both fields should still apply if the text, images and product domain change.
Recheck every "?" without a gap. Leave it unresolved only when the evidence cannot establish even a general reusable role. Never invent hidden behavior.`

const visible = 's.repo not in (select repo from excluded)'
function reportRows(where, ...params) {
  return all(
    `select p.*,s.repo,s.image,l.root,l.attrs from proposals p
    join screens s on s.id=p.screen left join proposal_links l on l.report=p.id
    where ${where} order by p.id`,
    ...params,
  )
}

export function reports(screenId) {
  return screenId ? reportRows('p.screen=?', screenId) : reportRows(visible)
}

export function grouped(screenId, readyOnly = false) {
  return groupReports(reports(screenId), readyOnly)
}

function groupReports(rows, readyOnly) {
  const groups = new Map()
  for (const p of rows) {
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

// A group can be accepted, merged or dismissed while a model labels a screen.
// Its new report then needs matching, which also codes it when accepted.
const joinable = (root) =>
  !!one(
    `select 1 from proposals p left join proposal_links l on l.report=p.id
    where p.id=? and p.state='open' and coalesce(l.root,p.id)=p.id and not exists
    (select 1 from jobs where kind='proposal' and stage in ('queued','running')
      and json_extract(payload,'$.id')=p.id)`,
    root,
  )

// Edited and assisted label sets can repeat a report from an earlier pass.
// Labels that already name an established proposal join its group directly.
export function recordReports(screen, rater, labels, roots = new Map()) {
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
    const { lastInsertRowid } = run(
      'insert into proposals(screen,rater,region,name,reason) values(?,?,?,?,?)',
      screen,
      rater,
      region,
      ...l.gap,
    )
    const root = roots.get(json([l.gap[0], l.p]))
    if (root && joinable(root))
      run(
        'insert into proposal_links(report,root) values(?,?)',
        lastInsertRowid,
        root,
      )
    else added = true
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

function reviewGroup(id) {
  if (!Number.isSafeInteger(id)) return
  const root =
    one('select root from proposal_links where report=?', id)?.root ?? id
  // A root can lack a self-link or belong to another group. Include it as
  // a candidate, then require the requested report to be visible and ready.
  const rows = reportRows(
    `${visible} and p.id in (
      select ? union all select report from proposal_links where root=?
    )`,
    root,
    root,
  )
  return groupReports(rows, true).find(
    (p) => p.id === id || p.related.some((r) => r.id === id),
  )
}

export function review({ id, state, name, def, level = 'Auto' }) {
  const group = reviewGroup(id)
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
