import { useState, useMemo, useEffect, useLayoutEffect, useRef } from 'react'
import { count, Workspace, Records, useKeys, useList } from './Workbench'
import { Icon, Modal, Search, Pager, Capture, useData } from './shared'
const values = (l, dim) => l.attrs[dim?.key] || []
const valueText = (l, d) => l.attrs[d?.key]?.join(', ') || 'Unset'
function PendingEntry() {
  return (
    <section
      className="entryBody loadSurface"
      role="status"
      aria-label="Loading codebook"
    >
      <div className="entryIntro">
        <div className="stack">
          <span className="loadBlock" style={{ width: '45%', height: 20 }} />
          <span className="loadBlock" />
          <span className="loadBlock" style={{ width: '75%' }} />
        </div>
        <div className="dimensionChart stack">
          {[80, 60, 40, 25].map((width) => (
            <span
              key={width}
              className="loadBlock"
              style={{ width: width + '%' }}
            />
          ))}
        </div>
      </div>
      <div className="exampleTools flex">
        <h3>Examples</h3>
      </div>
      <div className="examples">
        {[0, 1, 2, 3].map((i) => (
          <div className="specimen" key={i} />
        ))}
      </div>
    </section>
  )
}

function Example({ item, dim, full, picked, toggle, disabled }) {
  const { screen, index, p, votes, id } = item
  const missed = votes?.findIndex((v) => v === '∅')
  const count = votes?.filter((v) => v === id).length
  return (
    <article className={'example ' + (picked ? 'picked' : '')}>
      {toggle && (
        <input
          type="checkbox"
          aria-label={'Compare ' + screen.source + ' region ' + (index + 1)}
          checked={picked}
          disabled={disabled}
          onChange={toggle}
        />
      )}
      <a href={'#screen/' + screen.id + '/' + index + '/codebook'}>
        <div className={'specimen ' + (full ? 'full' : '')}>
          <Capture screen={screen} polygon={p} crop={!full} />
        </div>
        <div className="flex">
          <strong>{screen.source}</strong>
          <span title={screen.view}>{screen.view}</span>
          <small className="mono">#{screen.id}</small>
          <Icon name="ArrowUpRight" />
        </div>
        <div className="flex">
          <span title={valueText(item, dim)}>{valueText(item, dim)}</span>
          <small className={count === 3 ? '' : 'caution'}>
            {!votes
              ? 'Current label'
              : missed >= 0
                ? 'Rater ' + (missed + 1) + ' missed'
                : count + ' of 3 raters'}
          </small>
        </div>
      </a>
    </article>
  )
}
export default function Codebook({
  entries,
  screens,
  state,
  view: v,
  setView,
  target,
  batch,
}) {
  const { data, error } = useData('labels?evidence=1&compact=1', screens)
  const detail = useRef(),
    [inspect, setInspect] = useState(!!target)
  const [modal, show] = useState('')
  const [selection, pick] = useState([])
  const update = (patch) => setView((prev) => ({ ...prev, start: 0, ...patch }))
  const { groups, screenCounts } = useMemo(() => {
    const map = new Map(screens.map((s) => [s.id, s])),
      groups = new Map(entries.map((e) => [e.id, []]))
    for (const row of data || []) {
      const screen = map.get(row.screen)
      if (!screen || screen.excluded) continue
      row.labels.forEach((l, index) =>
        groups.get(l.id)?.push({
          ...l,
          index,
          screen,
          key: screen.id + '-' + index,
          votes: row.votes?.[index],
        }),
      )
    }
    const screenCounts = new Map()
    for (const [id, labels] of groups)
      screenCounts.set(id, new Set(labels.map((l) => l.screen.id)).size)
    return { groups, screenCounts }
  }, [screens, entries, data])
  const { level = 'all', query = '', asc = false, full = false } = v
  const shown = useMemo(() => {
    const size = (e) => groups.get(e.id).length
    const search = query.toLowerCase().trim()
    return entries
      .filter(
        (e) =>
          (level === 'all' ||
            e.level === level ||
            (level === 'rare' && size(e) && screenCounts.get(e.id) <= 2) ||
            (level === 'empty' && !size(e)) ||
            (level === 'added' && e.id.startsWith('addition-'))) &&
          (e.id + ' ' + e.name + ' ' + e.def).toLowerCase().includes(search),
      )
      .sort(
        (a, b) =>
          (asc ? 1 : -1) * (size(a) - size(b)) || a.name.localeCompare(b.name),
      )
  }, [entries, groups, screenCounts, level, query, asc])
  const entry = data && (shown.find((e) => e.id === v.id) || shown[0])
  const labels = groups.get(entry?.id) || []
  const dim = entry?.dims.find((d) => d.key === v.dim) || entry?.dims[0]
  const counts = useMemo(() => {
    if (!dim) return []
    const totals = new Map()
    let unset = 0
    for (const label of labels) {
      const names = values(label, dim)
      if (!names.length) unset++
      // A region contributes at most once to each value.
      for (const name of names.length > 1 ? new Set(names) : names)
        totals.set(name, (totals.get(name) || 0) + 1)
    }
    return [...dim.values, null]
      .map((name) => ({
        name,
        n: name == null ? unset : totals.get(name) || 0,
      }))
      .sort((a, b) => b.n - a.n)
  }, [labels, dim])
  const facet = entry?.id === v.id ? v.facet || '' : ''
  const { matches, sorted } = useMemo(() => {
    const matches = facet
      ? labels.filter((l) =>
          facet === '__unset'
            ? !values(l, dim).length
            : values(l, dim).includes(facet),
        )
      : labels
    const seen = new Set(),
      first = [],
      rest = []
    // Give each recorded value a slot before repeating a value or showing missing data.
    for (let i = matches.length - 1; i >= 0; i--) {
      const item = matches[i]
      if (dim && !values(item, dim).length) {
        rest.push(item)
        continue
      }
      const key = dim ? valueText(item, dim) : item.screen.source
      ;(seen.has(key) ? rest : first).push(item)
      seen.add(key)
    }
    return { matches, sorted: [...first, ...rest] }
  }, [labels, dim, facet])
  const start = Math.min(
    v.start || 0,
    Math.max(0, Math.floor((sorted.length - 1) / 4) * 4),
  )
  const picked = selection.length
    ? labels.filter((l) => selection.includes(l.key))
    : []
  const choose = (id) => update({ id, facet: '', dim: null })
  useLayoutEffect(() => {
    if (target) setView({ id: target })
  }, [target])
  useEffect(() => {
    pick((previous) => (previous.length ? [] : previous))
  }, [entry?.id])
  const list = useList(data ? shown : [], v.id, choose)
  useKeys(data ? { ...list.keys, Enter: () => setInspect(true) } : {})
  if (error)
    return (
      <div className="blank" role="alert">
        {error}
      </div>
    )
  return (
    <Workspace
      name="catalog"
      inspect={inspect}
      setInspect={setInspect}
      pending={!data && <PendingEntry />}
      detail={
        entry && (
          <section className="entryBody" ref={detail} key={entry.id}>
            <div className="entryIntro">
              <div className="definition">
                <div className="flex">
                  <h2>{entry.name}</h2>
                  <span>{entry.level}</span>
                  <button className="push" onClick={() => show('Details')}>
                    Entry details <Icon name="ChevronDown" size={14} />
                  </button>
                </div>
                <p>{entry.def}</p>
                <div className="flex">
                  <Icon name="Layers" />
                  {count(labels.length, 'region')} <i />
                  {count(screenCounts.get(entry.id), 'screen')} <i />
                  {count(entry.dims.length, 'dimension')}
                </div>
              </div>
              {dim && (
                <div className="dimensionChart">
                  <div className="flex">
                    <select
                      aria-label="Dimension breakdown"
                      value={dim.key}
                      onChange={(e) =>
                        update({ id: entry.id, dim: e.target.value, facet: '' })
                      }
                    >
                      {entry.dims.map((d) => (
                        <option key={d.key} value={d.key}>
                          {d.name}
                        </option>
                      ))}
                    </select>
                    Regions
                  </div>
                  <div>
                    {counts
                      .filter((c) => c.n)
                      .map(({ name, n }) => {
                        const key = name ?? '__unset'
                        return (
                          <button
                            key={key}
                            aria-pressed={facet === key}
                            onClick={() =>
                              update({
                                id: entry.id,
                                facet: facet === key ? '' : key,
                              })
                            }
                          >
                            <span title={name || 'Unset'}>
                              {name || 'Unset'}
                            </span>
                            <i>
                              <b
                                style={{
                                  width: (n / counts[0].n) * 100 + '%',
                                  background:
                                    name == null ? '#a9b3bf' : undefined,
                                }}
                              />
                            </i>
                            <span className="mono">{n}</span>
                          </button>
                        )
                      })}
                  </div>
                </div>
              )}
            </div>
            <div className="exampleTools flex">
              <h3>Examples</h3>
              {dim && (
                <select
                  aria-label="Filter dimension value"
                  value={facet}
                  onChange={(e) =>
                    update({ id: entry.id, facet: e.target.value })
                  }
                >
                  <option value="">All values</option>
                  {counts.map(({ name, n }) => (
                    <option
                      key={name ?? '__unset'}
                      disabled={!n}
                      value={name ?? '__unset'}
                    >
                      {name ?? 'Unset'} ({n})
                    </option>
                  ))}
                </select>
              )}
              <select
                aria-label="Image view"
                value={full ? 'full' : 'crop'}
                onChange={(e) =>
                  setView({ ...v, full: e.target.value === 'full' })
                }
              >
                <option value="crop">Region crops</option>
                <option value="full">Full screens</option>
              </select>
              <button
                className="primary"
                title="Inspect one example or compare two"
                disabled={!picked.length}
                onClick={() => show('Compare examples')}
              >
                <Icon name="PanelsTopLeft" />
                Compare {picked.length || ''}
              </button>
            </div>
            <div className="examples">
              {sorted.slice(start, start + 4).map((l) => (
                <Example
                  key={l.key}
                  item={l}
                  dim={dim}
                  full={full}
                  picked={selection.includes(l.key)}
                  disabled={picked.length >= 2 && !selection.includes(l.key)}
                  toggle={() =>
                    pick((p) =>
                      p.includes(l.key)
                        ? p.filter((k) => k !== l.key)
                        : [...p, l.key],
                    )
                  }
                />
              ))}
            </div>
            {!matches.length && (
              <div className="blank">
                No matching regions<button onClick={batch}>New batch</button>
              </div>
            )}
            <Pager
              total={sorted.length}
              start={start}
              size={4}
              unit="region"
              go={(start) => {
                update({ start })
                detail.current.scrollTop = 0
              }}
            />
            {modal && (
              <Modal title={modal} close={() => show('')} wide>
                {modal === 'Details' ? (
                  <>
                    <p>
                      {entry.name} · {entry.unit}
                    </p>
                    <div className="examples">
                      {!entry.id.startsWith('addition-') && (
                        <img
                          width="100%"
                          style={{ aspectRatio: '16 / 9' }}
                          alt={entry.name + ' diagram'}
                          src={'/diagram?id=' + encodeURIComponent(entry.id)}
                        />
                      )}
                      <div>
                        Locations across {count(matches.length, 'region')}
                        <svg viewBox="0 0 1280 800" width="100%">
                          {matches.map((l) => (
                            <polygon
                              key={l.key}
                              points={l.p.join(' ')}
                              fill="#2456cf18"
                              stroke="#2456cf45"
                            />
                          ))}
                        </svg>
                      </div>
                    </div>
                    {entry.dims.map((d) => (
                      <p key={d.key}>
                        <strong>{d.name}</strong>　{d.values.join(', ')}
                      </p>
                    ))}
                    <small>
                      Version {state.version.slice(0, 10)} · Current labels
                    </small>
                  </>
                ) : (
                  <>
                    {picked.length === 1 && (
                      <p>Select one more region to compare dimensions.</p>
                    )}
                    <div className="examples">
                      {picked.map((l) => (
                        <Example key={l.key} item={l} dim={dim} full={full} />
                      ))}
                    </div>
                    {entry.dims.map((d) => (
                      <div className="compareLine" key={d.key}>
                        <strong>{d.name}</strong>
                        {picked.map((l) => (
                          <span key={l.key}>{valueText(l, d)}</span>
                        ))}
                      </div>
                    ))}
                    <button
                      onClick={() => {
                        show('')
                        pick([])
                      }}
                    >
                      Clear selection
                    </button>
                  </>
                )}
              </Modal>
            )}
          </section>
        )
      }
    >
      <div className="flex indexTitle">
        <h1>Codebook</h1>
        {data && (
          <span title={'Version ' + state.version}>
            {shown.length} of {entries.length}
          </span>
        )}
      </div>
      <div className="flex workFilters">
        <Search
          value={query}
          set={(query) => update({ query, facet: '' })}
          placeholder="Find entry"
        />
        <select
          aria-label="Entry level or coverage"
          value={level}
          onChange={(e) => update({ level: e.target.value, facet: '' })}
        >
          <option value="all">All levels</option>
          {['archetype', 'pattern', 'component'].map((l) => (
            <option key={l} value={l}>
              {l[0].toUpperCase() + l.slice(1)}s (
              {entries.filter((e) => e.level === l).length})
            </option>
          ))}
          <option value="added">Additions</option>
          <option value="rare">1–2 screens</option>
          <option value="empty">No examples</option>
        </select>
      </div>

      <Records
        pending={!data && 'Loading entries'}
        list={list}
        columns="1fr 24% 24%"
        className="numbers"
        open={() => setInspect(true)}
        unit="entry"
        resetKey={JSON.stringify([query, level, asc])}
        head={[
          'Entry',
          <button className="flat" onClick={() => update({ asc: !asc })}>
            Regions {asc ? '↑' : '↓'}
          </button>,
          'Screens',
        ]}
      >
        {(e) => (
          <>
            <span title={e.name}>{e.name}</span>
            <span className="mono">{groups.get(e.id).length}</span>
            <span className="mono">{screenCounts.get(e.id)}</span>
          </>
        )}
      </Records>
    </Workspace>
  )
}
