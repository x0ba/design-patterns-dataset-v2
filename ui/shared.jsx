import { useState, useEffect, useLayoutEffect, useRef } from 'react'

export async function api(path, data, signal) {
  const res = await fetch('/' + path, {
    signal,
    ...(data
      ? {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(data),
        }
      : {}),
  })
  if (res.status === 401) location.reload()
  const value = await res.json()
  if (!res.ok) throw Error(value.error || res.statusText)
  return value
}

export function useData(url, revision) {
  const [result, set] = useState({})
  useEffect(() => {
    if (!url) return
    const controller = new AbortController()
    api(url, null, controller.signal)
      .then((data) => set({ url, data }))
      .catch((e) => {
        if (!controller.signal.aborted) set({ url, error: e.message })
      })
    return () => controller.abort()
  }, [url, revision])
  return result.url === url ? result : {}
}
export function Icon({ name, size = 17 }) {
  return (
    <svg
      aria-hidden="true"
      className={'icon glyph ' + name}
      style={{ width: size, height: size }}
    >
      <use href={'/icons.svg#' + (name === 'Left' ? 'ChevronRight' : name)} />
    </svg>
  )
}
export function Mark() {
  return (
    <a className="mark" href="#screens">
      <svg
        viewBox="0 0 26 26"
        width="26"
        height="26"
        fill="currentColor"
        aria-hidden="true"
      >
        <path d="M1 23 11 3h5L6 23zm8 0L18 5l7 18h-5l-2.5-7-3.5 7z" />
      </svg>
      Atlas Lab
    </a>
  )
}
export function Tool({ name, label, children, ...props }) {
  return (
    <button type="button" data-tool="" aria-label={label} {...props}>
      <Icon name={name} />
      {children}
    </button>
  )
}
export const shot = (s) => '/screens/' + s.image + '.jpg'
export const count = (n, unit) =>
  n.toLocaleString() +
  ' ' +
  (n === 1 ? unit : unit === 'entry' ? 'entries' : unit + 's')

export function Snapshot({
  src,
  svg = false,
  loading,
  frame = [0, 0, 1280, 800],
}) {
  const [failed, setFailed] = useState(null)
  if (failed === src || !src) {
    return svg ? (
      <text
        x={frame[0] + frame[2] / 2}
        y={frame[1] + frame[3] / 2}
        dominantBaseline="middle"
        textAnchor="middle"
        fill="var(--muted)"
        fontSize={Math.min(frame[2] / 12, frame[3] / 3)}
      >
        Capture unavailable
      </text>
    ) : (
      <span
        className="missingShot"
        role="img"
        aria-label="Capture unavailable"
        title="Capture unavailable"
      >
        <Icon name="X" />
      </span>
    )
  }
  const onError = () => setFailed(src)
  return svg ? (
    <image width="1280" height="800" href={src} onError={onError} />
  ) : (
    <img src={src} loading={loading} alt="" onError={onError} />
  )
}
export function sourceInfo(s, catalog) {
  const item = catalog.find((x) => x.id === s.sourceId)
  const company = item?.company,
    product = item?.product
  const source = item
    ? ['Google', 'Apple', 'Shopify', 'Vercel'].includes(company)
      ? product.startsWith(company)
        ? product
        : company + ' ' + product
      : company
    : s.repo.split('/').at(-1)
  const title = s.title?.trim() || s.route || 'Overview'
  const view =
    s.sourceId === 'github'
      ? title.split(' · ')[0]
      : title.includes(' · ')
        ? title.split(' · ').at(-1)
        : title === source || title.startsWith(source + ' - ')
          ? 'Overview'
          : title
  return { ...s, source, view, kind: item?.kind || 'github', href: item?.url }
}
export const stamp = (ms) =>
  new Date(ms).toLocaleString([], {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  })
export const labelName = (entries, id) =>
  id === '∅'
    ? 'Missed'
    : id === '?'
      ? 'Unknown'
      : entries.find((e) => e.id === id)?.name || id || 'No majority'
