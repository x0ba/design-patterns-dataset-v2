import { memo, useState, useLayoutEffect, useMemo, useRef } from 'react'
import { Capture, Icon, Tool, count, useData } from './shared'
import { layout, width, height } from './graph-layout.mjs'
import GraphGallery from './GraphGallery'

const sourceName = (s) => '#' + s.id + ' · ' + s.source + ' · ' + s.view
const number = (node) => '#' + (node.index + 1)

export default function Graphs({ screens, id, target }) {
  const patterns = id === 'patterns'
  const gallery = patterns ? '#graphs/patterns' : '#graphs'
  const detail = patterns ? target : id
  const screen = !patterns && detail && screens.find((s) => s.id === +id)
  const [retry, reload] = useState(0)
  // Workspace preserves the screens array when only unrelated state changes.
  const metadata = patterns ? screens : JSON.stringify(screen)
  const revision = useMemo(() => ({ metadata, retry }), [metadata, retry])
  const { data, error } = useData(
    patterns ? 'patterns' : screen && 'graph?id=' + screen.id,
    revision,
  )
  const items = patterns ? data || [] : screens
  const active = patterns
    ? items.find((p) => encodeURIComponent(p.id) === target)
    : screen
  const graph = patterns ? active?.graph : data
  const source = patterns ? screens.find((s) => s.id === graph?.screen) : screen

  // Keep each gallery's independent search and scroll position through hash changes.
  const [views, setViews] = useState({})
  const view = views[gallery] || {}
  function update(patch) {
    setViews((prev) => ({ ...prev, [gallery]: { ...prev[gallery], ...patch } }))
  }
  useLayoutEffect(() => {
    if (active && active.id !== view.selected) update({ selected: active.id })
  }, [active, view.selected])
  const query = view.query || ''
  const results = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return items
    if (!patterns && /^#\d+$/.test(q))
      return items.filter((item) => item.id === Number(q.slice(1)))
    return items.filter((item) =>
      (patterns
        ? [item.name, ...item.graph.nodes.map((n) => n.name)]
        : [
            '#' + item.id,
            item.source,
            item.title,
            item.view,
            item.repo,
            item.route,
          ]
      )
        .join(' ')
        .toLowerCase()
        .includes(q),
    )
  }, [items, query, patterns])
  // Count matching patterns for each size before applying the size filter.
  const matches =
    patterns && view.nodeCounts?.length
      ? results.filter((item) =>
          view.nodeCounts.includes(item.graph.nodes.length),
        )
      : results
  const sequence = matches.includes(active) ? matches : items
  const index = sequence.indexOf(active)
  const href = (item) => gallery + '/' + encodeURIComponent(item.id)
  return (
    <main className={'research graphs' + (!detail ? ' browsing' : '')}>
      <div className="graphHead flex">
        <h1>Graphs</h1>
        <div className="graphModes flex">
          <a href="#graphs" aria-current={!patterns ? 'page' : undefined}>
            Screens
          </a>
          <a
            href="#graphs/patterns"
            aria-current={patterns ? 'page' : undefined}
          >
            Repeated patterns
          </a>
        </div>
        {detail && (
          <div className="graphPicker flex">
            <a className="btn" href={gallery}>
              <Icon name="LayoutGrid" />
              Gallery
            </a>
            {active && (
              <>
                <strong title={patterns ? active.name : sourceName(active)}>
                  {patterns ? active.name : sourceName(active)}
                </strong>
                <Tool
                  name="Left"
                  label="Previous graph"
                  disabled={index <= 0}
                  onClick={() => (location.hash = href(sequence[index - 1]))}
                />
                <Tool
                  name="ChevronRight"
                  label="Next graph"
                  disabled={index >= sequence.length - 1}
                  onClick={() => (location.hash = href(sequence[index + 1]))}
                />
              </>
            )}
          </div>
        )}
      </div>
      {error ? (
        <div className="blank" role="alert">
          Couldn’t load {patterns ? 'patterns' : 'graph'}. {error}
          <button onClick={() => reload(retry + 1)}>Retry</button>
        </div>
      ) : (patterns && !data) || (screen && !data) ? (
        <div className="blank loadSurface" role="status">
          Loading {patterns ? 'patterns' : 'graph'}…
        </div>
      ) : !items.length ? (
        <div className="blank">
          {patterns
            ? 'No repeated patterns found across labeled screens.'
            : 'No screens yet.'}
        </div>
      ) : !detail ? (
        <GraphGallery
          key={gallery}
          {...{ patterns, items, results, matches, view, update, href, query }}
        />
      ) : !active ? (
        <div className="blank">
          {patterns ? 'Pattern' : 'Screen'} unavailable.
          <a className="btn" href={gallery}>
            Browse gallery
          </a>
        </div>
      ) : !graph.nodes.length ? (
        <div className="blank">
          No regions to graph yet.
          <a className="btn" href={'#screen/' + graph.screen}>
            Open editor
          </a>
        </div>
      ) : (
        <Viewer
          key={gallery + '/' + id + '/' + target}
          graph={graph}
          source={source}
          pattern={patterns && active}
          target={!patterns && target}
        />
      )}
    </main>
  )
}

