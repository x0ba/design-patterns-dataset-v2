import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  FormError,
  Snapshot,
  Mark,
  Search,
  Icon,
  Modal,
  Tool,
  labelName,
  regionName,
  preload,
  useData,
  api,
  bounds,
  stamp,
  shot,
} from './shared'
import { evidence, matchEvidence } from './evidence.mjs'
import Canvas from './Canvas'

export default function Editor(props) {
  const { id, rows, screens, origin, region, refresh } = props
  const current = screens.find((s) => s.id === id)
  const [revision, bump] = useState(0)
  const { data, error } = useData(
    'screen?id=' + id,
    revision + (current?.quality || ''),
  )
  const queue = rows.includes(current)
    ? rows
    : screens.filter((s) => Boolean(s.excluded) === Boolean(current?.excluded))
  const back = origin === 'codebook' ? 'codebook' : 'screens'
  if (error)
    return (
      <div className="blank">
        {error}
        <a href={'#' + back}>Go back</a>
      </div>
    )
  if (!current)
    return (
      <div className="blank">
        Screen not found<a href="#screens">Back to screens</a>
      </div>
    )
  if (!data) return <DeskLoading {...{ current, queue, back }} />
  return (
    <Desk
      key={
        data.history[0]?.id + '-' + data.excluded + '-' + data.quality?.state
      }
      {...props}
      back={back}
      queue={queue}
      current={current}
      s={data}
      reload={() => {
        refresh()
        bump((x) => x + 1)
      }}
    />
  )
}
function Film({ current, queue, back }) {
  const at = queue.indexOf(current)
  const start = Math.max(0, Math.min(at - 2, queue.length - 5))
  function navigate(next) {
    if (next)
      location.hash =
        'screen/' + next.id + (back === 'codebook' ? '//codebook' : '')
  }
  function prepare(next) {
    if (next) preload('screen?id=' + next.id)
  }
  return (
    <div className="film flex">
      <div className="position flex">
        <Tool
          name="Left"
          label="Previous screen"
          disabled={!at}
          onPointerEnter={() => prepare(queue[at - 1])}
          onFocus={() => prepare(queue[at - 1])}
          onClick={() => navigate(queue[at - 1])}
        />
        {at + 1} of {queue.length}
        <Tool
          name="ChevronRight"
          label="Next screen"
          disabled={at === queue.length - 1}
          onPointerEnter={() => prepare(queue[at + 1])}
          onFocus={() => prepare(queue[at + 1])}
          onClick={() => navigate(queue[at + 1])}
        />
      </div>
      {queue.slice(start, start + 5).map((r) => (
        <button
          key={r.id}
          aria-pressed={current.id === r.id}
          aria-label={r.source + ' · ' + r.view}
          title={r.title}
          onPointerEnter={() => prepare(r)}
          onFocus={() => prepare(r)}
          onClick={() => navigate(r)}
        >
          <Snapshot src={shot(r, 112)} />
          <span>
            {r.source}
            <strong>{r.view}</strong>
          </span>
        </button>
      ))}
    </div>
  )
}

function DeskHead({ current, back, show, changed, blocked, children }) {
  return (
    <div className="deskHead flex">
      <Mark />
      <i />
      <a href={'#' + back} className="flex">
        <Icon name="ArrowLeft" />
        {back === 'screens' ? 'Screens' : 'Codebook'}
      </a>
      <Icon name="ChevronRight" size={15} />
      <div className="subject flex">
        <strong title={current.source}>{current.source}</strong>
        <span title={current.view}>{current.view}</span>
        <small className="mono">#{current.id}</small>
      </div>
      {children}
      <i />
      <Tool
        className="historyButton"
        name="History"
        label="Screen details and history"
        disabled={!show}
        onClick={() => show('Screen details')}
      >
        <span>History</span>
      </Tool>
      {!blocked && (
        <button
          className="primary"
          disabled={!show}
          onClick={() => show('Save review')}
        >
          <Icon name="Check" />
          Save review
          {changed && (
            <span
              className="unsaved"
              aria-label="Unsaved changes"
              role="status"
              title="Unsaved changes"
            >
              •
            </span>
          )}
        </button>
      )}
    </div>
  )
}

