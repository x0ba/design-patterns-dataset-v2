import test from 'node:test'
import assert from 'node:assert/strict'
import { agreement } from '../agreement.mjs'
import { evidence, matchEvidence } from './evidence.mjs'

const label = (id, x = 0) => ({
  id,
  p: [
    [x, 0],
    [x + 40, 0],
    [x + 40, 40],
    [x, 40],
  ],
  attrs: {},
})
test('a missed region or a split vote does not shift later consensus labels', () => {
  const a = label('form', 60),
    b = label('?', 120)
  const units = evidence(
    agreement([
      [label('card'), a, b],
      [label('menu'), b],
      [label('form'), a, b],
    ]),
  )
  assert.deepEqual(
    units.map((v) => v.label?.id),
    [undefined, 'form', '?'],
  )
  const [unknown, form] = matchEvidence([b, a], units)
  assert.deepEqual(form.votes, ['form', '∅', 'form'])
  assert.deepEqual(unknown.votes, ['?', '?', '?'])
})
test('edits cannot inherit votes by position or reuse a single match twice', () => {
  const a = label('form')
  const units = evidence(agreement([[a], [a], [a]]))
  const matched = matchEvidence([label('form', 50), label('menu'), a, a], units)
  assert.deepEqual(matched, [null, null, units[0], null])
})
