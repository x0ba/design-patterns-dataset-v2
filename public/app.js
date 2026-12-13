const $ = (s) => document.querySelector(s),
  main = $('main'),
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
  `<button type="button" class="${cls}" ${['grid', 'list'].includes(action) || action.startsWith('mode:') ? 'aria-pressed="' + (cls === 'on') + '"' : ''} data-act="${action}" title="${esc(title || name)}" aria-label="${esc(title || name || k)}">${k ? icon(k) : ''}${name}</button>`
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
const metric = (title, value, detail, progress) =>
  `<div class="box"><p>${title}</p><div class="metric">${value}</div>${progress != null ? '<div class="track"><div style="width:' + pct(progress) + '"></div></div>' : ''}<small>${detail}</small></div>`
const tabs = [
  ['screens', 'Screens', 'PanelsTopLeft'],
  ['pipeline', 'Pipeline', 'Workflow'],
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
  header.innerHTML = `<a class="brand" href="#screens"><svg viewBox="0 0 32 32" fill="#5841d9"><path d="M1 8 16 1l15 7-15 7Z"/><path d="m1 15 5-2.4 10 4.7 10-4.7 5 2.4-15 7Z" opacity=".78"/><path d="m1 22 5-2.4 10 4.7 10-4.7 5 2.4-15 7Z" opacity=".52"/></svg>Atlas Lab</a><nav>${tabs.map(([id, name, k]) => `<a class="${route === id || (route === 'screen' && id === 'screens') ? 'on' : ''}" href="#${id}">${icon(k)}${name}${id === 'proposals' ? '<span class="count">' + (state.open ?? 0).toLocaleString() + '</span>' : ''}</a>`).join('')}</nav><div class="actions"><a href="#pipeline" class="live"><i class="dot ${state.paused || waiting || !running ? 'idle' : ''}"></i>${state.paused ? 'Paused' : waiting ? 'Waiting for Claude' : running ? 'Pipeline running' : 'Pipeline idle'}</a>${button('pause', state.paused ? 'Play' : 'Pause', '', '', state.paused ? 'Resume pipeline' : 'Pause after active jobs')}</div>`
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
  if (s.edits) return pill('Reviewed', 'violet', 'CheckCheck')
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
  `<img class="preview" loading="lazy" alt="${esc(s.repo)} screenshot" src="/screens/${s.image}.jpg">`
const nameOf = (s) => (s.mocked || s.setup?.mocked ? 'Mock data · ' : '') + (s.title?.trim() || s.repo.split('/')[1])
function pagination(n, size = 36) {
  if (n <= size) return ''
  return `<div class="row pagination">${page ? button('prev', 'ArrowLeft', 'Previous') : ''} Page ${page + 1} of ${Math.ceil(n / size)} ${(page + 1) * size < n ? button('next', 'ChevronRight', 'Next') : ''}</div>`
}
function library() {
  const screens = state.screens.filter((s) => !s.excluded)
  main.innerHTML =
    heading(
      'Screen library <span class="count">' +
        screens.length.toLocaleString() +
        '</span>',
      '',
      `<a class="btn" href="/export" download>${icon('Download')}Export</a>${batchButton}`,
    ) +
    `<div class="tools">${search(query, 'Search screens or repositories…')}<select id="filter" aria-label="Status">${options(['All statuses', 'Labeled', 'Pending', 'Reviewed', 'With proposals', 'Excluded'], filter)}</select><select id="batchView" aria-label="Batch"><option value="">All batches</option>${state.batches.map((b) => '<option value="' + b.batch + '" ' + (batchView == b.batch ? 'selected' : '') + '>' + time(b.batch) + '</option>').join('')}</select><select class="push" id="order"  aria-label="Sort">${options(['Newest first', 'Oldest first', 'Lowest agreement', 'Most proposals'], order)}</select><div class="segments">${button('grid', 'LayoutGrid', '', layout === 'grid' ? 'on' : '', 'Grid view')}${button('list', 'List', '', layout === 'list' ? 'on' : '', 'List view')}</div></div><div id="results"></div>`
  gallery()
}
function gallery() {
  const rows = state.screens.filter(
    (s) =>
      (!batchView || s.batch == batchView) &&
      !!s.excluded === (filter === 'Excluded') &&
      (s.repo + ' ' + s.title + ' ' + s.topic)
        .toLowerCase()
        .includes(query.toLowerCase()) &&
      ({
        Labeled: s.done,
        Pending: !s.done,
        Reviewed: s.edits,
        'With proposals': s.gaps,
      }[filter] ??
        true),
  )
  if (order === 'Oldest first') rows.reverse()
  if (order === 'Lowest agreement') rows.sort((a, b) => (a.k ?? 2) - (b.k ?? 2))
  if (order === 'Most proposals') rows.sort((a, b) => b.gaps - a.gaps)
  page = Math.min(page, Math.max(0, Math.ceil(rows.length / 36) - 1))
  const part = rows.slice(page * 36, page * 36 + 36)
  $('#results').innerHTML =
    (!rows.length
      ? empty(
          state.screens.length
            ? 'No screens match your filters.'
            : 'Start a batch to discover open-source web apps and capture their screens.' +
                batchButton,
        )
      : layout === 'grid'
        ? `<div class="grid">${part.map((s) => `<a href="#screen/${s.id}" class="card">${thumb(s)}<div class="caption row"><div><strong title="${esc(nameOf(s))}">${esc(nameOf(s))}</strong><small title="${esc(s.repo)}">${esc(s.repo)}</small></div>${status(s)}</div></a>`).join('')}</div>`
        : table(
            [
              'Screen',
              'Repository',
              'Topic',
              'Labels',
              'Fleiss’ κ',
              'Proposals',
              'Status',
            ],
            part.map((s) => [
              `<a href="#screen/${s.id}">${thumb(s)}</a>`,
              `<a href="#screen/${s.id}">${s.mocked ? 'Mock data · ' : ''}${esc(s.repo)}</a>`,
              esc(s.topic),
              s.labels ?? '—',
              num(s.k),
              s.gaps,
              status(s),
            ]),
          )) + pagination(rows.length)
}
async function pipeline() {
  const rows = await api('jobs')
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
      'Claude Code · Opus 5.5 · Medium effort · Three independent runs per screen',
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
    `<div class="blocks">${metric('Repositories selected', sel, count(total('requests'), 'discovery request'))}${metric('Local setup', sel ? pct(ready / sel) : '—', ready + ' of ' + count(sel, 'repository', 'repositories') + ' ready', sel ? ready / sel : 0)}${metric('Labeling', ready ? pct(labeled / ready) : '—', labeled + ' of ' + count(ready, 'ready repository', 'ready repositories') + ' complete', ready ? labeled / ready : 0)}</div>
 <p class="spaced">Saved Claude results · ${(state.usage.total || 0).toLocaleString()} input tokens · ${pct(state.usage.total ? state.usage.cached / state.usage.total : 0)} cached · ${(state.usage.output || 0).toLocaleString()} output tokens</p><h2>Batches</h2>${table(
   ['Created', 'Requested', 'Selected', 'Set up', 'Labeled'],
   b.map((x) => [time(x.batch), x.requests, x.selected, x.ready, x.labeled]),
 )}
 ${
   quota
     ? '<p class="spaced">Claude usage · ' +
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
 <div class="row between"><h2>Job queue</h2><select id="jobFilter" aria-label="Job status">${options(['All jobs', 'failed', 'running', 'queued', 'done'], jobFilter)}</select></div><div id="results"></div>`
  jobs()
}
function jobs() {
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
            : esc(j.target),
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
async function agreement() {
  const a = await api('agreement')
  if (route !== 'agreement') return
  const rows = state.screens
    .filter((s) => s.done && !s.excluded)
    .sort((a, b) => a.k - b.k)
  main.innerHTML =
    heading(
      'Inter-rater agreement',
      'Three independent Claude sessions per screen. Human edits are excluded.',
    ) +
    `<div class="blocks">${metric('Fleiss’ κ', num(a.k), 'Pooled across regions')}${metric('Observed agreement', pct(a.observed), 'Matching pairs of ratings')}${metric('Matched and unmatched regions', a.n, count(rows.length, 'completed screen'))}</div>
 <p>Machine consensus includes ${count(a.classified, 'codebook label')} and ${count(a.unclassified, 'unclassified region')}. Regions without a two-rater majority · ${(a.n - a.classified - a.unclassified).toLocaleString()}.</p><details class="box spaced"><summary>How agreement is calculated</summary><p>Regions match greedily by descending polygon intersection over union, at least 0.5 between every pair, with one vote per rater. A missed region counts as an absence. All unknowns share one category, so agreement on gaps does not imply agreement on their meaning. Two matching known votes form a consensus label. A dash means insufficient observations or no category variation. These runs share a model and can share biases.</p></details>
 <h2>By screen</h2>${table(
   ['Repository', 'Labels', 'Open proposals', 'Fleiss’ κ'],
   rows.map((s) => [
     `<a href="#screen/${s.id}">${esc(s.repo)} · ${s.id}</a>`,
     s.labels,
     s.gaps,
     num(s.k),
   ]),
 )}
 <h2>By codebook version</h2>${table(
   ['Version', 'Regions', 'Agreement', 'Fleiss’ κ'],
   a.versions.map((d) => [d.name.slice(0, 10), d.n, pct(d.observed), num(d.k)]),
 )}
 <h2>By sub-dimension</h2><p>Only regions with three matching entry IDs and at least one coded value. Multiple selections are compared as sets.</p>${table(
   ['Entry / dimension', 'Regions', 'Agreement', 'Fleiss’ κ'],
   a.dimensions
     .sort((a, b) => b.n - a.n)
     .map((d) => [esc(d.name), d.n, pct(d.observed), num(d.k)]),
 )}`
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
    books()
    $('#results').scrollTop = scroll
    if (open && $('.entry-title details')) $('.entry-title details').open = true
    if (current) $(`[data-entry="${CSS.escape(current)}"]`)?.focus({ preventScroll: true })
    else if (focus.id && !focus.isConnected) $('#' + focus.id)?.focus({ preventScroll: true })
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
    heading('Codebook', bookSubtitle()) +
    `<div class="book">
      <section aria-label="Entries" class="book-index">
        <div class="row book-search">${search(query, 'Find an entry or definition…')}
          <select id="filter" aria-label="Entry level">${options(['All levels', 'archetype', 'pattern', 'component', 'Additions'], filter)}</select>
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
  return `Pattern Atlas · ${count(entries.length, 'entry', 'entries')} · Version ${state.version.slice(0, 10)}`
}
function books() {
  const size = (e) => byEntry.get(e.id)?.length || 0
  const shown = entries
    .filter(
      (e) =>
        (filter === 'All levels' ||
          filter === e.level ||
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
      ${added ? '' : `<section><h3>${esc(e.name)}</h3><img class="diagram" src="/diagram?id=${encodeURIComponent(e.id)}" alt="${esc(e.name)} interaction diagram"></section>`}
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
      const key = match.attrs?.[d?.key]?.join(' · ') || match.screen.repo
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
      return `<a class="label-card" href="#screen/${screen.id}/${index}/codebook" title="${esc(screen.repo)} · ${esc(screen.route)} · Region ${index + 1}">
      <svg viewBox="0 0 1280 800" aria-hidden="true">
        <image href="/screens/${screen.image}.jpg" width="1280" height="800"/>
        <path fill="#16122526" fill-rule="evenodd" d="M0 0H1280V800H0Z M${esc(p.join(' L'))}Z"/>
        <polygon points="${esc(p.join(' '))}" fill="none" stroke="white" stroke-width="16"/>
        <polygon points="${esc(p.join(' '))}" stroke="#7454ff" stroke-width="9" fill="#765fff26"/>
      </svg><div><div class="row between"><span class="ellipsis">${esc(screen.repo)}</span>${icon('ArrowUpRight')}</div>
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
async function proposals() {
  const rows = await api('proposals')
  if (route !== 'proposals') return
  records = rows
  filter ||= 'open'
  main.innerHTML =
    heading(
      'Proposals',
      'Reports for the same region appear together. Accepted entries join the next codebook version.',
    ) +
    `<div class="tools">${search(query, 'Search proposals…')}<select id="filter" aria-label="Proposal status">${options(['open', 'accepted', 'dismissed'], filter)}</select></div><div class="review"><div id="results"></div><div id="proposal"></div></div>`
  proposalList()
}
function proposalList() {
  const items = records.filter(
    (p) =>
      p.state === filter &&
      (p.name + p.repo + p.reason + JSON.stringify(p.related))
        .toLowerCase()
        .includes(query.toLowerCase()),
  )
  page = Math.min(page, Math.max(0, Math.ceil(items.length / 15) - 1))
  const part = items.slice(page * 15, page * 15 + 15)
  if (!part.some((p) => p.id === selected)) selected = part[0]?.id
  $('#results').innerHTML =
    (part
      .map(
        (p) =>
          `<button class="row between spaced ${p.id === selected ? 'selected' : ''}" style="text-align:left;width:100%;white-space:normal;padding:14px;margin:0 0 8px" data-act="pick:${p.id}"><span class="grow"><strong>${esc(p.name)}</strong><small class="ellipsis" title="${esc(p.repo)}">${esc(p.repo)} · ${p.related.length ? p.related.length + 1 + ' reports' : p.rater ? 'Rater ' + p.rater : 'Human'}</small></span>${icon('ChevronRight')}</button>`,
      )
      .join('') || empty('No proposals in this view.')) +
    pagination(items.length, 15)
  const p = records.find((p) => p.id === selected),
    entry = JSON.parse(p?.entry || 'null')
  $('#proposal').innerHTML = p
    ? `<section class="box stack"><svg viewBox="0 0 1280 800" width="100%"><image href="/screens/${p.image}.jpg" width="1280" height="800"/><polygon stroke="#7048ff" stroke-width="5" fill="#6746f833" points="${JSON.parse(p.region).join(' ')}"/></svg><a class="link row" href="#screen/${p.screen}">Open screen ${icon('ArrowUpRight')}</a><p><b>${p.rater ? 'Rater ' + p.rater : 'Human'}</b> · ${esc(p.reason)}</p>
 ${p.related.map((r) => '<p><b>Rater ' + r.rater + ' · ' + esc(r.name) + '</b> · ' + esc(r.reason) + '</p>').join('')}
 ${p.related.length ? '<label style="display:block"><input type="checkbox" id="resolve" style="width:auto"> Resolve all reports for this region together</label>' : ''}
 ${filter === 'open' ? `<label>Entry name<input id="pname" value="${esc(p.name)}"></label><label>Level<select id="level">${options(['pattern', 'component', 'archetype'])}</select></label><label>Definition<textarea id="def" rows="4">${esc(p.reason)}</textarea></label><div class="row between">${button('dismissed', 'X', 'Dismiss')}${button('accepted', 'Check', 'Add to codebook', 'primary')}</div>` : esc(entry?.name || 'Dismissed')}</section>`
    : ''
}
const entryName = (id) =>
  entries.find((e) => e.id === id)?.name || 'Unclassified'
async function openEditor(id) {
  const s = await api('screen?id=' + id)
  if (route !== 'screen' || id !== +location.hash.split('/')[1]) return
  const region = Number(location.hash.split('/')[2])
  const fromBook = location.hash.split('/')[3] === 'codebook'
  editor = {
    s,
    labels: structuredClone(s.labels),
    mode: 'MousePointer2',
    points: [],
    active: s.labels[region] ? region : -1,
    fromBook,
    undo: [],
    zoom: 1,
    visible: true,
    source: 'current',
  }
  main.className = 'compact'
  main.innerHTML = `<div class="row between" style="margin-bottom:15px"><div class="row grow">${button('back', 'ArrowLeft', '', '', fromBook ? 'Back to codebook' : 'Back to screens')}<div class="grow"><h2 class="ellipsis" title="${esc(nameOf(s))}">${esc(nameOf(s))}</h2><a class="muted row ellipsis" title="${esc(s.repo)} · ${esc(s.route)}" target="_blank" rel="noopener" href="https://github.com/${esc(s.repo)}/tree/${s.sha}">${esc(s.repo)} · ${esc(s.route)} · ${esc(s.license)} ↗</a></div></div>${button('exclude', '', s.excluded ? 'Restore repository' : 'Exclude repository', 'plain')}${button('save', 'Check', 'Save review', 'primary')}</div>
 ${s.excluded ? '<p class="amber">Excluded · ' + esc(s.excluded) + '</p>' : ''}<div class="editor"><section class="workspace"><div class="row bar"><div class="segments" id="modes"></div>${button('undo', 'Undo2', '', 'plain', 'Undo')}${button('visible', 'Eye', '', 'plain', 'Toggle regions')}<div class="row push">${button('out', 'Minus', '', 'plain', 'Zoom out')}<span id="zoom">Fit</span>${button('in', 'Plus', '', 'plain', 'Zoom in')}</div></div><div class="mat"><svg id="canvas" viewBox="0 0 1280 800" width="100%"><image href="/screens/${s.image}.jpg" width="1280" height="800"/><g id="shapes"></g><polyline id="draft" stroke="#6541e8" stroke-width="3" fill="#6848e933"/></svg></div><div class="hint" id="hint"></div></section>
 <section class="inspector"><div class="row between"><h3>Annotations</h3>${pill('κ ' + num(s.report?.k))}</div><div class="stack spaced"><select id="source" aria-label="Annotation source"><option value="current">Current labels</option><option value="consensus">Machine consensus</option>${s.ratings
   .filter((r) => r.labels)
   .map(
     (r) => '<option value="r' + r.rater + '">Rater ' + r.rater + '</option>',
   )
   .join(
     '',
   )}${s.history.map((h) => '<option value="h' + h.id + '">Edit ' + h.id + ' · ' + time(h.created) + '</option>').join('')}</select></div><div id="inspector"></div></section></div>`
  bindCanvas()
  draw()
}
const modes = {
  MousePointer2: 'Select',
  Square: 'Rectangle',
  Pentagon: 'Polygon',
  Lasso: 'Lasso',
}
function draw() {
  const { labels, active, mode, visible, s } = editor
  $('#modes').innerHTML = Object.keys(modes)
    .map((k) => button('mode:' + k, k, '', mode === k ? 'on' : '', modes[k]))
    .join('')
  $('#canvas').classList.toggle('drawing', mode !== 'MousePointer2')
  $('#hint').textContent = {
    MousePointer2:
      'Select a region to edit its label. Drag a vertex to adjust its boundary.',
    Square: 'Drag to draw a rectangle.',
    Pentagon:
      'Click to place vertices. Click the first vertex or press Enter to close. Esc cancels.',
    Lasso: 'Trace a region and release to close it.',
  }[mode]
  $('#shapes').innerHTML = visible
    ? labels
        .map((l, i) => ({ l, i }))
        .sort((a, b) => Number(a.i === active) - Number(b.i === active))
        .map(({ l, i }) => {
          const color = i === active ? '#5530ec' : l.gap ? '#db7514' : '#1679ee'
          return `<polygon data-region="${i}" points="${l.p.join(' ')}" stroke="${color}" fill="${color}${active === i ? '33' : '0b'}"/>${i === active ? l.p.map(([x, y], n) => `<circle data-vertex="${n}" cx="${x}" cy="${y}" r="6" fill="white" stroke="#5530ec" stroke-width="2"/>`).join('') : ''}`
        })
        .join('')
    : ''
  $('#draft').setAttribute('points', editor.points.join(' '))
  const l = labels[active],
    entry = entries.find((e) => e.id === l?.id)
  $('#inspector').innerHTML = l
    ? `<div class="stack"><div class="row between">${button('deselect', 'ArrowLeft', 'All regions', 'mini')}${button('delete', 'Trash2', 'Delete', 'mini danger')}</div>
 <label>Codebook entry<select id="entry"><option value="?">Unclassified</option>${[
   ...entries,
 ]
   .sort((a, b) => a.name.localeCompare(b.name))
   .map(
     (e) =>
       `<option value="${esc(e.id)}" ${l.id === e.id ? 'selected' : ''}>${esc(e.name)}</option>`,
   )
   .join('')}</select></label><p>${esc(entry?.def)}</p>
 ${l.id !== '?' ? `<div><input type="checkbox" id="hasGap" ${l.gap ? 'checked' : ''}> <label style="display:inline" for="hasGap">Partially explained</label></div>` : ''}
 ${l.gap ? `<label>Proposal name<input id="gapName" value="${esc(l.gap[0])}"></label><label>What is missing?<textarea id="gapReason">${esc(l.gap[1])}</textarea></label>` : ''}
 ${(entry?.dims || []).map((d, i) => `<details><summary>${esc(d.name)} · ${l.attrs[d.key]?.length || 0}</summary>${d.values.map((v, j) => `<div><label style="display:block;margin:8px 0"><input style="width:auto" type="checkbox" data-dim="${i}" data-v="${j}" ${l.attrs[d.key]?.includes(v) ? 'checked' : ''}> ${esc(v)}</label></div>`).join('')}</details>`).join('')}</div>`
    : `<h3>${labels.length} region${labels.length === 1 ? '' : 's'}</h3>${labels.length ? '' : '<p>Draw a region or select a rater above.</p>'}${labels.map((l, i) => button('select:' + i, 'Scan', esc(l.gap?.[0] || entryName(l.id)), 'region')).join('')}<hr><p>${count(s.proposals.length, 'proposal')} · ${count(s.history.length, 'human revision')}</p>${s.report ? '<details class="spaced"><summary>Rater votes</summary>' + s.report.units.map((u) => '<p>' + esc(u.votes.join(' / ')) + '</p>').join('') + '</details>' : ''}`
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
    e.labels.push({ id: '?', p: e.points, attrs: {}, gap: ['', ''] })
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
  let start, vertex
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
      } else e.active = +(ev.target.dataset.region ?? -1)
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
    vertex = null
    if (start) {
      start = null
      finish()
    }
  }
  c.onpointercancel = (ev) => {
    if (!ev.isPrimary) return
    vertex = null
    start = null
    e.points = []
    draw()
  }
}
function modal(name, body, submit, fn) {
  dialog.innerHTML = `<form class="stack"><div class="row between"><h2 id="dialog-title">${name}</h2>${button('close', 'X', '', 'plain', 'Close')}</div>${body}<p class="danger" id="error" role="alert"></p><button class="primary">${submit}</button></form>`
  dialog.showModal()
  $('form').onsubmit = async (ev) => {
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
async function action(a, arg) {
  const e = editor
  switch (a) {
    case 'batch':
      return modal(
        'New batch',
        `<p>Search public GitHub repositories with recognized open-source licenses including projects that need setup. Opus can use public source excerpts and synthetic data to run them locally. Each request selects up to one new repository. Captures and DOM hints go to Claude Code for labeling.</p><label>Repository requests<input id="amount" type="number" inputmode="numeric" value="16" required min="1" max="2000"></label><label>Maximum screens per repository<select id="limit">${options([1, 2, 3, 4, 5], 1)}</select></label><label>GitHub topics<textarea id="topics" autocapitalize="none" autocorrect="off" rows="5">${state.topics.join(', ')}</textarea></label><p>${state.coverageAware ? 'Topics are shuffled to favor rare patterns and less searched topics. Searches use tags and keywords. Visual duplicates are skipped before rating.' : 'Topics rotate in order.'}</p>`,
        'Queue batch',
        async () => {
          await api('batch', {
            n: +$('#amount').value,
            limit: +$('#limit').value,
            topics: $('#topics')
              .value.toLowerCase()
              .split(/[,\s]+/)
              .filter(Boolean),
          })
          page = 0
          location.hash = 'pipeline'
          await refresh(true)
        },
      )
    case 'close':
      return dialog.close()
    case 'pause':
      await api('pause', { pause: !state.paused })
      await refresh()
      return
    case 'grid':
    case 'list':
      layout = a
      library()
      $(`[data-act="${layout}"]`).focus({ preventScroll: true })
      return
    case 'next':
    case 'prev':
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
      toast(a === 'accepted' ? 'Codebook updated' : 'Proposal dismissed')
      return refresh(true)
    case 'back':
      if (e.fromBook && history.state?.fromBook) return history.back()
      location.hash = e.fromBook ? 'codebook' : 'screens'
      return
    case 'exclude':
      if (editing) return toast('Save your edits before changing inclusion.')
      return modal(
        e.s.excluded ? 'Restore repository' : 'Exclude repository',
        e.s.excluded
          ? '<p>Include all screens from this repository in the dataset again?</p>'
          : '<p>All screens in this repository will stay in the audit history and leave the dataset, agreement report, examples and export.</p><label>Reason<textarea id="reason" maxlength="500" required></textarea></label>',
        e.s.excluded ? 'Restore' : 'Exclude',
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
      )
    case 'save':
      return modal(
        'Save human review',
        `<p>This revision becomes the current label set. Future screens can use it as a calibration example. Original ratings and agreement stay intact.</p><label>Reason for correction<textarea id="note" maxlength="500" placeholder="What should future raters learn?"></textarea></label>`,
        'Save revision',
        async () => {
          await api('edit', {
            id: e.s.id,
            revision: e.s.history[0]?.id || 0,
            note: $('#note').value,
            labels: e.labels,
          })
          editing = false
          await openEditor(e.s.id)
          toast('Revision saved')
        },
      )
    case 'mode':
      e.mode = arg
      e.points = []
      e.active = -1
      break
    case 'visible':
      e.visible = !e.visible
      break
    case 'select':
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
document.onchange = (ev) => {
  const t = ev.target,
    v = t.value
  if (t.id === 'filter') {
    filter = v
    page = 0
    results()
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
    if (editing && !confirm('Replace unsaved labels with this source?')) {
      t.value = e.source
      return
    }
    e.source = v
    e.active = -1
    e.undo = []
    editing = false
    e.labels = structuredClone(
      v === 'current'
        ? e.s.labels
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
    if (v === '?') l.gap ||= ['', '']
    else delete l.gap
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
async function refresh(force = false) {
  const next = await api('state'),
    changed = JSON.stringify(state) !== JSON.stringify(next),
    screensChanged =
      JSON.stringify(state?.screens) !== JSON.stringify(next.screens)
  const bookChanged = !entries || state?.version !== next.version
  if (bookChanged) entries = await api('book')
  state = next
  header()
  if (
    force ||
    (changed &&
      route === 'pipeline' &&
      !document.activeElement.matches('select') &&
      !$('details[open]'))
  ) {
    if (force || route === 'pipeline')
      await (
        {
          screens: library,
          codebook,
          agreement,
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
    $('h1 .count').textContent = state.screens
      .filter((s) => !s.excluded)
      .length.toLocaleString()
  } else if ((bookChanged || screensChanged) && route === 'codebook' && $('.book')) {
    await codebook(true)
  } else if (changed && route === 'agreement' && !$('details[open]'))
    await agreement()
}
let previous = location.hash
async function navigate() {
  if (editing && !confirm('Discard unsaved edits?')) {
    history.replaceState(null, '', previous || '#screens')
    return
  }
  previous = location.hash
  editing = false
  route = location.hash.slice(1).split('/')[0] || 'screens'
  main.className = ''
  page = 0
  query = ''
  filter = ''
  selected = null
  scrollTo(0, 0)
  await refresh(true)
}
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
