import { useEffect, useRef, useState } from 'react'
import { Snapshot, api, bounds, Icon, Modal, Tool } from './shared'
import { Notice, Tabs } from './Workbench'
import { display } from './DesignControls'

export const image = (hash, generated) =>
  '/' + (generated ? 'cf' : 'screens') + '/' + hash + '.jpg'
const area = (l) => (l.box[2] - l.box[0]) * (l.box[3] - l.box[1])

export function PendingPanes({ comparing, label }) {
  return (
    <div
      className={'designPanes loadSurface' + (comparing ? ' comparing' : '')}
      role="status"
      aria-label={label}
    >
      {Array.from({ length: comparing ? 2 : 1 }, (_, i) => (
        <div className="designPane" key={i}>
          <div className="flex">
            <span className="loadBlock" style={{ width: '25%' }} />
          </div>
          <div className="designViewport" />
        </div>
      ))}
    </div>
  )
}

function Live({ id, side, close }) {
  const [frame, set] = useState(null),
    [error, fail] = useState('')
  const send = useRef(),
    ref = useRef()
  useEffect(() => {
    let active = true,
      token,
      queue = Promise.resolve()
    function stop() {
      api('cf/preview', { token, action: 'close' }).catch(() => {})
    }
    function receive(f) {
      if (active) set(f)
    }
    function failed(e) {
      if (active) fail(e.message)
    }
    api('cf/preview', { id, side })
      .then((f) => {
        token = f.token
        if (!active) return stop()
        send.current = (action) => {
          queue = queue
            .then(async () => {
              if (active) receive(await api('cf/preview', { token, action }))
            })
            .catch(failed)
        }
        receive(f)
      })
      .catch(failed)
    return () => {
      active = false
      if (token) stop()
    }
  }, [id, side])
  useEffect(() => {
    const img = ref.current
    if (!img) return
    const scroll = (e) => {
      e.preventDefault()
      send.current({ scroll: Math.sign(e.deltaY) * 180 })
    }
    img.addEventListener('wheel', scroll, { passive: false })
    return () => img.removeEventListener('wheel', scroll)
  }, [!!frame])
  return (
    <Modal
      title={side === 'before' ? 'Source preview' : 'Alternative preview'}
      close={close}
      wide
    >
      <Notice error={error}>{frame?.dialog}</Notice>
      {frame ? (
        <>
          <img
            ref={ref}
            className="interactiveShot"
            alt="Live browser"
            tabIndex={0}
            src={'data:image/jpeg;base64,' + frame.image}
            onClick={(e) => {
              const el = e.currentTarget,
                r = el.getBoundingClientRect()
              el.focus()
              send.current({
                x: (1280 * (e.clientX - r.left)) / r.width,
                y: (800 * (e.clientY - r.top)) / r.height,
              })
            }}
            onKeyDown={(e) => {
              if (e.ctrlKey || e.metaKey || e.key === 'Tab') return
              if (
                e.key.length === 1 ||
                [
                  'Backspace',
                  'Enter',
                  'Escape',
                  'Delete',
                  'ArrowLeft',
                  'ArrowRight',
                  'ArrowUp',
                  'ArrowDown',
                ].includes(e.key)
              ) {
                e.preventDefault()
                send.current(
                  e.key.length === 1 ? { text: e.key } : { key: e.key },
                )
              }
            }}
          />
          <small>Click, scroll or type to test the interface.</small>
        </>
      ) : (
        !error && (
          <p>
            Starting the isolated browser. Installing dependencies can take a
            minute or longer.
          </p>
        )
      )}
    </Modal>
  )
}

