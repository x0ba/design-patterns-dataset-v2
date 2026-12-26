import { memo, useMemo, useState } from 'react'
import ImportBatch from './ImportBatch'
import {
  Snapshot,
  Icon,
  Search,
  useData,
  shot,
  stamp,
  labelName,
} from './shared'
import {
  Workspace,
  Pending,
  Records,
  Notice,
  Bar,
  Tabs,
  Select,
  Table,
  Shortcuts,
  useAction,
  useList,
  useKeys,
  batchNames,
  matches,
  count,
  percent,
} from './Workbench'
const tasks = {
  import: 'Import',
  proposal: 'Proposals',
  rate: 'Rating',
  quality: 'Quality',
  setup: 'Setup',
  capture: 'Capture',
  assist: 'Assisted',
  web: 'Web',
  discover: 'Discovery',
  counterfactual: 'Design',
}
const stages = {
  queued: 'Queued',
  running: 'Running',
  failed: 'Failed',
  cancelled: 'Cancelled',
  done: 'Done',
}
const fmt = (t) => new Date(t).toISOString().slice(11, 19)
const sum = (rows, k) => rows.reduce((n, r) => n + r[k], 0)
const time = (t) =>
  new Date(t).toLocaleString('en-GB', {
    timeZone: 'UTC',
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  }) + ' UTC'
function Limits({ state, setTab }) {
  const windows = Object.entries(state.quota?.unifiedWindows || {})
  return (
    <div className="line">
      <div className="sectionHead flex">
        <h3>{state.ai.provider === 'codex' ? 'Codex' : 'Claude'} limits</h3>
        {setTab && (
          <button className="push textButton" onClick={() => setTab(3)}>
            Usage details <Icon name="ChevronRight" />
          </button>
        )}
      </div>
      {windows.map(([name, w]) => (
        <div className="limitWindow inset" key={name}>
          <div className="flex wrap">
            <strong>
              {{ five_hour: '5 hours', seven_day: '7 days' }[name] ||
                name.replaceAll('_', ' ')}
            </strong>
            <span
              className={'mono ' + (w.utilization >= 0.9 ? 'caution' : 'muted')}
            >
              {Math.round(100 * w.utilization)}% used
            </span>
            <small className="push">Resets {time(w.resetsAt * 1000)}</small>
          </div>
          <Bar
            value={w.utilization}
            color={w.utilization >= 0.9 ? '#ce831d' : undefined}
          />
        </div>
      ))}
      {!windows.length && (
        <p className="padded muted">No usage limits reported yet.</p>
      )}
    </div>
  )
}
function Progress({ batch: b, setTab }) {
  if (!b) return null
  return (
    <div>
      <div className="sectionHead flex">
        <h3>Batch progress</h3>
        <button className="textButton push" onClick={() => setTab(1)}>
          View batches <Icon name="ChevronRight" />
        </button>
      </div>
      <div className="flex inset wrap">
        <strong>{batchNames[b.kind]}</strong>
        <small className="push">Started {time(b.batch)}</small>
      </div>
      <div className="padded">
        {[
          ['Selected', b.selected],
          ['Ready', b.ready],
          ['Fully labeled', b.labeled],
        ].map(([name, n]) => (
          <div key={name} className="batchLine">
            <span>{name}</span>
            <Bar
              value={n / b.requests}
              color={n === b.requests ? undefined : 'var(--ink)'}
            />
            <span className="mono">
              {n} / {b.requests}
            </span>
            <span className="mono muted">
              {Math.round((100 * n) / b.requests)}%
            </span>
          </div>
        ))}
      </div>
    </div>
  )
}
function Job({ job: j, state, change, refresh }) {
  const { pending, error, send } = useAction(refresh)
  const status =
    j.stage === 'queued'
      ? state.paused && j.kind !== 'counterfactual'
        ? 'Paused'
        : state.until > Date.now() && j.usesAI
          ? 'Waiting for quota'
          : j.due > Date.now()
            ? 'Waiting for retry'
            : 'Queued'
      : stages[j.stage]
  const batch = state.batches.find((b) => b.batch === j.batch)
  return (
    <>
      <div className="flex jobHeading inset">
        <h2>{tasks[j.kind] || j.kind} job</h2>
        <span className="mono muted">#{j.id}</span>
        <span
          className={
            'flex push ' +
            (j.stage === 'done'
              ? 'good'
              : j.stage === 'running'
                ? 'blue'
                : 'caution')
          }
        >
          <Icon name={j.stage === 'done' ? 'CircleCheck' : 'Clock3'} />
          {status}
        </span>
      </div>
      <div className="flex jobTarget inset line">
        {j.screen && <Snapshot src={shot(j.screen)} />}
        <div>
          <div className="flex">
            <h3>{j.name}</h3>
            {j.screen && <small className="mono">#{j.target}</small>}
          </div>
          {j.screen && (
            <p className="muted truncate" title={j.screen.view}>
              {j.screen.view}
            </p>
          )}
          {j.focus && <p>Seeking {j.focus}</p>}
          {j.href && (
            <a href={j.href} className="link">
              {j.kind === 'proposal'
                ? 'Open proposals'
                : j.kind === 'counterfactual'
                  ? 'Open design'
                  : 'Open screen'}{' '}
              <Icon name="ArrowUpRight" />
            </a>
          )}
        </div>
      </div>
      <div className="flex between jobInfo inset line wrap">
        {j.rater && (
          <span>
            Rater <b className="mono">{j.rater} of 3</b>
          </span>
        )}
        <span>
          Attempts <b className="mono">{j.tries}</b>
        </span>
        <span title={time(j.created)}>
          Queued at <b className="mono">{fmt(j.created)} UTC</b>
        </span>
      </div>
      {(j.error || j.stage === 'failed') && (
        <div className="padded line stack">
          <details open={j.stage === 'failed'}>
            <summary>
              {j.stage === 'failed' ? 'Failure details' : 'Last message'}
            </summary>
            <p>{j.error}</p>
          </details>
          {j.stage === 'failed' && (
            <button
              disabled={pending}
              onClick={() => send('retry', { id: j.id })}
            >
              <Icon name="RefreshCw" />
              Retry job
            </button>
          )}
          <Notice error={error} />
        </div>
      )}
      <Limits state={state} setTab={change} />
      <div className="flex inset queueSummary muted line">
        <Icon name="CircleDashed" />
        {state.jobs
          .filter((g) => g.stage === 'queued')
          .map((g) =>
            count(
              g.n,
              (g.kind === 'proposal'
                ? 'proposal'
                : (tasks[g.kind] || g.kind).toLowerCase()) + ' job',
            ),
          )
          .join(' · ') || 'No queued jobs'}
      </div>
      <Progress batch={batch} setTab={change} />
      <Shortcuts
        items={[
          ['↑ ↓', 'Select job'],
          ['/', 'Search'],
          ...(j.href ? [['Enter', 'Open target']] : []),
        ]}
      />
    </>
  )
}
function Reporting({ tab, state, batch, setBatch, change, refresh }) {
  const { data, error } = useData(tab === 2 && 'setup-report', state)
  const [importing, showImport] = useState(false)
  if (tab === 1) {
    const completed = new Map()
    for (const s of state.screens) {
      if (!s.sourceId || s.excluded || !s.done || s.raters !== 3) continue
      for (const id of new Set([s.batch, s.curatedBatch, s.transferBatch])) {
        if (id) completed.set(id, (completed.get(id) || 0) + 1)
      }
    }
    return (
      <div className="listing">
        {state.batchTransfer && (
          <div className="flex wrap padded">
            <button onClick={() => showImport(true)}>Import batch</button>
            <small>Export includes only screens with all three ratings.</small>
          </div>
        )}
        {importing && (
          <ImportBatch
            state={state}
            refresh={refresh}
            close={() => showImport(false)}
          />
        )}
        <p className="padded muted">
          Across all batches · {sum(state.batches, 'selected')} selected ·{' '}
          {sum(state.batches, 'ready')} ready · {sum(state.batches, 'labeled')}{' '}
          fully labeled
        </p>
        <Table
          head={[
            'Created',
            'Source',
            ...(state.batchTransfer ? ['Results'] : []),
            'Requested',
            'Selected',
            'Ready',
            'Labeled',
          ]}
          rows={state.batches.map((b) => [
            <button
              className="textButton"
              aria-pressed={+batch === b.batch}
              onClick={() => {
                setBatch(String(b.batch))
                change(0)
              }}
            >
              {stamp(b.batch)}
            </button>,
            batchNames[b.kind] ?? 'Legacy import',
            ...(state.batchTransfer
              ? [
                  completed.has(b.batch) ? (
                    <a
                      className="link"
                      download
                      href={'/batch-export?batch=' + b.batch}
                    >
                      Export {count(completed.get(b.batch), 'screen')}
                    </a>
                  ) : (
                    '—'
                  ),
                ]
              : []),
            b.requests ?? '—',
            b.selected,
            b.ready,
            b.labeled,
          ])}
        />
      </div>
    )
  }
  if (tab === 2)
    return data ? (
      <div className="listing">
        <p className="padded muted">
          {data.recovered} of {data.failed} previously failed repositories
          rendered in a later attempt. Quality approval is tracked separately.
        </p>
        <Table
          head={[
            'Repository',
            'Attempts',
            'Last stage',
            'Quality passed',
            'Input tokens',
            'Output tokens',
          ]}
          rows={data.rows.map((r) => [
            r.repo,
            r.attempts,
            r.detail ? (
              <details>
                <summary>{r.phase}</summary>
                {r.detail}
              </details>
            ) : (
              r.phase
            ),
            r.passed ? 'Yes' : '—',
            r.input.toLocaleString(),
            r.output.toLocaleString(),
          ])}
        />
      </div>
    ) : error ? (
      <p className="padded" role="alert">
        {error}
      </p>
    ) : (
      <Pending label="Loading setup attempts" />
    )
  const { total, cached, output } = state.usage
  return (
    <div className="listing">
      <Limits state={state} />
      <h3 className="padded">Saved responses across providers</h3>
      <Table
        head={['Input tokens', 'Cached', 'Output tokens']}
        rows={[
          [
            (total || 0).toLocaleString(),
            percent(total ? cached / total : 0),
            (output || 0).toLocaleString(),
          ],
        ]}
      />
      <p className="padded muted">
        Includes setup, quality checks, ratings, proposal processing and
        assisted reviews.
      </p>
    </div>
  )
}
const BatchSelect = memo(function BatchSelect({ batches, value, set }) {
  const items = useMemo(
    () => ({
      all: 'All batches',
      ...Object.fromEntries(batches.map((b) => [b.batch, stamp(b.batch)])),
    }),
    [batches],
  )
  return <Select label="Batch" items={items} value={value} set={set} />
})

export default function Pipeline({
  screens,
  entries,
  state,
  refresh,
  target,
  batches,
}) {
  const { data, error } = useData('jobs', state),
    pause = useAction(refresh)
  const total = (stage) =>
    sum(
      state.jobs.filter((j) => j.stage === stage),
      'n',
    )
  const [tab, setTab] = useState(batches ? 1 : 0),
    [stage, status] = useState(
      target
        ? 'all'
        : total('failed')
          ? 'failed'
          : total('queued')
            ? 'queued'
            : 'all',
    ),
    [kind, task] = useState('all'),
    [batch, setBatch] = useState('all'),
    [q, search] = useState(''),
    [id, pick] = useState(target),
    [inspect, setInspect] = useState(!!target),
    [asc, sort] = useState(false)
  const jobs = useMemo(() => {
    const map = new Map(screens.map((s) => [s.id, s]))
    return (data || []).map((j) => {
      const payload = JSON.parse(j.payload || '{}')
      const screen =
        ['rate', 'assist', 'quality', 'counterfactual'].includes(j.kind) &&
        map.get(+j.target)
      const source =
        j.kind === 'web' && state.catalog.find((s) => s.id === payload.id)
      const name = screen?.source || source?.company || j.target
      const href =
        j.kind === 'proposal'
          ? '#proposals/' + (payload.id || '')
          : j.kind === 'counterfactual'
            ? '#design/' + j.target + '//' + j.id
            : screen
              ? '#screen/' + screen.id
              : ''
      return {
        ...j,
        screen,
        name,
        href,
        usesAI:
          ['quality', 'rate', 'setup', 'assist', 'proposal'].includes(j.kind) ||
          (j.kind === 'counterfactual' && payload.engine !== 'recipe'),
        rater: payload.rater,
        focus: payload.focus && labelName(entries, payload.focus),
      }
    })
  }, [data, screens, entries, state.catalog])
  const rows = useMemo(
    () =>
      jobs
        .filter(
          (j) =>
            (stage === 'all' || j.stage === stage) &&
            (kind === 'all' || j.kind === kind) &&
            (batch === 'all' || +batch === j.batch) &&
            matches(
              q,
              '#' + j.id,
              j.target,
              j.name,
              j.focus,
              j.kind,
              tasks[j.kind],
              j.stage,
              j.error,
            ),
        )
        .sort((a, b) => (asc ? a.id - b.id : b.id - a.id)),
    [jobs, stage, kind, batch, q, asc],
  )
  const defaultRating =
    stage === 'queued' && rows.slice(0, 10).find((j) => j.screen)
  const list = useList(rows, id || defaultRating?.id, pick),
    j = list.item
  useKeys(
    tab
      ? {}
      : {
          ...list.keys,
          Enter: () => {
            if (j?.href) location.hash = j.href
          },
        },
  )
  const change = (n) => {
    setTab(n)
    setInspect(false)
  }
  const waiting = state.until > Date.now()
  return (
    <Workspace
      name="pipeline"
      pending={!data && !error && <Pending label="Loading job" />}
      inspect={inspect}
      setInspect={setInspect}
      detail={j && <Job key={j.id} job={j} {...{ state, change, refresh }} />}
    >
      <div className="flex indexTitle">
        <h1>Pipeline</h1>
        <span>
          {total('queued')} queued · {total('running')} running ·{' '}
          {total('failed')} failed
        </span>
        <button
          className="push"
          disabled={pause.pending}
          title="Design jobs run even when the pipeline is paused"
          onClick={() => pause.send('pause', { pause: !state.paused })}
        >
          <Icon name={state.paused ? 'Play' : 'Pause'} />
          {state.paused ? 'Resume' : 'Pause'} pipeline
        </button>
      </div>
      <Notice error={pause.error || error}>
        {waiting && (
          <div className="flex wrap">
            <Icon name="Clock3" />
            <strong>
              {state.reason?.split(' · ')[0] ||
                state.ai.label + ' rate limit reached'}
            </strong>{' '}
            Next check at {fmt(state.until).slice(0, 5)} UTC.
            <button className="push textButton" onClick={() => change(3)}>
              View usage <Icon name="ChevronRight" />
            </button>
          </div>
        )}
      </Notice>
      {state.discoveryUntil > Date.now() && (
        <Notice>
          GitHub discovery resumes after {time(state.discoveryUntil)}.
        </Notice>
      )}
      <Tabs
        value={tab}
        set={change}
        items={['Job queue', 'Batches', 'Setup attempts', 'Usage']}
      >
        <button className="push" onClick={refresh}>
          <Icon name="RefreshCw" />
          Refresh
        </button>
      </Tabs>
      {tab ? (
        <Reporting
          {...{ tab, state, batch, change, refresh }}
          setBatch={(b) => {
            setBatch(b)
            status('all')
            task('all')
            search('')
            pick(null)
          }}
        />
      ) : (
        <>
          <div className="flex workFilters">
            <Search
              placeholder="Search by job, screen or source"
              value={q}
              set={search}
            />
            <Select
              label="Job status"
              items={{ all: 'All jobs', ...stages }}
              value={stage}
              set={status}
            />
            <Select
              label="Task"
              value={kind}
              set={task}
              items={{ all: 'All tasks', ...tasks }}
            />
            <BatchSelect
              batches={state.batches}
              value={batch}
              set={setBatch}
            />
          </div>
          <Records
            list={list}
            className="rightNumbers jobsList"
            columns="10% 15% 31% 10% 14% 20%"
            head={[
              <button
                className="flat"
                onClick={() => {
                  sort(!asc)
                  pick(null)
                }}
              >
                Job {asc ? '↑' : '↓'}
              </button>,
              'Task',
              'Target',
              'Rater',
              stage === 'all' ? 'Status' : 'Attempts',
              'Queued (UTC)',
            ]}
            resetKey={JSON.stringify([q, stage, kind, batch, asc])}
            unit={(stage === 'all' ? '' : stage + ' ') + 'job'}
            open={() => setInspect(true)}
            pending={!data && !error && 'Loading jobs'}
            empty={error ? 'Jobs unavailable' : 'No matching jobs'}
          >
            {(r) => (
              <>
                <span className="mono muted">#{r.id}</span>
                <span>{tasks[r.kind] || r.kind}</span>
                <span title={r.name}>
                  <strong>{r.name}</strong>
                  {r.screen && <small className="mono"> #{r.target}</small>}
                </span>
                <span className="mono">{r.rater || '—'}</span>
                <span className={stage === 'all' ? '' : 'mono muted'}>
                  {stage === 'all' ? stages[r.stage] : r.tries}
                </span>
                <span className="mono" title={time(r.created)}>
                  {fmt(r.created)}
                </span>
              </>
            )}
          </Records>
        </>
      )}
    </Workspace>
  )
}
