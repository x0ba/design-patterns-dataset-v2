let designModule
async function design() {
  if (!state.counterfactuals) {
    main.innerHTML = empty('Restart Atlas Lab to load the design workspace.')
    return
  }
  designModule ??= await import('./design.js')
  if (route === 'design') return designModule.workspace({main,esc,icon,api,toast,state})
}
const $ = (s) => document.querySelector(s),
  operations = $('#operations'),
  main = operations || $('main'),
  dialog = $('dialog')
const esc = (s) =>
  String(s ?? '').replace(
    /[&<>"']/g,
    (c) =>
      ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[
        c
      ],
  )
const icon = (k) =>
  '<svg class="icon" aria-hidden="true"><use href="/icons.svg#' +
  k +
  '"/></svg>'
const button = (action, k, name = '', cls = '', title = '') =>
  `<button type="button" class="${cls}" ${['grid', 'list'].includes(action) || /^(mode|compare|inspect):/.test(action) ? 'aria-pressed="' + (cls === 'on') + '"' : ''} data-act="${action}" title="${esc(title || name)}" aria-label="${esc(title || name || k)}">${k ? icon(k) : ''}${name}</button>`
const pill = (text, cls = '', k = '') =>
  `<span class="pill ${cls}">${k ? icon(k) : ''}${esc(text)}</span>`
const count = (n, singular, plural = singular + 's') =>
  n.toLocaleString() + ' ' + (n === 1 ? singular : plural)
const pct = (n) => (n == null ? '—' : Math.round(n * 100) + '%'),
  num = (n) => (n == null ? '—' : n.toFixed(3))
const time = (n) =>
  new Date(n).toLocaleString([], {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  })
const empty = (s) => '<div class="empty">' + s + '</div>'
const table = (cols, rows) =>
  rows.length
    ? `<div class="table"><table><thead><tr>${cols.map((c) => '<th>' + c + '</th>').join('')}</tr></thead><tbody>${rows.map((r) => '<tr>' + r.map((c) => '<td>' + c + '</td>').join('') + '</tr>').join('')}</tbody></table></div>`
    : empty('No matching records')
const options = (items, v) =>
  items
    .map(
      (t) =>
        `<option value="${esc(t)}" ${t === v ? 'selected' : ''}>${esc(t)}</option>`,
    )
    .join('')
const search = (value, placeholder) =>
  `<label class="search">${icon('Search')}<input type="search" enterkeyhint="search" autocapitalize="none" id="search" aria-label="${placeholder}" placeholder="${placeholder}" value="${esc(value)}"></label>`
const metric = (title, value, detail) =>
  `<div class="stat"><p>${title}</p><div class="row"><strong>${value}</strong><small>${detail}</small></div></div>`
const percent = (n) => (n == null ? '—' : (100 * n).toFixed(1) + '%')
const switcher = (items, active, action) =>
  `<div class="switcher">${items.map((x, i) => button(action + ':' + i, '', x, i === active ? 'on' : '')).join('')}</div>`
const tabs = [
  ['screens', 'Screens', 'PanelsTopLeft'],
  ['design', 'Design', 'GitBranch'],
  ['pipeline', 'Pipeline', 'Workflow'],
  ['feedback', 'Feedback', 'Undo2'],
  ['agreement', 'Agreement', 'ChartNoAxesColumn'],
  ['proposals', 'Proposals', 'Lightbulb'],
  ['codebook', 'Codebook', 'BookOpen'],
]
let batchView = '',
  state,
  entries,
  route,
  query = '',
  filter = '',
  order = 'Newest first',
  layout = 'grid',
  page = 0,
  selected,
  records = [],
  notice,
  expiresAt,
  remaining,
  editing = false,
  editor,
  jobFilter = 'All jobs'
function scheduleToast() {
  if (document.hidden) return
  expiresAt = performance.now() + remaining
  notice = setTimeout(() => ($('#toast').hidden = true), remaining)
}
document.addEventListener('visibilitychange', () => {
  if ($('#toast').hidden) return
  if (document.hidden) {
    clearTimeout(notice)
    remaining = Math.max(0, expiresAt - performance.now())
  } else scheduleToast()
})
const toast = (msg) => {
  clearTimeout(notice)
  const t = $('#toast')
  t.hidden = false
  t.textContent = msg
  remaining = 4000
  scheduleToast()
}
async function api(url, data) {
  const r = await fetch(
    '/' + url,
    data
      ? {
          method: 'POST',
          body: JSON.stringify(data),
          headers: { 'Content-Type': 'application/json' },
        }
      : {},
  )
  if (r.status === 401) location.reload()
  const v = await r.json()
  if (!r.ok) throw Error(v.error)
  return v
}
function header() {
  const running = state.jobs.some((j) =>
      ['queued', 'running'].includes(j.stage),
    ),
    waiting = state.until > Date.now()
  const header = $('header')
  const key = [route, state.open, state.paused, running, waiting].join('/')
  if (header.dataset.key === key) return
  header.dataset.key = key
  const routeChanged = header.dataset.route !== route
  header.dataset.route = route
  const offset = $('nav')?.scrollLeft || 0
  header.innerHTML = `<a class="brand" href="#screens"><svg viewBox="0 0 32 32" fill="#2454d8"><path d="M1 8 16 1l15 7-15 7Z"/><path d="m1 15 5-2.4 10 4.7 10-4.7 5 2.4-15 7Z" opacity=".78"/><path d="m1 22 5-2.4 10 4.7 10-4.7 5 2.4-15 7Z" opacity=".52"/></svg>Atlas Lab</a><nav>${tabs.map(([id, name, k]) => `<a class="${route === id || (route === 'screen' && id === 'screens') ? 'on' : ''}" href="#${id}">${icon(k)}${name}</a>`).join('')}</nav><div class="actions"><a href="#pipeline" class="live"><i class="dot ${state.paused || waiting || !running ? 'idle' : ''}"></i>${state.paused ? 'Paused' : waiting ? 'Waiting for AI' : running ? 'Running' : 'Idle'}</a>${button('pause', state.paused ? 'Play' : 'Pause', '', 'plain', state.paused ? 'Resume pipeline' : 'Pause pipeline after active jobs. Design jobs continue.')}</div>`
  header.querySelector('.actions').insertAdjacentHTML(
    'beforeend',
    '<form method="post" action="/logout"><button class="plain">Sign out</button></form>',
  )
  $('nav').scrollLeft = offset
  const active = $('nav .on')
  active?.setAttribute('aria-current', 'page')
  if (routeChanged && active && $('nav').scrollWidth > $('nav').clientWidth)
    $('nav').scrollLeft = active.offsetLeft - $('nav').offsetLeft - 12
}
const batchButton = button('batch', 'Plus', 'New batch', 'primary')
function heading(name, desc = '', actions = '') {
  return `<div class="row between heading"><div><h1 class="row">${name}</h1>${desc ? '<p>' + desc + '</p>' : ''}</div><div class="actions">${actions}</div></div>`
}
function status(s) {
  if (s.excluded) return pill('Excluded', 'amber', 'TriangleAlert')
  if (s.quality === 'held') return pill('Held · ' + s.score + '/6', 'amber')
  if (s.quality === 'pending') return pill('Scoring', 'violet')
  if (s.quality === 'failed') return pill('Scoring failed', 'amber')
  if (s.edits) return pill('Reviewed', 'violet', 'CheckCheck')
  if (s.assisted) return pill('Assisted', 'green', 'CircleCheck')
  if (s.done) return pill('Labeled', 'green', 'CircleCheck')
  return pill(
    s.raters ? s.raters + '/3 rated' : 'Pending',
    s.raters ? 'violet' : '',
    s.raters ? 'LoaderCircle' : 'Clock3',
  )
}
document.addEventListener(
  'error',
  (event) => {
    const img = event.target
    if (!img.matches?.('img.preview')) return
    const fallback = document.createElement('span')
    fallback.className = 'preview unavailable'
    fallback.textContent = 'Preview unavailable'
    img.replaceWith(fallback)
  },
  true,
)
const thumb = (s) =>
  `<img class="preview" loading="lazy" alt="${esc(sourceName(s))} screenshot" src="/screens/${s.image}.jpg">`
const sourceKinds = {
  github: 'GitHub repositories',
  application: 'Public applications',
  documentation: 'Official documentation',
}
function sourceName(s) {
  const id = s.sourceId || s.repo?.match(/^web\/([^/]+)\/\d+$/)?.[1]
  const item = s.source || (id && state.catalog?.find(x => x.id === id))
  return item ? item.company + ' · ' + item.product : s.repo
}
const batchSource = b => sourceKinds[b.kind || 'github'] ?? 'Legacy import'
const batchName = b => time(b.batch) + (b.kind && b.kind !== 'github' ? ' · ' + batchSource(b) : '')
const nameOf = (s) =>
  (s.mocked || s.setup?.mocked ? 'Mock data · ' : '') +
  (s.title?.trim() || s.repo.split('/')[1])
function pagination(n, size = 36) {
  if (n <= size) return ''
  return `<div class="row pagination"><span>${page * size + 1}–${Math.min(n, (page + 1) * size)} of ${n.toLocaleString()}</span>${page ? button('prev', 'ArrowLeft', 'Previous') : ''} ${(page + 1) * size < n ? button('next', 'ChevronRight', 'Next') : ''}</div>`
}
const screensPerPage = 8
let libraryReturn
function library() {
  main.innerHTML =
    heading(
      'Screen library <span class="count"></span>',
      '',
      `<a class="btn" href="/export" download>${icon('Download')}Export</a>${batchButton}`,
    ) +
    `<div class="tools">${search(query, 'Search screens or sources…')}<select id="filter" aria-label="Status">${options(['All statuses', 'Labeled', 'Pending', 'Quality hold', 'Reviewed', 'Assisted', 'With proposals', 'Excluded'], filter)}</select><select id="batchView" aria-label="Batch"><option value="">All batches</option>${state.batches.map((b) => '<option value="' + b.batch + '" ' + (batchView == b.batch ? 'selected' : '') + '>' + batchName(b) + '</option>').join('')}</select><select class="push" id="order"  aria-label="Sort">${options(['Newest first', 'Oldest first', 'Lowest agreement', 'Most proposals'], order)}</select><div class="segments">${button('grid', 'LayoutGrid', '', layout === 'grid' ? 'on' : '', 'Grid view')}${button('list', 'List', '', layout === 'list' ? 'on' : '', 'List view')}</div></div><div id="results"></div>`
  gallery()
}
function gallery() {
  const rows = state.screens.filter(
    (s) =>
      (!batchView || s.batch == batchView) &&
      !!s.excluded === (filter === 'Excluded') &&
      (sourceName(s) + ' ' + s.repo + ' ' + s.title + ' ' + s.topic)
        .toLowerCase()
        .includes(query.toLowerCase()) &&
      ({
        Labeled: s.done,
        Pending: !s.done && s.quality !== 'held',
        'Quality hold': s.quality === 'held',
        Reviewed: s.edits,
        Assisted: !!s.assisted,
        'With proposals': s.gaps,
      }[filter] ??
        true),
  )
  $('h1 .count').textContent = count(rows.length, 'screen')
  if (order === 'Oldest first') rows.reverse()
  if (order === 'Lowest agreement')
    rows.sort((a, b) => (a.alpha ?? 2) - (b.alpha ?? 2))
  if (order === 'Most proposals') rows.sort((a, b) => b.gaps - a.gaps)
  page = Math.min(
    page,
    Math.max(0, Math.ceil(rows.length / screensPerPage) - 1),
  )
  const part = rows.slice(page * screensPerPage, (page + 1) * screensPerPage)
  $('#results').innerHTML =
    (!rows.length
      ? empty(
          state.screens.length
            ? icon('Scan') +
                '<h2>No matching screens</h2><p>Try a different search or clear the filters.</p>' +
                button('clear', '', 'Show all screens')
            : 'Start a batch to collect screens from repositories, public apps or documentation.' +
                batchButton,
        )
      : layout === 'grid'
        ? `<div class="grid">${part.map((s) => `<a href="#screen/${s.id}" class="card">${thumb(s)}<div class="caption row"><div><strong title="${esc(nameOf(s))}">${esc(nameOf(s))}</strong><small title="${esc(sourceName(s))}">${esc(sourceName(s))}</small></div>${status(s)}</div></a>`).join('')}</div>`
        : table(
            [
              'Screen and source',
              'Topic',
              'Labels',
              'Krippendorff’s α',
              'Proposals',
              'Status',
            ],
            part.map((s) => [
              `<a class="row screen-link" href="#screen/${s.id}">${thumb(s)}<span><strong>${esc(nameOf(s))}</strong><small>${esc(sourceName(s))}</small></span></a>`,
              esc(s.topic),
              s.labels ?? '—',
              num(s.alpha),
              s.gaps,
              status(s),
            ]),
          )) + pagination(rows.length, screensPerPage)
}
async function pipeline() {
  const [rows, report] = await Promise.all([
    api('jobs'),
    state.setupReporting ? api('setup-report') : { rows: [] },
  ])
  if (route !== 'pipeline') return
  records = rows
  const b = state.batches,
    total = (k) => b.reduce((sum, x) => sum + x[k], 0),
    sel = total('selected'),
    ready = total('ready'),
    labeled = total('labeled')
  const quota = state.quota?.unifiedWindows
  main.innerHTML =
    heading(
      'Pipeline',
      '',
      button(
        'pause',
        state.paused ? 'Play' : 'Pause',
        state.paused ? 'Resume' : 'Pause',
      ) + batchButton,
    ) +
    (state.until > Date.now()
      ? '<p class="box amber">' +
        esc(state.reason) +
        ' · Checking again ' +
        time(state.until) +
        '</p>'
      : '') +
    (state.discoveryUntil > Date.now()
      ? '<p>GitHub is rate limited until ' + time(state.discoveryUntil) + '</p>'
      : '') +
    `<div class="blocks">
    ${metric('Sources selected', sel, b.some(x => x.requests == null) ? 'across all batches' : 'of ' + total('requests') + ' requests')}
    ${metric('Ready', ready, 'of ' + sel + ' selected')}
    ${metric('Fully labeled', labeled, 'of ' + ready + ' ready')}
    ${metric('Queue', rows.filter((j) => j.stage === 'queued').length, 'waiting, ' + rows.filter((j) => j.stage === 'failed').length + ' failed')}
    </div>
    <label class="row">Project AI model
      <select id="aiModel">${state.models.map(m => `<option value="${esc(m.model)}" ${m.model === state.ai.model ? 'selected' : ''}>${m.provider === 'codex' ? 'Codex' : 'Claude'} · ${esc(m.label)}</option>`).join('')}</select>
      <small>Applies to new and queued AI jobs.</small>
    </label>
    <details class="usage"><summary>AI usage ${icon('ChevronDown')}</summary>
    <div class="row wrap"><span>${(state.usage.total || 0).toLocaleString()} input tokens</span><span>${percent(state.usage.total ? state.usage.cached / state.usage.total : 0)} cached</span><span>${(state.usage.output || 0).toLocaleString()} output tokens</span></div>
    <p>Saved responses only. Medium effort, one quality check per new screen and three independent ratings per approved screen, plus proposal processing and assisted reviews when available.</p> ${
      quota
        ? '<p class="spaced">AI usage · ' +
          Object.entries(quota)
            .map(
              ([k, v]) =>
                esc(k.replaceAll('_', ' ')) +
                ' ' +
                pct(v.utilization) +
                ' used, resets ' +
                time(v.resetsAt * 1000),
            )
            .join(' · ') +
          '</p>'
        : ''
    }
</details>
    ${report.rows.length ? `<details class="usage"><summary>Setup attempts · ${report.recovered} of ${report.failed} previously failed repositories recovered ${icon('ChevronDown')}</summary>
    <p>Recovery means a later setup rendered a screen. Quality approval is tracked separately. Token counts cover recorded setup responses.</p>
    ${table(['Repository','Attempts','Last stage','Quality passed','Input tokens','Output tokens'],report.rows.map(r=>[
      esc(r.repo),r.attempts,r.detail ? '<details><summary>'+esc(r.phase)+'</summary>'+esc(r.detail)+'</details>' : esc(r.phase),r.passed?'Yes':'—',r.input.toLocaleString(),r.output.toLocaleString()
    ]))}</details>` : ''}
    <h2>Batches</h2>${table(
      ['Created', 'Source', 'Requested', 'Selected', 'Ready', 'Labeled'],
      b.map((x) => [time(x.batch), batchSource(x), x.requests ?? '—', x.selected, x.ready, x.labeled]),
    )}
 <div class="row between"><h2>Job queue</h2><select id="jobFilter" aria-label="Job status">${options(['All jobs', 'failed', 'running', 'queued', 'done'], jobFilter)}</select></div><div id="results"></div>`
  jobs()
}
function jobs() {
  const names = new Map(entries.map((e) => [e.id, e.name]))
  function target(j) {
    if (j.kind === 'web') return esc(sourceName({sourceId: JSON.parse(j.payload).id, repo: j.target}))
    const focus = names.get(JSON.parse(j.payload)?.focus)
    return esc(j.target) + (focus ? '<br><small>Seeking ' + esc(focus) + '</small>' : '')
  }
  const list = records.filter(
    (j) => jobFilter === 'All jobs' || j.stage === jobFilter,
  )
  page = Math.min(page, Math.max(0, Math.ceil(list.length / 36) - 1))
  $('#results').innerHTML =
    table(
      ['Job', 'Stage', 'Target', 'Status', 'Details', ''],
      list
        .slice(page * 36, page * 36 + 36)
        .map((j) => [
          j.id,
          j.kind,
          j.kind === 'rate'
            ? `<a href="#screen/${j.target}">Screen ${j.target} · Rater ${JSON.parse(j.payload).rater}</a>`
            : ['quality','assist'].includes(j.kind)
              ? `<a href="#screen/${j.target}">Screen ${j.target}</a>`
              : target(j),
          pill(
            j.stage,
            { failed: 'amber', running: 'violet', done: 'green' }[j.stage],
          ),
          j.error && j.stage !== 'done'
            ? '<details><summary>' +
              esc(j.error.trim().slice(0, 65)) +
              '</summary>' +
              esc(j.error) +
              '</details>'
            : esc(j.error),
          j.stage === 'failed'
            ? button('retry:' + j.id, 'RefreshCw', 'Retry', 'mini')
            : '',
        ]),
    ) + pagination(list.length)
}
let comparison = 0,
  report
function comparisonTable() {
  const a = report
  const score = (alpha) =>
    alpha == null
      ? '—'
      : `<span class="score ${alpha < 0 ? 'negative' : ''}">${meter(Math.abs(alpha), 1)}${num(alpha)}</span>`
  const byDimension = comparison === 1
  const rows = state.screens
    .filter((s) => s.done && !s.excluded)
    .sort((a, b) => (a.alpha ?? 2) - (b.alpha ?? 2))
  $('#comparison').innerHTML =
    switcher(
      ['By screen', 'By sub-dimension', 'By codebook version'],
      comparison,
      'compare',
    ) +
    (comparison === 0
      ? table(
          ['Repository', 'Labels', 'Open proposals', 'Krippendorff’s α ↑'],
          rows.map((s) => [
            `<a class="row" href="#screen/${s.id}">${thumb(s)}${esc(sourceName(s))} <small>#${s.id}</small></a>`,
            s.labels,
            s.gaps,
            score(s.alpha),
          ]),
        )
      : (byDimension
          ? '<p>Includes consensus regions (two or three matching entry IDs) where at least one rater coded the dimension. Multi-select values use MASI set distance for partial overlap.</p>'
          : '') +
        table(
          [
            byDimension ? 'Entry and dimension' : 'Codebook version',
            'Regions',
            'Observed agreement',
            'Krippendorff’s α',
          ],
          [...(byDimension ? a.dimensions : a.versions)]
            .sort((x, y) => y.n - x.n)
            .map((d) => {
              const [id, key] = d.name.split('/')
              const entry = entries.find((e) => e.id === id)
              return [
                byDimension
                  ? esc(
                      (entry?.name || id) +
                        ' / ' +
                        (entry?.dims.find((v) => v.key === key)?.name || key),
                    )
                  : esc(id.slice(0, 10)),
                d.n,
                percent(d.observed),
                score(d.alpha),
              ]
            }),
        ))
}
let feedbackData
function correctionView(c) {
  const panel = (
    l,
    title,
    color,
  ) => `<div><strong>${title} · ${l ? esc(entryName(l.id)) : 'No region'}</strong>
  <svg viewBox="0 0 1280 800" width="100%" role="img" aria-label="${title}"><image href="/screens/${esc(c.image)}.jpg" width="1280" height="800"/>${l ? `<polygon points="${esc(l.p.join(' '))}" stroke="${color}" stroke-width="5" fill="${color}22"/>` : ''}</svg>
  <small>${esc(
    l
      ? Object.entries(l.attrs)
          .map(([k, v]) => k + ' · ' + v.join(', '))
          .join(' / ')
      : '',
  )}</small></div>`
  return `<div class="correction">${panel(c.before, 'Before', '#dc3545')}${panel(c.after, 'After', '#008659')}</div><p>${esc(c.note)}</p>`
}
async function feedback() {
  const d = await api('feedback')
  if (route !== 'feedback') return
  feedbackData = d
  const names = [
    'Classification accuracy',
    'Mean polygon IoU',
    'Precision',
    'Recall',
    'Attribute accuracy',
    'Correction rate ↓',
  ]
  main.innerHTML =
    heading(
      'Feedback',
      'Review recurring corrections and compare predictions with human labels.',
      button('reload-feedback', '', 'Refresh'),
    ) +
    `<div class="blocks">${metric('Active examples', d.active, 'individual corrections')}${metric('Approved rules', d.rules.filter((g) => g.state === 'accepted').length, 'for assisted reviews')}${metric('Evaluation screens', d.held.length, d.paired + ' paired results')}</div>
  <h2>Annotation rules</h2>
  <p>Three screens with a similar correction trigger a suggestion. Only approved wording goes to the reviewer.</p>
  ${
    d.rules
      .map(
        (
          g,
          i,
        ) => `<article class="guidance"><div class="row between"><strong>${esc(entryName(g.pattern))} · ${count(g.evidence.length, 'screen')}</strong>${pill(g.state || 'Suggested', g.state === 'accepted' ? 'green' : 'violet')}</div>
  <p>${esc(g.instruction)}</p><div class="row">${button('rule:' + i, '', g.id ? 'Edit and approve' : 'Review and approve')}${g.state === 'dismissed' ? '' : button('dismiss-rule:' + i, '', g.id ? 'Retire' : 'Dismiss', 'plain')}</div>
  <details><summary>Supporting edits${g.id ? ' · rule version ' + g.id : ''}</summary>${g.evidence.map((id) => `<a class="link" href="#feedback/${id}">Edit ${id}</a>`).join(' · ')}</details></article>`,
      )
      .join('') || empty('No recurring corrections yet')
  }
  <div class="row between"><h2>Held-out evaluation</h2>${d.held.length ? button('evaluate', '', 'Run evaluation') : ''}</div>
  <div class="row wrap">${button('auto-evaluate', '', d.auto ? 'Disable automatic evaluation' : 'Set up automatic evaluation')}${d.auto ? pill(25 - d.counter + ' revisions until next run', 'violet') : ''}</div>
  <p>Reserve a screen when saving its first review. Its edits stay out of examples and rule suggestions. Scores use the latest human labels on the same ${count(d.paired, 'screen')} with both predictions.</p>
  ${
    d.paired
      ? table(
          ['Metric', 'Consensus', 'Assisted', 'Change'],
          names.map((name, i) => {
            const a = d.baseline[i],
              b = d.assisted[i]
            return [
              name,
              percent(a),
              percent(b),
              a == null || b == null
                ? '—'
                : (b > a ? '+' : '') + ((b - a) * 100).toFixed(1) + ' pp',
            ]
          }),
        )
      : empty('No paired results yet')
  }
  ${
    d.repeated
      ? `<details><summary>Progress since the previous review · ${count(d.repeated, 'screen')}</summary>${table(
          ['Metric', 'Previous assisted', 'Latest assisted'],
          names.map((name, i) => [
            name,
            percent(d.previous[i]),
            percent(d.latest[i]),
          ]),
        )}</details>`
      : ''
  }
  <details><summary>Scoring method and reserved screens</summary><p>Match polygons one-to-one by strongest overlap at IoU ≥ 50%. Classification and IoU use matched regions. Precision and recall require the correct pattern. Attributes compare exact sets on correctly classified matches. Correction rate counts changed and unmatched regions over all matched and unmatched regions. Lower is better for correction rate. Human reviews may be influenced by the starting labels.</p>
  ${d.held.map((r) => `<p><a class="link" href="#screen/${r.id}">Screen #${r.id}</a> · ${r.created ? time(r.created) : 'Awaiting assisted review'}</p>`).join('')}</details>
  <h2>Correction history</h2><p>Open a change to compare the original and corrected regions. History includes superseded changes.</p><div id="changes"></div>`
  showChanges(0)
}
function showChanges(offset) {
  const edit = Number(location.hash.split('/')[1])
  const list = feedbackData.history.filter((c) => !edit || c.edit === edit)
  $('#changes').innerHTML =
    (edit ? '<a class="link" href="#feedback">All revisions</a>' : '') +
    (list
      .slice(offset, offset + 20)
      .map(
        (
          c,
          i,
        ) => `<details ${edit ? 'open' : ''}><summary>Edit ${c.edit} · ${esc(c.types.join(', '))} · ${esc(entryName((c.after || c.before).id))}</summary>
 <a class="link" href="#screen/${c.screen}">Screen #${c.screen}</a> · ${time(c.created)}<div data-change="${offset + i}"></div></details>`,
      )
      .join('') || empty('No corrections to display')) +
    `<div class="row">${offset ? button('changes:' + (offset - 20), '', 'Previous') : ''}${list.length > offset + 20 ? button('changes:' + (offset + 20), '', 'Next') : ''}</div>`
  if (edit || offset) $('#changes').scrollIntoView({block:'start'})
  for (const el of document.querySelectorAll('[data-change]')) {
    const details = el.closest('details')
    details.ontoggle = () => {
      if (details.open && !el.innerHTML)
        el.innerHTML = correctionView(list[+el.dataset.change])
    }
    details.ontoggle()
  }
}

