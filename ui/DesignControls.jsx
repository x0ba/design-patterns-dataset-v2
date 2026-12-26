import { useEffect, useState } from 'react'
import { api, Capture, Icon } from './shared'
import { count, Notice, Select, useAction } from './Workbench'

const same = (a = [], b = []) =>
  JSON.stringify([...a].sort()) === JSON.stringify([...b].sort())
const toggle = (items, key) =>
  items.includes(key) ? items.filter((x) => x !== key) : [...items, key]
export const display = (values) => values?.join(', ') || 'Not recorded'

export function References({ items, ignored, ignore }) {
  if (!items?.length) return null
  return (
    <div className="designRefs">
      <h3>Reference examples</h3>
      {items.map((r, i) => (
        <div key={r.region.instance} className="flex">
          <a
            href={'/screens/' + r.image + '.jpg'}
            target="_blank"
            rel="noreferrer"
          >
            <Capture
              screen={{ image: r.image, source: r.repo, view: r.route }}
              polygon={r.region.p}
              crop
            />
          </a>
          <div>
            <a
              className="link"
              href={'#screen/' + r.screen + '/' + r.region.index}
              target="_blank"
              rel="noreferrer"
            >
              {r.repo}
              <Icon name="ArrowUpRight" />
            </a>
            <p>{r.why}</p>
          </div>
          {ignore && (
            <input
              type="checkbox"
              aria-label={'Use example ' + (i + 1)}
              checked={!ignored.includes(r.region.instance)}
              onChange={() => ignore(toggle(ignored, r.region.instance))}
            />
          )}
        </div>
      ))}
    </div>
  )
}

function offlineRecipe(s, region, changes) {
  const keys = Object.keys(changes)
  if (
    s.repo === 'gergely-nagy/react-pricing-table' &&
    region.id === 'plan-picker'
  )
    return keys.every(
      (k) =>
        ['presentation', 'recommendation'].includes(k) &&
        changes[k].every((v) =>
          [
            'Comparison table',
            'Tier cards side by side',
            'None',
            'Most popular highlight',
          ].includes(v),
        ),
    )
  return (
    !s.setup &&
    ['card', 'text-field'].includes(region.id) &&
    keys.join() === 'style'
  )
}

