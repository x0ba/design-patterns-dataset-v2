// Reserve one column per leaf. A parent's span is the union of its
// children's columns, so unrelated branches never cross.
export const width = 164,
  height = 76
const column = 212,
  row = 156

export function layout(graph) {
  const nodes = new Map(
    graph.nodes.map((node) => [node.id, { ...node, children: [], links: [] }]),
  )
  const hierarchy = [],
    repeats = []
  for (const edge of graph.edges) {
    const from = nodes.get(edge.from),
      to = nodes.get(edge.to)
    from.links.push({ edge, other: to, outgoing: true })
    to.links.push({ edge, other: from, outgoing: false })
    if (
      edge.type === 'contains' ||
      (edge.type === 'shares bounds with' && from.level !== to.level)
    ) {
      from.children.push(to)
      to.parent = from
      hierarchy.push({ from, to, type: edge.type })
    }
    if (edge.type === 'repeats') {
      from.repeated = to.repeated = true
      repeats.push({ from, to })
    }
  }

  let leaves = 0,
    depth = 0
  function place(node, level) {
    const start = leaves
    node.levelIndex = level
    node.y = level * row + 24
    depth = Math.max(depth, level)
    for (const child of node.children) place(child, level + 1)
    if (!node.children.length) leaves++
    node.x = ((start + leaves) * column) / 2
  }
  const roots = [...nodes.values()].filter((node) => !node.parent)
  for (const root of roots) place(root, 0)

  // Longer peer links would cut through other cards. Keep those in
  // the inspector and mark every participant, even across branches.
  const neighbors = repeats.filter(
    ({ from, to }) => from.y === to.y && Math.abs(from.x - to.x) === column,
  )
  return {
    nodes,
    roots,
    hierarchy,
    neighbors,
    leaves,
    depth,
    width: leaves * column,
    height: depth * row + height + 48,
  }
}
