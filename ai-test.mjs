import test from 'node:test'
import { localSession } from './local-session.mjs'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { tmpdir } from 'node:os'
import { once } from 'node:events'
import { spawn } from 'node:child_process'
import { setTimeout as wait } from 'node:timers/promises'
import { importLegacyModels } from './label-provenance.mjs'
import { policy } from './resilience.mjs'

const root = fs.mkdtempSync(tmpdir() + '/atlas-ai-test-')
process.env.ATLAS_DATA = root
// Keep the stand-ins out of the data folder, where the worker makes its own claude directory.
const bin = root + '/bin'
fs.mkdirSync(bin)
process.env.PATH = bin + ':' + process.env.PATH
const { one, run, db, json, job, set } = await import('./db.mjs')
const { models, chooseModel, requester, authStatus } = await import('./ai.mjs')
const [claude, codex, sol] = models
test.after(() => {
  db.close()
  fs.rmSync(root, { recursive: true, force: true })
})
fs.writeFileSync(
  bin + '/claude',
  '#!/bin/sh\ntouch "$ATLAS_DATA/wrong-provider"\nexit 1\n',
  { mode: 0o755 },
)
fs.writeFileSync(
  bin + '/codex',
  `#!/usr/bin/env node
const fs = require('node:fs')
const args = process.argv.slice(2)
if (args.join(' ') === 'login status') process.exit(0)
const prompt = fs.readFileSync(0,'utf8')
const images = args.flatMap((arg,i) => arg === '--image' ? [fs.readFileSync(args[i+1],'utf8')] : [])
const log = value => console.log(JSON.stringify(value))
fs.appendFileSync(process.env.ATLAS_DATA+'/calls',JSON.stringify({cwd:process.cwd(),prompt,images,args})+'\\n')
if (prompt === 'limit') {
  log({type:'turn.failed',error:{message:'You have hit your usage limit.'}})
  process.exit(1)
}
if (prompt === 'incomplete') process.exit(0)
const answer = prompt.includes('Annotate this 1280x800') ? [{id:'form', p:[0,0,80,50]}] :
  prompt.includes('Code the observable') ? {R0:{labels:[0]}} : {ok:true}
log({type:'item.completed',item:{type:'agent_message',text:'Interim message'}})
log({type:'item.completed',item:{type:'agent_message',text:JSON.stringify(answer)}})
log({type:'turn.completed',usage:{input_tokens:42,cached_input_tokens:12,output_tokens:9}})
`,
  { mode: 0o755 },
)

test('Codex accepts text, screenshots, examples and failure images in isolated sessions', async () => {
  chooseModel(codex)
  const ask = requester()
  chooseModel(claude)
  assert.deepEqual(await authStatus('codex'), { signedIn: true })
  const data = Buffer.from('target').toString('base64')
  const examples = [
    { caption: 'Reference', data: Buffer.from('sample').toString('base64') },
  ]
  const { answer, usage } = await ask(
    'edit',
    null,
    data,
    examples,
    'implementation',
  )
  assert.deepEqual(answer, { ok: true })
  assert.deepEqual(usage, {
    provider: 'codex',
    model: codex.model,
    effort: 'medium',
    inputTokens: 30,
    cacheReadInputTokens: 12,
    cacheCreationInputTokens: 0,
    outputTokens: 9,
  })
  await ask('proposals', null, null, [], true)
  await ask('plan', null, data)
  await assert.rejects(ask('incomplete'), /Incomplete Codex/)
  await assert.rejects(
    ask('limit'),
    (e) => policy('rate', 5, e, 1000).until === 301000,
  )
  const calls = fs
    .readFileSync(root + '/calls', 'utf8')
    .trim()
    .split('\n')
    .map(JSON.parse)
  const [edit, text, plan] = calls
  assert.deepEqual(edit.images, ['target', 'sample'])
  assert.match(edit.prompt, /Image 1: Primary screenshot\nImage 2: Reference/)
  assert.deepEqual(text.images, [])
  assert.match(text.args.join(' '), /independent visual UI researcher/)
  assert.match(plan.args.join(' '), /repository setup agent/)
  for (const { args, cwd } of calls) {
    assert.ok(!fs.existsSync(cwd))
    assert.equal(args[args.indexOf('--model') + 1], codex.model)
    assert.equal(args[args.indexOf('--sandbox') + 1], 'read-only')
    assert.ok(
      args.includes('--ignore-user-config') && args.includes('--ephemeral'),
    )
  }
})

