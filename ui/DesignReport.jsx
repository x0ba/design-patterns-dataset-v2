import { useState } from 'react'
import { FormError, Icon } from './shared'
import { count, Tabs, useAction, Table } from './Workbench'
import { References, display } from './DesignControls'

function Judgment({ id }) {
  const [saved, save] = useState(false),
    { pending, error, send } = useAction()
  return (
    <form
      className="padded stack"
      onSubmit={(e) => {
        e.preventDefault()
        const data = Object.fromEntries(new FormData(e.currentTarget))
        send('cf/review', { ...data, id, quality: +data.quality }, () =>
          save(true),
        )
      }}
    >
      <label>
        Reviewer ID
        <input name="reviewer" required maxLength={99} />
      </label>
      <label>
        Requested change achieved?
        <select name="fidelity">
          <option>unsure</option>
          <option>yes</option>
          <option>no</option>
        </select>
      </label>
      <label>
        Quality (1–5)
        <input
          type="number"
          inputMode="numeric"
          name="quality"
          required
          min="1"
          max="5"
        />
      </label>
      <label>
        Observations or rationale
        <textarea name="note" rows={4} maxLength={3000} />
      </label>
      <FormError error={error} />
      <button className="primary" disabled={pending || saved}>
        {saved ? 'Judgment saved' : 'Save judgment'}
      </button>
    </form>
  )
}
function Check({ name, pass }) {
  return (
    <div className="flex line inset checkLine">
      <Icon
        name={
          pass ? 'CircleCheck' : pass == null ? 'CircleDashed' : 'TriangleAlert'
        }
      />
      {name}
      <span className={'push ' + (pass ? 'good' : 'caution')}>
        {pass == null ? 'Unverified' : pass ? 'Passed' : 'Failed'}
      </span>
    </div>
  )
}
function Verification({ run }) {
  const v = run.verification,
    dims = run.spec.region.entry.dims
  const tests = v.functional_tests,
    passed = tests.filter((t) => t.pass).length
  return (
    <>
      <div className="flex sectionHead line">
        <h3>Design decisions</h3>
        <small className="push">
          {count(v.requested_count, 'requested change')}
        </small>
      </div>
      {v.diff.map((d) => (
        <div
          key={d.key}
          className={'decisionRow line ' + d.status}
          title={'Original · ' + display(d.from)}
        >
          <span className="muted">
            {dims.find((x) => x.key === d.key)?.name || d.key}
          </span>
          <span>
            {display(d.actual || d.from)}
            {d.to && d.status !== 'realized' && (
              <small>Requested {display(d.to)}</small>
            )}
          </span>
          <span
            className={
              d.status === 'preserved'
                ? 'good'
                : d.status === 'realized'
                  ? 'blue'
                  : 'caution'
            }
          >
            {{ realized: 'Changed', dependent: 'Dependent' }[d.status] ||
              d.status}
          </span>
        </div>
      ))}
      <div className="flex sectionHead line">
        <h3>Evidence</h3>
        <a
          className="link push"
          target="_blank"
          rel="noreferrer"
          href={'/cf/run?id=' + run.id}
        >
          Full record <Icon name="ArrowUpRight" size={15} />
        </a>
      </div>
      <Check name="Visible content" pass={v.content} />
      {!!tests.length && (
        <details className="line">
          <summary className="inset">
            <span>Functional tests</span>
            <span className={passed === tests.length ? 'good' : 'caution'}>
              {passed} of {tests.length} passed
            </span>
          </summary>
          {tests.map((t, i) => (
            <Check key={i} name={t.name} pass={t.pass} />
          ))}
        </details>
      )}
      <Check
        name={'Outside the selected region · ' + v.external_nodes + ' nodes'}
        pass={v.change_locality}
      />
      <Check name="End-to-end task" pass={v.user_task} />
      <p className="padded muted">
        {run.result.method === 'model'
          ? 'An independent model annotated this alternative.'
          : 'Verification uses browser measurements.'}{' '}
        {v.user_task == null && 'The end-to-end task still needs human review.'}
      </p>
      {!!run.spec.references?.length && (
        <div className="inset">
          <References items={run.spec.references} />
        </div>
      )}
    </>
  )
}
export default function Report({ run, back, branch }) {
  const [tab, set] = useState(1)
  const { region } = run.spec
  return (
    <>
      <Tabs
        items={['Dimensions', 'Verification', 'Human review']}
        value={tab}
        set={set}
      />
      <div className="designScroll">
        {tab === 0 && (
          <>
            <p className="padded">{region.entry.def}</p>
            <Table
              head={['Dimension', 'Source', 'Alternative']}
              rows={region.entry.dims.map((d) => [
                d.name,
                display(region.attrs[d.key]),
                display(run.result.annotation?.attrs[d.key]),
              ])}
            />
          </>
        )}
        {tab === 1 && <Verification run={run} />}
        <div hidden={tab !== 2}>
          <Judgment id={run.id} />
        </div>
      </div>
      <div className="flex sectionHead">
        <a className="link" href={'/cf/patch?id=' + run.id} download>
          Download source edits <Icon name="Download" size={15} />
        </a>
        <button
          className="textButton push"
          onClick={() => set(tab === 2 ? 1 : 2)}
        >
          {tab === 2 ? 'Verification' : 'Human review'}
          <Icon name="ChevronRight" size={15} />
        </button>
      </div>
      <div className="actionFoot flex between wrap">
        <button onClick={back}>
          <Icon name="ArrowLeft" />
          Back to source
        </button>
        {run.result?.annotation && (
          <button className="primary" onClick={branch}>
            <Icon name="GitBranch" />
            Branch from design
          </button>
        )}
      </div>
    </>
  )
}
