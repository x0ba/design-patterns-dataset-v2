import { createHash } from 'node:crypto'
import { mask, overlap } from './agreement.mjs'

const rank = { archetype: 0, pattern: 1, component: 2, unknown: 3 }
const containers = new Set([
  'accordion',
  'card',
  'carousel',
  'filter-controls',
  'property-inspector',
  'split-pane',
  'banner',
  'bottom-sheet',
  'drawer',
  'menu',
  'modal-dialog',
  'popover',
  'tabs',
  'tree-view',
  'stat-tile',
])
const digest = (value) =>
  createHash('sha256').update(JSON.stringify(value)).digest('hex').slice(0, 24)

function bounds(p) {
  const xs = p.map(([x]) => x),
    ys = p.map(([, y]) => y)
  const x = Math.min(...xs),
    y = Math.min(...ys),
    r = Math.max(...xs),
    b = Math.max(...ys)
  return { x, y, r, b, w: r - x, h: b - y }
}

// A sampled parent must precede its child. Broken chains and duplicate
// wrappers with indistinguishable boxes cannot settle a parent decision.
function anchors(snapshot) {
  const rows = new Map()
  for (const [id, parent, tag, box] of snapshot) {
    if (!Array.isArray(box) || (parent !== null && !rows.has(parent))) continue
    rows.set(id, {
      id,
      tag,
      box,
      ancestors: new Set(
        parent === null ? [] : [parent, ...rows.get(parent).ancestors],
      ),
    })
  }
  return [...rows.values()]
}
function match(a, rows) {
  let best,
    score = 0,
    second = 0
  for (const row of rows) {
    const [x, y, r, b] = row.box
    const hit =
      Math.max(0, Math.min(r, a.r) - Math.max(x, a.x)) *
      Math.max(0, Math.min(b, a.b) - Math.max(y, a.y))
    const iou = hit / (a.w * a.h + (r - x) * (b - y) - hit)
    if (iou > score) {
      second = score
      score = iou
      best = row
    } else second = Math.max(second, iou)
  }
  if (score >= 0.86 && score - second > 0.04 && a.area >= 0.9 * a.w * a.h)
    return best
}

function candidate(outer, inner, iou) {
  if (outer.rank > inner.rank || outer.entry === inner.entry) return
  const shared = iou >= 0.92
  if (shared && (outer.rank === inner.rank || inner.level === 'unknown')) return
  if (!shared && inner.area >= 0.9 * outer.area) return
  const coverage = (iou * (outer.area + inner.area)) / (1 + iou) / inner.area
  if (coverage < 0.95) return
  const dom = outer.dom && inner.dom && outer.dom !== inner.dom
  if (dom && !inner.dom.ancestors.has(outer.dom.id)) return
  if (outer.level === 'component' && !containers.has(outer.entry) && !dom)
    return
  if (outer.level === 'archetype' && inner.level === 'archetype') return
  const related =
    outer.relations?.uses?.includes(inner.entry) ||
    inner.relations?.specializes?.includes(outer.entry)
  const reason = shared
    ? 'Near-identical polygons'
    : Math.round(coverage * 100) + '% of child covered'
  const support = dom
    ? 'sampled DOM ancestor'
    : outer.level === 'component'
      ? 'container component'
      : outer.level + ' region'
  return {
    outer,
    type: shared ? 'shares bounds with' : 'contains',
    evidence:
      reason +
      ', ' +
      support +
      (related ? ', catalog match' : '') +
      (inner.flat ? ', matched ' + inner.flat.tag : ''),
    score:
      Math.log(inner.area / outer.area) +
      (dom ? 0.45 : 0) +
      outer.rank * 0.2 +
      coverage +
      (related ? 0.1 : 0),
  }
}
function edge(a, b, type, evidence) {
  return { from: a.id, to: b.id, type, evidence }
}

function structural(e, nodes) {
  return (
    e.type === 'contains' ||
    (e.type === 'shares bounds with' &&
      nodes.get(e.from).level !== nodes.get(e.to).level)
  )
}

