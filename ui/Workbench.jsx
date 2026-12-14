import { useEffect, useState } from 'react'
import { Snapshot, api, Icon, isInput, shot } from './shared'
import VirtualList from './VirtualList'

export const kinds = {
  github: 'GitHub repositories',
  application: 'Public apps',
  documentation: 'Official documentation',
}
export const percent = (v) => (v == null ? '—' : (v * 100).toFixed(1) + '%')
export { count } from './shared'
export const matches = (query, ...values) =>
  values.join(' ').toLowerCase().includes(query.trim().toLowerCase())
export function useAction(refresh) {
  const [pending, setPending] = useState(false),
    [error, setError] = useState('')
  async function send(path, body, done) {
    if (pending) return
    setPending(true)
    setError('')
    try {
      const result = await api(path, body)
      refresh?.()
      done?.(result)
    } catch (e) {
      setError(e.message)
    } finally {
      setPending(false)
    }
  }
  return { send, pending, error }
}
export function Notice({ error, children }) {
  return error ? (
    <div className="notice" role="alert">
      {error}
    </div>
  ) : children ? (
    <div className="notice" role="status">
      {children}
    </div>
  ) : null
}
export function Tabs({ items, value, set, children, compact = false }) {
  return (
    <div className={'flex ' + (compact ? 'modes' : 'workTabs')}>
      {items.map((item, i) => (
        <button key={i} aria-pressed={value === i} onClick={() => set(i)}>
          {item}
        </button>
      ))}
      {children}
    </div>
  )
}
export function Select({ label, value, set, items }) {
  return (
    <select
      aria-label={label}
      value={value}
      onChange={(e) => set(e.target.value)}
    >
      {Object.entries(items).map(([id, name]) => (
        <option key={id} value={id}>
          {name}
        </option>
      ))}
    </select>
  )
}
export function Bar({ value, color }) {
  return (
    <i className="measure">
      <b
        style={{
          width: Math.min(100, 100 * (value || 0)) + '%',
          background: color,
        }}
      />
    </i>
  )
}
export function OpenEditor({ href }) {
  return (
    <a className="btn primary" href={href}>
      <Icon name="MousePointer2" />
      Open editor
    </a>
  )
}
export function Highlights({ screen, polygons, dim = false }) {
  return (
    <svg
      viewBox="0 0 1280 800"
      className="capture"
      role="img"
      aria-label={'Highlighted regions on ' + screen.source}
    >
      <Snapshot svg src={shot(screen)} />
      {dim && polygons.length > 0 && (
        <path
          d={'M0 0H1280V800H0Z M' + polygons[0].join(' L') + 'Z'}
          fillRule="evenodd"
          fill="#141b3050"
        />
      )}
      {polygons.map((p, i) => (
        <polygon
          key={i}
          points={p.join(' ')}
          stroke="var(--ink)"
          strokeWidth="4"
          fill="#2456cf0c"
        />
      ))}
    </svg>
  )
}
export function Shortcuts({ items }) {
  return (
    <div className="flex shortcuts">
      {items.map(([keys, action]) => (
        <span key={action}>
          {keys.split(' ').map((k) => (
            <kbd key={k}>{k}</kbd>
          ))}{' '}
          {action}
        </span>
      ))}
    </div>
  )
}
export function useKeys(handlers) {
  useEffect(() => {
    function key(e) {
      if (isInput(e) || e.defaultPrevented || !Object.hasOwn(handlers, e.key))
        return
      if (
        e.key === 'Enter' &&
        e.target.closest('a,button,summary') &&
        !e.target.closest('.dataRow')
      )
        return
      e.preventDefault()
      handlers[e.key]?.()
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  })
}
export function useList(items, id, set) {
  const index = Math.max(
    0,
    items.findIndex((x) => x.id === id),
  )
  const select = (i) => {
    if (items[i]) set(items[i].id)
  }
  const move = (n) => select(index + n)
  return {
    item: items[index],
    index,
    items,
    select,
    move,
    keys: { ArrowDown: () => move(1), ArrowUp: () => move(-1) },
  }
}
// Each row is a single focusable action. The same column tracks are used for headings and data.
export function Records({
  list,
  columns,
  head,
  children,
  unit,
  resetKey,
  open,
  empty = 'No matching records',
  className = '',
}) {
  const { items, index, select } = list
  return (
    <VirtualList
      className={'records ' + className}
      style={{ '--tracks': columns }}
      items={items}
      index={index}
      resetKey={resetKey}
      unit={unit}
      empty={empty}
      header={
        <div className="dataRow columnHead">
          {head.map((h, i) => (
            <span key={i}>{h}</span>
          ))}
        </div>
      }
    >
      {(item, i) => (
        <button
          className="dataRow"
          key={item.id}
          aria-pressed={index === i}
          onClick={() => {
            select(i)
            open?.()
          }}
        >
          {children(item)}
        </button>
      )}
    </VirtualList>
  )
}
export function Workspace({ name, children, detail, inspect, setInspect }) {
  return (
    <main
      className={
        'research work ' + name + (inspect && detail ? ' inspecting' : '')
      }
    >
      <section className="browse">{children}</section>
      <section className="inspect">
        {detail && (
          <button className="flat mobileBack" onClick={() => setInspect(false)}>
            <Icon name="ArrowLeft" />
            Back to list
          </button>
        )}
        {detail || <div className="blank">No selection</div>}
      </section>
    </main>
  )
}
export function Table({ head, rows }) {
  return (
    <div className="dataTable">
      <table>
        <thead>
          <tr>
            {head.map((h, i) => (
              <th key={i}>{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i}>
              {r.map((value, k) => (
                <td key={k}>{value}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
