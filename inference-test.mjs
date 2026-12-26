import test from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { DatabaseSync } from 'node:sqlite'
import { inferGraph, patterns } from './inference.mjs'

const catalog = new Map(
  Object.entries({
    task: { level: 'archetype' },
    list: { level: 'pattern' },
    form: { level: 'pattern', relations: { uses: ['field'] } },
    card: { level: 'component' },
    field: { level: 'component' },
    badge: { level: 'component' },
  }).map(([id, e]) => [id, { ...e, name: id }]),
)
const box = (id, x, y, w = 100, h = 100) => ({
  id,
  p: [
    [x, y],
    [x + w, y],
    [x + w, y + h],
    [x, y + h],
  ],
  ...(id === '?' ? { gap: ['Action', 'reason'] } : {}),
})
const graph = (labels, dom, flat) => inferGraph(1, labels, catalog, dom, flat)
const structural = (g) =>
  g.edges.filter(
    (e) =>
      e.type === 'contains' ||
      (e.type === 'shares bounds with' &&
        g.nodes[+e.from.slice(1)].level !== g.nodes[+e.to.slice(1)].level),
  )
const pairs = (g) => structural(g).map((e) => [e.from, e.to])
const cards = [
  box('card', 0, 0),
  box('card', 110, 0),
  box('?', 10, 40, 40, 25),
  box('?', 120, 40, 40, 25),
]

test('coincident levels form a single chain, with distinct sibling links', () => {
  const labels = [box('task', 0, 0, 210), box('list', 0, 0, 210), ...cards]
  const g = graph(labels)
  assert.deepEqual(g, graph(labels))
  assert.deepEqual(pairs(g), [
    ['n0', 'n1'],
    ['n1', 'n2'],
    ['n1', 'n3'],
    ['n2', 'n4'],
    ['n3', 'n5'],
  ])
  assert.equal(g.edges[0].type, 'shares bounds with')
  assert.deepEqual(
    g.edges.slice(5).map((e) => e.type),
    ['adjacent to', 'aligned with', 'repeats'],
  )
  assert.deepEqual(g.nodes[4], {
    id: 'n4',
    index: 4,
    name: 'Action',
    level: 'unknown',
    entry: '?',
    p: labels[4].p,
  })
  assert.ok(g.edges.every((e) => e.evidence))
  assert.deepEqual(graph([]), { screen: 1, nodes: [], edges: [] })
})

test('use polygon coverage, avoid inverted hierarchy and ambiguous parents', () => {
  const concave = {
    id: 'list',
    p: [
      [0, 0],
      [100, 0],
      [100, 20],
      [20, 20],
      [20, 100],
      [0, 100],
    ],
  }
  assert.deepEqual(graph([concave, box('field', 40, 40, 40, 40)]).edges, [])
  assert.equal(
    graph([concave, box('field', 10, 40, 40, 40)]).edges[0].type,
    'overlaps',
  )
  assert.deepEqual(
    pairs(graph([box('field', 0, 0), box('list', 10, 10, 20, 20)])),
    [],
  )
  const labels = [
    box('list', 0, 0),
    box('form', 20, 0),
    box('badge', 30, 10, 20, 20),
  ]
  assert.deepEqual(pairs(graph(labels)), [])
  assert.deepEqual(
    pairs(graph([...labels.slice(0, 2), box('field', 30, 10, 20, 20)])),
    [['n1', 'n2']],
  )
  assert.deepEqual(
    pairs(graph([box('field', 0, 0), box('badge', 30, 10, 20, 20)])),
    [],
  )
})

test('unique sampled DOM ancestry resolves ambiguity, wrappers do not', () => {
  const labels = [
    box('list', 0, 0),
    box('form', 20, 0),
    box('badge', 30, 10, 20, 20),
  ]
  const dom = [
    ['D0', null, 'div', [0, 0, 100, 100]],
    ['D1', null, 'form', [20, 0, 120, 100]],
    ['D2', 'D0', 'button', [30, 10, 50, 30]],
  ]
  const g = graph(labels, dom, [['button', '', 30, 10, 50, 30]])
  assert.deepEqual(pairs(g), [['n0', 'n2']])
  assert.match(g.edges[0].evidence, /DOM ancestor, matched button/)
  assert.deepEqual(
    pairs(graph(labels, [...dom, ['D3', 'D2', 'span', dom[2][3]]])),
    [],
  )
})

test('local links stay sparse and avoid accidental repeats', () => {
  const row = Array.from({ length: 10 }, (_, i) =>
    box('card', i * 30, 0, 24, 24),
  )
  assert.equal(graph(row).edges.filter((e) => e.type === 'repeats').length, 9)
  assert.ok(
    graph([row[0], box('badge', 0, 40, 24, 24)]).edges.some(
      (e) => e.type === 'precedes',
    ),
  )
  for (const labels of [
    cards.slice(0, 3),
    [box('?', 0, 0), box('?', 110, 0)],
    [box('card', 0, 0), box('card', 110, 0, 20)],
    [box('card', 0, 0), box('card', 400, 0)],
  ]) {
    assert.ok(!graph(labels).edges.some((e) => e.type === 'repeats'))
  }
})

