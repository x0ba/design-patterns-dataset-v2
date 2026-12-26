import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { tmpdir } from 'node:os'
import { agreement } from './agreement.mjs'
process.env.ATLAS_DATA = fs.mkdtempSync(tmpdir() + '/atlas-design-')
const { book, db, run, one, get, set, json, hash, dir, tx } =
  await import('./db.mjs')
const { corpus, audit } = await import('./counterfactual/corpus.mjs')
const { readRun, specification, matrix } =
  await import('./counterfactual/spec.mjs')
const { submit, generate, records, cancel, nextDesignJob } =
  await import('./counterfactual/engine.mjs')
const { context } = await import('./counterfactual/agent.mjs')
const { validatePatch } = await import('./counterfactual/render.mjs')
const { measure, verify } = await import('./counterfactual/verify.mjs')
const { action } = await import('./counterfactual/api.mjs')
test.after(() => {
  db.close()
  fs.rmSync(dir, { recursive: true })
})

const p = [
  [10, 10],
  [190, 10],
  [190, 40],
  [10, 40],
]
const field = (style) => ({
  id: 'text-field',
  p,
  attrs: { style: [style], supporting: ['Label', 'Placeholder'] },
})
function add(id, repo, label, version = get('version')) {
  const image = hash('screen' + id)
  const sets = [[label], [label], [{ ...label, attrs: {} }]]
  run('insert or ignore into repos(name,sha) values(?,?)', repo, 'd'.repeat(40))
  run(
    "insert into screens(id,repo,route,image,nodes,version,report) values(?,?,'/',?,'[]',?,?)",
    id,
    repo,
    image,
    version,
    json(agreement(sets)),
  )
  sets.forEach((set, i) =>
    run(
      'insert into ratings(screen,rater,labels) values(?,?,?)',
      id,
      i,
      json(set),
    ),
  )
  fs.writeFileSync(dir + '/screens/' + image + '.jpg', 'screen' + id)
}
add(1, 'a/site', field('Outlined'))
add(2, 'b/site', field('Filled'))
add(3, 'a/site', field('Filled'))
add(4, 'c/site', field('Filled'))
add(5, 'b/site', field('Filled'))
run('insert into holdouts values(4)')
add(6, 'd/site', { id: 'card', p, attrs: { media: ['None'] } })
add(7, 'e/site', { id: 'card', p, attrs: {} })
const old = [
  {
    ...book().find((e) => e.id === 'text-field'),
    dims: [{ key: 'style', sel: 'one', values: ['Retired', 'Filled'] }],
  },
]
run("insert into books values('old',?)", json(old))
add(8, 'f/site', { id: 'text-field', p, attrs: { style: ['Filled'] } }, 'old')
const input = {
  screen: 1,
  instance: corpus(true).screens[0].labels[0].instance,
  changes: { style: ['Filled'] },
}
test('replay inputs stay tied to the capture even after later setup attempts', async () => {
  const { freezeInputs, bindInputs, readInputs } =
    await import('./preparation.mjs')
  db.exec('savepoint replay_inputs')
  try {
    const source = () => corpus(true).screens.find((s) => s.id === 1)
    const { repo, sha } = source()
    const attempt = (phase) => {
      const id = run(
        "insert into setups(repo,plan) values(?, '{}')",
        repo,
      ).lastInsertRowid
      run(
        'insert into setup_attempts(repo,sha,phase,setup) values(?,?,?,?)',
        repo,
        sha,
        phase,
        id,
      )
      return id
    }
    const setup = attempt('complete')
    attempt('launch')
    assert.equal(source().setup, setup)
    const assets = { 'https://fonts.gstatic.com/site.woff2': 'AQID' }
    const npmLock = Buffer.from('{"lockfileVersion":3}')
    bindInputs(1, sha, freezeInputs({ setup, assets, npmLock }))
    attempt('complete')
    assert.equal(source().setup, setup)
    assert.deepEqual(readInputs(source()), { setup, assets, npmLock })
    assert.equal(readInputs({ ...source(), sha: 'a'.repeat(40) }), undefined)
    // A static screen keeps both its null setup and its empty asset set.
    bindInputs(3, sha, freezeInputs({ assets: {} }))
    const other = corpus(true).screens.find((s) => s.id === 3)
    assert.equal(other.setup, null)
    assert.deepEqual(readInputs(other).assets, {})
  } finally {
    db.exec('rollback to replay_inputs; release replay_inputs')
  }
})

