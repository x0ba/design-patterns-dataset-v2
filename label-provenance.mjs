// One row per logged call. Old imports shared one call across several screens.
// Keep their archive references separate from token usage to avoid double counting.
export function installProvenance(db) {
  db.exec(`
    create table if not exists imported_label_models(
      screen integer, rater integer, provider text, model text, effort text,
      source text not null, primary key(screen,rater)
    );
    create table if not exists proposal_label_models(
      report integer primary key, screen integer, provider text, model text, effort text
    );
    create index if not exists proposal_label_screen on proposal_label_models(screen);
    create view if not exists label_provenance as
    with calls as (
      select r.screen, r.rater, null assisted, u.key call, u.value usage
      from ratings r left join json_each(r.usage) u
      union all
      select a.screen, null, a.id, u.key, u.value
      from assisted a left join json_each(a.usage) u
    )
    select c.screen, c.rater, c.assisted, c.call,
      case when json_extract(c.usage,'$.model') like 'claude-%' then 'claude'
        else coalesce(json_extract(c.usage,'$.provider'), i.provider) end provider,
      coalesce(json_extract(c.usage,'$.model'),i.model) model,
      coalesce(json_extract(c.usage,'$.effort'),i.effort) effort,
      i.source, null proposal
    from calls c left join imported_label_models i
      on c.screen=i.screen and c.rater=i.rater and c.usage is null
    union all
    select screen,null,null,null,provider,model,effort,null,report
    from proposal_label_models;
  `)
}

export function labelModels(calls) {
  const found = new Map()
  for (const { provider, model, effort } of calls) {
    const entry = { provider, model, effort }
    found.set(JSON.stringify(entry), entry)
  }
  return [...found.values()]
}

// v1 recorded the cost on just one screen per site and rater. Match all
// corresponding views by the import marker, never by a title or URL alone.
export function importLegacyModels(db, records) {
  const byPath = new Map(records.map((record) => [record.source, record]))
  const save = db.prepare(`insert or ignore into imported_label_models
    (screen,rater,provider,model,effort,source) values(?,?,?,?,?,?)`)
  let inserted = 0
  for (const { screen, rater, route } of db
    .prepare(
      `select screen,rater,route
    from ratings join screens on ratings.screen=screens.id
    where json_array_length(usage)=0 and instr(route,'[v1 ')>0`,
    )
    .all()) {
    const match = route.match(/\[v1 ([^/ ]+)\/([^ ]+) \d+\/\d+\]$/)
    if (!match) continue
    const source = `dataset/${match[1]}/sites/${match[2]}/labels/rater-${rater}.json`
    const log = byPath.get(source)
    if (
      !log ||
      log.rater !== 'rater-' + rater ||
      log.servedBy?.length !== 1 ||
      log.servedBy[0] !== log.name ||
      log.provider !== 'claude-code'
    )
      continue
    inserted += save.run(
      screen,
      rater,
      'claude',
      log.name,
      log.effort ?? null,
      source,
    ).changes
  }
  return inserted
}