test('typed subtrees count occurrences and distinct screens, including nested multiplicity', () => {
  const g = graph([box('list', 0, 0, 210), ...cards])
  const [local] = patterns([g])
  assert.equal(local.count, 2)
  assert.equal(local.screens, 1)
  assert.deepEqual(local.graph.nodes, [g.nodes[1], g.nodes[3]])
  assert.deepEqual(local.graph.edges, [g.edges[2]])
  assert.deepEqual(local.examples, [
    { screen: 1, node: 'n1' },
    { screen: 1, node: 'n2' },
  ])
  const [inner, outer] = patterns([g, { ...g, screen: 2 }])
  assert.equal(inner.count, 4)
  assert.equal(outer.screens, 2)
  assert.equal(outer.name, 'list → 2 × card (Action)')
  assert.deepEqual(outer.graph, g)
  assert.deepEqual(patterns([graph(cards.slice(0, 2))]), [])
  assert.deepEqual(
    patterns([graph([...cards.slice(0, 3), box('badge', 120, 40, 40, 25)])]),
    [],
  )
})

test('batch keeps all screens, patterns follow eligibility and current revisions', async (t) => {
  process.env.ATLAS_DATA = mkdtempSync(tmpdir() + '/graph-test-')
  const { db, dir, run, json, set } = await import('./db.mjs')
  const { batch, recurringPatterns, screenGraph } = await import('./graphs.mjs')
  t.after(() => {
    db.close()
    rmSync(dir, { recursive: true })
  })
  for (let id = 1; id <= 5; id++)
    run(
      'insert into screens(id,repo,report) values(?,?,?)',
      id,
      id === 3 ? 'excluded' : 'app',
      id === 5 ? null : json({ consensus: [cards[0], cards[2]] }),
    )
  run("insert into excluded(repo) values('excluded')")
  run("insert into quality(screen,state) values(4,'held')")
  assert.equal(batch().graphs.length, 5)
  assert.deepEqual(batch().graphs[4], { screen: 5, nodes: [], edges: [] })
  assert.deepEqual(batch().patterns, await recurringPatterns())
  assert.equal(batch().patterns[0].count, 2)
  run("insert into assisted(screen,labels) values(2,'[]')")
  assert.deepEqual(await recurringPatterns(), [])
  run('insert into edits(screen,labels) values(2,?)', json(cards))
  const { timers } = t.mock
  timers.enable({ apis: ['setTimeout'] })
  assert.equal(screenGraph(2).nodes.length, 4)
  assert.equal((await recurringPatterns())[0].count, 3)
  assert.throws(() => screenGraph(99), /Unknown screen/)

  await t.test('screen reads reuse the catalog until a commit', async (t) => {
    const entries = (name) => json([{ id: 'card', name, level: 'component' }])
    run("insert into books values('test',?)", entries('Card'))
    set('version', 'test')
    const parse = t.mock.method(JSON, 'parse')
    assert.equal(screenGraph(1).nodes[0].name, 'Card')
    assert.equal(screenGraph(2).nodes[0].name, 'Card')
    assert.equal(
      parse.mock.calls.filter((c) => c.arguments[0] === entries('Card')).length,
      1,
    )
    parse.mock.restore()

    // Suspend a pattern scan on the old snapshot during a same-version edit.
    const before = batch().patterns
    let now = 0
    t.mock.method(performance, 'now', () => (now += 20)) // Yield after each screen.
    const pending = recurringPatterns()
    const writer = new DatabaseSync(db.location())
    try {
      writer.exec('begin')
      writer.prepare("replace into books values('test',?)").run(entries('Tile'))
      assert.equal(screenGraph(1).nodes[0].name, 'Card')
      writer.exec('commit')
    } finally {
      writer.close()
    }
    assert.equal(screenGraph(1).nodes[0].name, 'Tile')
    assert.deepEqual(screenGraph(1), batch().graphs[0])
    assert.deepEqual(await pending, before)
    assert.notDeepEqual(await recurringPatterns(), before)
  })

  await t.test('failed reads roll back and idle readers close', (t) => {
    run("insert into books values('broken','invalid')")
    set('version', 'broken')
    assert.throws(() => screenGraph(1), SyntaxError)
    assert.equal(db.prepare('pragma wal_checkpoint(truncate)').get().busy, 0)
    run("update books set entries='[]' where version='broken'")
    assert.equal(screenGraph(1).nodes[0].name, 'Unknown')
    const close = t.mock.method(DatabaseSync.prototype, 'close')
    timers.tick(1000)
    assert.equal(close.mock.callCount(), 1)
    assert.deepEqual(screenGraph(1), batch().graphs[0])
    timers.tick(1000)
  })
})

test('graphs CLI emits JSON and JSONL while importing stays silent', (t) => {
  const dir = mkdtempSync(tmpdir() + '/graph-cli-')
  t.after(() => rmSync(dir, { recursive: true }))
  const node = (...args) =>
    execFileSync(process.execPath, args, {
      env: { ...process.env, ATLAS_DATA: dir },
      encoding: 'utf8',
    })
  node(
    '-e',
    "import('./db.mjs').then(({run}) => run('insert into screens(id) values(1)'))",
  )
  const graph = { screen: 1, nodes: [], edges: [] }
  assert.deepEqual(JSON.parse(node('graphs.mjs', 'json')), {
    graphs: [graph],
    patterns: [],
  })
  assert.deepEqual(JSON.parse(node('graphs.mjs', 'jsonl')), { graph })
  assert.equal(node('-e', "import('./graphs.mjs')"), '')
})