const Connectors = memo(function Connectors({ scene, repeats }) {
  return (
    <svg width={scene.width} height={scene.height} aria-hidden="true">
      <defs>
        <marker
          id="hierarchyArrow"
          markerWidth="8"
          markerHeight="8"
          refX="7"
          refY="4"
          orient="auto"
        >
          <path d="M0 0 L7 4 0 8Z" fill="#667d99" />
        </marker>
        <marker
          id="repeatArrow"
          markerWidth="6"
          markerHeight="6"
          refX="5"
          refY="3"
          orient="auto"
        >
          <path d="M0 0 L5 3 0 6Z" fill="var(--repeat)" />
        </marker>
      </defs>
      {scene.hierarchy.map(({ from, to, type }) => (
        <g key={to.id}>
          <path
            d={`M${from.x} ${from.y + height} v22 H${to.x} V${to.y - 2}`}
            fill="none"
            stroke="#667d99"
            strokeWidth="1.5"
            markerEnd="url(#hierarchyArrow)"
          />
          <text x={to.x} y={to.y - 27} textAnchor="middle">
            {type}
          </text>
        </g>
      ))}
      {repeats &&
        scene.neighbors.map(({ from, to }) => {
          const offset = Math.sign(to.x - from.x) * (width / 2 + 3)
          return (
            <path
              key={from.id + '-' + to.id}
              d={`M${from.x + offset} ${from.y + height / 2} H${to.x - offset}`}
              stroke="var(--repeat)"
              strokeWidth="2"
              strokeDasharray="5 4"
              markerEnd="url(#repeatArrow)"
            />
          )
        })}
    </svg>
  )
})

const GraphNode = memo(function GraphNode({
  node,
  selected,
  repeated,
  choose,
}) {
  return (
    <button
      className="graphNode"
      data-level={node.level}
      style={{ left: node.x - width / 2, top: node.y, width, height }}
      title={node.name}
      aria-pressed={selected}
      onClick={() => choose(node.id)}
    >
      <span className="flex">
        {node.level}
        {repeated && <i aria-label="Repeated">⟳</i>}
        <small>{number(node)}</small>
      </span>
      <strong>{node.name}</strong>
    </button>
  )
})

