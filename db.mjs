import { installProvenance } from './label-provenance.mjs'
import { DatabaseSync } from 'node:sqlite'
import fs from 'node:fs'
import { createHash } from 'node:crypto'
import { execFile } from 'node:child_process'
import { applyCodings } from './proposal-labels.mjs'
import { cliError } from './resilience.mjs'
export const hash = (b) => createHash('sha256').update(b).digest('hex')
export const dir = process.env.ATLAS_DATA || 'data'
fs.mkdirSync(dir + '/screens', { recursive: true })
export const db = new DatabaseSync(dir + '/atlas.sqlite')
db.exec(`pragma journal_mode=WAL;pragma busy_timeout=5000;
create table if not exists jobs(id integer primary key,batch int,kind text,target text,stage text default 'queued',tries int default 0,due int default 0,error text default '',payload text,created int);
create index if not exists queue on jobs(stage,kind,due);
create table if not exists job_failures(id integer primary key,job int,created int,phase text,error text,retry int,until int);
create index if not exists failures_job on job_failures(job);
create table if not exists repos(name text primary key,batch int,topic text,license text,sha text,status text,limitN int);
create table if not exists screens(id integer primary key,repo text,route text,title text,image text,nodes text,version text,examples text,report text);
create table if not exists capture_context(screen integer primary key, focus text, interaction text);
create table if not exists screen_sources(screen integer primary key, metadata text not null);
create table if not exists curated_batch_screens(screen integer primary key, batch integer not null);
create table if not exists transfer_screens(screen integer primary key, batch integer not null, kind text not null);
create table if not exists screen_dom(screen integer primary key, snapshot text not null);
create table if not exists quality(screen integer primary key,job integer unique,state text,score integer,details text,usage text);
create view if not exists eligible_screens as select * from screens
 where id not in (select screen from quality where state in ('pending','held'));
create table if not exists ratings(screen int,rater int,raw text,labels text,usage text,primary key(screen,rater));
create table if not exists dimension_repairs(screen int,rater int,source text,accepted text,pending text,primary key(screen,rater));
create table if not exists coverage(screen int,rater int,controls int,decisions text,primary key(screen,rater));
create table if not exists edits(id integer primary key,screen int,labels text,note text,created int,version text);
create index if not exists byscreen on edits(screen,id);
create table if not exists corrections(edit integer primary key,changes text,origins text);
create table if not exists imported_edits(edit integer primary key,source text not null,inferred_changes text);
create view if not exists reviews as select * from edits
 where id not in (select edit from imported_edits);
create table if not exists holdouts(screen integer primary key);
create table if not exists guidance(id integer primary key,signature text,pattern text,instruction text,state text,evidence text,created int);
create table if not exists assisted(id integer primary key,screen int,labels text,context text,usage text,created int,version text);
create index if not exists assisted_screen on assisted(screen,id);
create table if not exists proposals(id integer primary key,screen int,rater int,region text,name text,reason text,state text default 'open',entry text);
create table if not exists proposal_links(report integer primary key,root integer not null,attrs text,revision integer);
create index if not exists proposal_root on proposal_links(root);
create table if not exists proposal_usage(id integer primary key,usage text);
create table if not exists books(version text primary key,entries text);
create index if not exists proposal_screen on proposals(screen);
create index if not exists repo_screen on screens(repo);
create table if not exists excluded(repo text primary key,reason text,created int);
create table if not exists setups(id integer primary key,repo text,plan text,usage text,mocked int,created int);
create table if not exists setup_attempts(id integer primary key, repo text, sha text, created int, phase text, plan text, usage text, diagnostic text, screenshot text, setup int);
create index if not exists attempt_repo on setup_attempts(repo,id);
create index if not exists setup_repo on setups(repo,id);
create table if not exists screen_inputs(screen integer primary key,sha text,setup int,assets text,npm text);
create view if not exists screen_setups as
 select s.id screen, case when i.screen is not null then i.setup else coalesce(
   (select a.setup from setup_attempts a where a.repo=s.repo and a.sha=r.sha and a.phase='complete' order by a.id desc limit 1),
   (select t.id from setups t where t.repo=s.repo and not exists(select 1 from setup_attempts a where a.setup=t.id) order by t.id desc limit 1)
 ) end setup
 from screens s join repos r on r.name=s.repo left join screen_inputs i on i.screen=s.id and i.sha=r.sha;
create table if not exists settings(key text primary key,value text);`)
installProvenance(db)
export const all = (q, ...p) => db.prepare(q).all(...p),
  one = (q, ...p) => db.prepare(q).get(...p),
  run = (q, ...p) => db.prepare(q).run(...p)
