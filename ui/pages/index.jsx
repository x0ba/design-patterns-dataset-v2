import ModelPicker from '../ModelPicker'
import Batch from '../Batch'
import Feedback from '../Feedback'
import Pipeline from '../Pipeline'
import Agreement from '../Agreement'
import Design, { designPath } from '../Design'
import Proposals from '../Proposals'
import Head from 'next/head'
import {
  useState,
  useMemo,
  useRef,
  useEffect,
  useLayoutEffect,
  useCallback,
} from 'react'
import {
  api,
  readState,
  clearData,
  canPreload,
  preload,
  Icon,
  Mark,
  sourceInfo,
} from '../shared'
import Graphs from '../Graphs'
import Screens, { filterScreens } from '../Screens'
import Codebook from '../Codebook'
import Editor from '../Editor'

const sections = [
  ['screens', 'PanelsTopLeft'],
  ['graphs', 'Layers'],
  ['design', 'GitBranch'],
  ['codebook', 'BookOpen'],
  ['proposals', 'Lightbulb'],
  ['agreement', 'ChartNoAxesColumn'],
  ['feedback', 'Undo2'],
  ['pipeline', 'Workflow'],
]
function prepare(hash, requested) {
  const [route, id] = hash.split('/')
  const path = {
    design: designPath(id),
    screen: 'screen?id=' + Number(id),
    codebook: 'labels?evidence=1&compact=1',
    proposals: 'proposals',
    agreement: 'agreement',
    feedback: 'feedback',
    pipeline: 'jobs',
  }[route]
  return preload(path, requested)
}
function readHash() {
  const hash = location.hash.slice(1)
  const route = hash.split('/')[0]
  return route === 'screen' || sections.some(([id]) => id === route)
    ? hash
    : 'screens'
}
function Navigation({ route, state, batch, refresh }) {
  const visible = sections.filter(([id]) => id !== 'graphs' || state.graphs)
  const intent = useRef()
  const cancel = () => clearTimeout(intent.current)
  function warm(id) {
    cancel()
    if (id !== route) intent.current = setTimeout(() => prepare(id), 80)
  }
  useEffect(() => cancel, [route])
  return (
    <div className="navigation">
      <Mark />
      <div role="navigation" aria-label="Atlas Lab">
        {visible.map(([id, icon]) => (
          <a
            key={id}
            href={'#' + id}
            onPointerEnter={(e) => e.pointerType === 'mouse' && warm(id)}
            onPointerLeave={cancel}
            onFocus={() => warm(id)}
            onBlur={cancel}
            onPointerDown={() => prepare(id)}
            aria-current={route === id ? 'page' : undefined}
          >
            <Icon name={icon} size={21} />
            {id[0].toUpperCase() + id.slice(1)}
            <span className="navLine" aria-hidden="true" />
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

// A new section gets a brief entrance, never an exit delay. Record the actual
// link activation so shortcuts, history and within-section changes stay instant.
function useSectionMotion(hash, ready) {
  const destination = useRef()
  const indicator = useRef()
  const section = hash.split('/')[0]
  useEffect(() => {
    function click(e) {
      destination.current =
        e.detail && !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey
          ? e.target.closest?.('a[href^="#"]')?.hash
          : null
    }
    window.addEventListener('click', click, true)
    return () => window.removeEventListener('click', click, true)
  }, [])
  useLayoutEffect(() => {
    const active = document.querySelector('.navigation [aria-current]')
    const line = active?.querySelector('.navLine')
    const previous = indicator.current
    indicator.current = line
    const pointer = destination.current === '#' + hash
    destination.current = null
    if (
      active &&
      active.parentElement.scrollWidth > active.parentElement.clientWidth
    )
      active.scrollIntoView({ block: 'nearest', inline: 'nearest' })
    if (!pointer || matchMedia('(prefers-reduced-motion: reduce)').matches) {
      previous?.getAnimations().forEach((animation) => animation.cancel())
      return
    }

    const easing = 'cubic-bezier(0.23, 1, 0.32, 1)'
    if (line && previous?.isConnected) {
      // Read the moving underline, not its anchor, when a click interrupts it.
      const from = previous.getBoundingClientRect()
      const to = active.getBoundingClientRect()
      previous.getAnimations().forEach((animation) => animation.cancel())
      line.animate(
        {
          transform: [
            `translateX(${from.left - to.left}px) scaleX(${from.width / to.width})`,
            'none',
          ],
        },
        { duration: 200, easing },
      )
    }
    document
      .querySelector('main.research')
      ?.animate({ opacity: [0.55, 1] }, { duration: 150, easing })
  }, [section, ready])
}

export default function Workspace() {
  const [hash, setHash] = useState('screens'),
    [dataset, setDataset] = useState(null),
    [error, setError] = useState(''),
    [reload, setReload] = useState(0)
  const [index, setIndex] = useState({ filters: {} }),
    [book, setBook] = useState({})
  const dirty = useRef(false),
    current = useRef('screens'),
    [creating, create] = useState(false)
  const refresh = useCallback(() => {
    clearData()
    setReload((n) => n + 1)
  }, [])
  const [section, id, region, origin] = hash.split('/')
  const route =
    section === 'graphs' && !dataset?.state.graphs ? 'screens' : section
  useSectionMotion(hash, !!dataset)

  // A source link opens the full collection, including unrated imports.
  const ready = !!dataset
  useEffect(() => {
    if (ready && section === 'screens' && id === 'batch' && +region)
      setIndex({ filters: { batch: region, status: 'All statuses' } })
    if (
      ready &&
      section === 'screens' &&
      ['application', 'documentation', 'github'].includes(id)
    )
      setIndex({ filters: { kind: id, status: 'All statuses' } })
  }, [ready, section, id, region])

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
      prepare(next, true)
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
          const last = cache.current
          const [response, initialBook] = await Promise.all([
            readState(last.reload === reload ? last.response : undefined),
            last.entries || api('book'),
          ])
          const data = response.data
          // The previous server can serve the rebuilt UI until it restarts.
          data.ai ??= { provider: 'claude', label: 'Claude' }
          const entries =
            !last.state || last.state.version === data.version
              ? initialBook
              : await api('book')
          if (closed) return
          if (last.response !== response || last.reload !== reload) {
            if (last.state) clearData()
            const screens =
              last.state &&
              (last.state === data ||
                JSON.stringify(last.state.screens) ===
                  JSON.stringify(data.screens))
                ? last.screens
                : data.screens.map((s) => sourceInfo(s, data.catalog || []))
            if (!last.state && screens.some((s) => s.done && !s.excluded))
              setIndex({ filters: { status: 'Rated' } })
            const next = { state: data, response, entries, screens, reload }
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
  // Warm the other workspaces once, after the active view has rendered.
  // Keep speculative work sequential and off metered/slow connections.
  useEffect(() => {
    if (
      !dataset ||
      !window.requestIdleCallback ||
      !canPreload() ||
      !navigator.connection ||
      navigator.connection.downlink < 2
    )
      return
    let closed = false,
      idle
    const queue = sections
      .map(([name]) => name)
      .filter((name) => name !== 'screens' && name !== route)
    function next() {
      if (closed || !queue.length || document.hidden) return
      idle = window.requestIdleCallback(async () => {
        if (document.hidden || current.current.startsWith('screen/')) return
        await prepare(queue.shift())
        next()
      })
    }
    // Leave CPU headroom for initial image decoding and the first interaction.
    const timer = setTimeout(next, 1200)
    return () => {
      closed = true
      clearTimeout(timer)
      window.cancelIdleCallback(idle)
    }
  }, [!!dataset])
  const rows = useMemo(
    () => (dataset ? filterScreens(dataset.screens, index.filters) : []),
    [dataset?.screens, index.filters],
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
      {!dataset && !error && (
        <div className="launch loadSurface" role="status">
          <Mark loading />
          <span>Opening workspace…</span>
        </div>
      )}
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
        <Pipeline {...common} key={hash} target={+id} batches={id === 'batches'} />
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
      {dataset && route === 'graphs' && (
        <Graphs screens={dataset.screens} id={id} target={region} />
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
