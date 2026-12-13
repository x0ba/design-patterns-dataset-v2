// Reconcile v1 manual.json files with imported edit rows. Match the site,
// timestamp and note together. A v1 route alone may have real later reviews.
import { all, run, tx } from './db.mjs'

export function identifyImports(records) {
  return tx(() => {
    let count = 0
    for (const { batch, site, labeledAt, note, origin } of records) {
      if (
        origin !== 'manual' ||
        !batch ||
        !site ||
        !Number.isFinite(Date.parse(labeledAt))
      )
        continue
      const rows = all(
        `select e.id,c.changes from edits e join screens s on s.id=e.screen
         left join corrections c on c.edit=e.id
         where instr(s.route,?)>0 and e.created=? and e.note=?
         and e.id not in (select edit from imported_edits)`,
        '[v1 ' + batch + '/' + site + ' ',
        Date.parse(labeledAt),
        note ?? '',
      )
      if (rows.length !== 1) continue
      const { id, changes } = rows[0]
      run(
        'insert into imported_edits(edit,source,inferred_changes) values(?,?,?)',
        id,
        'dataset/' + batch + '/sites/' + site + '/manual.json',
        changes,
      )
      // Keep a neutral row so an older worker cannot infer deletions again.
      run("update corrections set changes='[]' where edit=?", id)
      count++
    }
    return count
  })
}
