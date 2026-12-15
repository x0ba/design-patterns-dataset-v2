import { useState, useMemo, useEffect } from 'react'
import { Icon, Tool, Search, useData } from './shared'
import {
  Workspace,
  Pending,
  Records,
  Notice,
  Bar,
  Select,
  Highlights,
  useAction,
  useList,
  useKeys,
  matches,
  count,
} from './Workbench'

function Decision({ group: g, source, select, refresh, paused }) {
  const task = g.task,
    draft = JSON.parse(task?.payload || '{}'),
    busy = task && task.stage !== 'failed'
  const [name, setName] = useState(draft.name || g.name),
    [level, setLevel] = useState(draft.level || 'Auto'),
    [def, setDef] = useState(draft.def || g.reason)
  const { pending, error, send } = useAction(refresh)
  const decide = (state) =>
    send('review', { id: g.id, state, name, level, def })
  const sorted = g.sources.slice().sort((a, b) => b.rows.length - a.rows.length)
  const editable = g.state === 'open' && !busy
  return (
    <div className="column decisionPane">
      <div className="padded stack line">
        <h3>{g.entry?.name || 'Codebook entry'}</h3>
        {editable ? (
          <>
            <Notice error={error || task?.error} />
            <div className="flex">
              <label>
                Entry name
                <input value={name} onChange={(e) => setName(e.target.value)} />
              </label>
              <label>
                Level
                <Select
                  label="Level"
                  value={level}
                  set={setLevel}
                  items={{
                    Auto: 'Auto',
                    component: 'Component',
                    pattern: 'Pattern',
                    archetype: 'Archetype',
                  }}
                />
              </label>
            </div>
            <label>
              Definition
              <textarea
                rows={5}
                value={def}
                onChange={(e) => setDef(e.target.value)}
              />
            </label>
          </>
        ) : busy ? (
          <p role="status">
            {paused
              ? 'Pipeline paused.'
              : 'Checking for matches and coding linked regions…'}{' '}
            <a className="link" href={'#pipeline/' + task.id}>
              View job
            </a>
          </p>
        ) : g.entry ? (
          <>
            <a href={'#codebook/' + g.entry.id} className="link">
              View {g.entry.level} in codebook <Icon name="ArrowUpRight" />
            </a>
            <p>{g.entry.def}</p>
            {g.entry.dims.map((d) => (
              <div key={d.key}>
                <strong>{d.name}</strong> ·{' '}
                {d.sel === 'one' ? 'Single' : 'Multiple'} choice
                <p>{d.values.join(' · ')}</p>
              </div>
            ))}
          </>
        ) : (
          <p>Dismissed</p>
        )}
      </div>
      <div className="flex sectionHead line">
        <h3>Reports by source</h3>
        <small className="push">{count(g.rows.length, 'report')}</small>
      </div>
      <div className="sourceReportList">
        {sorted.map((x) => (
          <button
            key={x.id}
            aria-pressed={source === x}
            onClick={() => select(x.id)}
            title={x.name + ' #' + x.id}
          >
            <span className="truncate">
              {g.sources.some((other) => other !== x && other.name === x.name)
                ? '#' + x.id + ' · '
                : ''}
              {x.name}
            </span>
            <Bar value={x.rows.length / sorted[0].rows.length} />
            <span className="mono">{x.rows.length}</span>
          </button>
        ))}
      </div>
      {editable && (
        <>
          <p className="padded muted">
            Atlas checks for matches, generates dimensions and codes all linked
            regions. Original votes stay intact.
          </p>
          <div className="flex between actionFoot">
            <button disabled={pending} onClick={() => decide('dismissed')}>
              Dismiss group
            </button>
            <button
              className="primary"
              disabled={pending || !name.trim() || !def.trim()}
              onClick={() => decide('accepted')}
            >
              <Icon name="Check" />
              {task ? 'Retry acceptance' : 'Add to codebook'}
            </button>
          </div>
        </>
      )}
    </div>
  )
}

function Review({ list, refresh, paused, target }) {
  const g = list.item,
    [id, select] = useState(g.rows.find((r) => r.id === target)?.screen)
  const sources = useList(g.sources, id, select)
  const x = sources.item
  useKeys({
    ...list.keys,
    ArrowLeft: () => sources.move(-1),
    ArrowRight: () => sources.move(1),
    Enter: () => {
      location.hash = 'screen/' + x.id
    },
  })
  return (
    <>
      <div className="flex proposalHead line">
        <h2 className="truncate" title={g.title}>
          {g.title}
        </h2>
        <small>{count(g.sources.length, 'screen')}</small>
        <small>{count(g.rows.length, 'report')}</small>
        <button
          className="push"
          disabled={!list.index}
          onClick={() => list.move(-1)}
          aria-label="Previous group"
        >
          <Icon name="ArrowLeft" />
          <span>Previous group</span>
        </button>
        <button
          disabled={list.index + 1 === list.items.length}
          onClick={() => list.move(1)}
          aria-label="Next group"
        >
          <span>Next group</span>
          <Icon name="ChevronRight" />
        </button>
      </div>
      <div className="reviewGrid">
        <div className="column reportPane">
          <div className="flex sectionHead">
            <select
              aria-label="Example screen"
              value={x.id}
              onChange={(e) => select(+e.target.value)}
            >
              {g.sources.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} / #{s.id}
                </option>
              ))}
            </select>
            <Tool
              name="Left"
              label="Previous screen"
              className="flat push"
              disabled={!sources.index}
              onClick={() => sources.move(-1)}
            />
            <span>
              {sources.index + 1} of {g.sources.length}
            </span>
            <Tool
              name="ChevronRight"
              label="Next screen"
              className="flat"
              disabled={sources.index === g.sources.length - 1}
              onClick={() => sources.move(1)}
            />
          </div>
          <div className="inset">
            <Highlights
              screen={{ source: x.name, image: x.rows[0].image }}
              polygons={[...new Set(x.rows.map((r) => r.region))].map((p) =>
                JSON.parse(p),
              )}
            />
          </div>
          <div className="flex sectionHead line">
            <h3>Original reports</h3>
            <small>{x.rows.length}</small>
            <a className="link push" href={'#screen/' + x.id}>
              Open screen <Icon name="ArrowUpRight" size={15} />
            </a>
          </div>
          <div className="listing" key={x.id}>
            {x.rows.map((r) => (
              <article key={r.id} className="padded line">
                <div className="flex between">
                  <strong>{r.name}</strong>
                  <small>
                    {r.rater < 0
                      ? 'Assisted'
                      : r.rater
                        ? 'Rater ' + r.rater
                        : 'Human'}
                  </small>
                </div>
                <p className="muted">{r.reason}</p>
                {Object.entries(JSON.parse(r.attrs || '{}')).map(([k, v]) => (
                  <p key={k}>
                    {g.entry?.dims.find((d) => d.key === k)?.name || k} ·{' '}
                    {v.join(', ')}
                  </p>
                ))}
              </article>
            ))}
          </div>
        </div>
        <Decision
          key={g.task?.id || 0}
          group={g}
          source={x}
          select={select}
          refresh={refresh}
          paused={paused}
        />
      </div>
    </>
  )
}