function DeskLoading({ current, queue, back }) {
  return (
    <main className="research desk">
      <DeskHead {...{ current, back }}>
        <span
          className="sourcePicker loadBlock loadSurface"
          style={{ width: '20%' }}
        />
      </DeskHead>
      <section className="canvasArea">
        <div className="drawingTools flex loadSurface" aria-hidden="true">
          <span className="loadBlock" style={{ width: '32%' }} />
          <span className="loadBlock visibility" style={{ width: '22%' }} />
        </div>
        <Canvas screen={current} labels={[]} blocked />
        <Film {...{ current, queue, back }} />
      </section>
      <aside className="regionPanel">
        <div
          className="regionBody loadSurface"
          role="status"
          aria-label={`Loading screen ${current.id} details`}
        >
          <div className="regionNav flex">
            <span className="loadBlock" style={{ width: '60%' }} />
          </div>
          <div className="stack panelBlock">
            {[70, 92, 56, 80, 68].map((width) => (
              <span
                className="loadBlock"
                key={width}
                style={{ width: width + '%' }}
              />
            ))}
          </div>
        </div>
        <div className="noteBox loadSurface">
          <span className="loadBlock" style={{ width: '65%' }} />
        </div>
      </aside>
    </main>
  )
}

function modelNames(models, catalog) {
  return models
    .map(({ provider, model, effort }) => {
      if (!model) return 'Model unrecorded'
      const label = catalog.find((m) => m.model === model)?.label
      const name = label
        ? (provider === 'codex' ? 'Codex ' : 'Claude ') + label
        : model
      return effort ? name + ' · ' + effort + ' reasoning' : name
    })
    .join(', ')
}