// Touch uses the browser's inertial scrolling. Mouse and pen can grab
// anywhere, including on a region, without activating it after a drag.
function PanSurface({ viewport, children }) {
  const drag = useRef()
  const suppress = useRef(false)
  function start(e) {
    suppress.current = false
    if (e.pointerType === 'touch' || !e.isPrimary || e.button !== 0) return
    const el = e.currentTarget
    drag.current = {
      id: e.pointerId,
      x: e.clientX,
      y: e.clientY,
      left: el.scrollLeft,
      top: el.scrollTop,
    }
    e.target.setPointerCapture(e.pointerId)
  }
  function move(e) {
    const d = drag.current
    if (d?.id !== e.pointerId) return
    const dx = e.clientX - d.x,
      dy = e.clientY - d.y
    if (!d.moved && Math.hypot(dx, dy) < 5) return
    d.moved = true
    suppress.current = true
    e.currentTarget.dataset.dragging = 'true'
    e.currentTarget.scrollTo(d.left - dx, d.top - dy)
  }
  function end(e) {
    if (drag.current?.id !== e.pointerId) return
    delete e.currentTarget.dataset.dragging
    drag.current = null
  }
  return (
    <div
      className="graphViewport"
      tabIndex={0}
      role="region"
      aria-label="Graph canvas. Drag or scroll to pan."
      ref={viewport}
      onPointerDown={start}
      onPointerMove={move}
      onLostPointerCapture={end}
      onPointerUp={end}
      onClickCapture={(e) => {
        if (e.detail && suppress.current) e.stopPropagation()
      }}
      onPointerCancel={end}
    >
      {children}
    </div>
  )
}

function Viewer({ graph, source, pattern, target }) {
  const scene = useMemo(() => layout(graph), [graph])
  const [selection, choose] = useState(target)
  const node = scene.nodes.get(selection) || scene.roots[0]
  const [repeats, toggle] = useState(true)
  const [zoom, setZoom] = useState(null)
  const viewport = useRef()
  const [size, resize] = useState({ w: 0, h: 0 })
  useLayoutEffect(() => {
    const observer = new ResizeObserver(([{ contentRect: r }]) =>
      resize({ w: r.width, h: r.height }),
    )
    observer.observe(viewport.current)
    return () => observer.disconnect()
  }, [])
  const fit = Math.min(2, size.w / scene.width, size.h / scene.height)
  const scale = zoom === 'fit' ? fit : (zoom ?? Math.min(1, Math.max(0.8, fit)))
  const w = scene.width * scale,
    h = scene.height * scale
  const pad = 120
  function center() {
    const box = viewport.current
    const offset = (center, total, visible) =>
      pad + Math.max(0, Math.min(total - visible, center * scale - visible / 2))
    box.scrollLeft = offset(node.x, w, box.clientWidth)
    box.scrollTop = offset(node.y + height / 2, h, box.clientHeight)
  }
  useLayoutEffect(center, [node, scale, size, zoom])
  return (
    <div className="graphBody">
      <section className="graphPanel" aria-label="Inferred hierarchy">
        <div className="graphTools flex">
          <strong>Inferred hierarchy</strong>
          <span>{count(graph.nodes.length, 'region')}</span>
          {graph.nodes.some((n) => scene.nodes.get(n.id).repeated) && (
            <label className="flex">
              <input
                type="checkbox"
                checked={repeats}
                onChange={(e) => toggle(e.target.checked)}
              />{' '}
              Repeats
            </label>
          )}
          <div className="graphZoom flex">
            <Tool
              label="Zoom out"
              name="Minus"
              disabled={scale <= 0.2}
              onClick={() => setZoom(Math.max(0.2, scale / 1.25))}
            />
            <button
              onClick={() => (zoom === 1 ? center() : setZoom(1))}
              aria-label="Reset zoom"
            >
              {Math.round(scale * 100)}%
            </button>
            <Tool
              label="Zoom in"
              name="Plus"
              disabled={scale >= 2}
              onClick={() => setZoom(Math.min(2, Math.max(0.25, scale * 1.25)))}
            />
            <button
              onClick={() => (zoom === 'fit' ? center() : setZoom('fit'))}
            >
              <Icon name="Scan" />
              Fit
            </button>
          </div>
        </div>
        <PanSurface viewport={viewport}>
          <div
            className="graphSpace"
            style={{
              width: Math.max(w, size.w) + 2 * pad,
              height: Math.max(h, size.h) + 2 * pad,
            }}
          >
            <div className="graphSheet" style={{ width: w, height: h }}>
              <div
                style={{
                  transform: 'scale(' + scale + ')',
                  width: scene.width,
                  height: scene.height,
                }}
              >
                <Connectors scene={scene} repeats={repeats} />
                {[...scene.nodes.values()].map((n) => (
                  <GraphNode
                    key={n.id}
                    node={n}
                    selected={node === n}
                    repeated={repeats && !!n.repeated}
                    choose={choose}
                  />
                ))}
              </div>
            </div>
          </div>
        </PanSurface>
        <div className="graphHint">
          Drag or scroll to pan · Select a region for evidence
        </div>
      </section>
      <Inspector {...{ node, scene, choose, pattern, source }} />
    </div>
  )
}