test('Claude caches the codebook apart from the screen without changing the prompt', async () => {
  const unused = fs.readFileSync(bin + '/claude')
  fs.writeFileSync(
    bin + '/claude',
    `#!/usr/bin/env node
const { content } = JSON.parse(require('node:fs').readFileSync(0,'utf8')).message
if (content[0].cache_control && content[0].text === 'Five minutes\\n') {
  console.log(JSON.stringify({type:'result',is_error:true,result:'API Error: 400 messages.0.content.1.cache_control.ttl: a ttl'}))
  process.exit(1)
}
console.log(JSON.stringify({type:'result',result:JSON.stringify(content),modelUsage:{'${claude.model}':{}}}))
`,
  )
  try {
    const ask = requester(claude)
    const image = Buffer.from('shot').toString('base64')
    const send = async (shared) =>
      (await ask('Book\nScreen 1', null, image, [], false, undefined, shared))
        .answer
    const [book, screen, shot] = await send('Book\n')
    assert.deepEqual(book.cache_control, { type: 'ephemeral', ttl: '1h' })
    assert.equal(book.text + screen.text, 'Book\nScreen 1')
    assert.equal(screen.cache_control, undefined)
    assert.equal(shot.type, 'image')
    for (const shared of [undefined, 'Other', 'Book\nScreen 1'])
      assert.deepEqual((await send(shared))[0], {
        type: 'text',
        text: 'Book\nScreen 1',
      })
    // An API key or a plan past its limits rejects the mark.
    const prompt = 'Five minutes\nScreen 1'
    const { answer } = await ask(
      prompt,
      null,
      image,
      [],
      false,
      undefined,
      'Five minutes\n',
    )
    assert.deepEqual(answer[0], { type: 'text', text: prompt })
  } finally {
    fs.writeFileSync(bin + '/claude', unused)
  }
})

test('queued raters switch despite Claude quota and export the logged model after switching back', async (t) => {
  const until = Date.now() + 3600000
  set('rateUntil', until)
  set('quota', json({ unifiedWindows: {} }))
  run("insert into repos(name,batch) values('fixture',1)")
  run(
    "insert into screens(id,repo,image,nodes) values(1,'fixture','shot','[]')",
  )
  fs.writeFileSync(root + '/screens/shot.jpg', 'screen')
  const id = job(1, 'rate', 1, { rater: 1 })
  const child = spawn(process.execPath, ['server.mjs'], {
    env: { ...process.env, PORT: '0', UI_ONLY: '', CF_ONLY: '' },
    stdio: ['ignore', 'pipe', 'inherit'],
  })
  t.after(async () => {
    if (child.exitCode === null) {
      const done = once(child, 'exit')
      child.kill()
      await done
    }
  })
  const url = String((await once(child.stdout, 'data'))[0]).trim()
  const cookie = await localSession(url)
  const read = (path) => fetch(url + path, { headers: { cookie } })
  const post = (body) =>
    fetch(url + '/ai/model', {
      method: 'POST',
      headers: { cookie, Origin: url, 'Content-Type': 'application/json' },
      body: json(body),
    })
  const state = async () => (await read('/state')).json()
  assert.equal((await state()).until, until)
  assert.equal((await post({ ...claude, model: codex.model })).status, 400)
  assert.equal((await post(sol)).status, 200)
  assert.equal((await state()).quota, null)
  assert.equal((await state()).until, 0)
  for (
    let i = 0;
    i < 60 && one('select stage from jobs where id=?', id).stage !== 'done';
    i++
  )
    await wait(100)
  assert.equal(one('select stage from jobs where id=?', id).stage, 'done')
  assert.equal((await post(claude)).status, 200)
  assert.equal((await state()).until, until)
  assert.equal((await state()).usage.total, 84)
  const exported = (await (await read('/export')).text())
    .trim()
    .split('\n')
    .map(JSON.parse)
    .at(-1)
  assert.deepEqual(exported.labelModels, [
    { provider: 'codex', model: sol.model, effort: 'medium' },
  ])
  assert.deepEqual(exported.ratings[0].labelModels, exported.labelModels)
  assert.equal(exported.ratings[0].usage.length, 2)
  assert.equal(exported.labelSource, null)
  assert.ok(!fs.existsSync(root + '/wrong-provider'))
})

test('imported attribution requires matching logs and does not duplicate usage', () => {
  run(
    "insert into screens(id,repo,route) values(2,'fixture','/ [v1 sample/site 2/3]')",
  )
  run("insert into ratings(screen,rater,usage) values(2,1,'[]'),(2,2,'[]')")
  const log = {
    source: 'dataset/sample/sites/site/labels/rater-1.json',
    provider: 'claude-code',
    name: claude.model,
    servedBy: [claude.model],
    effort: 'high',
    rater: 'rater-1',
  }
  assert.equal(importLegacyModels(db, [{ ...log, servedBy: ['other'] }]), 0)
  assert.equal(importLegacyModels(db, [log]), 1)
  assert.equal(importLegacyModels(db, [log]), 0)
  const row = one('select * from label_provenance where screen=2 and rater=1')
  assert.equal(row.model, claude.model)
  assert.equal(row.effort, 'high')
  assert.equal(
    one('select model from label_provenance where screen=2 and rater=2').model,
    null,
  )
  assert.equal(
    one('select usage from ratings where screen=2 and rater=1').usage,
    '[]',
  )
})
