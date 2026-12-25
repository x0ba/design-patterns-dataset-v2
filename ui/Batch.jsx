import { useState } from 'react'
import ImportBatch from './ImportBatch'
import { FormError, Modal, Icon } from './shared'
import {
  count,
  Select,
  batchKinds,
  kinds,
  useAction,
  matches,
} from './Workbench'
export default function Batch({ state, refresh, close }) {
  const [importing, showImport] = useState(false)
  const [kind, set] = useState('github'),
    [topics, edit] = useState(state.topics.join(', ')),
    [query, search] = useState(''),
    [mode, setMode] = useState('saved'),
    [limit, setLimit] = useState(1),
    [selected, choose] = useState([])
  const { send, error, pending } = useAction(refresh)
  if (importing) return <ImportBatch {...{ state, refresh, close }} />
  const curated = kind === 'curated'
  const saved = curated && mode === 'saved'
  const products = curated
    ? state.curatedSources.filter((s) => !saved || s.available)
    : state.catalog.filter((s) => s.kind === kind)
  const sources = products
    .filter((s) => matches(query, s.company, s.product))
    .sort((a, b) => a.company.localeCompare(b.company))
  const active = products.filter((s) => selected.includes(s.id))
  const available = saved && products.reduce((n, s) => n + s.available, 0)
  const total =
    saved &&
    active.reduce(
      (n, s) =>
        n + (limit === 'all' ? s.available : Math.min(limit, s.available)),
      0,
    )
  const all = sources.every((s) => selected.includes(s.id))
  const assignment = new URLSearchParams({ limit })
  if (saved) for (const s of active) assignment.append('source', s.id)
  const github = kind === 'github',
    docs = kind === 'documentation'
  function submit(e) {
    e.preventDefault()
    const form = new FormData(e.currentTarget)
    send(
      'batch',
      {
        limit,
        mode: curated ? mode : undefined,
        ...(github
          ? {
              n: +form.get('amount'),
              topics: topics
                .toLowerCase()
                .split(/[,\s]+/)
                .filter(Boolean),
            }
          : { kind, sources: active.map((s) => s.id) }),
      },
      () => {
        close()
        location.hash = 'pipeline'
      },
    )
  }
  return (
    <Modal title="New batch" close={close}>
      <form className="stack" onSubmit={submit}>
        {state.batchTransfer && (
          <button
            type="button"
            className="textButton link"
            onClick={() => showImport(true)}
          >
            Import batch
          </button>
        )}
        <label>
          Collection source
          <Select
            label="Collection source"
            value={kind}
            set={(k) => {
              set(k)
              const hasSaved =
                k === 'curated' && state.curatedSources.some((s) => s.available)
              setMode(hasSaved ? 'saved' : 'discover')
              setLimit(k === 'github' ? 1 : hasSaved ? 'all' : 3)
              search('')
              choose([])
            }}
            items={state.curatedSources ? batchKinds : kinds}
          />
        </label>
        {github ? (
          <>
            <label>
              Repository requests
              <input
                type="number"
                inputMode="numeric"
                name="amount"
                defaultValue="16"
                required
                min="1"
                max="2000"
              />
            </label>
            <div>
              <div className="flex between">
                GitHub topics
                <button
                  type="button"
                  className="flat link"
                  onClick={() => edit(state.topics.join(', '))}
                >
                  Reset to {count(state.topics.length, 'default')}
                </button>
              </div>
              <textarea
                aria-label="GitHub topics"
                rows={5}
                value={topics}
                onChange={(e) => edit(e.target.value)}
              />
              <p>
                Separate topics with spaces or commas. Requests prioritize
                entries seen on the fewest screens.
              </p>
            </div>
            <small>
              Setup may use public source excerpts and mock data.{' '}
              {state.ai.label}
              receives screenshots and DOM hints for labeling.
            </small>
          </>
        ) : (
          <>
            {curated && (
              <label>
                Screens
                <Select
                  label="Curated screens"
                  items={{
                    saved: 'Saved screenshots',
                    discover: 'Find new screenshots',
                  }}
                  value={mode}
                  set={(next) => {
                    setMode(next)
                    setLimit(next === 'saved' ? 'all' : 3)
                  }}
                />
              </label>
            )}
            <p>
              {saved
                ? `${count(available, 'screen')} available across ${count(products.length, 'source')}. Queue three ratings per screen locally or export an assignment for a collaborator.`
                : docs || curated
                  ? 'Find screenshots in help articles and rate fitted copies.'
                  : 'Capture public pages without signing in. Atlas saves the visible DOM alongside the screenshot.'}
            </p>
            <input
              type="search"
              enterKeyHint="search"
              placeholder="Find a company or product"
              aria-label="Find a company or product"
              value={query}
              onChange={(e) => search(e.target.value)}
            />
            <div className="flex between">
              {active.length} selected
              {saved && ' · ' + count(total, 'screen')}
              <button
                className="flat link"
                type="button"
                disabled={!sources.length}
                onClick={() => {
                  const ids = sources.map((s) => s.id)
                  choose(
                    all
                      ? selected.filter((id) => !ids.includes(id))
                      : [...new Set([...selected, ...ids])],
                  )
                }}
              >
                {all ? 'Clear' : 'Select'} {query ? 'matches' : 'all'}
              </button>
            </div>
            <div className="batchSources">
              {sources.map((s) => (
                <div key={s.id} className="flex">
                  <label>
                    <input
                      type="checkbox"
                      checked={selected.includes(s.id)}
                      onChange={(e) =>
                        choose(
                          e.target.checked
                            ? [...selected, s.id]
                            : selected.filter((id) => id !== s.id),
                        )
                      }
                    />
                    {s.company} · {s.product}
                    {saved && ' (' + s.available + ')'}
                  </label>
                  <a
                    href={s.url}
                    aria-label={'Open ' + s.product}
                    target="_blank"
                    rel="noreferrer"
                  >
                    <Icon name="ArrowUpRight" />
                  </a>
                </div>
              ))}
              {!sources.length &&
                (saved && !products.length
                  ? 'No saved screens are available to queue.'
                  : 'No matching sources')}
            </div>
            <small>
              {state.ai.label} receives screenshots
              {!docs && !curated && ' and visible DOM hints'} for review. Check
              source terms before collection and reuse. Approved screens enter
              the export with reuse marked unreviewed.
            </small>
          </>
        )}
        <label>
          Max screens per {github ? 'repository' : 'source'}
          <select
            name="limit"
            value={limit}
            onChange={(e) =>
              setLimit(e.target.value === 'all' ? 'all' : +e.target.value)
            }
          >
            {[1, 2, 3, 4, 5].map((n) => (
              <option key={n}>{n}</option>
            ))}
            {saved && <option value="all">All available</option>}
          </select>
        </label>
        <FormError error={error} />
        {saved &&
          state.batchTransfer &&
          (active.length ? (
            <a className="btn" download href={'/batch-export?' + assignment}>
              <Icon name="Download" /> Export for labeling
            </a>
          ) : (
            <button type="button" disabled>
              Export for labeling
            </button>
          ))}
        <button
          className="primary"
          disabled={pending || (!github && !active.length)}
        >
          {saved ? 'Queue batch locally' : 'Queue batch'}
        </button>
      </form>
    </Modal>
  )
}
