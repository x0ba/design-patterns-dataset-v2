import { memo, useDeferredValue, useState, useEffect, useRef } from 'react'
import { api, Icon, useData } from './shared'
import { count, Notice, Pending, useAction } from './Workbench'
import Controls, { display } from './DesignControls'
import Report from './DesignReport'
import Stage, { Matrix, PendingPanes } from './DesignStage'

const pending = (h) => ['queued', 'running'].includes(h.stage)
function status(h, state) {
  if (h.stage === 'running') return h.phase
  if (h.stage === 'queued')
    return (h.engine || h.spec?.engine) !== 'recipe' && state.until > Date.now()
      ? 'Waiting for ' + state.ai.label
      : 'Queued'
  return h.stage
}
function JobControls({ run, state, back, update }) {
  const { pending: sending, error, send } = useAction(update)
  const active = pending(run)
  return (
    <div className="stack padded line">
      <h3>{status(run, state)}</h3>
      <p>
        {run.error ||
          run.spec.interventions.map((i) => display(i.to)).join(' + ')}
      </p>
      <Notice error={error} />
      <div className="flex between">
        <button onClick={back}>Back to source</button>
        <button
          disabled={sending}
          onClick={() =>
            send(active ? 'cf/cancel' : 'cf/retry', { id: run.id })
          }
        >
          {active ? 'Cancel' : 'Retry'}
        </button>
      </div>
      <a
        className="link"
        href={'/cf/run?id=' + run.id}
        target="_blank"
        rel="noreferrer"
      >
        Full record <Icon name="ArrowUpRight" />
      </a>
    </div>
  )
}
export function designPath(id) {
  return 'cf/design?id=' + (+id || 0) + '&compact=1'
}
export default function Design(props) {
  const { data, error } = useData(designPath(props.id))
  if (!data && !error)
    return (
      <main className="research work design">
        <div className="browse">
          <div className="flex indexTitle">
            <h1>Design</h1>
            <span
              className="loadSurface loadBlock push"
              style={{ width: '45%' }}
            />
          </div>
          <div className="stageTools flex line loadSurface pendingTools">
            <span className="loadBlock" style={{ width: '35%' }} />
          </div>
          <PendingPanes
            label="Opening design workspace"
            comparing={!props.id || !!props.branch}
          />
          <div className="exploreTray loadSurface">
            <div className="flex">
              <Icon name="GitBranch" />
              <h3>Exploration</h3>
            </div>
            <span className="loadBlock" style={{ width: '32%', height: 57 }} />
          </div>
        </div>
        <div className="inspect">
          <Pending label="Loading design details" />
        </div>
      </main>
    )
  if (!data?.s)
    return (
      <main className="research design">
        <div className="blank">
          <h1>Design</h1>
          {error || 'Select an eligible screen with a classified region.'}
          <a className="btn" href={props.id ? '#design' : '#screens'}>
            {props.id ? 'Show available screens' : 'Browse screens'}
          </a>
        </div>
      </main>
    )
  return <Studio {...props} data={data} />
}
// The source list can contain thousands of options. Keep it out of live
// history, selection and alternative updates.
const SourcePicker = memo(function SourcePicker({ screens, id }) {
  const [focused, setFocused] = useState(false)
  const options = useDeferredValue(
    screens,
    screens.filter((s) => s.id === id),
  )
  return (
    <select
      className="push"
      aria-label="Source screen"
      value={id}
      onFocus={() => setFocused(true)}
      onChange={(e) => {
        location.hash = 'design/' + e.target.value
      }}
    >
      {(focused ? screens : options)
        .slice()
        .sort(
          (a, b) =>
            Number(!!b.match) - Number(!!a.match) ||
            Number(b.pinned) - Number(a.pinned),
        )
        .map((x) => {
          const status = x.match
            ? ' · Replayed'
            : !x.pinned
              ? ' · Reference only'
              : x.match === false
                ? ' · Drift'
                : ''
          return (
            <option key={x.id} value={x.id}>
              {`Screen ${x.id} / ${x.repo} ${x.route ?? ''}${status}`}
            </option>
          )
        })}
    </select>
  )
})
function Studio({ data, id, region: index, branch, state, refresh }) {
  const { s } = data,
    labels = s.labels.filter((l) => l.entry?.dims.length)
  const initial = !id ? data.history.find((h) => h.stage === 'done')?.id : 0
  const selected = branch || initial || 0
  const [from, setFrom] = useState(null),
    [grid, show] = useState(false),
    [revision, bump] = useState(0)
  const historyRequest = useData('cf/history?id=' + s.id, revision)
  const history = historyRequest.data || data.history
  const matrices = useData('cf/matrices?id=' + s.id, revision)
  const current = history.find((h) => h.id === selected)
  const initialRun =
    current?.stage === 'done' &&
    current.id === data.initialRun?.id &&
    current.updated === data.initialRun.updated
      ? data.initialRun
      : null
  const request = useData(
    selected && !initialRun ? 'cf/run?id=' + selected + '&counts=1' : null,
    current?.updated + '-' + current?.stage + '-' + revision,
  )
  const run =
    initialRun ||
    (selected && request.data?.screen === s.id ? request.data : null)
  const parent = from === selected ? run : null
  const active = parent ? null : run
  const region = parent
    ? {
        ...parent.spec.region,
        ...parent.result.annotation,
        votes: [],
        instance: 'generated/' + parent.id + '/' + parent.result.image,
      }
    : run?.spec.region ||
      labels.find((l) => index !== '' && l.index === Number(index)) ||
      labels.find((l) => l.id === 'plan-picker') ||
      labels.find((l) => ['text-field', 'card'].includes(l.id)) ||
      labels[0]
  const strip = useRef(null)
  function update() {
    bump((n) => n + 1)
  }
  function event(kind, detail = {}) {
    api('cf/event', {
      screen: s.id,
      branch: selected || undefined,
      kind,
      detail,
    }).catch(() => {})
  }
  useEffect(() => {
    if (!history.some(pending)) return
    const timer = setInterval(update, 2500)
    return () => clearInterval(timer)
  }, [history])
  useEffect(() => {
    setFrom(null)
    const el = strip.current?.querySelector('[aria-pressed=true]')
    if (el) strip.current.scrollLeft = el.offsetLeft - 12
  }, [selected])
  useEffect(() => {
    if (run) event('compare')
  }, [run?.id])
  function open(job, idx = region.index) {
    setFrom(null)
    location.hash = 'design/' + s.id + '/' + idx + (job ? '/' + job : '')
  }
  const back = () => open(0)
  const completed = active?.stage === 'done'
  const items = [{ id: 0 }, ...history]
  const ready = !selected || !!run
  return (
    <main className="research work design">
      <div className="browse">
        <div className="flex indexTitle">
          <h1>Design</h1>
          <SourcePicker screens={data.screens} id={s.id} />
          <a className="btn" href={'#screen/' + s.id + '/' + region.index}>
            <Icon name="ArrowUpRight" />
            Review label
          </a>
        </div>
        <Notice
          error={request.error || historyRequest.error || matrices.error}
        />
        {request.error || (!ready && request.data) ? (
          <div className="blank">Alternative unavailable</div>
        ) : (
          <Stage
            loading={!ready}
            comparing={current?.stage === 'done'}
            key={[region.index, selected, active?.stage, !!parent].join('/')}
            {...{ s, labels, region, run: active, parent, event }}
            onPick={(l) => {
              event('select', { instance: l.instance })
              open(0, l.index)
            }}
          />
        )}
        <div className="exploreTray">
          <div className="flex">
            <Icon name="GitBranch" />
            <h3>Exploration</h3>
            <small>{count(history.length, 'alternative')}</small>
            {matrices.data?.length > 0 && (
              <button className="push textButton" onClick={() => show(true)}>
                View matrices <Icon name="LayoutGrid" />
              </button>
            )}
          </div>
          <div ref={strip} className="branchList">
            {items.map((h) => {
              const title = h.id
                ? h.changes
                    .map((c) =>
                      c.key === 'recommendation' && c.to.join() === 'None'
                        ? 'Remove highlight'
                        : display(c.to),
                    )
                    .join(' + ')
                : 'Source'
              return (
                <button
                  key={h.id}
                  title={title}
                  aria-pressed={h.id === selected}
                  onClick={() => open(h.id)}
                >
                  <Icon name={h.id ? 'GitBranch' : 'PanelsTopLeft'} />
                  <span className="truncate">
                    {title}
                    <small>
                      {h.id
                        ? (h.stage === 'done'
                            ? h.parent
                              ? 'From #' + h.parent
                              : 'From source'
                            : status(h, state)) +
                          ' / #' +
                          h.id
                        : 'Screen ' + s.id}
                    </small>
                  </span>
                  <Icon name="ChevronRight" size={15} />
                </button>
              )
            })}
          </div>
        </div>
      </div>
      <div className="inspect">
        {!ready && !request.error && !request.data && (
          <Pending label="Loading alternative details" />
        )}
        {ready && (
          <div className="flex between inset designTitle">
            <div>
              <h2>{region.entry.name}</h2>
              <small>
                {active
                  ? (active.spec.engine === 'recipe'
                      ? 'Offline recipe'
                      : active.generation?.model || state.ai.label) +
                    ' / #' +
                    active.id
                  : parent
                    ? 'Branch from #' + parent.id
                    : 'Screen ' + s.id}
              </small>
            </div>
            {completed ? (
              <small className="flex caution">
                <Icon name="CircleDashed" />
                {{
                  partial: 'Partially verified',
                  issues: 'Issues found',
                  unverified: 'Unverified',
                }[active.verification?.status] || 'Unverified'}
              </small>
            ) : (
              <a className="link" href="/cf/export" download>
                Export designs <Icon name="Download" />
              </a>
            )}
          </div>
        )}
        {ready &&
          (completed ? (
            <Report
              key={active.id}
              run={active}
              back={back}
              branch={() => {
                event('branch')
                setFrom(active.id)
              }}
            />
          ) : active ? (
            <JobControls {...{ run: active, state, update, back }} />
          ) : (
            <Controls
              key={region.instance}
              {...{ data, region, parent, event, state }}
              back={() => setFrom(null)}
              generated={(ids, matrix) => {
                update()
                refresh()
                if (matrix) show(true)
                else open(ids.find(Boolean))
              }}
            />
          ))}
      </div>
      {grid && matrices.data?.length > 0 && (
        <Matrix
          data={data}
          matrices={matrices.data}
          history={history}
          open={open}
          close={() => show(false)}
        />
      )}
    </main>
  )
}
