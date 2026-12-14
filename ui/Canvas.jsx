import { useLayoutEffect, useEffect, useRef, useState } from 'react'
import { Snapshot, Tool, bounds, shot, isInput } from './shared'

const modes = {
  Select: 'MousePointer2',
  Box: 'Square',
  Polygon: 'Pentagon',
  Lasso: 'Lasso',
}
const directions = {
  Select: 'Drag a selected region or one of its corners.',
  Box: 'Drag to draw a rectangle.',
  Polygon: 'Place points, then select the first point to close the polygon.',
  Lasso: 'Trace a shape and release to close it.',
}
const distance = ([x, y], [u, v]) => Math.hypot(x - u, y - v)
const clamp = (n, min, max) => Math.min(max, Math.max(min, n))

function RegionCaption({ points, ratio, index, caption }) {
  const [x, y, , h] = bounds(points)
  const width = Math.min(240, 1280 * ratio)
  const top = (y + h) * ratio + 7
  const left = Math.min(x * ratio, 1280 * ratio - width)
  return (
    <foreignObject
      pointerEvents="none"
      transform={`scale(${1 / ratio})`}
      x={left}
      y={top + 28 <= 800 * ratio ? top : Math.max(0, y * ratio - 35)}
      width={width}
      height="28"
    >
      <div className="regionCaption">
        <span className="mono">{String(index + 1).padStart(2, '0')}</span>
        {caption}
      </div>
    </foreignObject>
  )
}