async function agreement() {
  const a = await api('agreement')
  if (route !== 'agreement') return
  report = a
  const screens = state.screens.filter((s) => s.done && !s.excluded).length
  const groups = [
    [a.classified, 'Codebook labels'],
    [a.unclassified, 'Unclassified'],
    [a.n - a.classified - a.unclassified, 'No majority'],
  ]
  main.innerHTML =
    heading(
      'Inter-rater agreement',
      'Three independent ratings per screen. Human edits excluded.',
      button('method', 'BookOpen', 'How it works'),
    ) +
    `<details id="method"><summary>How agreement works</summary>
 <p>Regions are matched by strongest overlap first. Each pair must have at least 50% intersection over union, with at most one region per rater. Regions everyone missed are invisible here.</p>
 <p>Misses count as absences. All unclassified votes share a category, regardless of wording. Two matching votes establish consensus.</p>
 <p>Krippendorff’s α adjusts for chance and supports variable raters and partial set overlap (MASI distance) on multi-select dimensions. A dash indicates insufficient data or a constant category. Small samples can be unstable, and raters using the same model can share blind spots.</p></details>
 <div class="blocks">${metric('Krippendorff’s α', num(a.alpha), 'pooled across regions')}${metric('Observed agreement', percent(a.observed), 'of rating pairs match')}${metric('Regions', a.n.toLocaleString(), 'across ' + count(screens, 'screen'))}</div>
 <div class="row between wrap"><h3>Machine consensus</h3><div class="legend row wrap">${groups.map(([n, x]) => `<span>${n.toLocaleString()} ${x}</span>`).join('')}</div></div>
 <div class="distribution">${groups.map(([n]) => (n ? `<i style="flex:${n}"></i>` : '<i hidden></i>')).join('')}</div><div id="comparison"></div>`
  comparisonTable()
}
const labelsPerPage = 3
let byEntry,
  dimension,
  facet,
  descending,
  bookRequest = 0
