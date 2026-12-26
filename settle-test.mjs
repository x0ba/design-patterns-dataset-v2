import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { tmpdir } from 'node:os'
import sharp from 'sharp'

const root = fs.mkdtempSync(tmpdir() + '/atlas-settle-')
process.env.ATLAS_DATA = root
const { db, run, one, all, get, hash, json, book } = await import('./db.mjs')
const { agreement, findEntry } = await import('./agreement.mjs')
const {
  applyChanges,
  applyFamilies,
  candidates,
  closeups,
  fetchOriginal,
  majority,
  queueSettling,
  settle,
} = await import('./settle.mjs')
test.after(() => {
  db.close()
  fs.rmSync(root, { recursive: true, force: true })
})

const rect = (l, t, r, b) => [
  [l, t],
  [r, t],
  [r, b],
  [l, b],
]
const label = (id, box, gap) => ({
  id,
  p: rect(...box),
  attrs: {},
  ...(gap && { gap: [gap, 'Because'] }),
})
const entries = [
  { id: 'text-field', name: 'Text field', dims: [] },
  { id: 'addition-7', name: 'Icon button', dims: [] },
]
const groups = new Map([
  [61, { id: 61, name: 'Icon option tile', reason: 'Pick a glyph' }],
])
const all1280 = [0, 0, 1280, 800]

// A 1280 × 640 capture, padded above and below, from an original twice as wide.
const original = await sharp({
  create: { width: 2560, height: 1280, channels: 3, background: '#ffffff' },
})
  .composite([
    {
      input: {
        create: { width: 80, height: 80, channels: 3, background: '#ff0000' },
      },
      left: 200,
      top: 200,
    },
  ])
  .png()
  .toBuffer()
const jpeg = await sharp({
  create: { width: 1280, height: 800, channels: 3, background: '#ffffff' },
})
  .jpeg()
  .toBuffer()
const image = hash(jpeg),
  originalHash = hash(original)
fs.writeFileSync(root + '/screens/' + image + '.jpg', jpeg)
const source = {
  id: 'linear-docs',
  kind: 'documentation',
  originalUrl: 'https://webassets.linear.app/one.png',
  originalHash,
  bounds: [0, 80, 1280, 640],
}
run(
  "insert into repos(name,batch,topic,status) values('web/linear-docs/1',1,'documentation','labeled')",
)

function screen(id, sets) {
  run(
    "insert into screens(id,repo,title,image,nodes,version,examples,report) values(?,'web/linear-docs/1','One',?,'[]',?,'[]',?)",
    id,
    image,
    get('version'),
    json(agreement(sets)),
  )
  run('insert into screen_sources values(?,?)', id, json(source))
  sets.forEach((labels, i) =>
    run(
      'insert into ratings values(?,?,?,?,?)',
      id,
      i + 1,
      json(labels),
      json(labels),
      '[]',
    ),
  )
}

test('a name or its slug finds the entry, and unknown IDs stay unknown', () => {
  assert.equal(findEntry(entries, 'addition-7').id, 'addition-7')
  assert.equal(findEntry(entries, 'icon-button').id, 'addition-7')
  assert.equal(findEntry(entries, 'Text field').id, 'text-field')
  assert.equal(findEntry(entries, 'addition-8'), undefined)
})

test('candidates keep regions only one rater saw and name shared proposals once', () => {
  const sets = [
    [label('text-field', [0, 0, 100, 40]), label('?', [200, 0, 240, 40], 'A')],
    [label('?', [200, 0, 240, 40], 'B')],
    [label('addition-7', [500, 0, 540, 40])],
  ]
  const roots = new Map([
    [json(['A', json(rect(200, 0, 240, 40))]), 61],
    [json(['B', json(rect(200, 0, 240, 40))]), 61],
  ])
  const pool = candidates(sets, agreement(sets).units, roots)
  assert.deepEqual(
    pool.map((c) => c.votes),
    [['text-field'], ['P61', 'P61'], ['addition-7']],
  )
})

