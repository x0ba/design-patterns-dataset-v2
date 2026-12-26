import { one } from './db.mjs'
import { mask, overlap } from './agreement.mjs'

// A specific role needs a region whose name says what the control is. The
// catalogue grows with accepted proposals, so match names instead of IDs.
const names = {
  autocomplete: /auto-?complete|combo-?box|type-?ahead|suggest/i,
  select: /select|drop-?down|picker|combo-?box|choice control|menu|switcher/i,
  'text field':
    /field|input|search|text-?(area|box)|editor|prompt|composer|secret/i,
  checkbox: /check-?box|check-?list/i,
  radio: /radio/i,
  switch: /switch|toggle/i,
  slider: /slider|range|scrubber|seek/i,
  'date input': /date|time|calendar/i,
  'color input': /colou?r|swatch/i,
  'file input': /file|upload|drop-?zone|attach/i,
}
const toggles = ['checkbox', 'radio', 'switch']

function kinds([, , tag, , , attrs]) {
  const role = attrs.role,
    type = (attrs.type || 'text').toLowerCase()
  if (toggles.includes(role)) return [role]
  if (role === 'slider') return ['slider']
  if (tag === 'input') {
    if (toggles.includes(type)) return [type]
    if (type === 'range') return ['slider']
    if (type === 'color' || type === 'file') return [type + ' input']
    if (/^(date|time|month|week|datetime-local)$/.test(type))
      return ['date input']
    if (/^(button|submit|reset|image)$/.test(type)) return ['button']
  }
  const editable = tag === 'input' || tag === 'textarea' || attrs.editable
  const completes = /^(list|both|inline)$/.test(attrs['aria-autocomplete'])
  if (editable)
    return role === 'combobox' || completes
      ? ['text field', 'autocomplete']
      : ['text field']
  if (tag === 'select' || role === 'combobox') return ['select']
  if (/^(textbox|searchbox|spinbutton)$/.test(role)) return ['text field']
  if (/^menuitem(checkbox|radio)?$/.test(role)) return ['menu item']
  if (/^(button|link|tab|option)$/.test(role)) return [role]
  if (role === 'treeitem') return ['tree item']
  if (tag === 'button' || tag === 'summary') return ['button']
  if (tag === 'a') return ['link']
  return []
}
const polygon = ([a, b, c, d]) => [
  [a, b],
  [c, b],
  [c, d],
  [a, d],
]
// Both arguments are masks. Return the shared area as a share of each region.
function shares(a, b) {
  const iou = overlap(a, b)
  const hit = (iou * (a.area + b.area)) / (1 + iou)
  return { iou, a: hit / a.area, b: hit / b.area }
}

// Recognizable controls in a saved snapshot. A native input behind a custom
// control counts once, using whichever element has the drawn bounds.
export function controls(snapshot) {
  const rows = []
  for (const row of snapshot) {
    const [node, parent, tag, box, text, attrs] = row
    const [a, b, c, d] = box
    if (!(c - a >= 4 && d - b >= 4)) continue
    const roles = kinds(row)
    if (!roles.length) continue
    rows.push({
      node,
      parent,
      tag,
      box,
      text,
      attrs,
      kinds: roles,
      mask: mask(polygon(box)),
    })
  }
  const drawn = rows.filter(
    (c) => !c.attrs.proxy && toggles.includes(c.kinds[0]),
  )
  return rows.filter(
    (c) =>
      !c.attrs.proxy ||
      !drawn.some(
        (d) => d.node === c.parent || shares(d.mask, c.mask).a >= 0.8,
      ),
  )
}

// Return controls with the roles that have no matching region. One region
// cannot stand in for several separate switches, fields or other inputs.
export function uncovered(snapshot, labels, entries) {
  const lookup = new Map(entries.map((e) => [e.id, e.name]))
  const regions = labels.map((l) => ({
    name: [l.id, lookup.get(l.id), l.gap?.[0]].join(' '),
    mask: mask(l.p),
  }))
  const list = controls(snapshot),
    pairs = []
  const missing = new Map(list.map((c) => [c, new Set(c.kinds)]))
  for (const c of list)
    regions.forEach((r, i) => {
      const s = shares(r.mask, c.mask)
      for (const kind of c.kinds) {
        const name = names[kind]
        if (name && !name.test(r.name)) continue
        const fits =
          s.iou >= 0.5 ||
          // A field's region can include its label and help text.
          (name &&
            !toggles.includes(kind) &&
            s.b >= 0.9 &&
            r.mask.area <= 4 * c.mask.area) ||
          (c.attrs.proxy && s.a >= 0.8)
        if (fits) pairs.push({ c, i, kind, iou: s.iou })
      }
    })
  const used = new Set()
  for (const { c, i, kind } of pairs.sort((a, b) => b.iou - a.iou)) {
    if (!missing.get(c).has(kind)) continue
    if (names[kind]) {
      if (used.has(i + kind)) continue
      used.add(i + kind)
    }
    missing.get(c).delete(kind)
  }
  return list
    .filter((c) => missing.get(c).size)
    .map((c) => ({
      node: c.node,
      tag: c.tag,
      box: c.box,
      text: c.text,
      attrs: c.attrs,
      missing: [...missing.get(c)],
    }))
}

// Apply an answer that accounts for every listed control. `place` converts
// and validates new regions the same way as the detection pass.
export function resolve(answer, missing, labels, place) {
  if (!answer || typeof answer !== 'object' || Array.isArray(answer))
    throw Error('Expected an object of control decisions')
  const nodes = new Map(missing.map((c) => [c.node, c])),
    result = labels.slice(),
    decisions = []
  // Placed polygons are stable for this pass. Share masks across position
  // checks and duplicate comparisons without changing the labels.
  const masks = new Map()
  function regionMask({ p }) {
    if (!masks.has(p)) masks.set(p, mask(p))
    return masks.get(p)
  }
  for (const node of Object.keys(answer))
    if (!nodes.has(node)) throw Error('Unknown control ' + node)
  for (const c of missing) {
    const a = answer[c.node],
      target = mask(polygon(c.box))
    const touches = (l) => overlap(regionMask(l), target) > 0
    const decision = { node: c.node, missing: c.missing }
    if (Array.isArray(a?.add) && a.add.length) {
      const regions = place(a.add)
      if (!regions.every(touches))
        throw Error('Invalid position for control ' + c.node)
      for (const l of regions) {
        const candidate = regionMask(l)
        const same = result.some(
          (o) =>
            o.id === l.id &&
            o.gap?.[0] === l.gap?.[0] &&
            overlap(regionMask(o), candidate) >= 0.9,
        )
        if (!same) result.push(l)
      }
      decision.added = regions.map((l) => l.gap?.[0] || l.id)
    } else if (typeof a?.covered === 'string') {
      const l = labels[/^R\d+$/.test(a.covered) ? a.covered.slice(1) : -1]
      if (!l || !touches(l))
        throw Error('Invalid region ' + a.covered + ' for control ' + c.node)
      decision.covered = a.covered
    } else if (typeof a?.omit === 'string' && a.omit.trim())
      decision.omit = a.omit.trim().slice(0, 200)
    else throw Error('Unresolved control ' + c.node)
    decisions.push(decision)
  }
  return { labels: result, decisions }
}

// Name the pass to run next, using what earlier passes already saved.
export function ratingPhase(screen, rater) {
  if (!one('select 1 from ratings where screen=? and rater=?', screen, rater))
    return 'detection'
  return one('select 1 from screen_dom where screen=?', screen) &&
    !one('select 1 from coverage where screen=? and rater=?', screen, rater)
    ? 'coverage'
    : 'dimensions'
}
