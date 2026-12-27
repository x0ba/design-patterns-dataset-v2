import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { agreement } from './agreement.mjs'

process.env.ATLAS_DATA = mkdtempSync(tmpdir() + '/atlas-coverage-')
const { db, run, one, book, json } = await import('./db.mjs')
const { controls, uncovered, resolve, ratingPhase } =
  await import('./coverage.mjs')
const { rate } = await import('./rate.mjs')
test.after(() => {
  db.close()
  rmSync(process.env.ATLAS_DATA, { recursive: true })
})
const region = (id, [a, b, c, d], gap) => ({
  id,
  p: [
    [a, b],
    [c, b],
    [c, d],
    [a, d],
  ],
  attrs: {},
  ...(gap && { gap: [gap, 'Reason'] }),
})
const missing = (dom, labels) =>
  uncovered(dom, labels, book()).map((c) => [c.node, c.missing])
const combobox = { role: 'combobox', type: 'text', 'aria-label': 'Where from?' }

test('an editable combobox needs a text field and an autocomplete', () => {
  const box = [160, 444, 442, 500]
  const dom = [
    ['D0', null, 'input', box, '', combobox],
    ['D1', null, 'div', [160, 400, 298, 436], '', { role: 'combobox' }],
  ]
  const field = region('text-field', box)
  assert.deepEqual(missing(dom, [field]), [
    ['D0', ['autocomplete']],
    ['D1', ['select']],
  ])
  assert.deepEqual(
    missing(dom, [
      field,
      region('autocomplete', box),
      region('?', [160, 400, 298, 436], 'Dropdown trigger'),
    ]),
    [],
  )
})

test('each switch or radio needs its own region, whatever surrounds it', () => {
  const dom = [
    ['D0', null, 'button', [10, 10, 50, 30], '', { role: 'switch' }],
    // The native input behind the drawn switch is the same control.
    [
      'D1',
      null,
      'input',
      [0, 0, 60, 40],
      '',
      { type: 'checkbox', proxy: true },
    ],
    ['D2', null, 'input', [10, 60, 30, 80], '', { type: 'radio' }],
    [
      'D3',
      null,
      'input',
      [100, 60, 200, 90],
      '',
      { type: 'radio', proxy: true },
    ],
    ['D4', null, 'a', [0, 0, 1, 1], 'Skip to content', {}],
    ['D5', null, 'button', [300, 10, 380, 40], 'Save', {}],
    ['D6', null, 'div', [300, 50, 380, 90], 'Text', {}],
  ]
  assert.deepEqual(
    controls(dom).map((c) => c.node),
    ['D0', 'D2', 'D3', 'D5'],
  )
  const group = region('choice-control', [0, 0, 220, 100])
  assert.equal(missing(dom, [group]).length, 4)
  const first = region('?', [10, 60, 30, 80], 'Radio button')
  assert.deepEqual(
    missing(dom, [group, first]).map(([node]) => node),
    ['D0', 'D3', 'D5'],
  )
  assert.deepEqual(
    missing(dom, [
      group,
      first,
      region('?', [104, 66, 120, 82], 'Radio button'),
      region('?', [10, 10, 50, 30], 'Toggle switch'),
      region('card', [300, 10, 380, 40]),
    ]),
    [],
  )
})

test('resolution keeps the first matching region and records every requested addition', () => {
  const box = [0, 0, 100, 40]
  const original = region('button', box)
  const narrower = region('button', [0, 0, 89, 40])
  const save = region('?', box, 'Save')
  const cancel = region('?', box, 'Cancel')
  const other = region('link', box)
  const labels = [original]
  const missing = ['button']
  const list = ['D0', 'D1', 'D2'].map((node) => ({ node, box, missing }))
  const answer = {
    D1: { add: [region('button', [0, 0, 89, 40]), cancel, other] },
    D0: {
      add: [
        region('button', [0, 0, 90, 40]),
        narrower,
        save,
        { ...region('?', box), gap: ['Save', 'Another reason'] },
      ],
    },
    D2: { covered: 'R0' },
  }
  const result = resolve(answer, list, labels, (a) => a)
  assert.deepEqual(result.labels, [original, narrower, save, cancel, other])
  assert.deepEqual(result.decisions, [
    { node: 'D0', missing, added: ['button', 'button', 'Save', 'Save'] },
    { node: 'D1', missing, added: ['button', 'Cancel', 'link'] },
    { node: 'D2', missing, covered: 'R0' },
  ])
  assert.deepEqual(labels, [original])
  answer.D2.covered = 'R1'
  assert.throws(() => resolve(answer, list, labels, (a) => a), {
    message: 'Invalid region R1 for control D2',
  })
})