export default function Proposals({ state, screens, target, refresh, reload }) {
  const { data, error } = useData(
    'proposals',
    JSON.stringify([
      state.version,
      state.matching,
      state.reports,
      state.open,
      state.proposalTasks,
      reload,
    ]),
  )
  const groups = useMemo(() => {
    const map = new Map(screens.map((s) => [s.id, s.source]))
    return (data || []).map((g) => {
      const rows = [g, ...g.related],
        entry = g.state === 'accepted' ? JSON.parse(g.entry) : null
      const sources = Array.from(
        Map.groupBy(rows, (r) => r.screen),
        ([id, rows]) => ({ id, name: map.get(id) || rows[0].repo, rows }),
      )
      return { ...g, rows, entry, title: entry?.name || g.name, sources }
    })
  }, [screens, data])
  const initial =
    target && groups.find((g) => g.rows.some((r) => r.id === target))
  const [status, setStatus] = useState(),
    [minimum, limit] = useState('0'),
    [query, search] = useState(''),
    [id, pick] = useState(),
    [inspect, setInspect] = useState(!!target)
  const filter = status || initial?.state || 'open'
  const shown = groups.filter(
    (g) =>
      g.state === filter &&
      g.rows.length >= +minimum &&
      (!query ||
        matches(
          query,
          g.title,
          ...g.sources.map((s) => s.name),
          ...g.rows.flatMap((r) => [r.name, r.reason]),
        )),
  )
  const list = useList(shown, id ?? initial?.id, pick)
  // Keep the review draft attached to its group as new groups arrive.
  useEffect(() => {
    if (list.item) pick(list.item.id)
  }, [list.item?.id])
  const failed = state.proposalTasks.find((t) => t.stage === 'failed')
  const loading = !data && !error
  return (
    <Workspace
      name="proposals"
      pending={
        loading && (
          <div className="reviewGrid">
            <div className="reportPane">
              <Pending label="Loading proposal" preview />
            </div>
            <Pending label="Loading decision" />
          </div>
        )
      }
      inspect={inspect}
      setInspect={setInspect}
      detail={
        list.item && (
          <Review
            key={list.item.id}
            list={list}
            target={target}
            refresh={refresh}
            paused={state.paused}
          />
        )
      }
    >
      <div className="flex indexTitle">
        <h1>Proposals</h1>
        {data && count(shown.length, 'group')}
      </div>
      <div className="flex workFilters">
        <Search placeholder="Find proposal" value={query} set={search} />
        <Select
          label="Proposal status"
          items={{ open: 'Open', accepted: 'Accepted', dismissed: 'Dismissed' }}
          value={filter}
          set={setStatus}
        />
        <Select
          label="Minimum reports"
          items={{
            0: 'All reports',
            2: '2+ reports',
            5: '5+ reports',
            10: '10+ reports',
            20: '20+ reports',
          }}
          value={minimum}
          set={limit}
        />
      </div>
      <Notice error={error || null}>
        {failed && (
          <>
            Some reports could not be processed.{' '}
            <a href={'#pipeline/' + failed.id}>View failed job</a>
          </>
        )}
      </Notice>
      {filter === 'open' && state.matching > 0 && (
        <div className="pendingReports inset muted">
          {count(state.matching, 'report')} awaiting grouping.{' '}
          <a className="link" href="#pipeline">
            {state.paused ? 'Pipeline paused' : 'View pipeline'}
          </a>
        </div>
      )}
      <Records
        list={list}
        columns="1fr 21% 21%"
        head={['Proposal', 'Screens', 'Reports']}
        className="numbers"
        unit="group"
        resetKey={JSON.stringify([query, filter, minimum])}
        pending={loading && 'Loading proposals'}
        empty={error ? 'Proposals unavailable' : 'No matching groups'}
        open={() => setInspect(true)}
      >
        {(g) => (
          <>
            <span title={g.title}>
              {g.title}
              {g.task && (
                <small className="taskHint">
                  {g.task.stage === 'failed'
                    ? 'Needs attention'
                    : 'Processing…'}
                </small>
              )}
            </span>
            <span className="mono">{g.sources.length}</span>
            <span className="mono">{g.rows.length}</span>
          </>
        )}
      </Records>
    </Workspace>
  )
}