test('audit summary matches frozen consensus coverage without the detailed audit', async () => {
  const { auditSummary } = await import('./counterfactual/summary.mjs')
  const compare = () =>
    assert.equal(json(auditSummary()), json(audit().summary))
  db.exec('savepoint summary')
  try {
    compare()
    db.exec('delete from screens')
    // Keep the generated audits small, with one entry shared across versions.
    const current = book().filter((e) => ['text-field', 'card'].includes(e.id))
    run("insert into books values('current',?)", json(current))
    set('version', 'current')
    compare()

    function screen(repo, version, report) {
      return run(
        'insert into screens(repo,version,report) values(?,?,?)',
        repo,
        version,
        report,
      ).lastInsertRowid
    }
    // Even an unknown label loads its frozen book, without falling back to
    // a matching entry in the latest book.
    screen('b/site', 'old', json({ consensus: [{ id: 'card', p, attrs: {} }] }))
    compare()
    const report = json({ consensus: [field('Retired')] })
    const reviewed = screen('a/site', 'old', report)
    screen('a/site', null, json({ consensus: [field('Filled')] }))
    screen('c/site', 'missing', '{}')
    screen('d/site', 'missing', null)
    screen('d/site', 'missing', 'null')
    screen('orphan', 'missing', report)
    screen('e/site', 'missing', report)
    run("insert into excluded(repo) values('e/site')")
    for (const state of ['held', 'pending'])
      run(
        'insert into quality(screen,state) values(?,?)',
        screen('f/site', 'missing', report),
        state,
      )
    run("insert into edits(screen,labels) values(?,'[]')", reviewed)
    compare()
    const missing = screen('a/site', 'missing', report)
    assert.throws(auditSummary, TypeError)
    assert.throws(audit, TypeError)
    run('delete from screens where id=?', missing)

    let seed = 42
    function pick(xs) {
      seed = (seed * 16807) % 2147483647
      return xs[seed % xs.length]
    }
    for (let i = 0; i < 25; i++) {
      const consensus = Array.from({ length: pick([0, 1, 2, 5]) }, () => ({
        id: pick(['card', 'text-field', 'unknown']),
        p,
        attrs: {
          style: pick([[], ['Filled'], ['Retired'], ['irrelevant']]),
          supporting: pick([[], ['Label', 'Label', 'Placeholder']]),
          extra: ['ignored'],
        },
      }))
      screen(
        pick(['a/site', 'b/site', 'e/site']),
        pick([null, '', 'old', 'current']),
        json({ consensus }),
      )
      compare()
    }
  } finally {
    db.exec('rollback to summary; release summary')
  }
})