// Unordered typed trees preserve multiplicity, depth and structural edge
// kinds. Peer links don't change identity when a layout reflows.
function trees(graph) {
  const nodes = new Map(graph.nodes.map((n) => [n.id, n]))
  const children = Map.groupBy(
    graph.edges.filter((e) => structural(e, nodes)),
    (e) => e.from,
  )
  const keys = new Map()
  function key(id) {
    if (keys.has(id)) return keys.get(id)
    const n = nodes.get(id)
    const parts = (children.get(id) || []).map((e) => e.type + key(e.to)).sort()
    const value = digest([
      n.level,
      n.entry,
      n.entry === '?' ? n.name.trim().toLowerCase() : null,
      parts,
    ])
    keys.set(id, value)
    return value
  }
  return { children, key, nodes }
}

function peers(group, edges, key) {
  // At most one outgoing neighbour per axis, plus the strongest overlap.
  for (const a of group) {
    const nearest = [null, null]
    let contact
    for (const b of group) {
      if (a === b) continue
      const dx = b.x - a.r,
        dy = b.y - a.b
      if (dx < 0 && dy < 0 && a.x < b.r && a.y < b.b) {
        if (a.index > b.index) continue
        const iou = overlap(a.shape, b.shape)
        const fraction =
          (iou * (a.area + b.area)) / (1 + iou) / Math.min(a.area, b.area)
        if (fraction >= 0.1 && fraction > (contact?.fraction || 0))
          contact = { b, iou, fraction }
        continue
      }
      for (const axis of [0, 1]) {
        const gap = axis ? dy : dx
        if (gap < 0 || gap > 120) continue
        const start = axis ? a.x - b.x : a.y - b.y,
          end = axis ? a.r - b.r : a.b - b.b
        const offset = Math.min(
          Math.abs(start),
          Math.abs(end),
          Math.abs((start + end) / 2),
        )
        const span = axis
          ? Math.min(a.r, b.r) - Math.max(a.x, b.x)
          : Math.min(a.b, b.b) - Math.max(a.y, b.y)
        if (span < 0.5 * (axis ? Math.min(a.w, b.w) : Math.min(a.h, b.h)))
          continue
        const distance = gap + offset
        if (distance < (nearest[axis]?.distance ?? Infinity))
          nearest[axis] = { b, gap, offset, distance }
      }
    }
    if (contact) {
      const { b, iou, fraction } = contact
      if (iou >= 0.92 && a.level === b.level)
        edges.push(edge(a, b, 'shares bounds with', 'Near-identical polygons'))
      else
        edges.push(
          edge(
            a,
            b,
            'overlaps',
            Math.round(fraction * 100) + '% of smaller polygon intersects',
          ),
        )
    }
    nearest.forEach((pair, axis) => {
      if (!pair) return
      const { b, gap, offset } = pair
      const aligned = offset <= 6
      if (gap <= 48)
        edges.push(edge(a, b, 'adjacent to', Math.round(gap) + ' px gap'))
      if (!aligned) return
      const direction = axis ? 'column' : 'row'
      edges.push(
        edge(a, b, 'aligned with', 'Common edge or centre in ' + direction),
      )
      const similar = (x, y) => Math.min(x, y) >= 0.72 * Math.max(x, y)
      if (
        a.entry !== '?' &&
        key(a.id) === key(b.id) &&
        similar(a.w, b.w) &&
        similar(a.h, b.h)
      )
        edges.push(
          edge(
            a,
            b,
            'repeats',
            'Matching type, children and size in ' + direction,
          ),
        )
      else if (axis)
        edges.push(edge(a, b, 'precedes', 'Above next region in column'))
    })
  }
}