function Desk({
  state,
  s,
  current,
  queue,
  entries,
  region,
  back,
  dirty,
  reload,
  setIndex,
}) {
  const [modal, show] = useState(''),
    [error, warn] = useState(''),
    [busy, wait] = useState(false)
  const [source, setSource] = useState('current'),
    [note, annotate] = useState('')
  const [active, select] = useState(region && s.labels[+region] ? +region : -1)
  const [preview, setPreview] = useState(-1)
  const [vote, setVote] = useState(
    region?.startsWith('vote-') ? Number(region.slice(5)) : -1,
  )
  const [labels, setLabels] = useState(() =>
    s.labels.map((l, origin) => ({ ...l, origin })),
  )
  const [undoStack, stack] = useState([])
  const panel = useRef()
  const blocked = ['pending', 'held'].includes(s.quality?.state)
  const changed = !!undoStack.length || !!note || source !== 'current'
  useEffect(() => {
    dirty.current = changed
  }, [changed, dirty])
  const selected = labels[active],
    entry = entries.find((e) => e.id === selected?.id)
  const units = useMemo(() => evidence(s.report), [s])
  const matches = useMemo(() => matchEvidence(labels, units), [units, labels])
  const unit = units[vote],
    info = unit || matches[active]
  const sources = {
    current: {
      name:
        'Current · ' +
        (s.codingRevision
          ? 'Updated'
          : s.history.length
            ? 'Human'
            : s.assisted.length
              ? 'Assisted'
              : s.report
                ? 'Consensus'
                : 'Unlabeled'),
      labels: s.labels,
    },
  }
  if (s.report)
    sources.consensus = { name: 'Machine consensus', labels: s.report.consensus || [] }
  for (const r of s.ratings)
    if (r.labels)
      sources['r' + r.rater] = { name: 'Rater ' + r.rater, labels: r.labels }
  for (const a of s.assisted)
    sources['a' + a.id] = { name: 'Assisted review ' + a.id, labels: a.labels }
  for (const h of s.history)
    sources['h' + h.id] = {
      name: 'Edit ' + h.id + ' · ' + stamp(h.created),
      labels: h.labels,
    }
  const exclusion =
    (s.excluded ? 'Restore ' : 'Exclude ') +
    (s.source ? 'source' : 'repository')
  const proposal =
    info &&
    s.proposals.find(
      (p) =>
        p.state === 'open' &&
        p.root &&
        p.rater > 0 &&
        JSON.stringify(p.region) ===
          JSON.stringify(
            s.ratings[p.rater - 1]?.labels?.[info.indices[p.rater - 1]]?.p,
          ),
    )
  const choose = useCallback((i, number = -1) => {
    setPreview(-1)
    select(i)
    setVote(number)
    const body = panel.current
    if (!body) return
    body.scrollTop = 0
    if (body.getBoundingClientRect().top < 0) window.scrollTo(0, 0)
  }, [])
  function commit(next, i = active) {
    stack((u) => [...u.slice(-49), { labels, active }])
    setLabels(next)
    if (i !== active) choose(i)
  }
  function update(patch) {
    commit(labels.map((l, i) => (i === active ? { ...l, ...patch } : l)))
  }
  function undo() {
    if (!undoStack.length) return
    const prev = undoStack.at(-1)
    setLabels(prev.labels)
    choose(prev.active)
    stack(undoStack.slice(0, -1))
  }
  function switchSource(key) {
    if (
      (undoStack.length || note) &&
      !confirm('Discard unsaved changes and switch label sources?')
    )
      return
    setSource(key)
    stack([])
    annotate('')
    choose(-1)
    setLabels(
      sources[key].labels.map((l, i) =>
        key === 'current' ? { ...l, origin: i } : l,
      ),
    )
  }
  useEffect(() => {
    if (back === 'screens')
      setIndex((q) => (q.id === s.id ? q : { ...q, id: s.id }))
  }, [s.id, back])
  useEffect(() => {
    function key(e) {
      if (
        document.querySelector('dialog[open]') ||
        e.target.closest('input,textarea,select')
      )
        return
      if ((e.ctrlKey || e.metaKey) && e.key === 'z') {
        e.preventDefault()
        undo()
      }
      if ((e.ctrlKey || e.metaKey) && e.key === 's' && !blocked) {
        e.preventDefault()
        show('Save review')
      }
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  })
  async function submit(e) {
    e.preventDefault()
    const form = new FormData(e.currentTarget)
    wait(true)
    warn('')
    try {
      if (modal === 'Save review') {
        await api('edit', {
          id: s.id,
          revision: s.history[0]?.id || 0,
          codingRevision: s.codingRevision,
          note,
          pending: !s.report,
          assisted: s.assisted[0]?.id || 0,
          holdout: form.has('reserve'),
          origins:
            source === 'current'
              ? labels.map((l) => l.origin ?? null)
              : undefined,
          labels: labels.map(({ origin, ...l }) => l),
        })
      } else if (modal === exclusion)
        await api('exclude', {
          id: s.id,
          restore: !!s.excluded,
          reason: form.get('reason'),
        })
      else await api('approve-quality', { id: s.id })
      dirty.current = false
      stack([])
      annotate('')
      show('')
      reload()
    } catch (err) {
      warn(err.message)
    } finally {
      wait(false)
    }
  }
  const q = s.quality
  const pendingAssist =
    current.assisted && current.assisted !== s.assisted[0]?.id
  const focused = active >= 0 ? active : preview
  const names = useMemo(
    () => labels.map((l) => regionName(entries, l, s.names)),
    [labels, entries, s.names],
  )
  const voteList = unit && (
    <div className="voteList">
      {units.map((u, i) => (
        <button key={i} aria-pressed={i === vote} onClick={() => choose(-1, i)}>
          <span className="mono">{i + 1}</span>{' '}
          {u.votes.map((v) => labelName(entries, v, s.names)).join(' / ')}
        </button>
      ))}
    </div>
  )
  return (
    <main className="research desk">
      <DeskHead {...{ current, back, show, changed, blocked }}>
        {!blocked && (
          <div className="sourcePicker flex">
            <Icon name="Layers" />
            <select
              aria-label="Annotation source"
              value={source}
              onChange={(e) => switchSource(e.target.value)}
            >
              {Object.entries(sources).map(([k, v]) => (
                <option key={k} value={k}>
                  {v.name}
                </option>
              ))}
            </select>
          </div>
        )}
      </DeskHead>
      <section className="canvasArea">
        <Canvas
          key={source}
          screen={s}
          {...{ labels, active, choose, unit, commit, undo, blocked }}
          preview={preview}
          caption={names[focused]}
          canUndo={undoStack.length > 0}
        />
        <Film {...{ current, queue, back }} />
      </section>
      <aside className="regionPanel">
        <div className="regionBody" ref={panel}>
          {pendingAssist && (
            <p className="warning">
              An assisted review is ready. Reopen this screen to inspect it.
            </p>
          )}
          {s.excluded && <p className="warning">Excluded · {s.excluded}</p>}
          {blocked ? (
            <div className="panelBlock">
              <h2>Quality review</h2>
              <p>
                {q.details?.reason ||
                  (q.stage === 'failed'
                    ? 'Scoring failed. Retry in Pipeline.'
                    : 'Waiting for scoring…')}
              </p>
              {q.details && (
                <p>
                  Quality {q.score}/6 · Polish {q.details.polish}/2 ·
                  Completeness {q.details.completeness}/2 · Content{' '}
                  {q.details.content}/2
                </p>
              )}
              {q.state === 'held' && !s.excluded && (
                <button
                  className="primary"
                  onClick={() => show('Approve for rating')}
                >
                  Approve for rating
                </button>
              )}
              <button onClick={() => show(exclusion)}>{exclusion}</button>
            </div>
          ) : (
            <>
              <div className="regionNav flex">
                <Tool
                  name="List"
                  label="All regions"
                  aria-pressed={!selected && !unit}
                  onClick={() => choose(-1)}
                />
                <select
                  aria-label="Region"
                  value={unit ? 'vote' : active}
                  onChange={(e) =>
                    e.target.value === 'vote'
                      ? choose(-1, 0)
                      : choose(+e.target.value)
                  }
                >
                  <option value="-1">All regions ({labels.length})</option>
                  {!!units.length && (
                    <option value="vote">
                      {unit
                        ? 'Vote ' + (vote + 1) + ' of ' + units.length
                        : 'Rater votes (' + units.length + ')'}
                    </option>
                  )}
                  {labels.map((l, i) => (
                    <option key={i} value={i}>
                      {i === active
                        ? 'Region ' + (i + 1) + ' of ' + labels.length
                        : i + 1 + '. ' + names[i]}
                    </option>
                  ))}
                </select>
                <Tool
                  name="Left"
                  label="Previous region"
                  disabled={(unit ? vote : active) <= 0}
                  onClick={() =>
                    unit ? choose(-1, vote - 1) : choose(active - 1)
                  }
                />
                <Tool
                  name="ChevronRight"
                  label="Next region"
                  disabled={
                    unit
                      ? vote === units.length - 1
                      : active === labels.length - 1
                  }
                  onClick={() =>
                    unit ? choose(-1, vote + 1) : choose(active + 1)
                  }
                />
              </div>
              {selected && (
                <div className="classification">
                  <div className="entryPicker">
                    <Icon name="Box" size={19} />
                    <select
                      aria-label="Codebook entry"
                      value={selected.id}
                      onChange={(e) =>
                        update({
                          id: e.target.value,
                          attrs: {},
                          gap:
                            e.target.value === '?' ? selected.gap : undefined,
                        })
                      }
                    >
                      <option value="?">Unknown</option>
                      {[...entries]
                        .sort((a, b) => a.name.localeCompare(b.name))
                        .map((o) => (
                          <option key={o.id} value={o.id}>
                            {o.name}
                          </option>
                        ))}
                    </select>
                  </div>
                  <div className="coords flex">
                    {bounds(selected.p).map((n, i) => (
                      <span key={i}>
                        {'XYWH'[i]} <b className="mono">{Math.round(n)}</b>
                      </span>
                    ))}
                  </div>
                </div>
              )}
              {info && (
                <div className="raterEvidence">
                  <div className="flex">
                    {unit ? (
                      <h3>Rater votes</h3>
                    ) : (
                      <button
                        className="flat"
                        onClick={() => choose(-1, info.number)}
                      >
                        Compare votes <Icon name="ChevronRight" size={14} />
                      </button>
                    )}
                    <VoteCount info={info} detailed />
                  </div>
                  <RaterVotes
                    info={info}
                    entries={entries}
                    names={s.names}
                    comparing={!!unit}
                  />
                  {proposal && (
                    <a href={'#proposals/' + proposal.id}>View proposal ↗</a>
                  )}
                </div>
              )}
              {unit ? (
                <>
                  {matches.includes(unit) && (
                    <button
                      className="editLabel"
                      onClick={() => choose(matches.indexOf(unit))}
                    >
                      Edit label
                    </button>
                  )}
                  {voteList}
                </>
              ) : selected ? (
                <Properties
                  key={active}
                  {...{ selected, entry, update, commit, labels, active }}
                />
              ) : (
                <RegionList
                  {...{ names, matches, units, choose, setPreview }}
                />
              )}
            </>
          )}
        </div>
        {!blocked && (
          <div className="noteBox">
            <button onClick={() => show('Calibration note')}>
              <Icon name="Plus" />
              {note ? 'Edit' : 'Add'} calibration note
            </button>
          </div>
        )}
      </aside>
      {modal && (
        <Modal
          title={modal}
          close={() => {
            if (!busy) {
              show('')
              warn('')
            }
          }}
        >
          {modal === 'Screen details' ? (
            <>
              <p>
                {s.title} · {s.route} {s.setup?.mocked ? ' · Mock data' : ''}
              </p>
              <a
                className="link"
                href={
                  s.source?.url ||
                  'https://github.com/' + s.repo + '/tree/' + s.sha
                }
                target="_blank"
                rel="noreferrer"
              >
                {s.repo} ↗
              </a>
              {s.source?.originalUrl && (
                <a
                  className="link"
                  href={s.source.originalUrl}
                  target="_blank"
                  rel="noreferrer"
                >
                  Original capture ↗
                </a>
              )}
              <p>
                {s.source ? stamp(s.source.capturedAt) : s.license}　
                {q?.details &&
                  'Quality ' + q.score + '/6 · ' + q.details.reason}
              </p>
              {!!s.labelModels?.length && (
                <details>
                  <summary>Labeling models</summary>
                  {s.ratings.map((r) => (
                    <p key={r.rater}>
                      Rater {r.rater} ·{' '}
                      {modelNames(r.labelModels, state.models)}
                    </p>
                  ))}
                  {s.proposals
                    .filter((p) => p.coding?.labelModels?.length)
                    .map((p) => (
                      <p key={'p' + p.id}>
                        {p.name} ·{' '}
                        {modelNames(p.coding.labelModels, state.models)}
                      </p>
                    ))}
                  {s.assisted.map((a) => (
                    <p key={a.id}>
                      Assisted review {a.id} ·{' '}
                      {modelNames(a.labelModels, state.models)}
                    </p>
                  ))}
                </details>
              )}
              {s.holdout && <p>Reserved for evaluation</p>}
              {s.history.map((h) => (
                <p key={h.id}>
                  Review {h.id} · {stamp(h.created)} · {h.note}
                </p>
              ))}
              {s.assisted.map((a) => (
                <div key={a.id}>
                  Assisted review {a.id}{' '}
                  {a.context.examples.map((c) => (
                    <a
                      key={c.edit}
                      className="link"
                      href={'#feedback/' + c.edit}
                    >
                      Edit {c.edit}{' '}
                    </a>
                  ))}
                  {a.context.guidance.map((g) => (
                    <p key={g.id}>{g.instruction}</p>
                  ))}
                </div>
              ))}
              {s.imports.map((h) => (
                <details key={h.id}>
                  <summary>Imported · {h.source}</summary>
                  {h.note}
                  {h.labels.map((l, i) => (
                    <p key={i}>
                      {regionName(entries, l, s.names)}
                      <svg viewBox="0 0 1280 800" width="100%">
                        <Snapshot svg src={shot(s)} />
                        <polygon
                          points={l.p.join(' ')}
                          stroke="#2456cf"
                          fill="#2456cf22"
                        />
                      </svg>
                    </p>
                  ))}
                </details>
              ))}
              {!blocked && !s.excluded && s.labels.length > 0 && (
                <a
                  href={'#design/' + s.id + '/' + (selected?.origin ?? '')}
                  className="btn"
                >
                  Open in Design
                </a>
              )}
              <button disabled={changed} onClick={() => show(exclusion)}>
                {exclusion}
              </button>
            </>
          ) : (
            <form onSubmit={submit} className="stack">
              {modal === exclusion ? (
                <>
                  <p>
                    {s.excluded
                      ? 'Restore all screens from this source?'
                      : 'All screens from this source will leave the dataset, evaluation and export. You can restore them from Excluded.'}
                  </p>
                  {!s.excluded && (
                    <label>
                      Reason
                      <textarea name="reason" maxLength={500} required />
                    </label>
                  )}
                </>
              ) : modal === 'Approve for rating' ? (
                <p>
                  Include this capture in the dataset and queue it for rating?
                </p>
              ) : (
                <>
                  {modal === 'Save review' && (
                    <>
                      <p>
                        This revision becomes the current label set. Original
                        ratings stay intact.{' '}
                        {s.holdout
                          ? 'This screen is reserved for evaluation.'
                          : 'Future assisted reviews can use changed regions and your note.'}
                      </p>
                      {!s.history.length && s.report && !s.examples?.length && (
                        <label>
                          <input type="checkbox" name="reserve" /> Permanently
                          reserve for evaluation and exclude from feedback
                        </label>
                      )}
                    </>
                  )}
                  <label>
                    Calibration note (optional)
                    <textarea
                      rows={4}
                      maxLength={500}
                      value={note}
                      onChange={(e) => annotate(e.target.value)}
                    />
                  </label>
                </>
              )}
              <FormError error={error} />
              {modal === 'Calibration note' ? (
                <button type="button" onClick={() => show('')}>
                  Done
                </button>
              ) : (
                <button disabled={busy} className="primary">
                  {modal === 'Save review' ? 'Save revision' : modal}
                </button>
              )}
            </form>
          )}
        </Modal>
      )}
    </main>
  )
}
function RaterVotes({ info, entries, names, comparing }) {
  const winner = info.label?.id
  const unanimous = !comparing && info.votes.every((v) => v === winner)
  return (
    <div className="raterVotes">
      {(unanimous ? [winner] : info.votes).map((v, i) => (
        <div key={i}>
          {!unanimous && <span>Rater {i + 1}</span>}
          <strong className={v === winner ? '' : 'warning'}>
            <Icon name={v === winner ? 'Check' : 'CircleDashed'} size={15} />
            {labelName(entries, v, names)}
          </strong>
        </div>
      ))}
    </div>
  )
}

function VoteCount({ info, detailed = false }) {
  if (!info) return <span title="No matching original votes">—</span>
  if (!info.label) return <span className="warning">No majority</span>
  const count = info.votes.filter((v) => v === info.label.id).length
  return (
    <span className={count < info.votes.length ? 'warning' : ''}>
      {count} of {info.votes.length}
      {detailed && ' agree'}
    </span>
  )
}

// Preview changes update the canvas without rebuilding every row and vote count.
const RegionList = memo(function RegionList({
  names,
  matches,
  units,
  choose,
  setPreview,
}) {
  const [query, setQuery] = useState('')
  const term = query.trim().toLowerCase()
  const rows = names
    .map((name, i) => ({
      number: String(i + 1).padStart(2, '0'),
      name,
      i,
    }))
    .filter(({ name, number }) =>
      (number + ' ' + name).toLowerCase().includes(term),
    )
  return (
    <>
      {(!!names.length || !!units.length) && (
        <form
          className="regionFilters flex"
          onSubmit={(e) => {
            e.preventDefault()
            if (rows.length) choose(rows[0].i)
          }}
        >
          {!!names.length && (
            <Search
              placeholder="Find a region"
              value={query}
              set={(value) => {
                setPreview(-1)
                setQuery(value)
              }}
            />
          )}
          {!!units.length && (
            <button
              type="button"
              className="flat"
              onClick={() => choose(-1, 0)}
            >
              Original votes
            </button>
          )}
        </form>
      )}
      {!!rows.length && (
        <div className="regionRow regionColumns">
          <span>#</span>
          <span>Pattern</span>
          <span>Votes</span>
        </div>
      )}
      {rows.map(({ name, number, i }) => (
        <button
          key={i}
          className="regionRow"
          onPointerEnter={(e) => {
            if (e.pointerType === 'mouse') setPreview(i)
          }}
          onPointerLeave={() => setPreview(-1)}
          onFocus={(e) => {
            if (e.currentTarget.matches(':focus-visible')) setPreview(i)
          }}
          onBlur={() => setPreview(-1)}
          onClick={() => choose(i)}
        >
          <span className="mono">{number}</span>
          <span>{name}</span>
          <VoteCount info={matches[i]} />
          <Icon name="ChevronRight" />
        </button>
      ))}
      {!rows.length && (
        <p className="emptyRegions">
          {names.length
            ? 'No matching regions'
            : 'Draw a region or choose another annotation source to start.'}
        </p>
      )}
    </>
  )
})

function Properties({ selected: l, entry, update, commit, labels, active }) {
  function set(d, vs) {
    const attrs = { ...l.attrs }
    if (vs.length) attrs[d.key] = vs
    else delete attrs[d.key]
    update({ attrs })
  }
  return (
    <div className="properties">
      {entry && (
        <>
          <div className="flex">
            <h3>Dimensions</h3>
            <small>
              {Object.keys(l.attrs).length} of {entry.dims.length} set
            </small>
            <a
              className="flex"
              href={'#codebook/' + entry.id}
              title={entry.def}
            >
              <Icon name="BookOpen" />
              Codebook
            </a>
          </div>
          {entry.dims.map((d) => {
            const vs = l.attrs[d.key] || []
            return d.sel === 'one' ? (
              <label className="field" key={d.key}>
                {d.name}
                <select
                  className={!vs.length ? 'unset' : ''}
                  value={vs[0] || ''}
                  onChange={(e) =>
                    set(d, e.target.value ? [e.target.value] : [])
                  }
                >
                  <option value="">Unset</option>
                  {d.values.map((v) => (
                    <option key={v}>{v}</option>
                  ))}
                </select>
              </label>
            ) : (
              <details key={d.key}>
                <summary className="field">
                  {d.name}
                  <span
                    className={!vs.length ? 'unset' : ''}
                    title={vs.join(', ')}
                  >
                    {vs.join(', ') || 'Unset'}
                  </span>
                </summary>
                {d.values.map((v) => (
                  <label key={v}>
                    <input
                      type="checkbox"
                      checked={vs.includes(v)}
                      onChange={(e) =>
                        set(
                          d,
                          e.target.checked
                            ? [...vs, v]
                            : vs.filter((x) => x !== v),
                        )
                      }
                    />{' '}
                    {v}
                  </label>
                ))}
              </details>
            )
          })}
        </>
      )}
      <div className="flex propose">
        <label>
          <input
            type="checkbox"
            checked={!!l.gap}
            onChange={(e) =>
              update({ gap: e.target.checked ? ['', ''] : undefined })
            }
          />{' '}
          Propose missing pattern
        </label>
        <Tool
          className="flat"
          name="Trash2"
          label="Delete region"
          onClick={() =>
            commit(
              labels.filter((_, i) => i !== active),
              -1,
            )
          }
        />
      </div>
      {l.gap && (
        <>
          <label>
            Pattern name
            <input
              value={l.gap[0]}
              onChange={(e) => update({ gap: [e.target.value, l.gap[1]] })}
            />
          </label>
          <label>
            Problem and solution
            <textarea
              value={l.gap[1]}
              onChange={(e) => update({ gap: [l.gap[0], e.target.value] })}
            />
          </label>
        </>
      )}
    </div>
  )
}