export default function Canvas({
  screen,
  labels,
  active,
  preview,
  caption,
  choose,
  unit,
  commit,
  undo,
  canUndo,
  blocked,
}) {
  const [mode, setMode] = useState('Select'),
    [points, draw] = useState([]),
    [moving, move] = useState(null)
  const [zoom, scale] = useState(1),
    [fit, setFit] = useState(1),
    [visible, show] = useState(true)
  const stage = useRef(),
    gesture = useRef(null)
  const original = labels[active]
  const focused = active >= 0 ? active : preview
  const shapes = unit
    ? unit.indices.map((n, j) =>
        n == null ? null : screen.ratings[j]?.labels[n],
      )
    : labels
  useLayoutEffect(() => {
    const el = stage.current
    const measure = () =>
      setFit(
        Math.max(0.1, Math.min(el.clientWidth / 1280, el.clientHeight / 800)),
      )
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(el)
    return () => observer.disconnect()
  }, [])
  useEffect(() => {
    if (active >= 0 || unit) {
      setMode('Select')
      draw([])
      show(true)
    }
  }, [active, unit?.number])
  function cancel() {
    gesture.current = null
    move(null)
    draw([])
  }
  function finish(p) {
    const [, , w, h] = p.length ? bounds(p) : []
    if (p.length >= 3 && w >= 1 && h >= 1) {
      commit(
        [...labels, { id: '?', p: p.slice(0, 2500), attrs: {} }],
        labels.length,
      )
      setMode('Select')
      show(true)
    }
    cancel()
  }
  useEffect(() => {
    function key(e) {
      if (blocked || isInput(e)) return
      if (e.key === 'Escape') {
        cancel()
        setMode('Select')
        choose(-1)
      }
      if (e.key === 'Enter' && mode === 'Polygon') {
        e.preventDefault()
        finish(points)
      }
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  })
  function position(e) {
    const { x, y } = new DOMPoint(e.clientX, e.clientY).matrixTransform(
      e.currentTarget.getScreenCTM().inverse(),
    )
    return [clamp(Math.round(x), 0, 1280), clamp(Math.round(y), 0, 800)]
  }
  function down(e) {
    if (gesture.current || !e.isPrimary || e.button !== 0 || blocked || unit)
      return
    const p = position(e)
    e.currentTarget.setPointerCapture(e.pointerId)
    const { handle, index } = e.target.dataset
    if (mode === 'Select') {
      if (handle != null) gesture.current = { p, handle: +handle }
      else if (index != null && +index === active) gesture.current = { p }
      else gesture.current = { select: index == null ? -1 : +index }
    } else if (mode === 'Polygon') {
      if (points.length >= 3 && distance(p, points[0]) < 12) finish(points)
      else if (points.length < 2500) draw([...points, p])
    } else {
      gesture.current = { p }
      draw([p])
    }
    if (gesture.current) gesture.current.pointerId = e.pointerId
  }
  function drag(e) {
    if (
      gesture.current?.pointerId !== e.pointerId ||
      gesture.current.select != null
    )
      return
    const p = position(e),
      { p: start, handle } = gesture.current
    if (mode === 'Box') draw([start, [p[0], start[1]], p, [start[0], p[1]]])
    if (
      mode === 'Lasso' &&
      points.length < 2500 &&
      distance(p, points.at(-1)) > 5
    )
      draw([...points, p])
    if (mode !== 'Select' || !original) return
    if (handle != null)
      return move(original.p.map((v, i) => (handle === i ? p : v)))
    const [x, y, w, h] = bounds(original.p)
    const dx = clamp(p[0] - start[0], -x, 1280 - x - w),
      dy = clamp(p[1] - start[1], -y, 800 - y - h)
    move(original.p.map(([a, b]) => [a + dx, b + dy]))
  }
  function up(e) {
    if (gesture.current?.pointerId !== e.pointerId) return
    if (gesture.current.select != null) {
      choose(gesture.current.select)
      return cancel()
    }
    if (mode !== 'Select') return finish(points)
    if (moving)
      commit(
        labels.map((l, i) => (active === i ? { ...l, p: moving } : l)),
        active,
      )
    cancel()
  }
  const ratio = zoom * fit
  return (
    <>
      {!blocked && (
        <div className="drawingTools flex">
          <div className="flex modes" role="group" aria-label="Drawing tools">
            {Object.entries(modes).map(([name, icon]) => (
              <Tool
                key={name}
                name={icon}
                label={name}
                aria-pressed={!unit && mode === name}
                onClick={(e) => {
                  e.currentTarget.blur()
                  cancel()
                  choose(-1)
                  setMode(name)
                  show(true)
                }}
              >
                <span>{name}</span>
              </Tool>
            ))}
          </div>
          <i />
          <Tool
            name="Undo2"
            label="Undo"
            disabled={!canUndo}
            onClick={() => {
              cancel()
              undo()
            }}
          />
          <Tool
            className="visibility"
            name={visible ? 'Eye' : 'EyeOff'}
            label="Toggle regions"
            aria-pressed={visible}
            onClick={() => show(!visible)}
          >
            <span>
              {!visible
                ? 'Hidden'
                : unit
                  ? 'Rater votes'
                  : active >= 0
                    ? 'Selected only'
                    : 'All regions'}
            </span>
          </Tool>
          <i />
          <Tool
            name="Minus"
            label="Zoom out"
            disabled={zoom <= 1}
            onClick={() => scale(zoom - 0.25)}
          />
          <span className="mono">{Math.round(ratio * 100)}%</span>
          <Tool
            name="Plus"
            label="Zoom in"
            disabled={zoom >= 4}
            onClick={() => scale(zoom + 0.25)}
          />
          <Tool name="Scan" label="Fit to view" onClick={() => scale(1)} />
        </div>
      )}
      <div className="drawingMat">
        <div className="stage" ref={stage}>
          <svg
            viewBox="0 0 1280 800"
            role="img"
            aria-label="Annotation canvas"
            width={1280 * ratio}
            height={800 * ratio}
            style={{
              cursor: mode === 'Select' ? 'default' : 'crosshair',
              touchAction:
                blocked || unit || mode === 'Select' ? 'auto' : 'none',
            }}
            onPointerDown={down}
            onPointerMove={drag}
            onPointerUp={up}
            onPointerCancel={(e) => {
              if (gesture.current?.pointerId === e.pointerId) cancel()
            }}
          >
            <Snapshot svg src={shot(screen)} />
            {visible &&
              !blocked &&
              shapes.map((l, i) => {
                if (!l || (!unit && focused >= 0 && focused !== i)) return null
                const p = i === active && moving ? moving : l.p
                const color = unit
                  ? ['#2456cf', '#b05806', '#008652'][i]
                  : '#2456cf'
                return (
                  <g key={i} stroke={color} strokeWidth={2 / ratio}>
                    <polygon
                      data-index={i}
                      points={p.join(' ')}
                      fill={color + '0a'}
                      style={{
                        touchAction: !unit && i === active ? 'none' : 'auto',
                        cursor: unit
                          ? 'default'
                          : i === active
                            ? 'move'
                            : 'pointer',
                      }}
                    />
                    {!unit && i === focused && (
                      <RegionCaption
                        points={p}
                        ratio={ratio}
                        index={i}
                        caption={caption}
                      />
                    )}
                    {i === active &&
                      !unit &&
                      p.map(([x, y], j) => (
                        <rect
                          key={j}
                          data-handle={j}
                          x={x - 4 / ratio}
                          y={y - 4 / ratio}
                          width={8 / ratio}
                          height={8 / ratio}
                          fill="white"
                          style={{ cursor: 'crosshair', touchAction: 'none' }}
                        />
                      ))}
                  </g>
                )
              })}
            <polyline
              points={points.join(' ')}
              stroke="#2456cf"
              strokeWidth={2 / ratio}
              fill="#2456cf22"
            />
          </svg>
        </div>
        {mode !== 'Select' && (
          <span className="drawingHint">{directions[mode]}</span>
        )}
      </div>
    </>
  )
}