export default function Controls({
  data,
  region,
  parent,
  generated,
  event,
  state,
  back,
}) {
  const { s } = data,
    counts = parent?.counts ?? data.counts,
    dims = region.entry.dims,
    links = data.links[region.id] || {}
  const [matrix, setMatrix] = useState(false),
    [changes, change] = useState({}),
    [locks, lock] = useState([]),
    [allowed, allow] = useState([]),
    [intent, describe] = useState(''),
    [engine, method] = useState(''),
    [open, expand] = useState(
      dims.find((d) => region.attrs[d.key])?.key || dims[0].key,
    )
  const [refs, examples] = useState([]),
    [ignored, ignore] = useState([]),
    [problem, fail] = useState('')
  const { send, pending, error } = useAction()
  const keys = Object.keys(changes)
  const n = Object.values(changes).reduce((acc, v) => acc * v.length, 1)
  const candidates = [...new Set(keys.flatMap((k) => links[k] || []))].filter(
    (k) => !changes[k] && !locks.includes(k),
  )
  const request = {
    screen: s.id,
    instance: region.instance,
    parent: parent?.id,
    changes,
  }
  useEffect(() => {
    const controller = new AbortController()
    ignore([])
    fail('')
    examples([])
    if (matrix || !keys.length) return
    examples(null)
    const timer = setTimeout(
      () =>
        api('cf/examples', request, controller.signal)
          .then(examples)
          .catch((e) => {
            if (!controller.signal.aborted) {
              fail(e.message)
              examples([])
            }
          }),
      180,
    )
    return () => {
      controller.abort()
      clearTimeout(timer)
    }
  }, [changes, matrix])
  function update(key, values) {
    const next = { ...changes }
    if (!values.length || (!matrix && same(values, region.attrs[key])))
      delete next[key]
    else next[key] = values
    change(next)
    allow(
      allowed.filter(
        (k) => !next[k] && Object.keys(next).some((a) => links[a]?.includes(k)),
      ),
    )
    event('explore', { key, values })
  }
  function generate() {
    const extra = matrix
      ? {
          axes: Object.fromEntries(
            keys.map((k) => [k, changes[k].map((v) => [v])]),
          ),
        }
      : refs?.length
        ? {
            references: refs
              .map((r) => r.region.instance)
              .filter((id) => !ignored.includes(id)),
          }
        : {}
    send(
      'cf/generate',
      {
        ...request,
        locks,
        allow: allowed.filter((k) => candidates.includes(k)),
        intent,
        engine: engine || undefined,
        ...extra,
      },
      ({ ids }) => generated(ids, matrix),
    )
  }
  const offline =
    !intent && engine !== 'ai' && offlineRecipe(s, region, changes)
  const disabled =
    !s.sha || !keys.length || (matrix && n > 24) || pending || refs === null
  return (
    <>
      <div className="designScroll">
        <div className="padded line">
          <div className="flex between">
            <small>
              {parent ? 'Generated' : s.origin} · {region.entry.level}
            </small>
            <button
              onClick={() => {
                setMatrix(!matrix)
                change({})
                lock([])
                allow([])
              }}
            >
              <Icon name="LayoutGrid" />
              {matrix ? 'Single design' : 'Matrix'}
            </button>
          </div>
          <p>{region.entry.def}</p>
        </div>
        {dims.map((d) => {
          const k = d.key,
            active = open === k,
            selected = changes[k] || (matrix ? [] : region.attrs[k]) || [],
            single = d.sel === 'one' && !matrix
          return (
            <section className="designDimension line" key={k}>
              <div className="flex">
                <button
                  className="flat"
                  aria-expanded={active}
                  onClick={() => {
                    expand(active ? null : k)
                    event('explore', { key: k })
                  }}
                >
                  <Icon name={active ? 'ChevronDown' : 'ChevronRight'} />
                  <span>
                    {d.name}
                    <small className={changes[k] ? 'blue' : ''}>
                      {matrix
                        ? count(selected.length, 'choice')
                        : display(selected)}
                    </small>
                  </span>
                </button>
                {changes[k] ? (
                  <button className="textButton" onClick={() => update(k, [])}>
                    Undo
                  </button>
                ) : (
                  !matrix &&
                  region.attrs[k] && (
                    <button
                      aria-pressed={locks.includes(k)}
                      onClick={() => {
                        lock(toggle(locks, k))
                        allow(allowed.filter((a) => a !== k))
                      }}
                    >
                      {locks.includes(k) ? 'Locked' : 'Lock'}
                    </button>
                  )
                )}
              </div>
              {active && (
                <div className="choices">
                  <small>
                    {region.votes?.length && region.attrs[k]
                      ? region.votes.filter((a) => same(a[k], region.attrs[k]))
                          .length +
                        '/3 for ' +
                        display(region.attrs[k])
                      : 'Source · ' + display(region.attrs[k])}
                    {!single && ' · Multiple choices'}
                  </small>
                  {d.values.map((v) => {
                    const total =
                      counts[JSON.stringify([region.version, region.id, k, v])]
                    return (
                      <label className="flex" key={v}>
                        <input
                          type={single ? 'radio' : 'checkbox'}
                          name={k}
                          value={v}
                          checked={selected.includes(v)}
                          disabled={locks.includes(k)}
                          onChange={() =>
                            update(k, single ? [v] : toggle(selected, v))
                          }
                        />
                        {v}
                        <small className="push">
                          {total ? total + ' observed' : 'Catalog only'}
                        </small>
                      </label>
                    )
                  })}
                  {links[k]?.length > 0 && (
                    <p className="muted">
                      May affect{' '}
                      {links[k]
                        .map(
                          (key) => dims.find((d) => d.key === key)?.name || key,
                        )
                        .join(', ')}
                      .
                    </p>
                  )}
                </div>
              )}
            </section>
          )
        })}
        <div className="stack padded">
          {candidates.map((k) => (
            <label className="flex" key={k}>
              <input
                type="checkbox"
                checked={allowed.includes(k)}
                onChange={() => allow(toggle(allowed, k))}
              />
              Allow changes to {dims.find((d) => d.key === k)?.name || k}
            </label>
          ))}
          <textarea
            aria-label="Additional intent"
            rows={2}
            maxLength={1500}
            placeholder="Additional intent (optional)"
            value={intent}
            onChange={(e) => describe(e.target.value)}
          />
          <Select
            label="Generation method"
            value={engine}
            set={method}
            items={{
              '': 'Automatic generation',
              ai: state.ai.label + ' · use examples',
              recipe: 'Offline recipe only',
            }}
          />
          <Notice error={problem} />
          {!refs ? (
            'Finding examples…'
          ) : refs.length ? (
            <References items={refs} ignored={ignored} ignore={ignore} />
          ) : (
            !matrix &&
            !!keys.length && (
              <p>No matching examples. You can still generate this change.</p>
            )
          )}
        </div>
      </div>
      <Notice error={error} />
      <div className="actionFoot stack">
        <small>
          {!s.sha
            ? 'No pinned implementation.'
            : matrix && n > 24
              ? 'Choose up to 24 combinations.'
              : !keys.length
                ? 'Choose a dimension to change.'
                : offline
                  ? 'Offline source edits · examples for inspection'
                  : engine === 'recipe'
                    ? 'No offline recipe for this change'
                    : state.until > Date.now()
                      ? state.ai.label + ' is paused. New jobs will queue.'
                      : state.ai.label + ' will use the selected examples.'}
        </small>
        <div className="flex wrap">
          {parent && <button onClick={back}>Back</button>}
          <button
            className="primary push"
            disabled={disabled}
            onClick={generate}
          >
            <Icon name="GitBranch" />
            {matrix ? 'Generate matrix · ' + n : 'Generate alternative'}
          </button>
        </div>
      </div>
    </>
  )
}
