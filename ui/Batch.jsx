import { useState } from 'react'
import { FormError, Modal, Icon } from './shared'
import { count, Select, kinds, useAction, matches } from './Workbench'
export default function Batch({ state, refresh, close }) {
  const [kind, set] = useState('github'),
    [topics, edit] = useState(state.topics.join(', ')),
    [query, search] = useState(''),
    [selected, choose] = useState([])
  const { send, error, pending } = useAction(refresh)
  const sources = state.catalog
    .filter((s) => s.kind === kind && matches(query, s.company, s.product))
    .sort((a, b) => a.company.localeCompare(b.company))
  const all = sources.every((s) => selected.includes(s.id))
  const github = kind === 'github',
    docs = kind === 'documentation'
  function submit(e) {
    e.preventDefault()
    const form = new FormData(e.currentTarget)
    send(
      'batch',
      {
        limit: +form.get('limit'),
        ...(github
          ? {
              n: +form.get('amount'),
              topics: topics
                .toLowerCase()
                .split(/[,\s]+/)
                .filter(Boolean),
            }
          : { kind, sources: selected }),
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
        <label>
          Collection source
          <Select
            label="Collection source"
            value={kind}
            set={(k) => {
              set(k)
              search('')
              choose([])
            }}
            items={kinds}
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
            <p>
              {docs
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
              {selected.length} selected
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
              {!sources.length && 'No matching sources'}
            </div>
            <small>
              {state.ai.label} receives screenshots
              {!docs && ' and visible DOM hints'} for review. Check source terms
              before collection and reuse. Approved screens enter the export
              with reuse marked unreviewed.
            </small>
          </>
        )}
        <label>
          Max screens per {github ? 'repository' : 'source'}
          <select key={kind} name="limit" defaultValue={github ? 1 : 3}>
            {[1, 2, 3, 4, 5].map((n) => (
              <option key={n}>{n}</option>
            ))}
          </select>
        </label>
        <FormError error={error} />
        <button
          className="primary"
          disabled={pending || (!github && !selected.length)}
        >
          Queue batch
        </button>
      </form>
    </Modal>
  )
}