test('every candidate needs a decision, and boxes stay inside the capture', () => {
  const pool = [
    { ref: 'U0', p: rect(0, 0, 40, 40), votes: [] },
    { ref: 'U1', p: rect(100, 100, 140, 140), votes: [] },
  ]
  const apply = (answer, bounds = all1280) =>
    applyFamilies(answer, pool, entries, groups, bounds)
  assert.throws(
    () => apply({ families: [{ id: 'P61', regions: ['U0'] }] }),
    /Undecided candidates U1/,
  )
  assert.throws(
    () => apply({ families: [{ id: 'P9', regions: ['U0', 'U1'] }] }),
    /Unknown proposal/,
  )
  assert.throws(
    () => apply({ families: [{ id: 'P61', regions: ['U0', 'U1', 'U2'] }] }),
    /Unknown candidate/,
  )
  const labels = apply(
    {
      families: [
        { id: 'P61', regions: ['U0', [100, 100, 142, 140]] },
        { id: 'icon-button', regions: [[600, 600, 1400, 900]] },
        // The established name wins over a new proposal with the same name.
        {
          id: '?',
          name: 'icon option tile',
          reason: 'Again',
          regions: [[100, 100, 140, 140]],
        },
      ],
      dropped: { U1: 'Same part' },
    },
    [0, 20, 1280, 780],
  )
  assert.deepEqual(
    labels.map((l) => [l.id, l.root, l.p[0], l.p[2]]),
    [
      ['?', 61, [0, 20], [40, 40]],
      ['?', 61, [100, 100], [142, 140]],
      ['addition-7', undefined, [600, 600], [1280, 780]],
    ],
  )
})

test('a check can move, rename, remove and add labels', () => {
  const labels = [
    label('text-field', [0, 0, 100, 40]),
    label('addition-7', [200, 0, 240, 40]),
    label('addition-7', [300, 0, 340, 40]),
  ]
  const apply = (changes) =>
    applyChanges({ changes }, labels, entries, groups, all1280)
  assert.deepEqual(apply([]), labels)
  const next = apply([
    { label: 'L0', box: [0, 0, 120, 40] },
    { label: ['L1'], id: 'P61' },
    { label: ['L2'], remove: 'No role of its own' },
    { add: { id: 'text-field', regions: [[0, 100, 100, 140]] } },
  ])
  assert.deepEqual(
    next.map((l) => [l.id, l.root, l.p[2]]),
    [
      ['text-field', undefined, [120, 40]],
      ['?', 61, [240, 40]],
      ['text-field', undefined, [100, 140]],
    ],
  )
  assert.throws(() => apply([{ label: 'L9', remove: 'x' }]), /Unknown label/)
  assert.throws(
    () =>
      apply([
        { label: 'L1', id: 'P61' },
        { label: 'L1', remove: 'x' },
      ]),
    /Repeated label/,
  )
})

test('dimensions need two matching codings', () => {
  const code = (attrs) => [{ ...label('text-field', [0, 0, 9, 9]), attrs }]
  assert.deepEqual(
    majority([
      code({ size: ['Small'], state: ['On'], mark: ['A', 'B'] }),
      code({ size: ['Large'], state: ['On'], mark: ['B', 'A'] }),
      code({ size: ['Medium'] }),
    ])[0].attrs,
    { state: ['On'], mark: ['A', 'B'] },
  )
})

test('close-ups come from the original image, with rulers in screenshot pixels', async () => {
  screen(
    1,
    [[], [], []].map(() => [label('text-field', [0, 80, 90, 120])]),
  )
  const s = one('select * from screens where id=1')
  const red = async () => {
    const [first] = await closeups(s)
    const { data, info } = await sharp(Buffer.from(first.data, 'base64'))
      .raw()
      .toBuffer({ resolveWithObject: true })
    // The square is at 100–140, 180–220 in the 1280 × 800 screenshot.
    const [, width] = first.caption.match(/x 0–(\d+)/)
    const k = (info.width - 44) / Number(width)
    const at = (x, y) => {
      const i =
        (Math.round((y - 80) * k + 26) * info.width + Math.round(x * k + 44)) *
        info.channels
      return data[i] > 200 && data[i + 1] < 60
    }
    return [at(105, 185), at(135, 215), at(92, 200), at(120, 228)]
  }
  assert.deepEqual(await red(), [false, false, false, false])
  assert.equal(
    await fetchOriginal(s, async () => new Response('replaced image')),
    false,
  )
  assert.equal(await fetchOriginal(s, async () => new Response(original)), true)
  assert.deepEqual(await red(), [true, true, false, false])
  assert.equal((await closeups(s)).length, 6)
  run(
    "update screen_sources set metadata=json_set(metadata,'$.originalUrl','https://example.com/a.png','$.originalHash',?) where screen=1",
    'a'.repeat(64),
  )
  assert.equal(
    await fetchOriginal(s, () => assert.fail('Fetched an unlisted host')),
    false,
  )
})