async function codebook(updating = false) {
  const request = ++bookRequest
  const data = await api('labels')
  if (route !== 'codebook' || request !== bookRequest) return
  const screens = new Map(state.screens.map((s) => [s.id, s]))
  byEntry = new Map(entries.map((e) => [e.id, []]))
  for (const row of data) {
    const screen = screens.get(row.screen)
    if (!screen || screen.excluded) continue
    row.labels.forEach(({ id, p, attrs }, index) =>
      byEntry.get(id)?.push({ screen, index, p, attrs }),
    )
  }
  if (updating && $('.book')) {
    const scroll = $('#results').scrollTop
    const open = $('.entry-title details[open]')
    const focus = document.activeElement
    const current = focus.dataset.entry
    $('h1 + p').textContent = bookSubtitle()
    $('#version').textContent = 'Version ' + state.version.slice(0, 10)
    books()
    $('#results').scrollTop = scroll
    if (open && $('.entry-title details')) $('.entry-title details').open = true
    if (current)
      $(`[data-entry="${CSS.escape(current)}"]`)?.focus({ preventScroll: true })
    else if (focus.id && !focus.isConnected)
      $('#' + focus.id)?.focus({ preventScroll: true })
    return
  }
  const saved = history.state?.book || {}
  query = saved.query || ''
  filter = saved.filter || 'All levels'
  selected = saved.selected
  descending = saved.descending ?? true
  page = saved.page || 0
  dimension = saved.dimension || 0
  facet = saved.facet || ''
  main.innerHTML =
    heading(
      'Codebook',
      bookSubtitle(),
      '<small id="version">Version ' + state.version.slice(0, 10) + '</small>' + batchButton,
    ) +
    `<div class="book">
      <section aria-label="Entries" class="book-index">
        <div class="row book-search">${search(query, 'Find an entry or definition…')}
          <select id="filter" aria-label="Entry level or coverage">${options(['All levels', 'archetype', 'pattern', 'component', 'Additions', 'No labels', '1–2 screens'], filter)}</select>
        </div>
        <div class="row between book-sort">Entry<button class="plain" id="sort-labels"></button></div>
        <div id="results"></div>
      </section>
      <section id="entry-detail" tabindex="-1" aria-label="Entry details"></section>
    </div>`
  $('#sort-labels').onclick = () => {
    descending = !descending
    books()
    $('#results').scrollTop = 0
  }
  books()
  $('#results').scrollTop = saved.scroll || 0
}
function bookSubtitle() {
  const missing = entries.filter((e) => !byEntry.get(e.id)?.length).length
  return count(entries.length, 'entry', 'entries') + ' · ' + missing + ' without labels'
}
function books() {
  const size = (e) => byEntry.get(e.id)?.length || 0
  const shown = entries
    .filter(
      (e) =>
        (filter === 'All levels' ||
          filter === e.level ||
          (filter === 'No labels' && !size(e)) ||
          (filter === '1–2 screens' && size(e) &&
            new Set(byEntry.get(e.id).map((l) => l.screen.id)).size <= 2) ||
          (filter === 'Additions' && e.id.startsWith('addition-'))) &&
        (e.id + e.name + e.def)
          .toLowerCase()
          .includes(query.trim().toLowerCase()),
    )
    .sort(
      (a, b) =>
        (descending ? 1 : -1) * (size(b) - size(a)) ||
        a.name.localeCompare(b.name),
    )
  const max = Math.max(1, ...entries.map(size))
  const sort = $('#sort-labels')
  sort.innerHTML = 'Labels' + icon('ChevronDown')
  sort.setAttribute(
    'aria-label',
    descending ? 'Sort by fewest labels' : 'Sort by most labels',
  )
  sort.classList.toggle('ascending', !descending)
  const list = $('#results')
  list.innerHTML =
    shown
      .map(
        (e, i) =>
          `<button class="book-item" data-position="${i}" data-entry="${esc(e.id)}" aria-label="${esc(e.name)} · ${count(size(e), 'label')}">
      <span>${esc(e.name)}</span>${meter(size(e), max)}<span>${size(e)}</span></button>`,
      )
      .join('') || empty('No matching entries')
  list.scrollTop = 0
  list.onclick = (event) => {
    const item = event.target.closest('.book-item')
    if (!item) return
    showEntry(shown[item.dataset.position])
    if (matchMedia('(max-width: 850px)').matches)
      $('#entry-detail').scrollIntoView({ block: 'start' })
  }
  showEntry(shown.find((e) => e.id === selected) || shown[0])
}
function meter(n, max) {
  return `<span class="book-meter"><span style="width:${max ? (100 * n) / max : 0}%"></span></span>`
}
function showEntry(e) {
  const detail = $('#entry-detail')
  if (selected !== e?.id) {
    selected = e?.id
    dimension = page = 0
    facet = ''
  }
  if (!e) {
    detail.innerHTML = ''
    return
  }
  const labels = byEntry.get(e.id) || []
  for (const item of document.querySelectorAll('.book-item'))
    item.setAttribute('aria-pressed', String(item.dataset.entry === e.id))
  const added = e.id.startsWith('addition-')
  detail.innerHTML = `<div class="row entry-title"><h2>${esc(e.name)}</h2>${pill(e.level, added ? 'violet' : '')}
    ${
      e.dims.length
        ? `<details><summary>${count(e.dims.length, 'dimension')}${icon('ChevronDown')}</summary>
      <div><p>${esc(e.unit)}</p>${e.dims.map((d) => '<p><b>' + esc(d.name) + '</b> · ' + esc(d.values.join(', ')) + '</p>').join('')}</div></details>`
        : ''
    }</div>
    <p class="book-def">${esc(e.def)}</p>
    <div class="book-visuals">
      ${added ? '' : `<section><h3>Interaction</h3><img class="diagram" src="/diagram?id=${encodeURIComponent(e.id)}" alt="${esc(e.name)} interaction diagram"></section>`}
      <section><h3>Label locations</h3><div id="locations"></div></section>
      ${
        e.dims.length
          ? `<section><select id="dimension" aria-label="Dimension breakdown">${e.dims
              .map(
                (d, i) =>
                  `<option value="${i}" ${dimension === i ? 'selected' : ''}>${esc(d.name)}</option>`,
              )
              .join('')}</select>
        <div id="breakdown"></div></section>`
          : ''
      }
    </div>
    <div class="row label-heading"><h2>Dataset labels</h2><span id="label-total"></span>
      <select id="facet" aria-label="Filter labels by dimension value"></select></div>
    <div id="matches"></div>`
  if ($('#dimension'))
    $('#dimension').onchange = (event) => {
      dimension = +event.target.value
      facet = ''
      page = 0
      breakdown()
    }
  function breakdown() {
    const d = e.dims[dimension]
    const select = $('#facet')
    select.hidden = !d || !labels.length
    if (d) select.setAttribute('aria-label', 'Filter by ' + d.name)
    if (d) {
      const values = d.values.map((name) => ({
        name,
        n: labels.filter((l) => l.attrs?.[d.key]?.includes(name)).length,
      }))
      const missing = labels.filter((l) => !l.attrs?.[d.key]?.length).length
      if (missing) values.push({ name: 'Unspecified', n: missing })
      $('#breakdown').innerHTML = values
        .map(
          ({ name, n }) =>
            `<div><span>${esc(name)}</span>${meter(n, labels.length)}<span>${n}</span></div>`,
        )
        .join('')
      select.innerHTML =
        `<option value="">${d.name === 'Placement' ? 'All placements' : 'All values'}</option>` +
        values
          .map(
            ({ name, n }, i) =>
              `<option value="${i}" ${!n ? 'disabled' : ''}>${esc(name)} (${n})</option>`,
          )
          .join('')
      select.value = facet
      select.onchange = () => {
        facet = select.value
        page = 0
        breakdown()
      }
    }
    const matches =
      !d || facet === ''
        ? labels
        : labels.filter((l) => {
            const values = l.attrs?.[d.key] || []
            return +facet === d.values.length
              ? !values.length
              : values.includes(d.values[+facet])
          })
    $('#locations').innerHTML = matches.length
      ? `<svg viewBox="0 0 1280 800" role="img" aria-label="Overlapping regions for ${count(matches.length, 'label')}">
        ${matches.map((l) => `<polygon points="${esc(l.p.join(' '))}"/>`).join('')}</svg>
        <div class="density">More<i></i>Less</div>`
      : 'No regions'
    // Show a range of examples before repeating the same dimension value.
    const seen = new Set()
    const first = [],
      rest = []
    for (const match of matches) {
      const key = match.attrs?.[d?.key]?.join(' · ') || sourceName(match.screen)
      if (seen.has(key)) rest.push(match)
      else first.push(match)
      seen.add(key)
    }
    labelCards([...first, ...rest], d)
  }
  breakdown()
}
function labelCards(matches, d) {
  const total = matches.length
  const screens = new Set(matches.map((l) => l.screen.id)).size
  $('#label-total').textContent =
    count(total, 'label') + ' on ' + count(screens, 'screen')
  page = Math.max(0, Math.min(page, Math.ceil(total / labelsPerPage) - 1))
  const start = page * labelsPerPage
  const cards = matches
    .slice(start, start + labelsPerPage)
    .map(({ screen, index, p, attrs }) => {
      const info = [
        ...new Set([...(attrs?.[d?.key] || []), ...(attrs?.label || [])]),
      ]
      return `<a class="label-card" href="#screen/${screen.id}/${index}/codebook" title="${esc(sourceName(screen))} · ${esc(screen.route)} · Region ${index + 1}">
      <svg viewBox="0 0 1280 800" aria-hidden="true">
        <image href="/screens/${screen.image}.jpg" width="1280" height="800"/>
        <path fill="#16122526" fill-rule="evenodd" d="M0 0H1280V800H0Z M${esc(p.join(' L'))}Z"/>
        <polygon points="${esc(p.join(' '))}" fill="none" stroke="white" stroke-width="16"/>
        <polygon points="${esc(p.join(' '))}" stroke="#2454d8" stroke-width="9" fill="#2454d826"/>
      </svg><div><div class="row between"><span class="ellipsis">${esc(sourceName(screen))}</span>${icon('ArrowUpRight')}</div>
        <p>${esc(['Screen #' + screen.id, ...info].join(' · '))}</p></div></a>`
    })
  const box = $('#matches')
  box.innerHTML = total
    ? `<div class="label-cards">${cards.join('')}</div>
    ${
      total > labelsPerPage
        ? `<div class="row label-pager"><span aria-live="polite">${start + 1}–${start + cards.length} of ${total} labels</span>
      <button ${!page ? 'disabled' : ''}>Previous</button>
      <button ${start + cards.length >= total ? 'disabled' : ''}>Next${icon('ChevronRight')}</button></div>`
        : ''
    }`
    : empty(
        facet
          ? 'No labels match this value.'
          : 'No dataset labels for this entry yet.',
      )
  box.querySelectorAll('button').forEach((b, i) => {
    b.onclick = () => {
      page += i ? 1 : -1
      labelCards(matches, d)
      const buttons = box.querySelectorAll('button')
      ;(buttons[i].disabled ? buttons[1 - i] : buttons[i]).focus({
        preventScroll: true,
      })
      if (matchMedia('(max-width: 850px)').matches) box.scrollIntoView()
    }
  })
  box.onclick = (event) => {
    const link = event.target.closest('a')
    if (
      !link ||
      event.ctrlKey ||
      event.metaKey ||
      event.shiftKey ||
      event.altKey
    )
      return
    history.replaceState(
      {
        book: {
          query,
          filter,
          selected,
          descending,
          page,
          dimension,
          facet,
          scroll: $('#results').scrollTop,
        },
      },
      '',
    )
    event.preventDefault()
    history.pushState({ fromBook: true }, '', link.hash)
    navigate().catch((err) => toast(err.message))
  }
}
let exampleScreen,
  proposalRefreshPending = false
