import { useState, useEffect, useLayoutEffect, useRef } from 'react'
import { stateResponse } from './state.mjs'

async function request(path, data, signal, previous) {
  const res = await fetch('/' + path, {
    signal,
    headers: {
      ...(previous?.etag && { 'If-None-Match': previous.etag }),
      ...(previous?.base && { 'Atlas-State-Base': previous.base }),
    },
    ...(data
      ? {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(data),
        }
      : {}),
  })
  if (res.status === 304 && previous) return previous
  if (res.status === 401) {
    resetData()
    location.reload()
  }
  const value = await res.json()
  if (!res.ok) throw Error(value.error || res.statusText)
  if (path === 'state') return stateResponse(value, res.headers, previous)
  if (
    data &&
    !['ai/status', 'cf/event', 'cf/examples', 'cf/preview'].includes(path)
  )
    resetData()
  return { etag: res.headers.get('ETag'), data: value }
}
export async function api(path, data, signal) {
  return (await request(path, data, signal)).data
}
export function readState(previous) {
  return request('state', null, undefined, previous)
}

// Shared by URL within this page. Keep inspector reads separate from full
// editor preloads. Never cache live Design job polling.
const reads = new Map()
export const labelsPath = 'labels?evidence=1&compact=1'
const revalidate = new Set([labelsPath, 'proposals'])
let generation = 0
let lastReset = 0
export function resetData() {
  lastReset = ++generation
  reads.clear()
}
// A passive poll may only have changed job counts. Retain one tagged body
// per opted-in URL for validation, never a visible result or pending request.
export function clearData() {
  generation++
  for (const [url, entry] of reads) {
    const previous = entry.result || entry.previous
    if (revalidate.has(url) && previous?.etag) reads.set(url, { previous })
    else reads.delete(url)
  }
}
function read(url, force, fallback) {
  const hit = reads.get(url)
  if (hit?.pending) return hit.pending
  if (!force && hit?.result && Date.now() - hit.time < 5000)
    return Promise.resolve(hit.result)
  const previous = hit?.result || fallback || hit?.previous
  const entry = revalidate.has(url) ? { previous } : { result: previous }
  reads.delete(url)
  reads.set(url, entry)
  if (reads.size > 24) reads.delete(reads.keys().next().value)
  entry.pending = request(url, null, undefined, previous)
    .then((result) => {
      entry.time = Date.now()
      entry.pending = null
      entry.previous = undefined
      return (entry.result = result === previous ? result : { ...result, url })
    })
    .catch((e) => {
      if (reads.get(url) === entry) reads.delete(url)
      throw e
    })
  return entry.pending
}
// A slow download can span a poll without changing the mounted view's
// revision. Revalidate that response before display. Never carry it over a reset.
async function readValidated(url, force, signal) {
  let previous
  while (!signal.aborted) {
    const start = generation
    const result = await read(url, force, previous)
    if (start === generation) return result
    previous = start < lastReset ? undefined : result
  }
}
export function canPreload() {
  const connection = navigator.connection
  return (
    !connection?.saveData &&
    (!connection?.effectiveType || connection.effectiveType === '4g')
  )
}
export function preload(url, requested = false) {
  if (url && (requested || canPreload())) return read(url).catch(() => {}) // Navigation retries failures.
}
export function useData(url, revision) {
  const [result, set] = useState()
  const last = useRef()
  useEffect(() => {
    if (!url) return
    const controller = new AbortController()
    const live = /^cf\/(history|matrices|run)\?/.test(url)
    const force = last.current === url
    const request = live
      ? api(url, null, controller.signal).then((data) => ({ url, data }))
      : revalidate.has(url)
        ? readValidated(url, force, controller.signal)
        : read(url, force)
    last.current = url
    request
      .then((next) => {
        if (!controller.signal.aborted)
          set(
            revalidate.has(url)
              ? { ...next, revision, reset: lastReset }
              : next,
          )
      })
      .catch((e) => {
        if (controller.signal.aborted) return
        const reset = lastReset
        // A failed passive refresh must not discard a mounted review draft.
        set((current) =>
          url === 'proposals' && current?.url === url && current.reset === reset
            ? { ...current, error: e.message }
            : { url, revision, error: e.message },
        )
      })
    return () => controller.abort()
  }, [url, revision])
  // Keep an open proposal review mounted while refreshing its groups.
  // Only Codebook hides its current result on a revision change.
  if (result && result.url === url)
    return url === labelsPath && result.revision !== revision ? {} : result
  return reads.get(url)?.result || {}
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
export function Mark({ loading = false }) {
  const Tag = loading ? 'span' : 'a'
  return (
    <Tag className="mark" href={loading ? undefined : '#screens'}>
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
    </Tag>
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
export const shot = (s, width) =>
  '/screens/' + s.image + '.jpg' + (width ? '?w=' + width : '')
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
    <img
      src={src}
      loading={loading}
      decoding="async"
      alt=""
      onError={onError}
    />
  )
}
export function sourceInfo(s, catalog) {
  const item = catalog.find((x) => x.id === s.sourceId)
  // A running server can predate an import's source registry. Preserve the
  // recorded origin and use the product from the imported screen title.
  if (
    !item &&
    s.sourceId &&
    ['application', 'documentation'].includes(s.topic)
  ) {
    const parts = s.title?.split(' · ') || []
    return {
      ...s,
      source: parts.length > 1 ? parts[0] : s.sourceId,
      view: parts.at(-1) || s.route || 'Overview',
      kind: s.topic,
    }
  }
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