test('audit resolves frozen books, many selections, uncertainty, explicit negatives and gaps', () => {
  const { dimensions, ranked } = audit()
  const dim = (entry, key) =>
    dimensions.find(
      (d) =>
        d.entry_id === entry &&
        d.dimension_key === key &&
        d.version === get('version'),
    )
  const media = dim('card', 'media')
  assert.equal(media.missing, 1)
  assert.equal(media.missingness, 0.5)
  assert.deepEqual(media.observed, ['None'])
  assert.equal(media.choices[0].agreement, 2 / 3)
  assert.deepEqual(dim('text-field', 'supporting').observed, [
    'Label',
    'Placeholder',
  ])
  assert.equal(dim('text-field', 'style').regions, 5)
  assert.equal(dim('text-field', 'style').choices[1].repositories, 3)
  assert.ok(
    ranked.some(
      (r) =>
        r.version === 'old' &&
        r.target_value === 'Retired' &&
        !r.target_region_count,
    ),
  )
  assert.ok(ranked.every((r, i) => !i || r.score <= ranked[i - 1].score))
})
test('retrieval excludes source and held repositories, incompatible books and duplicate repos', () => {
  const spec = specification(input)
  assert.deepEqual(
    spec.references.map((r) => r.repo),
    ['b/site'],
  )
  assert.equal(
    specification({ ...input, exclude: ['b/site'] }).references.length,
    0,
  )
  assert.equal(
    specification({ ...input, changes: { style: ['Underline only'] } })
      .references.length,
    0,
  )
  assert.throws(() => specification({ ...input, references: ['fake'] }))
})
test('revision-bound instances, locks, multi-select validity and matrix atomicity', () => {
  assert.throws(() => specification({ ...input, locks: ['style'] }))
  assert.throws(() => specification({ ...input, locks: ['validation'] }))
  assert.throws(() =>
    specification({ ...input, changes: { style: ['Outlined', 'Filled'] } }),
  )
  assert.throws(() =>
    specification({ ...input, changes: { style: ['Elevated'] } }),
  )
  assert.throws(() =>
    specification({
      ...input,
      changes: { supporting: ['Placeholder', 'Label'] },
    }),
  )
  assert.equal(
    specification({ ...input, changes: { supporting: ['Hint text', 'Label'] } })
      .interventions[0].level,
    'structural',
  )
  assert.equal(
    matrix({ style: [['a'], ['b']], labels: [['c'], ['d']] }).length,
    4,
  )
  assert.throws(() => matrix({ style: Array(25).fill(['a']) }))
  assert.throws(() =>
    tx(() => submit({ ...input, axes: { style: [['Filled'], ['Invalid']] } })),
  )
  assert.equal(one('select count(*) n from cf_runs').n, 0)
  db.exec('savepoint revision')
  try {
    run(
      'insert into edits(screen,labels,version) values(1,?,?)',
      json([field('Outlined')]),
      get('version'),
    )
    assert.throws(() => specification(input), /revision/)
  } finally {
    db.exec('rollback to revision;release revision')
  }
})
test('benchmark contexts give the same source task but separate visual and structured evidence', () => {
  const spec = specification({
    ...input,
    engine: 'claude',
    locks: ['supporting'],
  })
  const [a, b, c, d] = ['A', 'B', 'C', 'D'].map((condition) =>
    context({ ...spec, condition }),
  )
  assert.equal(a.examples.length + c.examples.length, 0)
  assert.equal(a.task, b.task)
  assert.equal(c.task, d.task)
  assert.equal(b.examples.length, 1)
  assert.equal(b.examples[0].data, d.examples[0].data)
  assert.ok(!b.examples[0].caption.includes('supporting'))
  assert.ok(d.examples[0].caption.includes('supporting'))
  assert.ok(a.task.includes('Filled') && a.task.includes('Placeholder'))
  assert.deepEqual(JSON.parse(c.task).preserve.hard, ['supporting'])
})
test('patch contract rejects traversal, shell files and empty edits', () => {
  for (const file of [
    '../../a.js',
    '/x.js',
    'a.sh',
    'node_modules/a.js',
    'a/../b.js',
  ])
    assert.throws(() => validatePatch([{ file, find: 'x', text: 'y' }]))
  assert.throws(() => validatePatch([]))
})
test('verification separates unknowns, dependencies, reflow, lost text and behavior', () => {
  const spec = specification({ ...input, allow: ['supporting'] })
  const before = {
    dom: [['D0', null, 'button', [50, 80, 80, 120], 'Send', {}]],
    evidence: { text: 'Hello', typed: true, field: { type: 'text' } },
  }
  const after = structuredClone(before)
  after.dom[0][3] = [80, 90, 120, 150]
  after.annotation = field('Filled')
  after.annotation.attrs.supporting = ['Label']
  const v = verify(spec, before, after)
  assert.equal(v.change_locality, true)
  assert.equal(v.diff[1].status, 'dependent')
  assert.equal(v.functional_tests[0].pass, true)
  after.evidence.text = 'Oops'
  after.evidence.typed = false
  after.dom = []
  after.annotation.attrs = {}
  const issues = verify(spec, before, after)
  assert.equal(issues.status, 'issues')
  assert.equal(issues.intervention_fidelity, null)
  assert.equal(issues.functional_tests[0].pass, false)
  assert.equal(issues.change_locality, false)
  assert.equal(issues.content, false)
  assert.equal(
    verify(spec, { ...before, dom: [] }, after).change_locality,
    null,
  )
})
test('pricing measurements preserve strike-through and detect broken actions', () => {
  const l = {
    id: 'plan-picker',
    p,
    attrs: {
      presentation: ['Tier cards side by side'],
      recommendation: ['Most popular highlight'],
    },
    entry: book().find((e) => e.id === 'plan-picker'),
  }
  const plans = ['Free', 'Basic', 'Pro', 'Plus'].map((title, i) => ({
    title,
    details: [['Time tracking', !i]],
    background: i === 1 ? 'blue' : 'white',
  }))
  const before = {
    evidence: {
      plans,
      clicks: plans.map(() => ({ dialog: 'ok' })),
      layout: 'Tier cards side by side',
      box: [0, 0, 1200, 360],
    },
  }
  const after = structuredClone(before)
  after.evidence.layout = 'Comparison table'
  after.evidence.plans[0].details[0][1] = false
  after.evidence.clicks[0].dialog = null
  after.annotation = measure(l, after)
  const v = verify(
    {
      region: l,
      interventions: [{ key: 'presentation', to: ['Comparison table'] }],
      preserve: {
        hard: ['recommendation'],
        soft: [],
        allow: [],
        composition: 'dependent',
      },
    },
    before,
    after,
  )
  assert.equal(v.intervention_fidelity, 1)
  assert.equal(v.content, false)
  assert.equal(v.functional_tests.filter((t) => t.pass).length, 3)
  assert.equal(v.diff.at(-1).status, 'dependent')
})
test('Design jobs bypass pipeline pause but only recipes bypass model limits', () => {
  db.exec('savepoint paused')
  try {
    set('paused', 1)
    const [ai] = submit({ ...input, engine: 'ai' }).ids
    const [recipe] = submit({ ...input, engine: 'recipe' }).ids
    assert.equal(nextDesignJob().id, ai)
    set('rateUntil', Date.now() + 60000)
    assert.equal(nextDesignJob().id, recipe)
    cancel(recipe)
    assert.equal(nextDesignJob(), undefined)
    set('rateUntil', 0)
    assert.equal(nextDesignJob().id, ai)
    assert.equal(get('paused'), '1')
  } finally {
    db.exec('rollback to paused;release paused')
  }
})