const members = (p) => [p, ...p.related]
const proposalTitle = (p) =>
  (p.state === 'accepted' && JSON.parse(p.entry).name) || p.name

async function proposals() {
  proposalRefreshPending = false
  const rows = await api('proposals')
  if (route !== 'proposals') return
  const prior = selected
  const draft = $('#pname') && [
    $('#pname').value,
    $('#level').value,
    $('#def').value,
  ]
  const scroll = $('#results')?.scrollTop || 0
  records = rows
  filter ||= 'open'
  const target = Number(location.hash.split('/')[1])
  if (target && !selected) {
    const match = rows.find((p) => members(p).some((r) => r.id === target))
    if (match) {
      filter = match.state
      selected = match.id
      exampleScreen = members(match).find((r) => r.id === target).screen
    }
  }
  if (selected && !query) {
    const position = rows
      .filter((p) => p.state === filter)
      .findIndex((p) => p.id === selected)
    if (position >= 0) page = Math.floor(position / 15)
  }
  const failed = state.proposalTasks?.some((t) => t.stage === 'failed')
  main.innerHTML =
    heading(
      'Proposals',
      count(state.open, 'open proposal'),
      `${search(query, 'Search proposals')}<select id="filter" aria-label="Proposal status">${options(['open', 'accepted', 'dismissed'], filter)}</select>`,
    ) +
    (state.matching
      ? `<p class="match-progress" role="status">${count(state.matching, 'report')} awaiting automatic grouping. <a class="link" href="#pipeline">${state.paused ? 'Pipeline paused' : 'View pipeline'}</a></p>`
      : '') +
    (failed
      ? '<p class="box amber">Some reports could not be processed. <a class="link" href="#pipeline">View failed jobs and retry</a></p>'
      : '') +
    '<div class="review"><div id="results"></div><div id="proposal"></div></div>'
  proposalList()
  if (prior === selected) {
    $('#results').scrollTop = scroll
    if (draft && $('#pname'))
      [$('#pname').value, $('#level').value, $('#def').value] = draft
  }
}
function proposalList() {
  const items = records.filter(
    (p) =>
      p.state === filter &&
      [
        proposalTitle(p),
        ...members(p).flatMap((r) => [r.name, sourceName(r), r.reason]),
      ]
        .join(' ')
        .toLowerCase()
        .includes(query.toLowerCase()),
  )
  page = Math.min(page, Math.max(0, Math.ceil(items.length / 15) - 1))
  const part = items.slice(page * 15, page * 15 + 15)
  if (!part.some((p) => p.id === selected)) selected = part[0]?.id
  $('#results').innerHTML =
    '<div class="row between"><h3>Proposals</h3><small>Reports</small></div>' +
    (part
      .map((p) => {
        const screens = new Set(members(p).map((r) => r.screen)).size
        const hint = p.task
          ? p.task.stage === 'failed'
            ? 'Needs attention'
            : 'Generating dimensions…'
          : count(screens, 'screen')
        return `<button class="row between ${p.id === selected ? 'selected' : ''}" data-act="pick:${p.id}"><span class="grow"><strong>${esc(proposalTitle(p))}</strong><small>${hint}</small></span>${1 + p.related.length}</button>`
      })
      .join('') || empty('No proposals in this view.')) +
    pagination(items.length, 15)
  const p = part.find((item) => item.id === selected)
  if (!p) {
    $('#proposal').innerHTML = ''
    return
  }
  const groups = Map.groupBy(members(p), (r) => r.screen)
  const entry = p.state === 'accepted' ? JSON.parse(p.entry) : null
  const task = p.task && JSON.parse(p.task.payload)
  const busy = p.task && p.task.stage !== 'failed'
  const form = busy
    ? `<p role="status">${state.paused ? 'Pipeline paused.' : 'Checking for equivalent proposals and coding each region…'} <a href="#pipeline" class="link">View job</a></p>`
    : `${p.task ? `<p class="box amber">${esc(p.task.error)}</p>` : ''}
       <label>Entry name<input id="pname" value="${esc(task?.name || p.name)}"></label>
       <label>Level<select id="level">${options(['Auto', 'component', 'pattern', 'archetype'], task?.level)}</select></label>
       <label>Definition<textarea id="def" rows="5">${esc(task?.def || p.reason)}</textarea></label>
       <p>Acceptance checks for more matches, generates dimensions from the screenshots and updates linked annotations. Original ratings stay intact.</p>
       <div class="row between decision">${button('dismissed', '', 'Dismiss group')}${button('accepted', 'Check', p.task ? 'Retry acceptance' : 'Add to codebook', 'primary')}</div>`
  $('#proposal').innerHTML = `<section>
    <div class="row between"><h3>${count(groups.size, 'screen')}</h3><small>${count(members(p).length, 'report')}</small></div>
    <select id="evidence" aria-label="Example screen">${[...groups].map(([id, [r]]) => `<option value="${id}">${esc(sourceName(r))} · #${id}</option>`).join('')}</select>
    <div id="example"></div>
    </section><section class="stack"><h2>${entry ? esc(entry.name) : 'Codebook entry'}</h2>
    ${filter === 'open' ? form : entry ? `<div>${pill(entry.level, 'violet')}</div><p>${esc(entry.def)}</p>${entry.dims.map((d) => `<div><strong>${esc(d.name)}</strong> · ${d.sel === 'one' ? 'Single' : 'Multiple'} choice<p>${esc(d.values.join(' · '))}</p></div>`).join('')}` : 'Dismissed'}</section>`
  const picker = $('#evidence')
  if (groups.has(exampleScreen)) picker.value = exampleScreen
  picker.onchange = () => {
    exampleScreen = Number(picker.value)
    const rows = groups.get(exampleScreen)
    const polygons = new Set(rows.map((r) => r.region))
    $('#example').innerHTML =
      `<svg viewBox="0 0 1280 800" aria-label="Highlighted proposal regions"><image href="/screens/${esc(rows[0].image)}.jpg" width="1280" height="800"/>${[...polygons].map((region) => `<polygon stroke="#2454d8" stroke-width="5" fill="#2454d822" points="${esc(JSON.parse(region).join(' '))}"/>`).join('')}</svg>
      <div class="row between"><h3>Reports</h3><a class="link row" href="#screen/${exampleScreen}">Open screen ${icon('ArrowUpRight')}</a></div>
      ${rows
        .map(
          (r) =>
            `<article><div class="row between"><strong>${esc(r.name)}</strong><small>${r.rater < 0 ? 'Assisted' : r.rater ? 'Rater ' + r.rater : 'Human'}</small></div><p>${esc(r.reason)}</p>${Object.entries(
              JSON.parse(r.attrs || '{}'),
            )
              .map(
                ([key, values]) =>
                  `<p><b>${esc(entry?.dims.find((d) => d.key === key)?.name || key)}</b> · ${esc(values.join(', '))}</p>`,
              )
              .join('')}</article>`,
        )
        .join('')}`
  }
  picker.onchange()
}
const entryName = (id) =>
  entries.find((e) => e.id === id)?.name || 'Unclassified'
function qualityPanel(s) {
  const q = s.quality
  if (!q) return ''
  if (!q.details)
    return q.stage === 'failed'
      ? '<p>Quality scoring failed. Retry the job in <a href="#pipeline">Pipeline</a>.</p>'
      : '<p>Waiting for visual quality scoring…</p>'
  const { polish, completeness, content, reason } = q.details
  return `<div class="stack spaced"><strong>Visual quality · ${q.score}/6 · ${esc(q.state)}</strong>
    <small>Polish ${polish}/2 · Completeness ${completeness}/2 · Content ${content}/2</small>
    <p>${esc(reason)}</p>
    ${q.state === 'held' ? (s.source ? '<p>Web captures need a clear product interface, full marks for polish and at least 5/6 overall. This screen is outside the export.</p>' : '<p>Approval requires at least 4/6 and no zeros. This screen is outside the export.</p>') +
      (s.excluded ? '' : button('approve-quality', 'Check', 'Approve for rating', 'primary')) : ''}</div>`
}

function sourceLink(s) {
  if (!s.source) return `<a class="muted row ellipsis" title="${esc(sourceName(s))} · ${esc(s.route)}" target="_blank" rel="noopener" href="https://github.com/${esc(s.repo)}/tree/${s.sha}">${esc(sourceName(s))} · ${esc(s.route)} · ${esc(s.license)} ↗</a>`
  const {url, kind, originalUrl, capturedAt, interaction} = s.source
  const caption = [sourceName(s), sourceKinds[kind], time(capturedAt),
    interaction?.button || interaction?.key || interaction?.input].filter(Boolean).join(' · ')
  return `<div class="row"><a class="muted ellipsis" href="${esc(url)}" target="_blank" rel="noreferrer" title="${esc(url)}">${esc(caption)} ↗</a>
    ${originalUrl ? `<a class="link" target="_blank" rel="noreferrer" href="${esc(originalUrl)}">Original ↗</a>` : ''}</div>`
}
function exclusionLabel(s) {
  return (s.excluded ? 'Restore ' : 'Exclude ') + (s.source ? 'source' : 'repository')
}

async function openEditor(id) {
  const s = await api('screen?id=' + id)
  if (route !== 'screen' || id !== +location.hash.split('/')[1]) return
  const region = Number(location.hash.split('/')[2])
  const fromBook = location.hash.split('/')[3] === 'codebook'
  editor = {
    s,
    labels: structuredClone(s.labels).map((l,origin)=>({...l,origin})),
    mode: 'MousePointer2',
    points: [],
    active: s.labels[region] ? region : -1,
    fromBook,
    undo: [],
    zoom: 1,
    visible: true,
    source: 'current',
    vote: -1,
  }
  const blocked = ['pending', 'held'].includes(s.quality?.state)
  main.className = 'compact'
  main.innerHTML = `<div class="row between review-head"><div class="row grow">${button('back', 'ArrowLeft', '', '', fromBook ? 'Back to codebook' : 'Back to screens')}<div class="grow"><h2 class="ellipsis" title="${esc(nameOf(s))}">${esc(nameOf(s))} <small>Screen #${s.id}</small></h2>${sourceLink(s)}</div></div>${!blocked && !s.excluded && s.labels.length ? '<a class="btn" id="designLink" href="#design/'+s.id+'">'+icon('GitBranch')+'Design</a>' : ''}${button('exclude', '', exclusionLabel(s), 'plain')}${blocked ? '' : button('save', 'Check', 'Save review', 'primary')}</div>
 ${s.excluded ? '<p class="amber">Excluded · ' + esc(s.excluded) + '</p>' : ''}<div class="editor"><section class="workspace"><div class="row bar"><div class="segments" id="modes"></div>${button('undo', 'Undo2', '', 'plain', 'Undo')}${button('visible', 'Eye', '', 'plain', 'Toggle regions')}<div class="row push">${button('out', 'Minus', '', 'plain', 'Zoom out')}<span id="zoom">Fit</span>${button('in', 'Plus', '', 'plain', 'Zoom in')}</div></div><div class="mat"><svg id="canvas" viewBox="0 0 1280 800" width="100%"><image href="/screens/${s.image}.jpg" width="1280" height="800"/><g id="shapes"></g><polyline id="draft" stroke="#2454d8" stroke-width="3" fill="#2454d833"/></svg></div><div class="hint row between"><span id="hint"></span><span>1280 × 800</span></div></section>
 <section class="inspector">${qualityPanel(s)}<div class="row between"><h3>Annotations</h3>${pill('α ' + num(s.report?.alpha))}</div><div class="stack spaced"><select id="source" aria-label="Annotation source"><option value="current">Current · ${s.codingRevision?'Updated labels':s.history.length?'Human':s.assisted?.length?'Assisted':'Consensus'}</option>${(s.assisted||[]).map(r=>'<option value="a'+r.id+'">Assisted review '+r.id+'</option>').join('')}<option value="consensus">Machine consensus</option>${s.ratings
   .filter((r) => r.labels)
   .map(
     (r) => '<option value="r' + r.rater + '">Rater ' + r.rater + '</option>',
   )
   .join(
     '',
   )}${s.history.map((h) => '<option value="h' + h.id + '">Edit ' + h.id + ' · ' + time(h.created) + '</option>').join('')}</select></div>${s.imports?.length?`<details><summary>Imported annotations · ${s.imports.length}</summary><p>These partial records are excluded from current labels and feedback.</p>${s.imports.map(r=>`<p>${esc(r.source)} · ${time(r.created)}</p><p>${esc(r.note)}</p>${r.labels.map(l=>`<p>${esc(entryName(l.id))}</p><svg viewBox="0 0 1280 800" width="100%"><image href="/screens/${esc(s.image)}.jpg" width="1280" height="800"/><polygon points="${esc(l.p.join(' '))}" stroke="#2454d8" stroke-width="5" fill="#2454d822"/></svg>`).join('')}`).join('')}</details>`:''}${s.holdout?pill('Reserved for evaluation','violet'):''}${s.assisted?.length?`<details><summary>Feedback used</summary>${s.assisted.map(r=>`<p>Review ${r.id} · ${time(r.created)}</p>${r.context.examples.map(c=>`<a class="link" href="#feedback/${c.edit}">Edit ${c.edit}</a>`).join(' · ')}${r.context.guidance.map(g=>`<p>Rule ${g.id} · ${esc(g.instruction)}</p>`).join('')}`).join('')}</details>`:''}<div id="inspector"></div></section></div>`
  if (blocked) {
    $('.workspace').innerHTML = `<div class="mat"><img style="margin:auto;max-width:100%;max-height:100%;object-fit:contain" src="/screens/${s.image}.jpg" alt="Captured screen"></div>`
    $('.inspector').innerHTML = qualityPanel(s)
    return
  }
  bindCanvas()
  draw()
}
const modes = {
  MousePointer2: 'Select',
  Square: 'Rectangle',
  Pentagon: 'Polygon',
  Lasso: 'Lasso',
}
function votePanel({ s, vote, labels }) {
  const units = s.report.units,
    u = units[vote]
  const proposal =
    !s.excluded &&
    s.proposals.find((p) => {
      if (p.state !== 'open' || !p.root || p.rater <= 0) return false
      const i = u.indices[p.rater - 1]
      const label = i == null ? null : s.ratings[p.rater - 1].labels[i]
      return (
        label?.gap?.[0] === p.name &&
        JSON.stringify(label.p) === JSON.stringify(p.region)
      )
    })
  const winner = u.votes.find(
    (v) => v !== '∅' && u.votes.filter((x) => x === v).length >= 2,
  )
  const name = (v) => (v === '∅' ? 'Missed' : entryName(v))
  const index = labels.findIndex(
    (l) =>
      l.id === winner &&
      u.indices.some(
        (i, j) =>
          i != null &&
          JSON.stringify(s.ratings[j].labels[i].p) === JSON.stringify(l.p),
      ),
  )
  return `<div class="row between spaced"><h3>Region ${vote + 1}</h3><div class="row">
 ${button('vote:' + ((vote + units.length - 1) % units.length), 'ArrowLeft', '', 'plain', 'Previous region')}
 ${vote + 1} of ${units.length}
 ${button('vote:' + ((vote + 1) % units.length), 'ChevronRight', '', 'plain', 'Next region')}</div></div>
 ${u.votes.map((v, i) => `<div class="row between vote"><small>Rater ${i + 1}</small><strong>${esc(name(v))}</strong></div>`).join('')}
 <div class="spaced"><h3>Consensus</h3><p>${winner ? esc(name(winner)) + ' · ' + u.votes.filter((x) => x === winner).length + ' of 3 votes' : 'No two raters selected the same label.'}</p>
 <div class="row">${index >= 0 ? button('select:' + index, 'ChevronRight', 'Edit label', 'plain link') : ''}
 ${proposal ? `<a class="link row" href="#proposals/${proposal.id}">View proposal ${icon('ArrowUpRight')}</a>` : ''}</div></div>
 <h3>All votes</h3>
 ${units.map(({ votes }, i) => `<button data-act="vote:${i}" class="region ${vote === i ? 'selected' : ''}"><small>${i + 1}</small>${esc(votes.map(name).join(' / '))}</button>`).join('')}`
}
function regionList(e) {
  const { s, labels, vote } = e
  return (
    (s.report?.units.length
      ? switcher(
          ['Regions  ' + labels.length, 'Rater votes'],
          vote >= 0 ? 1 : 0,
          'inspect',
        )
      : `<h3>${count(labels.length, 'region')}</h3>`) +
    (vote >= 0
      ? votePanel(e)
      : `${labels.length ? '' : '<p>Draw a region or select a rater above.</p>'}
 ${labels.map((l, i) => `<button class="region" data-act="select:${i}"><small>${i + 1}</small><span class="grow">${esc(l.gap?.[0] || entryName(l.id))}</span>${l.gap ? '<small class="proposal-tag">Proposal</small>' : icon('ChevronRight')}</button>`).join('')}
 <p class="spaced">${count(s.proposals.length, 'proposal report')} · ${count(s.history.length, 'human revision')}</p>`)
  )
}
function draw() {
  if ($('#designLink')) $('#designLink').href='#design/'+editor.s.id+'/'+(editor.labels[editor.active]?.origin??'')
  const { labels, active, mode, visible, s } = editor
  $('#modes').innerHTML = Object.keys(modes)
    .map((k) => button('mode:' + k, k, '', mode === k ? 'on' : '', modes[k]))
    .join('')
  $('[data-act="visible"]').innerHTML = icon(visible ? 'Eye' : 'EyeOff')
  $('#canvas').classList.toggle('drawing', mode !== 'MousePointer2')
  $('#hint').textContent = {
    MousePointer2:
      'Drag a selected region to move it or a vertex to adjust its boundary.',
    Square: 'Drag to draw a rectangle.',
    Pentagon:
      'Click to place vertices. Click the first vertex or press Enter to close. Esc cancels.',
    Lasso: 'Trace a region and release to close it.',
  }[mode]
  if (active >= 0) editor.vote = -1
  const unit = s.report?.units[editor.vote]
  const shapes = unit
    ? unit.indices.flatMap((i, j) =>
        i == null ? [] : [s.ratings[j].labels[i]],
      )
    : labels
  if (unit)
    $('#hint').textContent =
      'Showing original rater boundaries. Return to Regions to edit.'
  $('#shapes').removeAttribute('transform')
  $('#shapes').innerHTML = visible
    ? shapes
        .map((l, i) => ({ l, i }))
        .sort((a, b) => Number(a.i === active) - Number(b.i === active))
        .map(({ l, i }) => {
          if (active >= 0 && i !== active) return ''
          const color = '#2454d8'
          return `<polygon data-region="${i}" pointer-events="${unit ? 'none' : 'auto'}" points="${l.p.join(' ')}" stroke="${color}" fill="${color}${active === i ? '22' : '06'}"/>${i === active ? l.p.map(([x, y], n) => `<circle data-vertex="${n}" cx="${x}" cy="${y}" r="6" fill="white" stroke="#2454d8" stroke-width="2"/>`).join('') : ''}`
        })
        .join('')
    : ''
  $('#draft').setAttribute('points', editor.points.join(' '))
  const l = labels[active],
    entry = entries.find((e) => e.id === l?.id)
  $('#inspector').innerHTML = l
    ? `<div class="stack"><div class="row between">${button('deselect', 'ArrowLeft', 'All regions', 'plain link')}${button('delete', 'Trash2', 'Delete', 'plain danger')}</div>
 <label>Codebook entry<select id="entry"><option value="?">Unclassified</option>${[
   ...entries,
 ]
   .sort((a, b) => a.name.localeCompare(b.name))
   .map(
     (e) =>
       `<option value="${esc(e.id)}" ${l.id === e.id ? 'selected' : ''}>${esc(e.name)}</option>`,
   )
   .join('')}</select></label><p>${esc(entry?.def)}</p>
 <div><input type="checkbox" id="hasGap" ${l.gap ? 'checked' : ''}> <label style="display:inline" for="hasGap">Propose a missing pattern</label></div>
 ${l.gap ? `<label>Reusable pattern name<input id="gapName" value="${esc(l.gap[0])}"></label><label>What common problem does it solve, and how?<textarea id="gapReason">${esc(l.gap[1])}</textarea></label>` : ''}
 ${(entry?.dims || []).map((d, i) => `<details><summary>${esc(d.name)} <small>${esc(l.attrs[d.key]?.join(', ') || '')}</small>${icon('ChevronDown')}</summary>${d.values.map((v, j) => `<div><label style="display:block;margin:8px 0"><input style="width:auto" type="checkbox" data-dim="${i}" data-v="${j}" ${l.attrs[d.key]?.includes(v) ? 'checked' : ''}> ${esc(v)}</label></div>`).join('')}</details>`).join('')}</div>`
    : regionList(editor)
}
function remember() {
  editor.undo.push(structuredClone(editor.labels))
  if (editor.undo.length > 50) editor.undo.shift()
  editing = true
}
function finish() {
  const e = editor
  if (e.points.length >= 3) {
    remember()
    e.labels.push({ id: '?', p: e.points, attrs: {} })
    e.active = e.labels.length - 1
    e.mode = 'MousePointer2'
    e.visible = true
  }
  e.points = []
  draw()
}
function bindCanvas() {
  const c = $('#canvas'),
    e = editor
  let start, vertex, drag
  const position = (ev) => {
    const pt = new DOMPoint(ev.clientX, ev.clientY).matrixTransform(
      c.getScreenCTM().inverse(),
    )
    return [
      Math.max(0, Math.min(1280, Math.round(pt.x))),
      Math.max(0, Math.min(800, Math.round(pt.y))),
    ]
  }
  const dist = ([x, y], [u, v]) => Math.hypot(x - u, y - v)
  c.onpointerdown = (ev) => {
    if (!ev.isPrimary || ev.button !== 0) return
    const p = position(ev)
    c.setPointerCapture(ev.pointerId)
    if (e.mode === 'MousePointer2') {
      if (ev.target.hasAttribute('data-vertex')) {
        remember()
        vertex = +ev.target.dataset.vertex
      } else {
        const index = +(ev.target.dataset.region ?? -1)
        if (index >= 0 && index === e.active)
          drag = { index, p, points: e.labels[index].p }
        e.active = index
      }
      draw()
      return
    }
    if (e.mode === 'Pentagon') {
      if (e.points.length >= 3 && dist(p, e.points[0]) < 14) return finish()
      e.points.push(p)
    } else {
      start = p
      e.points = [p]
    }
    draw()
  }
  c.onpointermove = (ev) => {
    if (ev.isPrimary && drag && drag.index === e.active) {
      const { index, points } = drag
      const delta = position(ev).map((v, i) => {
        const values = points.map((q) => q[i])
        return Math.max(
          -Math.min(...values),
          Math.min(v - drag.p[i], (i ? 800 : 1280) - Math.max(...values)),
        )
      })
      if (!drag.moved) {
        if (!delta.some(Boolean)) return
        remember()
        drag.moved = true
      }
      e.labels[index].p = points.map(([x, y]) => [x + delta[0], y + delta[1]])
      $('#shapes').setAttribute('transform', 'translate(' + delta.join(' ') + ')')
      return
    }
    if (!ev.isPrimary || (vertex == null && !start)) return
    const p = position(ev)
    if (vertex != null) {
      // Only the handle and its polygon move during a drag.
      const handle = c.querySelector(`[data-vertex="${vertex}"]`)
      if (!handle) {
        vertex = null
        return
      }
      const points = e.labels[e.active].p
      points[vertex] = p
      handle.setAttribute('cx', p[0])
      handle.setAttribute('cy', p[1])
      c.querySelector(`[data-region="${e.active}"]`).setAttribute(
        'points',
        points.join(' '),
      )
      return
    }
    if (!start) return
    if (e.mode === 'Square')
      e.points = [start, [p[0], start[1]], p, [start[0], p[1]]]
    if (e.mode === 'Lasso' && dist(p, e.points.at(-1)) > 5) e.points.push(p)
    $('#draft').setAttribute('points', e.points.join(' '))
  }
  c.onpointerup = (ev) => {
    if (!ev.isPrimary) return
    if (drag?.moved) draw()
    drag = null
    vertex = null
    if (start) {
      start = null
      finish()
    }
  }
  c.onpointercancel = (ev) => {
    if (!ev.isPrimary) return
    drag = null
    vertex = null
    start = null
    e.points = []
    draw()
  }
}
function confirmChanges(title, message, submit) {
  return new Promise((resolve) => {
    modal(title, `<p>${esc(message)}</p>`, submit, () => resolve(true), true)
    dialog.addEventListener('close', () => resolve(false), { once: true })
  })
}
function modal(name, body, submit, fn, destructive = false) {
  dialog.innerHTML = `<form class="stack"><div class="row between"><h2 id="dialog-title">${name}</h2>${button('close', 'X', '', 'plain', 'Close')}</div>${body}<p class="danger" id="error" role="alert"></p><div class="row footer">${button('close', '', 'Cancel')}<button class="primary ${destructive ? 'destructive' : ''}">${submit}</button></div></form>`
  dialog.showModal()
  dialog.querySelector('form').onsubmit = async (ev) => {
    ev.preventDefault()
    ev.submitter.disabled = true
    try {
      await fn()
      dialog.close()
    } catch (e) {
      $('#error').textContent = e.message
      ev.submitter.disabled = false
    }
  }
}
function matchingSources() {
  return [...dialog.querySelectorAll('.source-list > :not([hidden]) [name="webSource"]')]
}

function updateSelection() {
  const n = dialog.querySelectorAll('[name="webSource"]:checked').length
  const visible = matchingSources()
  const filtered = !!$('#sourceSearch').value.trim()
  $('#selectedCount').textContent = count(n, 'source') + ' selected'
  const control = $('[data-act="select-sources"]')
  control.disabled = !visible.length
  control.textContent = (visible.length && visible.every(box => box.checked) ? 'Clear ' : 'Select ') +
    (filtered ? count(visible.length, 'match', 'matches') : 'all')
  control.title = control.textContent
  control.setAttribute('aria-label', control.textContent)
  $('dialog .primary').disabled = !n
}

function filterSources() {
  const term = $('#sourceSearch').value.toLowerCase().trim()
  const list = $('.source-list')
  for (const row of list.children)
    row.hidden = !row.textContent.toLowerCase().includes(term)
  list.scrollTop = 0
  $('#noSources').hidden = !!matchingSources().length
  updateSelection()
}

function batchFields() {
  const kind = $('#batchKind').value
  $('#error').textContent = ''
  $('#batchFields').onchange = null
  $('dialog .primary').disabled = false
  if (kind === 'github') {
    $('#batchFields').innerHTML = `<p>Search public GitHub projects with recognized open-source licenses. Each request can select one new repository.</p>
 <div class="batch-fields"><label>Repository requests<input id="amount" type="number" inputmode="numeric" value="16" required min="1" max="2000"></label>
 <label>Max screens per repository<select id="limit">${options([1, 2, 3, 4, 5], 1)}</select></label></div>
 <div><div class="row between"><label for="topics">GitHub topics</label>${button('topics', '', 'Reset to ' + state.topics.length + ' defaults', 'plain link')}</div>
 <textarea id="topics" autocapitalize="none" autocorrect="off" rows="5">${esc(state.topics.join(', '))}</textarea>
 <p>Separate topics with commas or spaces. ${state.coverageAware ? 'Requests target entries on the fewest screens first. Topics can repeat. Custom lists limit which entries can be targeted.' : 'Topics rotate in order.'}</p></div>
 <p class="note">AI setup may use public source excerpts and mock data for setup. The selected AI provider receives screenshots and DOM hints for labeling. Visual duplicates are skipped.</p>`
    return
  }
  const docs = kind === 'documentation'
  if (!state.catalog) {
    $('#batchFields').innerHTML = '<p>Restart Atlas Lab to enable web collection.</p>'
    $('dialog .primary').disabled = true
    return
  }
  const list = state.catalog
    .filter(item => item.kind === kind)
    .sort((a, b) => a.company.localeCompare(b.company, 'en'))
  $('#batchFields').innerHTML = `
    <p>${docs ? 'Find product screenshots in help articles. Atlas keeps the original images and rates a fitted copy without DOM hints.' : 'Capture public views in a fresh browser without signing in. Atlas saves the visible DOM alongside each screenshot.'}</p>
    <div><input type="search" id="sourceSearch" aria-label="Find a company or product" placeholder="Search ${list.length} sources by company or product…">
    <div class="row between"><strong id="selectedCount" aria-live="polite"></strong>${button('select-sources', '', 'Select all', 'plain link')}</div>
    <div class="source-list">${list.map(item => `<div class="row between">
      <label class="check grow"><input name="webSource" type="checkbox" value="${esc(item.id)}"><span>${esc(item.company)} <small>${esc(item.product)}</small></span></label>
      <a href="${esc(item.url)}" title="Open ${esc(item.product)}" aria-label="Open ${esc(item.product)}" target="_blank" rel="noreferrer">${icon('ArrowUpRight')}</a></div>`).join('')}</div>
    <p id="noSources" hidden>No matching companies or products.</p></div>
    <label>Max screens per source<select id="limit">${options([1,2,3,4,5], 3)}</select></label>
    <p class="note">The selected AI provider receives screenshots${docs ? '' : ' and visible DOM hints'} for review. Check each source’s terms before collection and reuse. Approved screens enter the export with reuse marked unreviewed.</p>`
  $('#sourceSearch').oninput = filterSources
  $('#batchFields').onchange = updateSelection
  updateSelection()
}

function newBatch() {
  modal('New batch', `<label>Collection source<select id="batchKind">${Object.entries(sourceKinds).map(([id,name]) => `<option value="${id}">${name}</option>`).join('')}</select></label>
    <div id="batchFields" class="stack"></div>`, 'Queue batch', async () => {
    const kind = $('#batchKind').value
    const limit = +$('#limit').value
    if (kind !== 'github' && !state.catalog) throw Error('Restart Atlas Lab to enable web collection.')
    const request = kind === 'github'
      ? {n: +$('#amount').value, limit, topics: $('#topics').value.toLowerCase().split(/[,\s]+/).filter(Boolean)}
      : {kind, limit, sources: [...dialog.querySelectorAll('[name="webSource"]:checked')].map(input => input.value)}
    await api('batch', request)
    page = 0
    location.hash = 'pipeline'
    await refresh(true)
  })
  $('#batchKind').onchange = batchFields
  batchFields()
}
async function action(a, arg) {
  const e = editor
  switch (a) {
    case 'changes':
      return showChanges(+arg)
    case 'reload-feedback':
      return feedback()
    case 'auto-evaluate': {
      const enabled = !feedbackData.auto
      return modal(
        enabled
          ? 'Enable automatic evaluation'
          : 'Disable automatic evaluation',
        enabled
          ? '<p>After every 25 saved revisions with corrections outside the evaluation set, queue a fresh assisted review for each reserved screen. Each screen with relevant feedback uses an additional AI call.</p>'
          : '<p>Already queued reviews will still run.</p>',
        enabled ? 'Enable' : 'Disable',
        async () => {
          await api('auto-evaluate', { enabled })
          await feedback()
        },
      )
    }
    case 'evaluate':
      return modal(
        'Run evaluation',
        '<p>Queue a new assisted review for each reserved screen with relevant feedback. Each review uses one AI call. Human labels stay current.</p>',
        'Queue reviews',
        async () => {
          await api('evaluate', {})
          toast('Check review progress in Pipeline')
        },
      )
    case 'rule':
    case 'dismiss-rule': {
      const g = feedbackData.rules[+arg],
        approve = a === 'rule'
      return modal(
        approve ? 'Approve guidance' : 'Remove guidance',
        approve
          ? `<label>Instruction for future assisted reviews<textarea id="instruction" rows="5" required maxlength="500">${esc(g.instruction)}</textarea></label>`
          : `<p>${esc(g.instruction)}</p>`,
        approve ? 'Approve rule' : 'Dismiss rule',
        async () => {
          await api('rule', {
            signature: g.signature,
            revision: g.id || 0,
            state: approve ? 'accepted' : 'dismissed',
            instruction: approve ? $('#instruction').value : g.instruction,
          })
          await feedback()
        },
      )
    }
    case 'topics':
      $('#topics').value = state.topics.join(', ')
      return
    case 'batch':
      return newBatch()
    case 'select-sources': {
      const boxes = matchingSources()
      const all = boxes.every(box => box.checked)
      for (const box of boxes) box.checked = !all
      return updateSelection()
    }
    case 'close':
      return dialog.close()
    case 'pause':
      await api('pause', { pause: !state.paused })
      await refresh()
      return
    case 'method':
      $('#method').open = !$('#method').open
      return
    case 'compare':
      comparison = +arg
      comparisonTable()
      $(`[data-act="compare:${arg}"]`).focus({ preventScroll: true })
      return
    case 'clear':
      query = filter = batchView = ''
      page = 0
      return library()
    case 'grid':
    case 'list':
      layout = a
      library()
      $(`[data-act="${layout}"]`).focus({ preventScroll: true })
      return
    case 'next':
    case 'prev':
      if (route === 'proposals') $('#results').scrollTop = 0
      page += a === 'next' ? 1 : -1
      scrollTo(0, 0)
      return results()
    case 'retry':
      await api('retry', { id: +arg })
      return refresh(true)
    case 'pick':
      selected = +arg
      proposalList()
      if (matchMedia('(max-width: 760px)').matches) {
        $('#proposal .link')?.focus({ preventScroll: true })
        $('#proposal').scrollIntoView({ block: 'start' })
      }
      return
    case 'accepted':
    case 'dismissed':
      await api('review', {
        id: selected,
        state: a,
        resolve: !!$('#resolve')?.checked,
        name: $('#pname').value,
        level: $('#level').value,
        def: $('#def').value,
      })
      toast(a === 'accepted' ? 'Queued for automatic coding' : 'Proposal dismissed')
      return refresh(true)
    case 'back':
      if (e.fromBook && history.state?.fromBook) return history.back()
      location.hash = e.fromBook ? 'codebook' : 'screens'
      return
    case 'approve-quality':
      await api('approve-quality', { id: e.s.id })
      return refresh(true)
    case 'exclude':
      if (editing) return toast('Save your edits before changing inclusion.')
      return modal(
        exclusionLabel(e.s),
        e.s.excluded
          ? `<p>Include all screens from ${esc(sourceName(e.s))}${e.s.source ? ' in this batch' : ''} in the dataset, agreement report, calibration examples and export again?</p><p class="note">Reason for exclusion<br>${esc(e.s.excluded)}</p>`
          : `<p>All screens from ${esc(sourceName(e.s))}${e.s.source ? ' in this batch' : ''} will leave the dataset, agreement report, calibration examples and export. You can restore them from Excluded.</p><label>Reason for exclusion<textarea id="reason" maxlength="500" required></textarea></label>`,
        exclusionLabel(e.s),
        async () => {
          await api('exclude', {
            id: e.s.id,
            restore: !!e.s.excluded,
            reason: $('#reason')?.value,
          })
          await refresh()
          if (!editing) await openEditor(e.s.id)
          else {
            e.s.excluded = e.s.excluded ? null : $('#reason').value
            toast('Repository updated')
          }
        },
        !e.s.excluded,
      )
    case 'save':
      return modal(
        'Save human review',
        `<p>This revision becomes the current label set. Original ratings and agreement stay intact.</p>${e.s.holdout ? '<p>Reserved for evaluation. These edits stay out of feedback.</p>' : `<p>Future assisted reviews can use changed regions, annotated screenshots and your note.</p>${!e.s.history.length && e.s.report && !e.s.examples?.length ? '<label class="check"><input id="holdout" type="checkbox"> Permanently reserve for evaluation and exclude from feedback</label>' : ''}`}<label>Correction note (optional)<textarea id="note" maxlength="500" placeholder="What should future raters learn?"></textarea></label>`,
        'Save revision',
        async () => {
          await api('edit', {
            id: e.s.id,
            codingRevision: e.s.codingRevision,
            revision: e.s.history[0]?.id || 0,
            note: $('#note').value,
            pending: !e.s.report,
            assisted: e.s.assisted?.[0]?.id || 0,
            holdout: !!$('#holdout')?.checked,
            origins:
              e.source === 'current'
                ? e.labels.map((l) => l.origin ?? null)
                : undefined,
            labels: e.labels.map(({ origin, ...l }) => l),
          })
          editing = false
          await openEditor(e.s.id)
          toast('Revision saved')
        },
      )
    case 'inspect':
    case 'vote':
      e.vote = a === 'inspect' ? (+arg === 1 ? 0 : -1) : +arg
      e.mode = 'MousePointer2'
      e.visible = true
      e.points = []
      $('.inspector').scrollTop = 0
      break
    case 'mode':
      e.vote = -1
      e.mode = arg
      e.points = []
      e.active = -1
      break
    case 'visible':
      e.visible = !e.visible
      break
    case 'select':
      $('.inspector').scrollTop = 0
      e.active = +arg
      e.visible = true
      e.mode = 'MousePointer2'
      break
    case 'deselect':
      e.active = -1
      break
    case 'undo':
      if (e.undo.length) {
        e.labels = e.undo.pop()
        e.active = -1
      }
      break
    case 'delete':
      remember()
      e.labels.splice(e.active, 1)
      e.active = -1
      break
    case 'in':
    case 'out':
      e.zoom = Math.min(4, Math.max(1, e.zoom + (a === 'in' ? 0.25 : -0.25)))
      $('#canvas').setAttribute('width', pct(e.zoom))
      $('#zoom').textContent = e.zoom === 1 ? 'Fit' : pct(e.zoom)
      return
    default:
      return
  }
  draw()
}
document.onclick = (ev) => {
  const b = ev.target.closest('[data-act]')
  if (b) action(...b.dataset.act.split(':')).catch((e) => toast(e.message))
}
document.onkeydown = (ev) => {
  if (operations) return
  if (
    dialog.open ||
    route !== 'screen' ||
    ev.target.matches('input,textarea,select')
  )
    return
  if (!editor || !$('#canvas')) return
  if (
    ev.key === 'Enter' &&
    editor.mode === 'Pentagon' &&
    !ev.target.closest('button, a, summary')
  )
    finish()
  if (ev.key === 'Escape') {
    editor.points = []
    editor.active = -1
    draw()
  }
  if (ev.key === 'z' && (ev.metaKey || ev.ctrlKey)) {
    ev.preventDefault()
    action('undo')
  }
}
function results() {
  ;({
    screens: gallery,
    pipeline: jobs,
    codebook: books,
    proposals: proposalList,
  })[route]?.()
}
document.oninput = (ev) => {
  if (operations && !operations.contains(ev.target)) return
  const t = ev.target
  if (t.id === 'search') {
    query = t.value
    page = 0
    results()
  }
  if (['gapName', 'gapReason'].includes(t.id)) {
    editing = true
    editor.labels[editor.active].gap[t.id === 'gapName' ? 0 : 1] = t.value
  }
}
document.onchange = async (ev) => {
  if (operations && !operations.contains(ev.target)) return
  const t = ev.target,
    v = t.value
  if (t.id === 'filter') {
    filter = v
    page = 0
    results()
  }
  if (t.id === 'aiModel') {
    const {provider, model} = state.models.find(m => m.model === v)
    try {
      await api('ai/model', {provider, model})
      await refresh(true)
    } catch(error) {
      t.value = state.ai.model
      toast(error.message)
    }
    return
  }
  if (t.id === 'jobFilter') {
    jobFilter = v
    page = 0
    results()
  }
  if (t.id === 'batchView') {
    batchView = v
    page = 0
    gallery()
  }
  if (t.id === 'order') {
    order = v
    page = 0
    gallery()
  }
  if (route !== 'screen') return
  const e = editor,
    l = e.labels[e.active]
  if (t.id === 'source') {
    if (editing) {
      t.value = e.source
      if (
        !(await confirmChanges(
          'Replace unsaved edits?',
          'Switching sources will discard your unsaved labels.',
          'Replace labels',
        ))
      )
        return
      t.value = v
    }
    e.vote = -1
    e.source = v
    e.active = -1
    e.undo = []
    e.points = []
    editing = false
    e.labels = structuredClone(
      v === 'current'
        ? e.s.labels.map((l, origin) => ({ ...l, origin }))
        : v.startsWith('a')
          ? e.s.assisted.find((r) => r.id === +v.slice(1)).labels
          : v === 'consensus'
            ? e.s.report?.consensus || []
            : v.startsWith('r')
              ? e.s.ratings.find((r) => r.rater === +v.slice(1)).labels
              : e.s.history.find((h) => h.id === +v.slice(1)).labels,
    )
    draw()
  }
  if (t.id === 'entry') {
    remember()
    l.id = v
    l.attrs = {}
    if (v !== '?') delete l.gap
    draw()
  }
  if (t.id === 'hasGap') {
    remember()
    if (t.checked) l.gap = ['', '']
    else delete l.gap
    draw()
  }
  if (t.dataset.dim) {
    remember()
    const d = entries.find((x) => x.id === l.id).dims[+t.dataset.dim],
      value = d.values[+t.dataset.v],
      prev = l.attrs[d.key] || []
    const next = t.checked
      ? d.sel === 'one'
        ? [value]
        : [...prev, value]
      : prev.filter((x) => x !== value)
    if (next.length) l.attrs[d.key] = next
    else delete l.attrs[d.key]
    const idx = +t.dataset.dim
    draw()
    document.querySelectorAll('#inspector details')[idx].open = true
  }
}
// Next owns the hash, state polling and navigation when the research UI is
// mounted. Keep the existing batch dialog and operational workspaces isolated
// in their own DOM subtree, including the design preview lifecycle.
let notifyShell, currentHash
export async function showOperation(hash, data, book, reload, force = false) {
  notifyShell = reload
  const changed = hash !== currentHash
  const previousState = state
  state = data
  entries = book
  if (changed) {
    designModule?.dispose()
    page = 0
    query = filter = ''
    selected = null
    main.replaceChildren()
    currentHash = hash
    route = hash.split('/')[0]
    main.className = route
  }
  if (!changed && !force && (route === 'design' || dialog.open ||
      main.querySelector('details[open]') || main.contains(document.activeElement) ||
      previousState === state)) return
  const views = { pipeline, agreement, feedback, proposals, design }
  if (Object.hasOwn(views, route)) await views[route]()
}
export { newBatch }

async function refresh(force = false) {
  if (operations) {
    const data = await api('state')
    const book = data.version === state.version ? entries : await api('book')
    notifyShell()
    return showOperation(currentHash, data, book, notifyShell, force)
  }
  const next = await api('state'),
    changed = JSON.stringify(state) !== JSON.stringify(next),
    screensChanged =
      JSON.stringify(state?.screens) !== JSON.stringify(next.screens)
  const bookChanged = !entries || state?.version !== next.version
  if (bookChanged) entries = await api('book')
  const current = route === 'screen' && editor && next.screens.find(s => s.id === editor.s.id)
  const arrived = current && current.assisted && current.assisted !== editor.s.assisted?.[0]?.id &&
    current.assisted !== state?.screens.find(s => s.id === current.id)?.assisted
  if (arrived && !force) toast('Assisted review ready. Reopen the screen to inspect it.')
  const proposalsChanged =
    route === 'proposals' &&
    (bookChanged ||
      state?.reports !== next.reports ||
      state?.matching !== next.matching ||
      state?.open !== next.open ||
      state?.paused !== next.paused ||
      JSON.stringify(state?.proposalTasks) !==
        JSON.stringify(next.proposalTasks))
  state = next
  header()
  if (proposalsChanged) proposalRefreshPending = true
  if (
    !force &&
    route === 'proposals' &&
    proposalRefreshPending &&
    !document.activeElement.closest('#proposal, .heading')
  )
    return proposals()
  if (
    force ||
    (screensChanged && route === 'screen' && editor?.s.quality?.state === 'pending') ||
    (changed &&
      route === 'pipeline' &&
      !document.activeElement.matches('select') &&
      !$('details[open]'))
  ) {
    if (force || route === 'pipeline' || route === 'screen')
      await (
        {
          screens: library,
          design,
          codebook,
          agreement,
          feedback,
          pipeline,
          proposals,
          screen: () => openEditor(+location.hash.split('/')[1]),
        }[route] || library
      )()
  } else if (
    screensChanged &&
    route === 'screens' &&
    $('h1 .count') &&
    $('#results')
  ) {
    const focused = $('#results a:focus')?.getAttribute('href')
    const scroll = $('#results .table')?.scrollLeft
    gallery()
    if (focused)
      $(`#results a[href="${CSS.escape(focused)}"]`)?.focus({
        preventScroll: true,
      })
    if (scroll && $('#results .table')) $('#results .table').scrollLeft = scroll
  } else if (
    (bookChanged || screensChanged) &&
    route === 'codebook' &&
    $('.book')
  ) {
    await codebook(true)
  } else if (changed && route === 'feedback' && !dialog.open && !$('details[open]')) {
    await feedback()
  } else if (changed && route === 'agreement' && !$('details[open]'))
    await agreement()
}
let previous = location.hash
async function navigate() {
  if (
    editing &&
    !(await confirmChanges(
      'Discard unsaved edits?',
      'Leaving this screen will discard your changes. Cancel to keep editing or save a revision before leaving.',
      'Discard edits',
    ))
  ) {
    history.replaceState(null, '', previous || '#screens')
    return
  }
  const nextRoute = location.hash.slice(1).split('/')[0] || 'screens'
  if (route === 'screens' && nextRoute === 'screen') {
    libraryReturn = {
      query,
      filter,
      page,
      scroll: scrollY,
      tableScroll: $('#results .table')?.scrollLeft,
    }
  }
  const saved =
    route === 'screen' && nextRoute === 'screens' ? libraryReturn : null
  if (nextRoute !== 'screen') libraryReturn = null
  designModule?.dispose()
  previous = location.hash
  editing = false
  route = nextRoute
  main.className = route
  page = saved?.page ?? 0
  query = saved?.query ?? ''
  filter = saved?.filter ?? ''
  selected = null
  scrollTo(0, 0)
  await refresh(true)
  if (saved && route === 'screens') {
    scrollTo(0, saved.scroll)
    if (saved.tableScroll && $('#results .table'))
      $('#results .table').scrollLeft = saved.tableScroll
  }
}
if (!operations) {
  window.onhashchange = () => navigate().catch((e) => toast(e.message))
  window.onbeforeunload = (ev) => {
    if (editing) {
      ev.preventDefault()
      ev.returnValue = true
    }
  }
  navigate().catch((e) => toast(e.message))
  setInterval(() => {
    if (!document.hidden && !dialog.open) refresh().catch((e) => toast(e.message))
  }, 5000)
}
