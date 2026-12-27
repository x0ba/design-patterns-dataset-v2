import { useState, useEffect, useMemo } from 'react'
import {
  Snapshot,
  count,
  Icon,
  Tool,
  Search,
  Capture,
  stamp,
  shot,
  useData,
  labelName,
  regionName,
  isInput,
} from './shared'
import VirtualList from './VirtualList'
import { batchNames } from './Workbench'
import { evidence, matchEvidence } from './evidence.mjs'

const statuses = {
  'All statuses': () => true,
  Rated: (s) => s.done,
  Pending: (s) => !s.done && s.quality !== 'held',
  'Quality hold': (s) => s.quality === 'held',
  Reviewed: (s) => s.edits,
  Assisted: (s) => s.assisted,
  'With proposals': (s) => s.gaps,
  Excluded: (s) => s.excluded,
}
const kinds = {
  application: 'Public apps',
  documentation: 'Documentation',
  github: 'GitHub',
}
const cols = {
  id: 'ID',
  source: 'Source',
  view: 'Screen',
  labels: 'Regions',
  unknown: 'Unknown',
  observed: 'Agreement',
  alpha: 'α',
}
const toggles = {
  unreviewed: 'Unreviewed',
  unknown: 'Unknown regions',
  low: 'Agreement below 50%',
  alpha667: 'α 0.667 or higher',
  alpha800: 'α 0.8 or higher',
}
// α is undefined when every vote is the same label. Keep those unanimous
// screens, but not screens without a score to compare.
function reaches(s, cutoff) {
  return s.alpha == null ? s.observed === 1 : s.alpha >= cutoff
}
function searchText(s) {
  return [s.id, '#' + s.id, s.repo, s.source, s.title, s.view, s.topic, s.route]
    .join(' ')
    .toLowerCase()
}
// The workspace replaces the screens array when it rebuilds the rows.
// Keep only a few recent result lists for typing and backspacing.
const searches = new WeakMap()
export function filterScreens(screens, { query = '', ...options }) {
  const q = query.trim().toLowerCase()
  if (!q) {
    searches.delete(screens)
    return selectScreens(screens, options, q)
  }

  const key = JSON.stringify(options)
  const previous = searches.get(screens)
  const recent = previous?.key === key ? previous.recent : []
  const hit = recent.find((entry) => entry.q === q)
  if (hit) return hit.rows

  // A longer substring can only narrow the earlier matches. Filtering the
  // already sorted rows preserves their order, including ties.
  const prior = recent.find((entry) => q.includes(entry.q))
  const rows = prior
    ? prior.rows.filter((s) => searchText(s).includes(q))
    : selectScreens(screens, options, q)
  searches.set(screens, { key, recent: [{ q, rows }, ...recent.slice(0, 3)] })
  return rows
}
function selectScreens(screens, options, q) {
  const {
    kind,
    status = 'All statuses',
    batch,
    sort = 'id',
    asc,
    unreviewed,
    unknown,
    low,
    alpha667,
    alpha800,
  } = options
  return screens
    .filter(
      (s) =>
        Boolean(s.excluded) === (status === 'Excluded') &&
        statuses[status](s) &&
        (!kind || kind === s.kind) &&
        (!batch || s.batch == batch || s.curatedBatch == batch || s.transferBatch == batch) &&
        (!unreviewed || !s.edits) &&
        (!unknown || s.unknown > 0) &&
        (!low || (s.observed != null && s.observed < 0.5)) &&
        (!alpha667 || reaches(s, 0.667)) &&
        (!alpha800 || reaches(s, 0.8)) &&
        (!q || searchText(s).includes(q)),
    )
    .sort((a, b) => {
      const x = a[sort],
        y = b[sort]
      if (x == null || y == null) return Number(x == null) - Number(y == null)
      return (
        (asc ? 1 : -1) * (typeof x === 'string' ? x.localeCompare(y) : x - y)
      )
    })
}
function statusOf(s) {
  return s.excluded
    ? 'Excluded'
    : s.quality === 'held'
      ? 'Quality hold'
      : s.quality === 'pending'
        ? 'Scoring'
        : s.quality === 'failed'
          ? 'Scoring failed'
          : s.edits
            ? 'Reviewed'
            : s.assisted
              ? 'Assisted'
              : s.done
                ? 'Rated'
                : s.raters
                  ? s.raters + '/3 rated'
                  : 'Pending'
}
export default function Screens({
  index,
  setIndex,
  rows,
  state,
  screens,
  entries,
  batch,
}) {
  const [extra, show] = useState(false),
    [tab, switchTab] = useState(0),
    [focus, selectRegion] = useState(0)
  const [mobile, open] = useState(false)
  const batchOptions = useMemo(() => {
    const options = new Map(state.batches.map((b) => [b.batch, batchNames[b.kind]]))
    // Older servers list only batches with discovery jobs. Keep imported
    // screens selectable and use the original v1 batch name when available.
    for (const s of screens) {
      if (s.batch == null || options.get(s.batch)) continue
      const name = s.route?.match(/\[v1 ([^/ ]+)\//)?.[1]
      options.set(s.batch, name || 'Legacy import')
    }
    return [...options]
      .sort(([a], [b]) => b - a)
      .map(([id, name]) => (
        <option key={id} value={id}>
          {stamp(id)} · {name ?? 'Legacy import'}
        </option>
      ))
  }, [screens, state.batches])
  const { id, grid, filters: q } = index
  const cursor = Math.max(
    0,
    rows.findIndex((s) => s.id === id),
  )
  const screen = rows[cursor]
  const { data, error } = useData(
    screen && 'screen?id=' + screen.id + '&compact=1',
    JSON.stringify(screen),
  )
  const units = useMemo(() => evidence(data?.report), [data])
  const current = useMemo(
    () =>
      data
        ? matchEvidence(data.labels, units).map((u, index) => ({
            ...u,
            index,
            label: data.labels[index],
          }))
        : [],
    [data, units],
  )
  const disagreements = units.filter((u) => new Set(u.votes).size > 1)
  const active = tab === 1 ? disagreements : current
  const selected = active[focus] || active[0]
  const region =
    tab === 1
      ? current.find((l) => l.number === selected?.number)?.index
      : selected?.index
  const href = screen
    ? '#screen/' +
      screen.id +
      (region != null
        ? '/' + region
        : tab === 1 && selected
          ? '/vote-' + selected.number
          : '')
    : ''
  const reset = () => setIndex({ filters: {} })
  const update = (patch) => {
    setIndex({ grid, filters: { ...q, ...patch } })
    selectRegion(0)
  }
  const choose = (i) => {
    if (!rows[i]) return
    setIndex({ ...index, id: rows[i].id })
    selectRegion(0)
  }
  const changeTab = (n) => {
    switchTab(n)
    selectRegion(0)
  }
  useEffect(() => {
    const key = (e) => {
      if (isInput(e)) return
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault()
        choose(cursor + (e.key === 'ArrowUp' ? -1 : 1))
        if (e.target.closest('.rowList,.tileList')) e.target.blur()
      }
      if (
        e.key === 'Enter' &&
        href &&
        (!e.target.closest('button,a') ||
          e.target.closest('.rowList,.tileList'))
      ) {
        e.preventDefault()
        location.hash = href
      }
      if (e.key.toLowerCase() === 'd') changeTab(tab === 1 ? 0 : 1)
      if (e.key === 'Escape') open(false)
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  })
  const filters = Object.keys(toggles).filter((k) => q[k]).length
  const order = (key) =>
    update({
      sort: key,
      asc: (q.sort || 'id') === key ? !q.asc : ['source', 'view'].includes(key),
    })
  const status = q.status || 'All statuses'
  return (
    <main className={'research library ' + (mobile ? 'inspecting' : '')}>
      <section className="indexPane">
        <div className="indexTitle flex">
          <h1>Screens</h1>
          <span>
            <output
              style={{
                minWidth: screens.length.toLocaleString().length + 'ch',
              }}
            >
              {rows.length.toLocaleString()}
            </output>{' '}
            of {screens.length.toLocaleString()}
          </span>
          <div className="modes flex">
            {['List', 'LayoutGrid'].map((k, i) => (
              <Tool
                key={k}
                name={k}
                label={i ? 'Grid view' : 'List view'}
                aria-pressed={!!grid === !!i}
                onClick={() => setIndex({ ...index, grid: !!i })}
              />
            ))}
          </div>
        </div>
        <div className="criteria flex" data-expanded={extra}>
          <Search
            value={q.query || ''}
            set={(query) => update({ query })}
            placeholder="Search source or screen"
          />
          <select
            value={q.kind || ''}
            aria-label="Source"
            onChange={(e) => update({ kind: e.target.value })}
          >
            <option value="">All sources</option>
            {Object.entries(kinds).map(([id, v]) => (
              <option key={id} value={id}>
                {v}
              </option>
            ))}
          </select>
          <select
            value={status}
            aria-label="Status"
            onChange={(e) => update({ status: e.target.value })}
          >
            {Object.keys(statuses).map((k) => (
              <option key={k}>{k}</option>
            ))}
          </select>
          <select
            aria-label="Batch"
            value={q.batch || ''}
            onChange={(e) => update({ batch: e.target.value })}
          >
            <option value="">All batches</option>
            {batchOptions}
          </select>
          <Tool
            name="SlidersHorizontal"
            label="Filters"
            data-filtered={Boolean(q.kind || q.batch || filters)}
            aria-expanded={extra}
            onClick={() => show(!extra)}
          >
            Filters{filters ? ' (' + filters + ')' : ''}
          </Tool>
        </div>
        {extra && (
          <div className="moreFilters flex">
            {Object.entries(toggles).map(([k, label]) => (
              <label key={k}>
                <input
                  type="checkbox"
                  checked={!!q[k]}
                  onChange={(e) => update({ [k]: e.target.checked })}
                />
                {label}
              </label>
            ))}
            <button onClick={() => update({ sort: 'gaps', asc: false })}>
              Most proposals
            </button>
            <button onClick={reset}>Reset</button>
          </div>
        )}
        {!rows.length ? (
          <div className="blank">
            {screens.length ? (
              <>
                No matching screens
                <button onClick={reset}>Clear filters</button>
              </>
            ) : (
              <>
                Collect your first screens
                <button onClick={batch}>New batch</button>
              </>
            )}
          </div>
        ) : (
          <VirtualList
            key={grid ? 'grid' : 'list'}
            className="listing"
            items={rows}
            index={cursor}
            resetKey={JSON.stringify(q)}
            grid={grid}
            bodyClass={grid ? 'tileList' : 'rowList'}
            unit="screen"
            header={
              !grid && (
                <div className="screenRow sortRow">
                  {Object.entries(cols).map(([k, v]) => (
                    <button
                      key={k}
                      onClick={() => order(k)}
                      title={
                        k === 'alpha'
                          ? 'Krippendorff’s alpha'
                          : k === 'observed'
                            ? 'Observed agreement'
                            : v
                      }
                    >
                      {v}
                      {(q.sort || 'id') === k ? (q.asc ? ' ↑' : ' ↓') : ''}
                    </button>
                  ))}
                </div>
              )
            }
          >
            {(s, i) => (
              <button
                key={s.id}
                className={grid ? 'tile' : 'screenRow'}
                aria-pressed={screen.id === s.id}
                onClick={(e) => {
                  choose(i)
                  open(true)
                  if (e.detail) e.currentTarget.blur()
                }}
                onDoubleClick={() => (location.hash = 'screen/' + s.id)}
                title={s.repo + '  /  ' + s.view + '  /  ' + statusOf(s)}
              >
                <span className="mono">{s.id}</span>
                <span className="sourceCell flex">
                  <Snapshot loading="lazy" src={shot(s, grid ? 480 : 112)} />
                  <strong dir="auto">{s.source}</strong>
                </span>
                <span dir="auto">{s.view}</span>
                {!grid && (
                  <>
                    <span className="mono">{s.labels ?? '—'}</span>
                    <span className="mono">{s.unknown ?? '—'}</span>
                  </>
                )}
                <span
                  className={
                    'agreementBar flex ' +
                    (s.observed != null && s.observed < 0.5 ? 'caution' : '')
                  }
                >
                  {s.observed == null ? (
                    statusOf(s)
                  ) : (
                    <>
                      <i>
                        <b style={{ width: s.observed * 100 + '%' }} />
                      </i>
                      {Math.round(s.observed * 100)}%
                    </>
                  )}
                </span>
                {!grid && (
                  <span className="mono">{s.alpha?.toFixed(3) ?? '—'}</span>
                )}
              </button>
            )}
          </VirtualList>
        )}
      </section>
      {screen && (
        <aside className="evidencePane">
          <div className="evidenceTitle flex">
            <Tool
              name="ArrowLeft"
              className="mobileBack flat"
              label="Back to list"
              onClick={() => open(false)}
            />
            <div>
              <h2 title={screen.source}>
                <a
                  target="_blank"
                  rel="noreferrer"
                  href={
                    data?.source?.url ||
                    screen.href ||
                    (screen.kind === 'github'
                      ? 'https://github.com/' + screen.repo
                      : undefined)
                  }
                >
                  {screen.source} <Icon name="ExternalLink" size={15} />
                </a>
              </h2>
              <p title={screen.title}>
                <bdi>{screen.view}</bdi> · {statusOf(screen)}
                {screen.mocked ? ' · Mock data' : ''}
              </p>
            </div>
            {state.graphs && (
              <a
                className="btn screenGraph"
                href={'#graphs/' + screen.id}
                aria-label="Open graph"
              >
                <Icon name="Layers" /> Graph
              </a>
            )}
            <a className="btn primary" href={href}>
              <Icon name="MousePointer2" />
              Open editor
            </a>
          </div>
          <a className="overview" href={href}>
            <Capture
              key={screen.id}
              screen={screen}
              polygon={
                selected?.label?.p ||
                selected?.indices
                  ?.map((v, j) => data.ratings[j]?.labels?.[v]?.p)
                  .find(Boolean)
              }
              caption={
                selected?.label
                  ? (region != null
                      ? String(region + 1).padStart(2, '0') + '  '
                      : '') + regionName(entries, selected.label, data?.names)
                  : null
              }
            />
          </a>
          {error ? (
            <p role="alert">{error}</p>
          ) : !data ? (
            <>
              <div
                className="evidenceTabs flex loadSurface"
                key={screen.id}
                aria-hidden="true"
              >
                {[20, 30, 16].map((width) => (
                  <span
                    key={width}
                    className="loadBlock"
                    style={{ width: width + '%' }}
                  />
                ))}
              </div>
              <div
                className="votesPanel loadSurface"
                key={'loading-' + screen.id}
                role="status"
                aria-label={`Loading screen ${screen.id} regions`}
              >
                {[0, 1, 2, 3, 4, 5].map((i) => (
                  <div
                    className={i ? 'voteRow' : 'voteRow voteHeading'}
                    key={i}
                  >
                    {[0, 1, 2, 3].map((j) => (
                      <span
                        key={j}
                        className="loadBlock"
                        style={{ width: j ? '56%' : '75%' }}
                      />
                    ))}
                  </div>
                ))}
              </div>
            </>
          ) : (
            <>
              <div className="evidenceTabs flex">
                {[
                  'Regions  ' + current.length,
                  'Disagreements  ' + disagreements.length,
                  'History',
                ].map((n, i) => (
                  <button
                    key={i}
                    aria-pressed={tab === i}
                    onClick={() => changeTab(i)}
                  >
                    {n}
                  </button>
                ))}
              </div>
              <div className="votesPanel" key={screen.id + '-' + tab}>
                {tab === 2 ? (
                  <>
                    <p>
                      <bdi>{screen.title || screen.view}</bdi>
                      <br />
                      Captured from {screen.repo} · {screen.route}
                    </p>
                    {data.history.map((r) => (
                      <p key={r.id}>
                        <strong>
                          Review {r.id} · {stamp(r.created)}
                        </strong>
                        <br />
                        {r.note || count(r.labelCount ?? r.labels.length, 'region')}
                      </p>
                    ))}
                    {data.assisted.map((r) => (
                      <p key={r.id}>
                        Assisted review {r.id} · {stamp(r.created)}
                      </p>
                    ))}
                    {!data.history.length && <p>No human reviews yet.</p>}
                  </>
                ) : (
                  <>
                    <div className="voteRow voteHeading">
                      <span>{tab ? 'Consensus' : 'Current label'}</span>
                      <span>Rater 1</span>
                      <span>Rater 2</span>
                      <span>Rater 3</span>
                    </div>
                    {active.map((u, i) => (
                      <button
                        className="voteRow"
                        key={i}
                        aria-pressed={u === selected}
                        onClick={(e) => {
                          selectRegion(i)
                          if (e.detail) e.currentTarget.blur()
                        }}
                      >
                        {[u.label?.id, ...(u.votes || [null, null, null])].map(
                          (v, j) => {
                            const text = !j
                              ? regionName(entries, u.label, data.names)
                              : v
                                ? labelName(entries, v, data.names)
                                : '—'
                            return (
                              <span
                                key={j}
                                title={text}
                                className={
                                  j && v && v !== u.label?.id ? 'caution' : ''
                                }
                              >
                                {text}
                              </span>
                            )
                          },
                        )}
                      </button>
                    ))}
                    {!active.length && (
                      <>
                        <p>
                          {tab
                            ? 'No disagreements recorded.'
                            : !screen.done
                              ? 'No ratings available yet. ' +
                                statusOf(screen) +
                                '.'
                              : 'No current regions. Open the editor to inspect this capture.'}
                        </p>
                        {!tab && data.quality?.details?.reason && (
                          <p>{data.quality.details.reason}</p>
                        )}
                      </>
                    )}
                  </>
                )}
              </div>
            </>
          )}
          {!error && (
            <div className="shortcuts flex">
              <span>
                <kbd>↑</kbd> <kbd>↓</kbd> Select screen
              </span>
              <span>
                <kbd>Enter</kbd> Open editor
              </span>
              <span>
                <kbd>D</kbd> Disagreements
              </span>
            </div>
          )}
        </aside>
      )}
    </main>
  )
}