test('model path repairs a failed target, recodes without target leakage, branches and exports separately', async () => {
  const count = one('select count(*) n from screens').n
  const {
    ids: [id],
  } = tx(() => submit({ ...input, engine: 'claude' }))
  let calls = 0,
    edits = 0
  const agent = async (prompt, s, image, examples, role) => {
    calls++
    if (role === 'implementation') {
      edits++
      return {
        answer: { patches: [{ file: 'ui.css', find: 'x', text: 'y' }] },
        usage: { costUSD: 0.01 },
      }
    }
    assert.ok(!prompt.includes('interventions'))
    return {
      answer: field(edits === 1 ? 'Outlined' : 'Filled'),
      usage: { costUSD: 0.02 },
    }
  }
  const open = async (s, l, cb) =>
    cb({
      plan: { patches: [] },
      sources: {},
      render: async (patches) => ({
        image: Buffer.from(patches.length ? 'alternative' : 'screen1').toString(
          'base64',
        ),
        dom: [],
        evidence: { text: 'same' },
      }),
    })
  await generate(id, { agent, open })
  const row = readRun(id)
  assert.equal(row.stage, 'done', row.error)
  assert.equal(calls, 4)
  assert.equal(row.generation.attempts.length, 2)
  assert.equal(row.verification.intervention_fidelity, 1)
  assert.equal(row.generation.usage.length, 4)
  action('/cf/review', {
    id,
    quality: 4,
    reviewer: 'A',
    fidelity: 'yes',
    note: 'Example',
  })
  const child = {
    ...input,
    parent: id,
    instance: 'generated/' + id + '/' + row.result.image,
    changes: { style: ['Outlined'] },
  }
  assert.throws(() => specification({ ...child, screen: 2 }))
  const { ids } = tx(() =>
    submit({
      ...child,
      axes: { style: [['Filled'], ['Outlined'], ['Underline only']] },
    }),
  )
  assert.equal(ids[0], null)
  assert.equal(readRun(ids[1]).parent, id)
  cancel(ids[1])
  assert.equal(readRun(ids[1]).stage, 'cancelled')
  assert.equal(one('select count(*) n from screens').n, count)
  assert.equal([...records(true)].filter((r) => r.type === 'jpeg').length, 2)
  assert.equal(
    [...records()].find((r) => r.type === 'counterfactual').reviews[0].detail
      .quality,
    4,
  )
})

