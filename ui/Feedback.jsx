import { useState } from 'react'
import { Icon, Tool, Modal, Search, labelName, stamp, useData } from './shared'
import {
  count,
  percent,
  Workspace,
  Pending,
  Select,
  Records,
  Tabs,
  Table,
  useAction,
  Notice,
  useList,
  useKeys,
  OpenEditor,
  Highlights,
  Shortcuts,
  matches,
} from './Workbench'

function compare(rows, entries) {
  const sides = ['before', 'after'].map((k) =>
    rows.map((r) => r[k]).filter(Boolean),
  )
  const attributes = [
    ...new Set(sides.flat().flatMap((l) => Object.keys(l.attrs))),
  ]
  const distinct = (values) => [...new Set(values)].join(', ') || '—'
  const fields = [
    ['Annotations', ...sides.map((x) => x.length)],
    [
      'Entry',
      ...sides.map((x) => distinct(x.map((l) => labelName(entries, l.id)))),
    ],
    ...attributes.map((key) => [
      entries
        .find((e) => e.id === (rows[0].after || rows[0].before).id)
        ?.dims.find((d) => d.key === key)?.name || key,
      ...sides.map((x) =>
        distinct(x.flatMap((l) => l.attrs[key] || ['Unset'])),
      ),
    ]),
  ]
  return fields
    .filter(([k, a, b]) => k !== 'Entry' || a !== b)
    .sort((a, b) => Number(a[1] === a[2]) - Number(b[1] === b[2]))
    .map(([k, a, b]) => [
      k,
      a,
      <span className={b !== a ? 'blue' : ''}>{b}</span>,
    ])
}
function Correction({ group, entries, map, keys }) {
  const [id, pick] = useState(),
    [side, setSide] = useState(group.rows.some((r) => r.after) ? 1 : 0),
    [modal, show] = useState(false)
  const list = useList(
    Array.from(
      Map.groupBy(group.rows, (c) => c.edit),
      ([id, rows]) => ({ id, rows }),
    ),
    id,
    pick,
  )
  const { rows } = list.item,
    c = rows[0],
    screen = map.get(c.screen) || { source: 'Screen', image: c.image }
  const href = '#screen/' + c.screen,
    entry = typeof group.id === 'string' ? group.id : '?'
  useKeys({
    ...keys,
    ArrowLeft: () => list.move(-1),
    ArrowRight: () => list.move(1),
    Enter: () => {
      location.hash = href
    },
  })
  const polygons = rows
    .map((r) => (side ? r.after : r.before)?.p)
    .filter(Boolean)
  const fields = compare(rows, entries)
  return (
    <>
      <div className="flex evidenceTitle wrap">
        <div>
          <div className="flex">
            <h2>{screen.source}</h2>
            <small className="mono">#{c.screen}</small>
          </div>
          <p title={screen.view}>{screen.view?.replace(/&(?:amp;)+/g, '&')}</p>
        </div>
        <Tabs
          compact
          value={side}
          set={setSide}
          items={['Before', 'Reviewed']}
        />
        <OpenEditor href={href} />
      </div>
      <div className="inset">
        <Highlights screen={screen} polygons={polygons} />
      </div>
      <div className="flex sectionHead">
        <h3>{group.name}</h3>
        <small>{count(rows.length, 'correction')}</small>
        {entry !== '?' && (
          <a className="link push" href={'#codebook/' + entry}>
            View in codebook <Icon name="ArrowUpRight" />
          </a>
        )}
      </div>
      {list.items.length > 1 && (
        <div className="flex inset editNav">
          <Tool
            name="Left"
            label="Previous edit"
            disabled={!list.index}
            onClick={() => list.move(-1)}
          />
          <Select
            label="Revision"
            value={c.edit}
            items={Object.fromEntries(
              list.items.map((r) => [
                r.id,
                'Edit ' + r.id + ' / ' + map.get(r.rows[0].screen)?.source,
              ]),
            )}
            set={(v) => pick(+v)}
          />
          <Tool
            name="ChevronRight"
            label="Next edit"
            disabled={list.index === list.items.length - 1}
            onClick={() => list.move(1)}
          />
        </div>
      )}
      <Table
        head={['Comparison', 'Before', 'Reviewed']}
        rows={fields.slice(0, 3)}
      />
      {c.note && <p className="padded">{c.note}</p>}
      <div className="flex shortcuts historyFooter">
        <Icon name="History" />
        Edit {c.edit} · {stamp(c.created)}
        <button className="push textButton" onClick={() => show(true)}>
          View {count(rows.length, 'change')} <Icon name="ChevronRight" />
        </button>
      </div>
      {modal && (
        <Modal
          title={'Edit ' + c.edit + ' · ' + group.name}
          close={() => show(false)}
          wide
        >
          {rows.map((r, i) => (
            <article key={i}>
              <h3>
                {i + 1}. {r.types.join(', ')}
              </h3>
              <div className="pair">
                {[r.before, r.after].map((l, j) => (
                  <div key={j}>
                    <p>
                      {j ? 'Reviewed' : 'Before'} ·{' '}
                      {l ? labelName(entries, l.id) : 'No region'}
                    </p>
                    <Highlights screen={screen} polygons={l ? [l.p] : []} />
                  </div>
                ))}
              </div>
              <Table
                head={['Comparison', 'Before', 'Reviewed']}
                rows={compare([r], entries)}
              />
            </article>
          ))}
        </Modal>
      )}
    </>
  )
}
function Rules({ data, entries, refresh }) {
  const [current, set] = useState(null),
    { send, pending, error } = useAction(refresh)
  const rule = current?.rule
  return (
    <div className="padded stack">
      <p>
        Similar corrections on three screens suggest a rule. Only approved
        instructions are used in assisted reviews.
      </p>
      {data.rules.map((g) => (
        <article className="stack line" key={g.signature}>
          <div className="flex">
            <h3>{labelName(entries, g.pattern)}</h3>
            <small>{count(g.evidence.length, 'screen')}</small>
            <strong className="push">{g.state || 'Suggested'}</strong>
          </div>
          <p>{g.instruction}</p>
          <div className="flex wrap">
            <button onClick={() => set({ rule: g, approve: true })}>
              {g.id ? 'Edit and approve' : 'Review and approve'}
            </button>
            {g.state !== 'dismissed' && (
              <button onClick={() => set({ rule: g })}>
                {g.id ? 'Retire' : 'Dismiss'}
              </button>
            )}
          </div>
          <details>
            <summary>
              Supporting edits {g.id && ' · Rule version ' + g.id}
            </summary>
            <div className="flex wrap">
              {g.evidence.map((id) => (
                <a className="link" key={id} href={'#feedback/' + id}>
                  Edit {id}
                </a>
              ))}
            </div>
          </details>
        </article>
      ))}
      {!data.rules.length && (
        <div className="blank">No recurring corrections yet</div>
      )}
      {rule && (
        <Modal
          title={current.approve ? 'Approve guidance' : 'Remove guidance'}
          close={() => set(null)}
        >
          <form
            className="stack"
            onSubmit={(e) => {
              e.preventDefault()
              send(
                'rule',
                {
                  signature: rule.signature,
                  revision: rule.id || 0,
                  instruction: current.approve
                    ? e.currentTarget.elements.instruction.value
                    : rule.instruction,
                  state: current.approve ? 'accepted' : 'dismissed',
                },
                () => set(null),
              )
            }}
          >
            {current.approve ? (
              <label>
                Instruction for assisted reviews
                <textarea
                  name="instruction"
                  rows={5}
                  defaultValue={rule.instruction}
                  required
                  maxLength={500}
                />
              </label>
            ) : (
              <p>{rule.instruction}</p>
            )}
            <Notice error={error} />
            <button className="primary" disabled={pending}>
              {current.approve ? 'Approve rule' : 'Dismiss rule'}
            </button>
          </form>
        </Modal>
      )}
    </div>
  )
}
const metrics = [
  'Classification accuracy',
  'Mean polygon IoU',
  'Precision',
  'Recall',
  'Attribute accuracy',
  'Correction rate ↓',
]
function Evaluation({ data: d, refresh }) {
  const [action, set] = useState(''),
    [queued, confirm] = useState(false),
    { pending, error, send } = useAction(refresh)
  const automatic = action === 'auto-evaluate'
  return (
    <div className="padded stack">
      <h3>
        {count(d.held.length, 'reserved screen')} ·{' '}
        {count(d.paired, 'paired result')}
      </h3>
      <p>
        Reserve a screen when saving its first review. Its edits stay out of
        examples and rule suggestions. Scores use the latest human labels on
        screens with both predictions.
      </p>
      <div className="flex wrap">
        <button disabled={!d.held.length} onClick={() => set('evaluate')}>
          Run evaluation
        </button>
        <button onClick={() => set('auto-evaluate')}>
          {d.auto ? 'Disable' : 'Set up'} automatic evaluation
        </button>
      </div>
      {d.auto && <p>{count(25 - d.counter, 'revision')} until the next run</p>}
      {queued && (
        <a className="link" href="#pipeline">
          Check evaluation progress in Pipeline
        </a>
      )}
      {d.paired > 0 && (
        <Table
          head={['Metric', 'Consensus', 'Assisted', 'Change']}
          rows={metrics.map((m, i) => {
            const a = d.baseline[i],
              b = d.assisted[i]
            return [
              m,
              percent(a),
              percent(b),
              a == null || b == null ? '—' : ((b - a) * 100).toFixed(1) + ' pp',
            ]
          })}
        />
      )}
      {d.repeated > 0 && (
        <details>
          <summary>
            Progress since previous review · {count(d.repeated, 'screen')}
          </summary>
          <Table
            head={['Metric', 'Previous assisted', 'Latest assisted']}
            rows={metrics.map((m, i) => [
              m,
              percent(d.previous[i]),
              percent(d.latest[i]),
            ])}
          />
        </details>
      )}
      <details>
        <summary>Scoring method and reserved screens</summary>
        <p>
          Regions are matched one-to-one by strongest overlap at IoU ≥ 50%.
          Classification and IoU use matched regions. Precision and recall
          require a correct pattern. Attributes compare exact sets on correct
          matches. Correction rate divides changed and unmatched regions by all
          matched and unmatched regions. Lower is better. Initial labels may
          influence human reviews.
        </p>
        {d.held.map((r) => (
          <p key={r.id}>
            <a className="link" href={'#screen/' + r.id}>
              Screen #{r.id}
            </a>{' '}
            · {r.created ? stamp(r.created) : 'Awaiting assisted review'}
          </p>
        ))}
      </details>
      {action && (
        <Modal
          title={automatic ? 'Automatic evaluation' : 'Run evaluation'}
          close={() => set('')}
        >
          <p>
            {automatic && d.auto
              ? 'Stop scheduling automatic evaluations?'
              : (automatic
                  ? 'After every 25 revisions with corrections outside the evaluation set, queue'
                  : 'Queue') +
                ' an assisted review for each reserved screen with relevant feedback. Each review uses one AI call.'}
          </p>
          <Notice error={error} />
          <button
            disabled={pending}
            className="primary"
            onClick={() =>
              send(action, automatic ? { enabled: !d.auto } : {}, () => {
                confirm(!automatic)
                set('')
              })
            }
          >
            {automatic ? (d.auto ? 'Disable' : 'Enable') : 'Queue reviews'}
          </button>
        </Modal>
      )}
    </div>
  )
}
export default function Feedback({
  entries,
  screens,
  target,
  state,
  refresh,
  reload,
}) {
  const { data, error } = useData(
    'feedback',
    JSON.stringify([
      reload,
      state.version,
      screens.map((s) => [s.edits, s.assisted, s.excluded]),
    ]),
  )
  const [tab, setTab] = useState(0),
    [query, search] = useState(''),
    [screen, filter] = useState('all'),
    [mode, groupBy] = useState('entry'),
    [id, pick] = useState(),
    [inspect, setInspect] = useState(!!target),
    [asc, sort] = useState(false)
  const map = new Map(screens.map((s) => [s.id, s]))
  const history = (data?.history || []).filter(
    (c) => !target || c.edit === target,
  )
  const rows = history.filter(
    (c) =>
      (screen === 'all' || +screen === c.screen) &&
      matches(
        query,
        labelName(entries, (c.after || c.before).id),
        map.get(c.screen)?.source,
        c.note,
        c.edit,
      ),
  )
  const groups = Array.from(
    Map.groupBy(rows, (c) =>
      mode === 'entry' ? (c.after || c.before).id : c.edit,
    ),
    ([id, rows]) => ({
      id,
      name: mode === 'entry' ? labelName(entries, id) : 'Edit ' + id,
      rows,
      screens: new Set(rows.map((c) => c.screen)).size,
      added: rows.filter((c) => !c.before).length,
      removed: rows.filter((c) => !c.after).length,
    }),
  ).sort((a, b) => (asc ? 1 : -1) * (a.rows.length - b.rows.length))
  const list = useList(groups, id, pick),
    item = list.item
  return (
    <Workspace
      name="feedback"
      pending={
        !data && !error && <Pending label="Loading correction" preview />
      }
      inspect={inspect}
      setInspect={setInspect}
      detail={
        item && (
          <Correction
            key={mode + item.id}
            group={item}
            map={map}
            entries={entries}
            keys={tab ? {} : list.keys}
          />
        )
      }
    >
      <div className="flex indexTitle">
        <h1>Feedback</h1>
        {data && (
          <span title={data.active + ' active examples'}>
            {count(history.length, 'correction')}
          </span>
        )}
        <button className="push" onClick={refresh}>
          <Icon name="RefreshCw" />
          Refresh
        </button>
      </div>
      <Tabs
        items={['Correction history', 'Annotation rules', 'Evaluation']}
        value={tab}
        set={setTab}
      />
      {error ? (
        <div className="blank" role="alert">
          {error}
        </div>
      ) : !data && tab !== 0 ? (
        <Pending label="Loading feedback" />
      ) : tab === 1 ? (
        <Rules {...{ data, entries, refresh }} />
      ) : tab === 2 ? (
        <Evaluation {...{ data, refresh }} />
      ) : (
        <>
          <div className="flex workFilters">
            <Search placeholder="Search entries" value={query} set={search} />
            <Select
              label="Screen"
              value={screen}
              set={filter}
              items={{
                all: 'All screens',
                ...Object.fromEntries(
                  history.map((c) => [
                    c.screen,
                    map.get(c.screen)?.source + ' #' + c.screen,
                  ]),
                ),
              }}
            />
            <Select
              label="Group corrections"
              value={mode}
              set={groupBy}
              items={{ entry: 'By entry', edit: 'By edit' }}
            />
          </div>
          {!!target && (
            <a className="link inset" href="#feedback">
              Edit {target} · Show all revisions
            </a>
          )}
          <Records
            pending={!data && 'Loading corrections'}
            list={list}
            columns="1fr 16% 15% 18% 13%"
            className="numbers"
            resetKey={JSON.stringify([query, screen, mode, asc])}
            unit={mode === 'entry' ? 'entry' : 'edit'}
            head={[
              mode === 'entry' ? 'Entry' : 'Edit',
              'Screens',
              'Added',
              'Removed',
              <button className="flat" onClick={() => sort(!asc)}>
                Total {asc ? '↑' : '↓'}
              </button>,
            ]}
            open={() => setInspect(true)}
            empty="No matching corrections"
          >
            {(g) => (
              <>
                <span title={g.name}>{g.name}</span>
                <span className="mono">{g.screens}</span>
                <span className="mono blue">
                  {g.added ? '+' + g.added : '—'}
                </span>
                <span className="mono caution">
                  {g.removed ? '−' + g.removed : '—'}
                </span>
                <span
                  className="mono"
                  title={g.rows.length - g.added - g.removed + ' modified'}
                >
                  {g.rows.length}
                </span>
              </>
            )}
          </Records>
          <Shortcuts
            items={[
              ['↑ ↓', 'Select entry'],
              ['← →', 'Change edit'],
              ['Enter', 'Open editor'],
            ]}
          />
        </>
      )}
    </Workspace>
  )
}