test('settling repairs a rejected answer and leaves the votes alone', async () => {
  const field = [20, 100, 220, 140],
    tile = [400, 100, 440, 140]
  screen(2, [
    [label('text-field', field), label('?', tile, 'Glyph tile')],
    [label('?', tile, 'Icon choice')],
    [label('text-field', field)],
  ])
  const before = one('select report from screens where id=2').report
  // Both raters' names belong to one established proposal.
  for (const name of ['Glyph tile', 'Icon choice'])
    run(
      "insert into proposals(screen,rater,region,name,reason) values(2,1,?,?,'Pick a glyph')",
      json(rect(...tile)),
      name,
    )
  const [first] = all('select id from proposals where screen=2 order by id')
  for (const p of all('select id from proposals where screen=2'))
    run('insert into proposal_links(report,root) values(?,?)', p.id, first.id)
  assert.deepEqual(
    queueSettling(0.9).map((s) => s.id),
    [2],
  )
  assert.equal(queueSettling(0.9).length, 0)

  const prompts = []
  const ask = async (prompt, s, failure, images) => {
    prompts.push(prompt)
    const usage = { provider: 'claude', model: 'test', effort: 'medium' }
    if (prompt.startsWith('Code the observable')) {
      const d = book().find((e) => e.id === 'text-field').dims[0]
      return { answer: { R0: { [d.key]: [0] } }, usage }
    }
    assert.equal(images.length, 6)
    // The list is made without seeing the labels.
    if (prompt.startsWith('List every separate')) {
      assert.doesNotMatch(prompt, /text-field/)
      const parts = [
        ['field', field],
        ['caret', [200, 110, 210, 120]],
        ['name', [20, 300, 220, 340]],
        ['hairline', [0, 400, 1280, 400]],
      ]
      return { answer: parts, usage }
    }
    if (prompt.includes('without seeing its labels')) {
      const families = [{ id: 'text-field', regions: ['V1'] }]
      const dropped = prompt.includes('Undecided candidates V0')
        ? { V0: 'R3' }
        : {}
      return { answer: { families, dropped }, usage }
    }
    if (prompt.includes('Three people labeled')) {
      assert.match(prompt, new RegExp(`"P${first.id} Glyph tile"`))
      const families = [{ id: 'text-field', regions: ['U0'] }]
      if (prompt.includes('Undecided candidates'))
        families.push({ id: 'P' + first.id, regions: ['U1'] })
      return { answer: { families }, usage }
    }
    return {
      answer: {
        changes: prompt.includes('[700,100,740,140]')
          ? []
          : [{ add: { id: 'P' + first.id, regions: [[700, 100, 740, 140]] } }],
      },
      usage,
    }
  }
  const queued = one("select * from jobs where kind='assist' and target='2'")
  assert.equal(await settle(queued, ask), '4 regions settled')
  assert.equal(prompts.length, 10)

  const saved = one('select * from assisted where screen=2')
  const labels = JSON.parse(saved.labels)
  assert.deepEqual(
    labels.map((l) => [l.id, l.gap?.[0], l.root]),
    [
      ['text-field', undefined, undefined],
      ['?', 'Glyph tile', undefined],
      ['?', 'Glyph tile', undefined],
      ['text-field', undefined, undefined],
    ],
  )
  assert.equal(Object.keys(labels[0].attrs).length, 1)
  assert.deepEqual(JSON.parse(saved.context).history, [
    { step: 'decide', regions: 2 },
    { step: 'check', changes: 1, regions: 3 },
    { step: 'check', changes: 0, regions: 3 },
    { step: 'sweep', listed: 3, added: 1, regions: 4 },
  ])
  assert.equal(JSON.parse(saved.usage).length, 10)
  assert.equal(one('select report from screens where id=2').report, before)
  // The new instance joins the established group without another matching job.
  // The other region repeats a rater's own report.
  assert.equal(
    one(
      'select count(*) n from proposals p join proposal_links l on l.report=p.id where rater=-1 and root=?',
      first.id,
    ).n,
    1,
  )
  assert.equal(
    one("select count(*) n from jobs where target='Match reports'").n,
    0,
  )
  run("update jobs set stage='done'")
  assert.equal(queueSettling(0.9).length, 0)

  // Usage includes a dimension request whose answer was rejected. A group
  // accepted while the model worked sends the new report back to matching.
  let rejected = false
  const slow = async (prompt, ...rest) => {
    const response = await ask(prompt, ...rest)
    if (!prompt.startsWith('Code the observable') || rejected) return response
    rejected = true
    run("update proposals set state='accepted' where id=?", first.id)
    return { ...response, answer: { R0: { missing: [0] } } }
  }
  run(
    'delete from proposal_links where report in (select id from proposals where rater=-1)',
  )
  run('delete from proposals where rater=-1')
  assert.equal(await settle(queued, slow), '4 regions settled')
  const last = one('select usage from assisted order by id desc')
  assert.equal(JSON.parse(last.usage).length, 11)
  const added = one('select id from proposals where rater=-1')
  assert.equal(
    one('select count(*) n from proposal_links where report=?', added.id).n,
    0,
  )
  assert.equal(
    one("select count(*) n from jobs where target='Match reports'").n,
    1,
  )

  run("insert into edits(screen,labels) values(2,'[]')")
  assert.equal(
    await settle(queued, () => assert.fail('Asked about a reviewed screen')),
    'Already reviewed by a person',
  )
})