test('Design defers Codex limits independently, then retries on the selected provider', async () => {
  const { chooseModel, models } = await import('./ai.mjs')
  const {
    ids: [id],
  } = tx(() => submit({ ...input, engine: 'ai' }))
  chooseModel(models[1])
  const open = async (s, l, cb) =>
    cb({
      plan: { patches: [] },
      sources: {},
      render: async () => ({
        image: Buffer.from('screen1').toString('base64'),
        dom: [],
        evidence: { text: 'same' },
      }),
    })
  await generate(id, {
    open,
    agent: async () => {
      throw Error('usage limit')
    },
  })
  const queued = readRun(id)
  assert.equal(queued.stage, 'queued')
  assert.equal(queued.generation.provider, 'codex')
  assert.equal(queued.generation.attempts.length, 1)
  assert.ok(Number(get('codexUntil')) > Date.now())
  assert.equal(get('rateUntil'), undefined)
  assert.equal(one('select due from jobs where id=?', id).due, 0)
  chooseModel(models[0])
  await generate(id, {
    open,
    agent: async (prompt, s, image, examples, role) => ({
      answer:
        role === 'implementation'
          ? { patches: [{ file: 'ui.css', find: 'x', text: 'y' }] }
          : field('Filled'),
      usage: {},
    }),
  })
  assert.equal(readRun(id).generation.model, models[0].model)
  assert.equal(readRun(id).stage, 'done')
})

// Optional end-to-end regression on a real pinned screen. Copy only the
// selected source into the temporary database, never queue work on live data.
test(
  'replay and edit a retained static field in isolated Chromium',
  {
    skip: !process.env.ATLAS_TEST_COUNTERFACTUAL,
    timeout: 180000,
  },
  async () => {
    const { DatabaseSync } = await import('node:sqlite')
    const root = process.env.ATLAS_TEST_COUNTERFACTUAL
    const live = new DatabaseSync(root + '/atlas.sqlite', { readOnly: true })
    const s = live
      .prepare(
        "select s.*,r.sha from screens s join repos r on s.repo=r.name where repo='psthomas/notebook-html' and report is not null limit 1",
      )
      .get()
    assert.ok(s, 'The static notebook fixture must be present')
    const entries = live
      .prepare('select entries from books where version=?')
      .get(s.version)
    live.close()
    run('insert or ignore into books values(?,?)', s.version, entries.entries)
    run('insert into repos(name,sha) values(?,?)', s.repo, s.sha)
    run(
      'insert into screens(id,repo,route,image,nodes,version,report) values(100,?,?,?,?,?,?)',
      s.repo,
      s.route,
      s.image,
      s.nodes,
      s.version,
      s.report,
    )
    fs.copyFileSync(
      root + '/screens/' + s.image + '.jpg',
      dir + '/screens/' + s.image + '.jpg',
    )
    const archive = '/counterfactuals/' + s.sha + '.tgz'
    if (fs.existsSync(root + archive))
      fs.copyFileSync(root + archive, dir + archive)
    const l = corpus(true)
      .screens.find((r) => r.id === 100)
      .labels.find((l) => l.id === 'text-field')
    const {
      ids: [id],
    } = tx(() =>
      submit({
        screen: 100,
        instance: l.instance,
        engine: 'recipe',
        changes: { style: ['Underline only'] },
      }),
    )
    await generate(id)
    const r = readRun(id)
    assert.equal(r.stage, 'done', r.error)
    assert.ok(r.replay.match)
    assert.notEqual(r.before.image, r.result.image)
    assert.equal(r.verification.intervention_fidelity, 1)
    assert.equal(r.verification.functional_tests[0].pass, true)
    assert.equal(r.verification.content, true)
    assert.equal(r.verification.change_locality, true)
  },
)
