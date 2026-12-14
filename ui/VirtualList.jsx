import { useLayoutEffect, useRef, useState } from 'react'

import { count as formatCount } from './shared'

// Rows have a uniform height within each layout. Measure the actual CSS tracks
// so responsive sizes, fractional heights and sticky headings stay in sync.
export default function VirtualList({
  items,
  index,
  resetKey,
  header,
  empty,
  unit,
  grid = false,
  bodyClass,
  children,
  ...props
}) {
  const viewport = useRef(null)
  const body = useRef(null)
  const [layout, setLayout] = useState(null)
  const [first, setFirst] = useState(0)
  const count = items.length
  const id = items[index]?.id
  const previous = useRef(null)

  useLayoutEffect(() => {
    const el = viewport.current
    const rows = body.current
    function measure() {
      const height = rows.firstElementChild?.getBoundingClientRect().height
      if (!height || !el.clientHeight) return // Empty or hidden behind mobile detail.
      const tracks = grid && getComputedStyle(rows)
      const columns = grid ? tracks.gridTemplateColumns.split(' ').length : 1
      const gap = grid ? parseFloat(tracks.rowGap) : 0
      const step = height + gap
      const space =
        el.clientHeight - (rows.previousElementSibling?.offsetHeight || 0)
      setLayout((old) =>
        old?.columns === columns && old.step === step && old.space === space
          ? old
          : { columns, step, space },
      )
    }
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(el)
    observer.observe(rows)
    return () => observer.disconnect()
  }, [grid, count])

  // Only explicit navigation should reveal a selection. A live update can
  // move the same job to a new index while the user is reading elsewhere.
  useLayoutEffect(() => {
    const el = viewport.current
    const prev = previous.current
    previous.current = { layout, id, index, resetKey }
    if (!layout || !count) return
    const { columns, step, space } = layout
    if (
      !prev?.layout ||
      prev.id == null ||
      prev.resetKey !== resetKey ||
      (prev.index !== index && prev.id !== id)
    ) {
      const top = Math.floor(index / columns) * step
      if (top < el.scrollTop) el.scrollTop = top
      else if (top + step > el.scrollTop + space)
        el.scrollTop = Math.ceil(top + step - space)
    } else if (prev.layout.columns !== columns || prev.layout.step !== step) {
      // Keep the first visible item in view when responsive tracks change.
      el.scrollTop = Math.floor((first * prev.layout.columns) / columns) * step
    }
    setFirst(Math.floor(el.scrollTop / step))
  }, [index, id, resetKey, layout])

  const { columns = 1, step = 50, space = 600 } = layout || {}
  const total = Math.ceil(count / columns)
  const visible = Math.ceil(space / step)
  const row = Math.max(0, Math.min(first, total - visible))
  const buffer = grid ? 2 : 5
  const start = Math.max(0, row - buffer)
  const end = Math.min(total, row + visible + buffer + 1)
  const offset = start * columns
  return (
    <div
      {...props}
      ref={viewport}
      role="region"
      aria-label={formatCount(count, unit)}
      onScroll={(e) => setFirst(Math.floor(e.currentTarget.scrollTop / step))}
    >
      {header}
      <div
        ref={body}
        className={bodyClass}
        style={{
          paddingTop: start * step,
          paddingBottom: (total - end) * step,
        }}
      >
        {items
          .slice(offset, end * columns)
          .map((item, i) => children(item, offset + i))}
      </div>
      {!count && <div className="blank">{empty}</div>}
    </div>
  )
}
