import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'

const source = readFileSync(
  new URL('./src/js-draw.js', import.meta.url),
  'utf8',
)
const window = {}
new Function('window', 'IntersectionObserver', source)(window, class {})
const { ANY, q, matchScreen } = window.DPD

test('a wildcard leaves a distinct child for each later requirement in query order', () => {
  const regions = [
    { k: 0, e: 0, kids: [1, 2, 3, 4] },
    { k: 1, e: 1, kids: [] },
    { k: 2, e: 2, kids: [] },
    { k: 3, e: 1, kids: [] },
    { k: 4, e: 2, kids: [] },
  ]
  assert.deepEqual(matchScreen(regions, q([0, [[ANY], [1], [1]]])), [
    [0, 2, 1, 3],
  ])
})

test('nested and deep siblings cannot claim the same descendant', () => {
  const regions = [
    { k: 0, e: 0, kids: [1, 2] },
    { k: 1, e: 1, kids: [3] },
    { k: 2, e: 1, kids: [4] },
    { k: 3, e: 2, kids: [] },
    { k: 4, e: 3, kids: [] },
  ]
  const nested = [1, [[ANY]]]
  const deep = [2, [], 1]
  assert.deepEqual(matchScreen(regions, q([0, [[1], [1], deep]])), [
    [0, 1, 2, 3],
  ])
  assert.deepEqual(matchScreen(regions, q([0, [nested, deep]])), [[0, 2, 4, 3]])
  assert.deepEqual(matchScreen(regions, q([0, [nested, [2]]])), [])
  assert.deepEqual(matchScreen(regions, q([0, [nested, nested, deep]])), [])
  const anywhere = [ANY, [], 1]
  assert.deepEqual(matchScreen(regions, q([0, [anywhere, anywhere]])), [
    [0, 2, 4],
  ])
})

test('repeated children do not trigger a permutation search on a miss', () => {
  const kids = Array.from({ length: 89 }, (_, i) => i + 1)
  // Bound work even if the regression returns, without timing the machine.
  let reads = 0
  const regions = [
    { k: 0, e: 0, kids },
    ...kids.map((k) => ({
      k,
      get e() {
        assert.ok(++reads < 10000, 'too many candidate checks')
        return 1
      },
      kids: [],
    })),
  ]
  const markers = kids.map(() => [1])
  assert.deepEqual(matchScreen(regions, q([0, [...markers, [ANY]]])), [])
  assert.deepEqual(matchScreen(regions, q([0, [[1], [1], [1], [2]]])), [])
  assert.deepEqual(matchScreen(regions, q([0, markers])), [[0, ...kids]])
})
