import { useMemo, useState } from 'react'
import { Snapshot, Icon, Modal, shot, useData, labelName } from './shared'
import { evidence, matchEvidence } from './evidence.mjs'
import {
  count,
  Workspace,
  Pending,
  Records,
  OpenEditor,
  Tabs,
  Select,
  Highlights,
  Shortcuts,
  Bar,
  useKeys,
  useList,
  kinds,
  percent,
  Table,
} from './Workbench'

const alpha = (n) => (n == null ? '—' : n.toFixed(3))
const regions = (s, counts) => counts?.[s.id] ?? s.labels
function Summary({ stats: a, show }) {
  if (!a)
    return (
      <div
        className="metrics flex loadSurface"
        role="status"
        aria-label="Loading agreement"
      >
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="stack">
            <span className="loadBlock" style={{ width: '78%' }} />
            <span className="loadBlock" style={{ width: '48%', height: 22 }} />
          </div>
        ))}
      </div>
    )
  const groups = [
    a.classified,
    a.unclassified,
    a.n - a.classified - a.unclassified,
  ]
  return (
    <div className="metrics flex">
      {[
        ['Krippendorff’s α', alpha(a.alpha)],
        ['Observed agreement', percent(a.observed)],
        ['Regions', a.n.toLocaleString()],
      ].map(([name, value]) => (
        <div key={name}>
          <small>{name}</small>
          <h2>{value}</h2>
        </div>
      ))}
      <div>
        <small>Machine consensus</small>
        <div className="distributionBar">
          {groups.map((n, i) => (
            <i key={i} style={{ flex: n }} />
          ))}
        </div>
        <button
          className="textButton"
          onClick={() => show('Machine consensus')}
        >
          View breakdown <Icon name="ChevronDown" size={14} />
        </button>
      </div>
    </div>
  )
}
function Votes({ screen, entries, keys }) {
  const { data, error } = useData(
    'screen?id=' + screen.id + '&compact=1',
    JSON.stringify(screen),
  )
  const [tab, setTab] = useState(0),
    [id, setId] = useState(null)
  const units = evidence(data?.report).map((u) => ({ ...u, id: u.number }))
  const differences = units.filter((u) => new Set(u.votes).size > 1)
  const list = useList(tab ? units : differences, id, setId),
    unit = list.item
  const candidate = unit?.indices
    .map((i, k) => data.ratings.find((r) => r.rater === k + 1)?.labels?.[i])
    .find(Boolean)
  const polygon = unit?.label?.p || candidate?.p
  const index = unit
    ? matchEvidence(data.labels, units).findIndex((u) => u === unit)
    : -1
  const href =
    '#screen/' +
    screen.id +
    (unit ? '/' + (index < 0 ? 'vote-' + unit.number : index) : '')
  useKeys({
    ...keys,
    ArrowLeft: () => list.move(-1),
    ArrowRight: () => list.move(1),
    Enter: () => {
      location.hash = href
    },
  })
  return (
    <>
      <div className="flex evidenceTitle">
        <div>
          <div className="flex">
            <h2 title={screen.source}>{screen.source}</h2>
            <small className="mono">#{screen.id}</small>
          </div>
          <p title={screen.view}>{screen.view}</p>
        </div>
        <OpenEditor href={href} />
      </div>
      <div className="inset voteImage">
        <Highlights screen={screen} polygons={polygon ? [polygon] : []} dim />
      </div>
      {error ? (
        <div className="blank" role="alert">
          {error}
        </div>
      ) : (
        <>
          <Tabs
            items={[
              'Disagreements ' + (data ? differences.length : ''),
              'All regions ' + (data ? units.length : ''),
            ]}
            value={tab}
            set={(n) => {
              setTab(n)
              setId(null)
            }}
          />
          <Records
            pending={!data && 'Loading ratings'}
            list={list}
            columns="14% repeat(3,minmax(0,1fr))"
            head={['Region', 'Rater 1', 'Rater 2', 'Rater 3']}
            resetKey={tab}
            unit={tab ? 'region' : 'disagreement'}
            empty="No disagreements recorded"
          >
            {(u) => (
              <>
                <span className="mono">{u.number + 1}</span>
                {u.votes.map((v, i) => {
                  const name = labelName(entries, v)
                  return (
                    <span
                      key={i}
                      title={name}
                      className={
                        v === '∅' || u.votes.filter((x) => x === v).length === 1
                          ? 'caution'
                          : ''
                      }
                    >
                      {name}
                    </span>
                  )
                })}
              </>
            )}
          </Records>
        </>
      )}
      <Shortcuts
        items={[
          ['↑ ↓', 'Select screen'],
          ['← →', 'Select region'],
          ['Enter', 'Open editor'],
        ]}
      />
    </>
  )
}
function Breakdown({ tab, stats, entries }) {
  const dimension = tab === 1
  const items = (dimension ? stats.dimensions : stats.versions)
    .slice()
    .sort((a, b) => b.n - a.n)
  return (
    <div className="listing">
      {dimension && (
        <p className="padded muted">
          For consensus entries, ratings with at least one recorded value are
          compared using MASI distance. Partial overlap receives partial credit.
        </p>
      )}
      <Table
        head={[
          dimension ? 'Entry and dimension' : 'Codebook version',
          'Regions',
          'Observed agreement',
          'α',
        ]}
        rows={items.map((r) => {
          const [id, key] = r.name.split('/'),
            entry = entries.find((e) => e.id === id)
          return [
            dimension ? (
              <a className="link" href={'#codebook/' + id}>
                {entry?.name || id} /{' '}
                {entry?.dims.find((d) => d.key === key)?.name || key}
              </a>
            ) : (
              <span title={id} className="mono">
                {id.slice(0, 12)}
              </span>
            ),
            r.n,
            percent(r.observed),
            alpha(r.alpha),
          ]
        })}
      />
      {!items.length && <div className="blank">No ratings available</div>}
    </div>
  )
}
export default function Agreement({ screens, entries }) {
  const { data: a, error } = useData('agreement', screens)
  const [kind, setKind] = useState('all'),
    [tab, setTab] = useState(0),
    [show, modal] = useState(''),
    [inspect, setInspect] = useState(false),
    [id, pick] = useState(),
    [sort, order] = useState(['alpha', 1])
  const rated = useMemo(
    () => screens.filter((s) => s.done && !s.excluded),
    [screens],
  )
  const [key, direction] = sort
  const regionCounts = a?.regionCounts
  const sortCounts = key === 'n' ? regionCounts : undefined
  const rows = useMemo(() => {
    const value = (s) => (key === 'n' ? regions(s, sortCounts) : s[key])
    return rated
      .filter((s) => kind === 'all' || s.kind === kind)
      .sort((left, right) => {
        const x = value(left),
          y = value(right)
        if (x == null || y == null) return Number(x == null) - Number(y == null)
        return direction * (typeof x === 'string' ? x.localeCompare(y) : x - y)
      })
  }, [rated, kind, key, direction, sortCounts])
  const list = useList(rows, id, pick)
  const head = [
    ['id', 'ID'],
    ['source', 'Source'],
    ['view', 'Screen'],
    ['n', regionCounts ? 'Regions' : 'Labels'],
    [
      'observed',
      <>
        Observed<span className="fullHeading"> agreement</span>
      </>,
    ],
    ['alpha', 'α'],
  ].map(([k, name]) => (
    <button
      className="flat"
      onClick={() => {
        order([k, k === key ? -direction : 1])
        pick(null)
      }}
    >
      {name}
      {key === k ? (direction > 0 ? ' ↑' : ' ↓') : ''}
    </button>
  ))
  const s = list.item
  return (
    <Workspace
      name="agreement"
      inspect={inspect}
      setInspect={setInspect}
      detail={
        s && <Votes key={s.id} screen={s} entries={entries} keys={list.keys} />
      }
    >
      <div className="flex indexTitle">
        <h1>Agreement</h1>
        <span>{count(rated.length, 'rated screen')}</span>
        <button className="push" onClick={() => modal('How agreement works')}>
          <Icon name="BookOpen" />
          How it works
        </button>
      </div>
      {error ? (
        <div className="blank" role="alert">
          {error}
        </div>
      ) : (
        <>
          <Summary stats={a} show={modal} />
          <Tabs
            items={['By screen', 'By dimension', 'By codebook version']}
            value={tab}
            set={setTab}
          >
            {!tab && (
              <div className="push">
                <Select
                  label="Source type"
                  value={kind}
                  set={(v) => {
                    setKind(v)
                    pick(null)
                  }}
                  items={{ all: 'All sources', ...kinds }}
                />
              </div>
            )}
          </Tabs>
          {tab && !a ? (
            <Pending label="Loading agreement breakdown" />
          ) : tab ? (
            <Breakdown tab={tab} stats={a} entries={entries} />
          ) : (
            <Records
              list={list}
              className="agreementList"
              columns="8% 24% 20% 11% 25% 12%"
              head={head}
              unit="screen"
              resetKey={JSON.stringify([kind, key, direction])}
              open={() => setInspect(true)}
              empty="No rated screens for this source"
            >
              {(r) => (
                <>
                  <span className="mono muted">{r.id}</span>
                  <span className="flex sourceCell">
                    <Snapshot loading="lazy" src={shot(r, 112)} />
                    <strong title={r.source}>{r.source}</strong>
                  </span>
                  <span title={r.view}>{r.view}</span>
                  <span className="mono" title={r.gaps + ' open proposals'}>
                    {regions(r, regionCounts) ?? '—'}
                  </span>
                  <span
                    className={
                      'flex mono ' +
                      (r.observed != null && r.observed < 0.5 ? 'caution' : '')
                    }
                  >
                    <Bar value={r.observed} />
                    {percent(r.observed)}
                  </span>
                  <span className="mono">{alpha(r.alpha)}</span>
                </>
              )}
            </Records>
          )}
          {show && (
            <Modal title={show} close={() => modal('')}>
              {show === 'Machine consensus' ? (
                <Table
                  head={['Outcome', 'Regions', 'Share']}
                  rows={[
                    [a.classified, 'Codebook labels'],
                    [a.unclassified, 'Unclassified'],
                    [a.n - a.classified - a.unclassified, 'No majority'],
                  ].map(([n, name]) => [
                    name,
                    n,
                    percent(a.n ? n / a.n : null),
                  ])}
                />
              ) : (
                <>
                  <p>
                    These totals pool three independent ratings across all
                    eligible screens, before any human edits. The source filter
                    affects only the screen list.
                  </p>
                  <p>
                    Regions are matched by strongest overlap first. Each pair
                    must share at least 50% intersection over union, with one
                    region per rater. Regions everyone missed are invisible
                    here.
                  </p>
                  <p>
                    Misses count as absences and all unknown votes share one
                    category. Two matching entry votes establish consensus.
                    Observed agreement measures matching pairs.
                  </p>
                  <p>
                    Krippendorff’s α adjusts for chance. A dash indicates
                    insufficient data or a constant category. Small samples can
                    be unstable, and raters using the same model can share blind
                    spots.
                  </p>
                </>
              )}
            </Modal>
          )}
        </>
      )}
    </Workspace>
  )
}
