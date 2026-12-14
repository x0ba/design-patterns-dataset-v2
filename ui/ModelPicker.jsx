import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { api, Icon } from './shared'
import { useAction } from './Workbench'

const providers = { claude: 'Claude Code', codex: 'Codex' }

function ProviderIcon({ provider }) {
  return provider === 'codex' ? (
    <svg
      aria-hidden="true"
      width="19"
      height="19"
      viewBox="0 0 20 20"
      fill="none"
      stroke="var(--ink)"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M6 2h8l5 8-5 8H6l-5-8z M7 7l3 3-3 3M11 13h3" />
    </svg>
  ) : (
    <svg
      aria-hidden="true"
      width="18"
      height="18"
      viewBox="0 0 20 20"
      stroke="#b85631"
      strokeWidth="2.3"
      strokeLinecap="round"
    >
      {[0, 30, 60, 90, 120, 150].map((angle) => (
        <path key={angle} d="M10 2V18" transform={`rotate(${angle} 10 10)`} />
      ))}
    </svg>
  )
}

function Picker({ anchor, ai, models, refresh, close }) {
  const dialog = useRef(null)
  const [choice, choose] = useState(ai)
  const { provider, model } = choice
  const [status, setStatus] = useState(null)
  const { pending, error, send } = useAction(refresh)
  useLayoutEffect(() => {
    const el = dialog.current
    function position() {
      const rect = anchor.current.getBoundingClientRect()
      el.style.right =
        Math.max(
          10,
          Math.min(
            window.innerWidth - rect.right,
            window.innerWidth - el.offsetWidth - 10,
          ),
        ) + 'px'
      el.style.top = rect.bottom + 7 + 'px'
    }
    el.showModal()
    position()
    window.addEventListener('resize', position)
    return () => {
      window.removeEventListener('resize', position)
      el.close()
    }
  }, [anchor])
  useEffect(() => {
    const controller = new AbortController()
    setStatus(null)
    api('ai/status', { provider }, controller.signal)
      .then(setStatus)
      .catch(() => {
        if (!controller.signal.aborted)
          setStatus({ message: 'Unable to check sign-in.' })
      })
    return () => controller.abort()
  }, [provider])

  return (
    <dialog
      ref={dialog}
      className="modelPicker"
      aria-label="Project AI model"
      onCancel={(e) => {
        e.preventDefault()
        if (!pending) close()
      }}
      onClick={(e) => {
        if (!pending && e.target === dialog.current) close()
      }}
    >
      <form
        onSubmit={(e) => {
          e.preventDefault()
          if (model !== ai.model) send('ai/model', { provider, model }, close)
        }}
      >
        <div className="pickerTitle flex">
          <h2>Project AI model</h2>
          <button
            type="button"
            className="flat"
            disabled={pending}
            aria-label="Close"
            onClick={close}
          >
            <Icon name="X" size={18} />
          </button>
        </div>
        <div className="providerOptions" role="group" aria-label="AI provider">
          {Object.entries(providers).map(([id, name]) => (
            <button
              type="button"
              key={id}
              disabled={pending}
              aria-pressed={provider === id}
              onClick={() => {
                if (provider !== id)
                  choose(
                    ai.provider === id
                      ? ai
                      : models.find((m) => m.provider === id),
                  )
              }}
            >
              <ProviderIcon provider={id} />
              {name}
            </button>
          ))}
        </div>
        <div className="modelHeading flex">
          <strong>Model</strong>
          <span role="status" className={status?.signedIn ? 'signedIn' : ''}>
            {!status
              ? 'Checking sign-in…'
              : status.signedIn
                ? 'Signed in'
                : 'Check sign-in'}
          </span>
        </div>
        <div role="radiogroup" aria-label="Model">
          {models
            .filter((m) => m.provider === provider)
            .map((m) => (
              <label className="modelChoice" key={m.model}>
                <input
                  type="radio"
                  name="model"
                  aria-label={m.label}
                  checked={model === m.model}
                  disabled={pending}
                  onChange={() => choose(m)}
                />
                <span>
                  {m.label}
                  <small>{m.description}</small>
                </span>
                {model === m.model && <Icon name="Check" size={20} />}
              </label>
            ))}
        </div>
        <div className="modelScope">
          {status?.message && <p className="modelWarning">{status.message}</p>}
          Applies to all new and queued AI jobs. Running jobs keep their current
          model.
          {error && <p role="alert">{error}</p>}
        </div>
        <div className="pickerActions flex">
          <button type="button" disabled={pending} onClick={close}>
            Cancel
          </button>
          <button className="primary" disabled={pending || model === ai.model}>
            {pending ? 'Applying…' : 'Apply model'}
          </button>
        </div>
      </form>
    </dialog>
  )
}

export default function ModelPicker({ state: { ai, models }, refresh }) {
  const anchor = useRef(null)
  const [open, setOpen] = useState(false)
  return (
    <>
      <button
        ref={anchor}
        className="modelTrigger"
        data-tool=""
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-label={
          'Project AI model, ' + providers[ai.provider] + ', ' + ai.label
        }
        onClick={() => setOpen(true)}
      >
        <ProviderIcon provider={ai.provider} />
        <span>
          {ai.provider === 'codex' ? 'Codex' : 'Claude'} · {ai.label}
        </span>
        <Icon name="ChevronDown" size={16} />
      </button>
      {open && (
        <Picker
          {...{ anchor, ai, models, refresh }}
          close={() => setOpen(false)}
        />
      )}
    </>
  )
}
