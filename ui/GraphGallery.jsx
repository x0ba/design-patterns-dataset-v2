import { useLayoutEffect, useRef } from 'react'
import { count, Icon, Pager, Search, shot, Snapshot } from './shared'
import { layout } from './graph-layout.mjs'

const pageSize = 24

function Miniature({ graph }) {
  const scene = layout(graph)
  // Use the full tree's branch positions but reserve room for short labels.
  const cols = scene.leaves
  const levels = scene.depth + 1
  const cell = Math.max(76, Math.min(152, 310 / cols))
  const w = cell * cols
  const x = (n) => (n.x / scene.width) * w
  const y = (n) => 22 + n.levelIndex * 64
  return (
    <svg
      className="graphMini"
      viewBox={`0 0 ${Math.max(w, 300)} ${levels * 64 - 20}`}
      aria-hidden="true"
    >
      <g transform={`translate(${Math.max(0, (300 - w) / 2)},0)`}>
        {scene.hierarchy.map(({ from, to }) => (
          <path
            key={to.id}
            d={`M${x(from)} ${y(from)} v32 H${x(to)} V${y(to) - 17}`}
            fill="none"
            stroke="#8296af"
            strokeWidth="1.6"
          />
        ))}
        {scene.neighbors.map(({ from, to }) => (
          <path
            key={from.id + '-' + to.id}
            d={`M${x(from)} ${y(from)} H${x(to)}`}
            stroke="var(--repeat)"
            strokeWidth="2"
            strokeDasharray="3 2"
          />
        ))}
        {[...scene.nodes.values()].map((n) => {
          const max = Math.floor((cell - 24) / 9)
          return (
            <g key={n.id} transform={`translate(${x(n)},${y(n)})`}>
              <rect
                x={5 - cell / 2}
                y="-17"
                width={cell - 10}
                height="34"
                rx="7"
                fill={n.parent ? 'white' : '#e5eeff'}
                stroke={n.parent ? '#b7c7df' : '#7398e7'}
              />
              <text
                textAnchor="middle"
                fontSize={cell < 100 ? 12 : 14}
                y="5"
                fill={n.parent ? '#354861' : '#194aa9'}
              >
                {n.name.length > max ? n.name.slice(0, max - 1) + '…' : n.name}
              </text>
            </g>
          )
        })}
      </g>
    </svg>
  )
}

function nodeSummary(selected) {
  if (!selected.length) return 'Node count'
  if (selected.length === 1) return count(selected[0], 'node')
  const first = selected[0]
  const last = selected.at(-1)
  if (last - first === selected.length - 1) return first + '–' + last + ' nodes'
  if (selected.length <= 3) return selected.join(', ') + ' nodes'
  return selected.length + ' sizes'
}

function NodeFilter({ items, results, selected = [], onChange }) {
  const totals = new Map(items.map((item) => [item.graph.nodes.length, 0]))
  for (const size of selected) totals.set(size, 0)
  for (const item of results) {
    const size = item.graph.nodes.length
    totals.set(size, totals.get(size) + 1)
  }
  const peak = Math.max(1, ...totals.values())
  return (
    <>
      <button
        className="graphNodeFilter"
        popoverTarget="nodeCounts"
        data-filtered={selected.length > 0}
        aria-label={'Filter by node count, ' + (selected.join(', ') || 'any')}
      >
        {nodeSummary(selected)}
        <Icon name="ChevronDown" size={15} />
      </button>
      <div
        id="nodeCounts"
        className="graphSizes"
        popover="auto"
        role="group"
        aria-label="Filter by node count"
      >
        <div className="flex">
          Nodes <span>Patterns</span>
        </div>
        {[...totals]
          .sort(([a], [b]) => a - b)
          .map(([size, total]) => {
            const active = selected.includes(size)
            return (
              <label key={size}>
                <input
                  type="checkbox"
                  aria-label={count(size, 'node')}
                  aria-description={count(total, 'pattern')}
                  checked={active}
                  disabled={!total && !active}
                  onChange={() =>
                    onChange(
                      active
                        ? selected.filter((n) => n !== size)
                        : [...selected, size].sort((a, b) => a - b),
                    )
                  }
                />
                {size}
                <span
                  className="graphSizeBar"
                  style={{ width: (total / peak) * 100 + '%' }}
                />
                <span>{total.toLocaleString()}</span>
              </label>
            )
          })}
        <div className="flex">
          <button
            className="flat"
            disabled={!selected.length}
            onClick={() => onChange([])}
          >
            Clear
          </button>
          <button popoverTarget="nodeCounts" popoverTargetAction="hide">
            Done
          </button>
        </div>
      </div>
    </>
  )
}

export default function GraphGallery({
  patterns,
  items,
  results,
  matches,
  view,
  update,
  href,
  query,
}) {
  const grid = useRef()
  const selected = matches.findIndex((item) => item.id === view.selected)
  const start = Math.max(
    0,
    Math.min(
      view.start ?? Math.floor(selected / pageSize) * pageSize,
      Math.floor((matches.length - 1) / pageSize) * pageSize,
    ),
  )
  useLayoutEffect(() => {
    const el = grid.current
    if (view.top != null) el.scrollTop = view.top
    else
      el.querySelector('[aria-current]')?.scrollIntoView({ block: 'nearest' })
  }, [start, query, view.nodeCounts])
  const filter = (patch) => update({ ...patch, start: 0, top: 0 })
  return (
    <>
      <div className="graphSearch flex">
        <Search
          placeholder={
            patterns
              ? 'Search patterns or regions'
              : 'Search by source, title or ID'
          }
          value={query}
          set={(query) => filter({ query })}
        />
        {patterns && (
          <NodeFilter
            items={items}
            results={results}
            selected={view.nodeCounts}
            onChange={(nodeCounts) => filter({ nodeCounts })}
          />
        )}
        <Pager
          total={matches.length}
          start={start}
          size={pageSize}
          unit={patterns ? 'pattern' : 'screen'}
          go={(start) => update({ start, top: 0 })}
        />
      </div>
      <div className="graphCards" ref={grid}>
        {!matches.length && (
          <div className="blank">
            {query
              ? `No matches for “${query}”`
              : 'No patterns with the selected node counts'}
            <button onClick={() => filter({ query: '', nodeCounts: [] })}>
              {view.nodeCounts?.length ? 'Clear filters' : 'Clear search'}
            </button>
          </div>
        )}
        {matches.slice(start, start + pageSize).map((item, i) => (
          <a
            key={item.id}
            href={href(item)}
            aria-current={item.id === view.selected ? 'true' : undefined}
            onClick={() => update({ start, top: grid.current.scrollTop })}
          >
            <div className="graphThumb">
              {patterns ? (
                <Miniature graph={item.graph} />
              ) : (
                <Snapshot src={shot(item, 480)} loading="lazy" />
              )}
              {item.id === view.selected && (
                <span>
                  <Icon name="Check" size={16} />
                  Selected
                </span>
              )}
            </div>
            <div className="graphCaption">
              <div className="flex">
                <span className="mono">
                  #{patterns ? start + i + 1 : item.id}
                </span>
                {patterns && (
                  <span>{count(item.graph.nodes.length, 'node')}</span>
                )}
                {patterns
                  ? count(item.count, 'occurrence') +
                    ' on ' +
                    count(item.screens, 'screen')
                  : item.labels == null && !item.done
                    ? 'Pending'
                    : count(item.labels ?? 0, 'region')}
              </div>
              <strong>{patterns ? item.name : item.source}</strong>
              {!patterns && <p title={item.title}>{item.view}</p>}
            </div>
          </a>
        ))}
      </div>
    </>
  )
}