test('rechecking an edited polygon uses its new position', () => {
  const box = [0, 0, 100, 40]
  const label = region('button', box)
  const list = [{ node: 'D0', box, missing: ['button'] }]
  const check = () => resolve({ D0: { covered: 'R0' } }, list, [label])
  assert.equal(check().decisions[0].covered, 'R0')
  for (const point of label.p) point[0] += 100
  assert.throws(check, { message: 'Invalid region R0 for control D0' })
})

test('labels that share a box keep their own votes in consensus', () => {
  const box = [0, 0, 100, 40]
  const field = region('text-field', box),
    auto = region('autocomplete', box)
  const { consensus } = agreement([
    [field, auto],
    [auto, field],
    [field, auto],
  ])
  assert.deepEqual(consensus.map((l) => l.id).sort(), [
    'autocomplete',
    'text-field',
  ])
})

test('a rating accounts for every declared control and resumes at the failed pass', async () => {
  const box = [160, 444, 442, 500]
  const dom = [
    ['D0', null, 'input', box, '', combobox],
    ['D1', null, 'button', [500, 444, 560, 500], 'Search', {}],
    ['D2', null, 'button', [600, 444, 660, 500], 'Behind a dialog', {}],
  ]
  const target = run(
    "insert into screens(repo,nodes) values('coverage','[]')",
  ).lastInsertRowid
  run('insert into screen_dom values(?,?)', target, json(dom))
  const passes = []
  let decisions = { D0: { add: [{ id: 'autocomplete', p: 'D0' }] } }
  const ask = async (prompt) => {
    if (prompt.includes('Code the observable')) {
      passes.push('dimensions')
      const dims = book().find((e) => e.id === 'text-field').dims
      return { answer: { R0: { [dims[0].key]: [0] } }, usage: { n: 3 } }
    }
    if (prompt.includes('Check a completed annotation')) {
      passes.push('coverage')
      assert.match(prompt, /"missing":\["autocomplete"\]/)
      assert.match(prompt, /\["R0","text-field",null,\[160,444,442,500\]\]/)
      if (passes.length > 2) assert.match(prompt, /Unresolved control D1/)
      return { answer: decisions, usage: { n: 2 } }
    }
    passes.push('detection')
    return { answer: [{ id: 'text-field', p: 'D0' }], usage: { n: 1 } }
  }
  const job = { target, error: '' }
  const attempt = () => rate(job, { rater: 1 }, ask)
  await assert.rejects(attempt(), (e) => {
    job.error = e.message
    return /Unresolved control D1/.test(e.message)
  })
  assert.equal(ratingPhase(target, 1), 'coverage')
  assert.equal(
    JSON.parse(one('select raw from ratings where screen=?', target).raw)
      .length,
    1,
  )
  decisions = {
    ...decisions,
    D1: { add: [{ id: '?', p: 'D1', gap: ['Submit search', 'Run a search'] }] },
    D2: { omit: 'Hidden by a dialog' },
  }
  await attempt()
  assert.deepEqual(passes, ['detection', 'coverage', 'coverage', 'dimensions'])
  const row = one('select * from ratings where screen=?', target)
  assert.deepEqual(
    JSON.parse(row.labels).map((l) => l.id),
    ['text-field', 'autocomplete', '?'],
  )
  assert.equal(JSON.parse(row.usage).length, 3)
  const saved = one('select * from coverage where screen=?', target)
  assert.equal(saved.controls, 3)
  assert.deepEqual(
    JSON.parse(saved.decisions).map((d) => d.added || d.omit),
    [['autocomplete'], ['Submit search'], 'Hidden by a dialog'],
  )
})