export function tx(fn) {
  db.exec('begin immediate')
  try {
    const result = fn()
    db.exec('commit')
    return result
  } catch (e) {
    db.exec('rollback')
    throw e
  }
}
export const get = (k) =>
    one('select value from settings where key=?', k)?.value,
  set = (k, v) =>
    run('insert or replace into settings values(?,?)', k, String(v))
export const json = JSON.stringify
const source = fs.readFileSync('Pattern Atlas.html', 'utf8')
const atlas = JSON.parse(
  source.match(/id="atlas-json"[^>]*>(.*?)<\/script>/s)[1],
)
export const relations = new Map(atlas.entries.map(e => [e.id, e.relations]))
// Keep the reference artwork out of the versioned coding projection.
export const diagrams = new Map(
  Array.from(
    source.matchAll(/<svg data-marble-id="svg-card-([^"]+)"[^>]*>.*?<\/svg>/gs),
    ([svg, id]) => [
      id,
      svg
        .replaceAll('#0e6a6a', '#5841d9')
        .replaceAll('#d5e8e6', '#e4defe')
        .replaceAll('#cfd9d5', '#d9d9e3'),
    ],
  ),
)
export function codings(screen, connection = db) {
  return connection.prepare(
    `select p.id,p.screen,p.rater,p.region,p.name,l.root,l.attrs,l.revision
    from proposal_links l join proposals p on p.id=l.report where l.attrs is not null
    ${screen ? 'and p.screen=?' : ''} order by p.rater,p.id`,
  ).all(...(screen ? [screen] : []))
}
export function retainedLabels(codedOnly = false, screen) {
  const byScreen = Map.groupBy(codings(screen), (r) => r.screen)
  const query = `select s.id, r.topic, (select max(id) from reviews where screen=s.id) revision, coalesce(
      (select labels from reviews where screen=s.id order by id desc limit 1),
      (select labels from assisted where screen=s.id order by id desc limit 1), json_extract(s.report,'$.consensus'), '[]') labels
    from eligible_screens s join repos r on s.repo=r.name
    where s.repo not in (select repo from excluded)
    ${screen === undefined ? '' : 'and s.id=?'}
    ${codedOnly ? 'and s.id in (select p.screen from proposal_links l join proposals p on p.id=l.report where l.attrs is not null)' : ''}
    order by s.id`
  const screens = screen === undefined ? all(query) : all(query, screen)
  return screens.map(({ revision, ...s }) => {
    const rows = byScreen.get(s.id)
    if (rows)
      s.labels = json(applyCodings(JSON.parse(s.labels), rows, revision || 0))
    return s
  })
}
export function updateBook() {
  const entries = atlas.entries.map(({ id, name, level, def, unit, dims }) => ({
    id,
    name,
    level,
    def,
    unit,
    dims: dims.flatMap((d) =>
      d.subs.map((s) => ({
        key: s.key,
        name: s.name,
        sel: s.sel,
        values: s.vars.map((v) => v[0]),
      })),
    ),
  }))
  for (const p of all(
    "select entry from proposals where state='accepted' order by id",
  ))
    entries.push(JSON.parse(p.entry))
  const v = hash(json(entries))
  run('insert or ignore into books values(?,?)', v, json(entries))
  set('version', v)
}
updateBook()
export const book = (v = get('version')) =>
  JSON.parse(one('select entries from books where version=?', v).entries)
export const job = (batch, kind, target, payload = {}) =>
  Number(
    run(
      'insert into jobs(batch,kind,target,payload,created) values(?,?,?,?,?)',
      batch,
      kind,
      String(target),
      json(payload),
      Date.now(),
    ).lastInsertRowid,
  )
export async function cmd(bin, args, input, timeout = 60000, cwd, signal) {
  const { stdout } = await new Promise((resolve, reject) => {
    const c = execFile(
      bin,
      args,
      { signal, timeout, maxBuffer: 40 * 1024 ** 2, encoding: 'buffer', cwd },
      (err, stdout, stderr) =>
        err ? reject(cliError(stdout, stderr, err)) : resolve({ stdout }),
    )
    c.stdin.on('error', () => {})
    c.stdin.end(input)
  })
  return stdout
}
