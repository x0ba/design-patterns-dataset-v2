import { all } from './db.mjs'

// A successful render and a quality-approved screen are separate outcomes.
export function setupReport() {
  const rows = all(`with attempts as (
    select repo,sha,count(*) filter(where phase!='baseline') attempts,max(id) latest,
      min(case when diagnostic is not null and phase not in ('planner','inspect') then id end) failure,
      max(case when phase='complete' then id end) success,
      sum(coalesce(json_extract(usage,'$[0].inputTokens'),0)+
          coalesce(json_extract(usage,'$[0].cacheReadInputTokens'),0)+
          coalesce(json_extract(usage,'$[0].cacheCreationInputTokens'),0)) input,
      sum(coalesce(json_extract(usage,'$[0].outputTokens'),0)) output
    from setup_attempts group by repo,sha
  ), approved as (
    select distinct screens.repo from screens join quality on quality.screen=screens.id where quality.state='passed'
  )
  select attempts.*, a.phase, substr(a.diagnostic,1,350) detail, approved.repo is not null passed
  from attempts join setup_attempts a on a.id=attempts.latest
  left join approved on approved.repo=attempts.repo
  order by latest desc`)
  const failed = rows.filter((r) => r.failure)
  return {
    rows,
    failed: failed.length,
    recovered: failed.filter((r) => r.success > r.failure).length,
  }
}