const Inspector = memo(function Inspector({
  node,
  scene,
  choose,
  pattern,
  source,
}) {
  const panel = useRef()
  useLayoutEffect(() => {
    panel.current.scrollTop = 0
  }, [node.id])
  const options = useMemo(
    () =>
      [...scene.nodes.values()].map((n) => (
        <option key={n.id} value={n.id}>
          {number(n)} · {n.name}
        </option>
      )),
    [scene],
  )
  return (
    <aside className="graphInfo" ref={panel}>
      {pattern && (
        <section>
          <h2>{pattern.name}</h2>
          <p>
            {count(pattern.count, 'occurrence')} on{' '}
            {count(pattern.screens, 'screen')}
          </p>
          <div className="graphExamples flex">
            Examples
            {pattern.examples.map(({ screen, node }) => (
              <a
                key={screen + '-' + node}
                href={'#graphs/' + screen + '/' + encodeURIComponent(node)}
              >
                Screen {screen} · #{Number(node.slice(1)) + 1} ↗
              </a>
            ))}
          </div>
        </section>
      )}
      <section>
        <select
          aria-label="Selected region"
          value={node.id}
          onChange={(e) => choose(e.target.value)}
        >
          {options}
        </select>
        {source && (
          <a
            className="graphSource"
            href={'#screen/' + source.id + '/' + node.index}
          >
            {/* Retry a failed snapshot on region changes without replacing the picker. */}
            <Capture key={node.id} screen={source} polygon={node.p} />
            <span className="flex">
              {sourceName(source)} <Icon name="ArrowUpRight" />
            </span>
          </a>
        )}
        <p>
          {node.level} · {node.entry}
        </p>
        <h2>{node.name}</h2>
      </section>
      <Relationships key={node.id} node={node} choose={choose} />
    </aside>
  )
})

function Relationships({ node, choose }) {
  const [filter, setFilter] = useState('')
  const types = [...new Set(node.links.map((l) => l.edge.type))]
  return (
    <section>
      <h3>Relationships ({node.links.length})</h3>
      {!node.links.length && <p>No inferred relationships for this region.</p>}
      {types.length > 1 && (
        <select
          aria-label="Filter relationships"
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
        >
          <option value="">All relationships</option>
          {types.map((type) => (
            <option key={type}>{type}</option>
          ))}
        </select>
      )}
      {node.links
        .filter((l) => !filter || l.edge.type === filter)
        .map(({ edge, other, outgoing }, i) => (
          <button
            key={i}
            className="graphLink"
            onClick={() => choose(other.id)}
          >
            <span data-repeat={edge.type === 'repeats'}>
              {number(outgoing ? node : other)} {edge.type} →{' '}
              {number(outgoing ? other : node)}
            </span>
            <strong>
              {number(other)} · {other.name}
            </strong>
            {edge.evidence}
          </button>
        ))}
    </section>
  )
}