test('unsupported answers are rejected before they change a rating', async () => {
  const dom = [['D0', null, 'button', [10, 10, 60, 40], 'Save', {}]]
  for (const [answer, error] of [
    [{}, /Unresolved control D0/],
    [{ D9: { omit: 'x' } }, /Unknown control D9/],
    [{ D0: { covered: 'R0' } }, /Invalid region R0/],
    [{ D0: { covered: 'R7' } }, /Invalid region R7/],
    [{ D0: { add: [{ id: 'nope', p: 'D0' }] } }, /Invalid entry nope/],
    [{ D0: { add: [{ id: '?', p: 'D0' }] } }, /Unclassified region/],
    [
      { D0: { add: [{ id: 'form', p: [500, 500, 600, 600] }] } },
      /Invalid position/,
    ],
  ]) {
    const target = run(
      "insert into screens(repo,nodes) values('coverage','[]')",
    ).lastInsertRowid
    run('insert into screen_dom values(?,?)', target, json(dom))
    const ask = async (prompt) => ({
      answer: prompt.includes('Check a completed annotation')
        ? answer
        : [{ id: 'form', p: [200, 200, 300, 300] }],
      usage: {},
    })
    await assert.rejects(rate({ target }, { rater: 1 }, ask), error)
    assert.equal(ratingPhase(target, 1), 'coverage')
    assert.equal(
      JSON.parse(one('select raw from ratings where screen=?', target).raw)
        .length,
      1,
    )
  }
})

test('dimension retries keep valid rows private and repair only the remaining IDs', async () => {
  const { policy } = await import('./resilience.mjs')
  const target = run(
    "insert into screens(repo,nodes) values('repair','[]')",
  ).lastInsertRowid
  const row = () =>
    one('select * from ratings where screen=? and rater=1', target)
  const job = { target }
  const dim = book()
    .find((e) => e.id === 'form')
    .dims.find((d) => d.sel === 'one' && d.values.length > 1)
  const valid = { [dim.key]: [0] }
  const attempt = (answer, ids) =>
    rate(job, { rater: 1 }, async (prompt) => {
      if (prompt.startsWith('Catalogue'))
        return {
          answer: [0, 1, 2].map((i) =>
            region('form', [10 * i, 0, 10 * i + 5, 10]),
          ),
          usage: { step: 'detect' },
        }
      const regions = JSON.parse(
        prompt.match(/explicit string identifiers: (.*)/)[1],
      )
      assert.deepEqual(
        regions.map(([id]) => id),
        ids,
      )
      return { answer, usage: { step: ids.join() } }
    })
  await assert.rejects(
    attempt({ R0: valid, R1: { [dim.key]: [0, 1] }, R2: { other: [1] } }, [
      'R0',
      'R1',
      'R2',
    ]),
    (error) => {
      assert.match(error.message, /Invalid values/)
      assert.equal(policy('rate', 0, error, 1000).due, 0)
      assert.equal(policy('rate', 5, error, 1000).retry, false)
      return true
    },
  )
  assert.equal(row().labels, null)
  assert.deepEqual(JSON.parse(row().raw)[0].attrs, {})
  await assert.rejects(attempt({ R0: valid }, ['R1', 'R2']), /Unknown region/)
  await assert.rejects(
    attempt({ R1: valid }, ['R1', 'R2']),
    (error) => {
      assert.match(error.message, /Missing dimension/)
      assert.equal(policy('rate', 1, error, 1000).due, 0)
      return true
    },
  )
  assert.equal(JSON.parse(row().usage).length, 3)
  assert.equal(row().labels, null)
  await assert.rejects(
    attempt({ R2: { [dim.key]: [999] } }, ['R2']),
    (error) => {
      assert.equal(policy('rate', 1, error, 1000).due, 61000)
      return true
    },
  )
  await attempt({ R2: { [dim.key]: [1] } }, ['R2'])
  assert.deepEqual(
    JSON.parse(row().labels).map((l) => l.attrs[dim.key]),
    [[dim.values[0]], [dim.values[0]], [dim.values[1]]],
  )
  assert.equal(JSON.parse(row().usage).length, 5)
  assert.equal(
    one('select 1 from dimension_repairs where screen=?', target),
    undefined,
  )
})

test('changed detection invalidates a saved dimension repair', async () => {
  const target = run(
    "insert into screens(repo,nodes) values('redo','[]')",
  ).lastInsertRowid
  const key = book().find((e) => e.id === 'form').dims[0].key
  const labels = [
    region('form', [0, 0, 40, 40]),
    region('form', [50, 0, 80, 40]),
  ]
  const valid = { [key]: [0] }
  await assert.rejects(
    rate({ target }, { rater: 1 }, async (prompt) =>
      prompt.startsWith('Catalogue')
        ? { answer: labels }
        : { answer: { R0: valid, R1: { [key]: [-1] } } },
    ),
    /Invalid values/,
  )
  run('update ratings set raw=? where screen=?', json(labels.reverse()), target)
  await rate({ target }, { rater: 1 }, async (prompt) => {
    assert.match(prompt, /"R0","form"/)
    assert.match(prompt, /"R1","form"/)
    return { answer: { R0: valid, R1: valid } }
  })
})
