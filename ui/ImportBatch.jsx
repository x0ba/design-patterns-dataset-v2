import { useState } from 'react'
import { count, FormError, Modal } from './shared'

export default function ImportBatch({ state, refresh, close }) {
  const [selection, select] = useState(null)
  const [error, warn] = useState('')
  const [pending, wait] = useState(false)
  const [result, finish] = useState(null)

  async function choose(input) {
    const file = input.files[0]
    select(null)
    warn('')
    if (!file) return
    try {
      const header = JSON.parse(
        (await file.slice(0, 1024).text()).split('\n')[0],
      )
      if (input.files[0] !== file) return
      if (
        header.format !== 'atlas-batch-v1' ||
        !['assignment', 'results'].includes(header.kind) ||
        !Number.isInteger(header.count) ||
        header.count < 1 ||
        header.count > 1000
      )
        throw Error()
      if (file.size > 512 * 1024 * 1024) return warn('Batch exceeds 512 MB.')
      select({ file, kind: header.kind, n: header.count })
    } catch {
      warn(
        'Choose an Atlas assignment or results file. The full dataset export uses a different format.',
      )
    }
  }

  async function submit(e) {
    e.preventDefault()
    if (!selection || pending) return
    warn('')
    wait(true)
    try {
      const res = await fetch('/batch-import?kind=' + selection.kind, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-ndjson' },
        body: selection.file,
      })
      const data = await res.json()
      if (!res.ok) throw Error(data.error || 'Import failed')
      finish(data)
      refresh()
    } catch (err) {
      warn(err.message)
    } finally {
      wait(false)
    }
  }
  const assignment = selection?.kind === 'assignment'
  return (
    <Modal
      title="Import batch"
      close={() => {
        if (!pending) close()
      }}
    >
      {result ? (
        <div className="stack">
          <p role="status">
            {count(result.added, 'new screen')} · {result.matched} matched ·{' '}
            {result.skipped} skipped
          </p>
          {result.incompatible > 0 && (
            <p role="alert">
              {count(result.incompatible, 'screen')} skipped because the labels
              conflict with your codebook.
            </p>
          )}
          {result.skipped > 0 && (
            <p>
              Duplicates and screens with existing work were left unchanged.
            </p>
          )}
          {result.batch &&
            (assignment ? (
              <p>
                Queued {3 * (result.added + result.matched)} ratings. When all
                three ratings are complete for each screen, export the results
                from Pipeline → Batches.
              </p>
            ) : (
              <p>Ratings merged. Your existing reviews are unchanged.</p>
            ))}
          <button
            className="primary"
            onClick={() => {
              close()
              if (result.batch)
                location.hash = assignment
                  ? 'pipeline/batches'
                  : 'screens/batch/' + result.batch
            }}
          >
            {result.batch
              ? assignment
                ? 'View batches'
                : 'View merged screens'
              : 'Done'}
          </button>
        </div>
      ) : (
        <form className="stack" onSubmit={submit}>
          <label>
            Assignment or results file
            <input
              type="file"
              accept=".jsonl"
              disabled={pending}
              onChange={(e) => choose(e.currentTarget)}
            />
          </label>
          {selection ? (
            <>
              <strong>
                {assignment ? 'Labeling assignment' : 'Collaborator results'} ·{' '}
                {count(selection.n, 'screen')}
              </strong>
              <p>
                {assignment
                  ? 'Queue three ratings per eligible screen with ' +
                    state.ai.label +
                    ' using the sender’s codebook. This uses your signed-in account.' +
                    (state.paused ? ' The pipeline is paused.' : '')
                  : 'Import all three ratings and recompute agreement locally. Exact matches can fill unlabeled screens. Existing reviews and ratings stay intact. No model calls are needed.'}
              </p>
            </>
          ) : (
            <p>
              Only import files from a trusted collaborator. Atlas checks each
              screen and skips duplicates.
            </p>
          )}
          <FormError error={error} />
          <button className="primary" disabled={!selection || pending}>
            {pending
              ? 'Importing…'
              : !selection
                ? 'Import batch'
                : assignment
                  ? 'Import and queue ratings'
                  : 'Merge results'}
          </button>
        </form>
      )}
    </Modal>
  )
}