export function bounds(p) {
  const xs = p.map((a) => a[0]),
    ys = p.map((a) => a[1]),
    x = Math.min(...xs),
    y = Math.min(...ys)
  return [x, y, Math.max(...xs) - x, Math.max(...ys) - y]
}
export function Capture({ screen, polygon, crop = false, caption }) {
  const [x, y, w, h] = polygon ? bounds(polygon) : [0, 0, 1280, 800]
  const frame = crop ? [x, y, w || 1, h || 1] : [0, 0, 1280, 800]
  const bottom = y + h
  const cy = bottom < 734 ? bottom : Math.max(0, y - 53)
  const characters =
    caption &&
    Array.from(new Intl.Segmenter().segment(caption), (s) => s.segment)
  const text =
    characters?.length > 34 ? characters.slice(0, 33).join('') + '…' : caption
  const tagWidth = (text?.length || 0) * 18 + 32
  const cx = Math.min(1280 - tagWidth, x)
  return (
    <svg
      role="img"
      aria-label={screen.source + ' ' + screen.view}
      className="capture"
      style={crop ? { aspectRatio: (w || 1) + '/' + (h || 1) } : undefined}
      viewBox={frame.join(' ')}
    >
      <Snapshot svg frame={frame} src={shot(screen)} />
      {!crop && polygon && (
        <polygon
          points={polygon.join(' ')}
          stroke="var(--ink)"
          strokeWidth="5"
          fill="#2456cf0b"
        />
      )}
      {caption && (
        <g transform={'translate(' + cx + ' ' + cy + ')'}>
          <rect width={tagWidth} height="53" rx="5" fill="var(--ink)" />
          <text x="14" y="37" fill="white" fontSize="32" fontWeight="500">
            {text}
          </text>
        </g>
      )}
    </svg>
  )
}
export function Pager({ total, start, size, unit, go }) {
  return (
    <div className="pager flex">
      <span aria-live="polite">
        {total ? start + 1 : 0}–{Math.min(total, start + size)} of{' '}
        {count(total, unit)}
      </span>
      <button disabled={!start} onClick={() => go(start - size)}>
        <Icon name="ArrowLeft" />
        Previous
      </button>
      <button disabled={start + size >= total} onClick={() => go(start + size)}>
        Next
        <Icon name="ChevronRight" />
      </button>
    </div>
  )
}
export function FormError({ error }) {
  return (
    <div className="formError" role="alert">
      {error}
    </div>
  )
}
export function Modal({ title, close, children, wide = false }) {
  const ref = useRef(null)
  // Close while the dialog is still attached so the browser restores focus.
  useLayoutEffect(() => {
    const el = ref.current
    el.showModal()
    return () => el.close()
  }, [])
  return (
    <dialog
      ref={ref}
      className={'modal ' + (wide ? 'wide' : '')}
      aria-label={title}
      onCancel={(e) => {
        e.preventDefault()
        close()
      }}
    >
      <div className="flex">
        <h2>{title}</h2>
        <Tool className="flat" name="X" label="Close" onClick={close} />
      </div>
      {children}
    </dialog>
  )
}
export function Search({ value, set, placeholder }) {
  const ref = useRef(null)
  useEffect(() => {
    function focus(e) {
      if (e.key === '/' && !isInput(e)) {
        e.preventDefault()
        ref.current?.focus()
      }
    }
    window.addEventListener('keydown', focus)
    return () => window.removeEventListener('keydown', focus)
  }, [])
  return (
    <label className="find flex">
      <Icon name="Search" />
      <input
        ref={ref}
        aria-label={placeholder}
        type="search"
        enterKeyHint="search"
        autoCapitalize="none"
        autoCorrect="off"
        value={value}
        placeholder={placeholder}
        onChange={(e) => set(e.target.value)}
      />
      <kbd>/</kbd>
    </label>
  )
}
export const isInput = (e) =>
  e.altKey ||
  e.ctrlKey ||
  e.metaKey ||
  document.querySelector('dialog[open]') ||
  e.target.closest('input,select,textarea,[contenteditable]')
