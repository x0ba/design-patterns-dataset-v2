import ModelPicker from '../ModelPicker'
import Batch from '../Batch'
import Feedback from '../Feedback'
import Pipeline from '../Pipeline'
import Agreement from '../Agreement'
import Design from '../Design'
import Proposals from '../Proposals'
import Head from 'next/head'
import { useState, useMemo, useRef, useEffect, useCallback } from 'react'
import { api, Icon, Mark, sourceInfo } from '../shared'
import Screens, { filterScreens } from '../Screens'
import Codebook from '../Codebook'
import Editor from '../Editor'

const sections = [
  ['screens', 'PanelsTopLeft'],
  ['design', 'GitBranch'],
  ['codebook', 'BookOpen'],
  ['proposals', 'Lightbulb'],
  ['agreement', 'ChartNoAxesColumn'],
  ['feedback', 'Undo2'],
  ['pipeline', 'Workflow'],
]
function readHash() {
  const hash = location.hash.slice(1)
  const route = hash.split('/')[0]
  return route === 'screen' || sections.some(([id]) => id === route)
    ? hash
    : 'screens'
}
function Navigation({ route, state, batch, refresh }) {
  return (
    <div className="navigation">
      <Mark />
      <div role="navigation" aria-label="Atlas Lab">
        {sections.map(([id, icon]) => (
          <a
            key={id}
            href={'#' + id}
            aria-current={route === id ? 'page' : undefined}
          >
            <Icon name={icon} size={21} />
            {id[0].toUpperCase() + id.slice(1)}
            {id === 'pipeline' &&
              (state.paused || state.until > Date.now()) && (
                <i
                  title={state.paused ? 'Paused' : 'Waiting'}
                  aria-label={state.paused ? 'Paused' : 'Waiting'}
                  role="img"
                >
                  !
                </i>
              )}
          </a>
        ))}
      </div>
      {state.models ? (
        <ModelPicker state={state} refresh={refresh} />
      ) : (
        <button
          onClick={() =>
            window.alert('Restart Atlas Lab to change the AI model.')
          }
        >
          AI model
        </button>
      )}
      <a className="btn" href="/export" download aria-label="Export">
        <Icon name="Download" />
        <span className="exportLabel">Export</span>
      </a>
      <button className="primary" onClick={batch}>
        <Icon name="Plus" />
        New batch
      </button>
      <form method="post" action="/logout">
        <button className="flat" data-tool="" aria-label="Sign out">
          <svg className="icon" viewBox="0 0 24 24" aria-hidden="true">
            <path d="M10 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h5M9 12h12m-5-5 5 5-5 5" />
          </svg>
        </button>
      </form>
    </div>
  )
}
export default function Workspace() {
  const [hash, setHash] = useState('screens'),
    [dataset, setDataset] = useState(null),
    [error, setError] = useState(''),
    [reload, setReload] = useState(0)
  const [index, setIndex] = useState({}),
    [book, setBook] = useState({})
  const dirty = useRef(false),
    current = useRef('screens'),
    [creating, create] = useState(false)
  const refresh = useCallback(() => setReload((n) => n + 1), [])
  const [route, id, region, origin] = hash.split('/')

  useEffect(() => {
    function change() {
      const next = readHash()
      if (next === current.current) return
      if (
        dirty.current &&
        !window.confirm('Discard unsaved edits and leave this screen?')
      ) {
        history.replaceState(history.state, '', '#' + current.current)
        return
      }
      dirty.current = false
      current.current = next
      setHash(next)
      window.scrollTo(0, 0)
    }
    function leave(e) {
      if (dirty.current) {
        e.preventDefault()
        e.returnValue = true
      }
    }
    change()
    window.addEventListener('hashchange', change)
    window.addEventListener('beforeunload', leave)
    return () => {
      window.removeEventListener('hashchange', change)
      window.removeEventListener('beforeunload', leave)
    }
  }, [])
  const cache = useRef({})
  useEffect(() => {
    let closed = false,
      timer
    async function sync() {
      try {
        if (!document.hidden || !cache.current.state) {
          const data = await api('state')
          // The previous server can serve the rebuilt UI until it restarts.
          data.ai ??= { provider: 'claude', label: 'Claude' }
          const last = cache.current
          const entries =
            last.state?.version === data.version
              ? last.entries
              : await api('book')
          if (closed) return
          const signature = JSON.stringify(data)
          if (last.signature !== signature || last.reload !== reload) {
            const screens =
              JSON.stringify(last.state?.screens) ===
              JSON.stringify(data.screens)
                ? last.screens
                : data.screens.map((s) => sourceInfo(s, data.catalog || []))
            if (!last.state && screens.some((s) => s.done && !s.excluded))
              setIndex({ status: 'Rated' })
            const next = { state: data, signature, entries, screens, reload }
            cache.current = next
            setDataset(next)
          }
          setError('')
        }
      } catch (e) {
        if (!closed) setError(e.message)
      }
      if (!closed) timer = setTimeout(sync, 5000)
    }
    sync()
    return () => {
      closed = true
      clearTimeout(timer)
    }
  }, [reload])
  useEffect(() => {
    const active = document.querySelector('.navigation [aria-current]')
    if (
      active &&
      active.parentElement.scrollWidth > active.parentElement.clientWidth
    )
      active.scrollIntoView({ block: 'nearest', inline: 'nearest' })
  }, [route, !!dataset])
  const rows = useMemo(
    () => (dataset ? filterScreens(dataset.screens, index) : []),
    [dataset?.screens, index],
  )
  const batch = () => create(true)
  const common = { ...dataset, index, setIndex, rows, batch, refresh }
  return (
    <>
      <Head>
        <title>
          {(route === 'screen'
            ? 'Screen ' + id
            : route[0].toUpperCase() + route.slice(1)) + ' · Atlas Lab'}
        </title>
        <meta
          name="viewport"
          content="width=device-width,initial-scale=1,viewport-fit=cover,interactive-widget=resizes-content"
        />
        <meta name="color-scheme" content="light" />
        <meta name="theme-color" content="#ffffff" />
      </Head>

      {error && (
        <div role="alert" className="failure">
          {error}
          <button onClick={refresh}>Retry</button>
        </div>
      )}
      {!dataset && !error && <p className="blank">Opening Atlas Lab…</p>}
      {dataset && route !== 'screen' && (
        <Navigation
          route={route}
          state={dataset.state}
          batch={batch}
          refresh={refresh}
        />
      )}
      {dataset && creating && <Batch {...common} close={() => create(false)} />}
      {dataset && route === 'feedback' && (
        <Feedback {...common} key={hash} target={+id} />
      )}
      {dataset && route === 'agreement' && <Agreement {...common} />}
      {dataset && route === 'proposals' && (
        <Proposals {...common} key={hash} target={+id} />
      )}
      {dataset && route === 'pipeline' && (
        <Pipeline {...common} key={hash} target={+id} />
      )}
      {dataset && route === 'design' && (
        <Design
          {...common}
          key={id}
          id={+id || 0}
          region={region}
          branch={+origin || 0}
        />
      )}
      {dataset && route === 'screens' && <Screens {...common} />}
      {dataset && route === 'codebook' && (
        <Codebook {...common} view={book} setView={setBook} target={id} />
      )}
      {dataset && route === 'screen' && (
        <Editor
          {...common}
          key={hash}
          id={Number(id)}
          region={region}
          origin={origin}
          dirty={dirty}
        />
      )}
    </>
  )
}