export function inferGraph(screen, labels, catalog, snapshot = [], flat = []) {
  const dom = anchors(snapshot),
    boxes = flat.map(([tag, , ...box]) => ({ tag, box }))
  const nodes = labels.map(({ id, p, gap }, index) => {
    const entry = catalog.get(id)
    return {
      id: 'n' + index,
      index,
      entry: id,
      name: entry?.name || gap?.[0] || 'Unknown',
      level: entry?.level || 'unknown',
      p,
    }
  })
  const regions = nodes.map((n) => {
    const shape = mask(n.p)
    const a = {
      ...n,
      ...bounds(n.p),
      shape,
      area: shape.area,
      rank: rank[n.level],
      relations: catalog.get(n.entry)?.relations,
      options: [],
    }
    return { ...a, dom: match(a, dom), flat: match(a, boxes) }
  })
  const edges = [],
    graph = { screen, nodes, edges }
  // Structural edges increase rank or strictly decrease area at equal
  // rank. Never break a close parent tie by input order.
  for (const a of regions) {
    for (const b of regions.slice(a.index + 1)) {
      if (a.r <= b.x || b.r <= a.x || a.b <= b.y || b.b <= a.y) continue
      const iou = overlap(a.shape, b.shape)
      if (!iou) continue
      const ab = candidate(a, b, iou),
        ba = candidate(b, a, iou)
      if (ab) b.options.push(ab)
      if (ba) a.options.push(ba)
    }
  }
  for (const a of regions) {
    const [best, next] = a.options.sort((x, y) => y.score - x.score)
    if (!best || (next && best.score - next.score < 0.08)) continue
    a.parent = best.outer.id
    edges.push(edge(best.outer, a, best.type, best.evidence))
  }
  const { key } = trees(graph)
  for (const group of Map.groupBy(regions, (a) => a.parent).values())
    peers(group, edges, key)
  return graph
}

function subtree(graph, children, root) {
  const ids = new Set([root])
  for (const id of ids) for (const e of children.get(id) || []) ids.add(e.to)
  return {
    screen: graph.screen,
    nodes: graph.nodes.filter((n) => ids.has(n.id)),
    edges: graph.edges.filter((e) => ids.has(e.from) && ids.has(e.to)),
  }
}

function describe(node, children, nodes, key, depth = 0) {
  const name = nodes.get(node).name
  const links = children.get(node)
  if (!links || depth >= 3) return name
  const groups = [...Map.groupBy(links, (e) => e.type + key(e.to)).values()]
  const parts = groups.slice(0, 3).map((group) => {
    const count = group.length > 1 ? group.length + ' × ' : ''
    const shared =
      group[0].type === 'shares bounds with' ? ' (shared bounds)' : ''
    return (
      count + describe(group[0].to, children, nodes, key, depth + 1) + shared
    )
  })
  if (groups.length > 3) parts.push('+' + (groups.length - 3))
  const list = parts.join(', ')
  return depth ? name + ' (' + list + ')' : name + ' → ' + list
}

export function patternIndex() {
  const groups = new Map()
  function add(graph) {
    const { children, key, nodes } = trees(graph)
    for (const node of children.keys()) {
      const root = nodes.get(node)
      if (root.entry === '?') continue
      const id = key(node)
      if (!groups.has(id)) {
        const description = describe(node, children, nodes, key)
        const name =
          description.length > 110
            ? description.slice(0, 109) + '…'
            : description
        groups.set(id, {
          id,
          name,
          count: 0,
          screens: new Set(),
          examples: [],
          graph: subtree(graph, children, node),
        })
      }
      const group = groups.get(id)
      group.count++
      group.screens.add(graph.screen)
      if (group.examples.length < 12)
        group.examples.push({ screen: graph.screen, node })
    }
  }
  function result() {
    return [...groups.values()]
      .filter((g) => g.count > 1)
      .map((g) => ({ ...g, screens: g.screens.size }))
      .sort((a, b) => b.count - a.count)
  }
  return { add, result }
}

export function patterns(graphs) {
  const index = patternIndex()
  for (const graph of graphs) index.add(graph)
  return index.result()
}