function Pane({
  title,
  subtitle,
  src,
  region,
  labels = [],
  zoom,
  fit,
  visible,
  onPick,
  play,
  replay,
  sharedFrame,
}) {
  const p = region?.p
  const [x, y, w, h] = fit && p ? bounds(p) : [0, 0, 1280, 800]
  const margin = fit && p ? Math.min(24, Math.min(w, h) * 0.075) : 0
  const left = Math.max(0, x - margin),
    top = Math.max(0, y - margin)
  const view = [
    left,
    top,
    Math.min(1280, x + w + margin) - left,
    Math.min(800, y + h + margin) - top,
  ]
  return (
    <div className="designPane">
      <div className="flex">
        <strong>{title}</strong>
        <span className="truncate muted" title={subtitle}>
          {subtitle}
        </span>
        {replay && (
          <small
            className={
              'push flex ' + (replay === 'Exact replay' ? 'good' : 'muted')
            }
          >
            <Icon name="CircleCheck" size={15} />
            {replay}
          </small>
        )}
        {play && (
          <button className="textButton" onClick={play}>
            Open preview <Icon name="ArrowUpRight" size={14} />
          </button>
        )}
      </div>
      <div className="designViewport">
        <svg
          viewBox={(sharedFrame || view).join(' ')}
          style={{ width: zoom * 100 + '%', height: zoom * 100 + '%' }}
          role="img"
          aria-label={title + ' screenshot'}
        >
          <Snapshot svg src={src} frame={sharedFrame || view} />
          {visible &&
            labels
              .slice()
              .sort((a, b) => area(b) - area(a))
              .map((l) => (
                <polygon
                  className="targetRegion"
                  points={l.p.join(' ')}
                  key={l.index}
                  onClick={() => onPick(l)}
                >
                  <title>
                    {l.entry.name} · {l.index + 1}
                  </title>
                </polygon>
              ))}
          {visible && p && (
            <polygon className="regionLine" points={p.join(' ')} />
          )}
        </svg>
      </div>
    </div>
  )
}
export default function Stage({
  s,
  region,
  labels,
  loading,
  comparing,
  run,
  parent,
  onPick,
  event,
}) {
  const compare = loading ? comparing : run?.stage === 'done'
  const [view, mode] = useState(compare ? 2 : 0),
    [visible, toggle] = useState(!compare),
    [zoom, scale] = useState(1),
    [fit, crop] = useState(compare),
    [live, play] = useState(),
    [large, enlarge] = useState(false)
  // Keep both replays at the same scale, even when a change alters the region height.
  const sharedFrame =
    fit && view === 2 && run?.result.annotation
      ? bounds([...region.p, ...run.result.annotation.p])
      : null
  const opts = { visible, zoom, fit, sharedFrame }
  const preview = (side) => () => {
    event('preview', { side })
    play(side)
  }
  const source =
    compare && run ? run.before.image : parent?.result.image || s.image
  const replay =
    compare && run
      ? source === run.spec.source.image
        ? 'Exact replay'
        : run.parent
          ? 'Parent replay'
          : 'Similar replay'
      : null
  const stage = (
    <>
      <div className="stageTools flex line" inert={loading}>
        {compare ? (
          <Tabs
            compact
            items={['Source', 'Alternative', 'Compare']}
            value={view}
            set={mode}
          />
        ) : parent ? (
          <strong>Branch from #{parent.id}</strong>
        ) : (
          <select
            aria-label="Region"
            value={region.index}
            onChange={(e) =>
              onPick(labels.find((l) => l.index === +e.target.value))
            }
          >
            {labels.map((l) => (
              <option value={l.index} key={l.index}>
                {l.entry.name} · {l.index + 1}
              </option>
            ))}
          </select>
        )}
        <button
          className="flat push"
          aria-label={fit ? 'Fit screen' : 'Fit region'}
          aria-pressed={fit}
          onClick={() => {
            crop(!fit)
            scale(1)
          }}
        >
          <Icon name="Scan" size={16} />
          {fit ? 'Fit screen' : 'Fit region'}
        </button>
        <Tool
          className="flat"
          label="Toggle regions"
          name={visible ? 'Eye' : 'EyeOff'}
          aria-pressed={visible}
          onClick={() => toggle(!visible)}
        />
        <Tool
          className="flat"
          label="Zoom out"
          name="Minus"
          disabled={zoom <= 1}
          onClick={() => scale(zoom - 0.25)}
        />
        <span className="mono">{Math.round(zoom * 100)}%</span>
        <Tool
          className="flat"
          label="Zoom in"
          name="Plus"
          disabled={zoom >= 4}
          onClick={() => scale(zoom + 0.25)}
        />
        {!large && (
          <Tool
            name="Maximize2"
            label="Expand comparison"
            className="flat"
            onClick={() => enlarge(true)}
          />
        )}
      </div>
      {loading ? (
        <PendingPanes comparing={compare} label="Loading alternative" />
      ) : (
        <div className={'designPanes ' + (view === 2 ? 'comparing' : '')}>
          {view !== 1 && (
            <Pane
              {...opts}
              title={
                run?.parent
                  ? 'Parent #' + run.parent
                  : parent
                    ? 'Alternative #' + parent.id
                    : 'Source #' + s.id
              }
              subtitle={display(
                region.attrs[run?.spec.interventions[0].key] || [s.route],
              )}
              region={region}
              src={image(source, compare || parent)}
              labels={!run && !parent ? labels : []}
              onPick={onPick}
              replay={replay}
              play={compare && preview('before')}
            />
          )}
          {view !== 0 && (
            <Pane
              {...opts}
              title={'Alternative #' + run.id}
              subtitle={run.spec.interventions
                .map((i) => display(i.to))
                .join(' + ')}
              region={run.result.annotation}
              src={image(run.result.image, true)}
              play={preview('after')}
            />
          )}
        </div>
      )}
    </>
  )
  return (
    <>
      {large ? (
        <Modal title="Design" wide close={() => enlarge(false)}>
          {stage}
        </Modal>
      ) : (
        stage
      )}
      {live && <Live id={run.id} side={live} close={() => play(null)} />}
    </>
  )
}

export function Matrix({ data, history, matrices, open, close }) {
  const [id, pick] = useState()
  const m = matrices.find((x) => x.id === id) || matrices[0]
  if (!m) return null
  const axes = Object.entries(m.axes)
  const names = axes.reduce(
    (rows, [k, choices]) =>
      rows.flatMap((r) =>
        choices.map((v) => r.concat(k + ' · ' + v.join(', '))),
      ),
    [[]],
  )
  return (
    <Modal title="Design matrix" wide close={close}>
      <select
        aria-label="Matrix"
        value={m.id}
        onChange={(e) => pick(+e.target.value)}
      >
        {matrices.map((x) => (
          <option key={x.id} value={x.id}>
            #{x.id} · {Object.keys(x.axes).join(' × ')}
          </option>
        ))}
      </select>
      <div
        className="matrixGrid"
        style={{
          gridTemplateColumns:
            'repeat(' + axes.at(-1)[1].length + ',minmax(205px,1fr))',
        }}
      >
        {m.ids.map((job, i) => {
          const h = history.find((r) => r.id === (job || m.parent))
          const img = h ? h.image : data.s.image
          return (
            <button
              key={i}
              onClick={() => {
                close()
                open(job || m.parent || 0)
              }}
            >
              <strong>{names[i].join(' / ')}</strong>
              {img && <Snapshot src={image(img, !!h)} />}
              <small>
                {job ? '#' + job + ' · ' + (h?.stage || 'Queued') : 'Baseline'}
              </small>
            </button>
          )
        })}
      </div>
    </Modal>
  )
}
