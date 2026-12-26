import fs from 'node:fs'
import { all, book, retainedLabels } from './db.mjs'

export const topics = fs
  .readFileSync(new URL('./github-topics.txt', import.meta.url), 'utf8')
  .trim()
  .split(/[,\s]+/)

// Priors for topics with little or no history. Real labels supplement these.
const groups = [
  [
    'ecommerce shopping-cart product-page food-delivery storefront wishlist point-of-sale',
    'checkout filter-controls card',
  ],
  [
    'dashboard admin-dashboard analytics-dashboard crm inventory-management',
    'dashboard stat-tile data-table',
  ],
  [
    'interactive-map leaflet trip-planner geolocation openstreetmap route-planner real-estate',
    'map-explorer zoomable-canvas',
  ],
  [
    'form-builder invoice-generator resume-builder login-form',
    'form text-field',
  ],
  ['survey multi-step-form', 'wizard stepper form text-field'],
  [
    'photo-gallery image-search job-board movie-app icon-pack',
    'faceted-search search-results card',
  ],
  ['chat-application online-chat', 'chat-thread reactions communicate'],
  ['chatbot', 'ai-chat prompt-input suggestion-chips'],
  ['forum comments social-network', 'comment-thread feed reactions'],
  ['booking-system', 'booking-flow availability-picker date-picker'],
  [
    'documentation wiki knowledge-base blog ebook-reader markdown-blog news-website',
    'reader breadcrumbs tree-view',
  ],
  [
    'data-visualization stock-market chartjs cryptocurrency expense-tracker budget-tracker',
    'chart coordinated-views',
  ],
  ['bookmark-manager', 'tree-view bulk-actions card'],
  ['file-manager', 'file-manager tree-view bulk-actions'],
  [
    'image-editor drawing-app svg-editor meme-generator',
    'canvas-editor property-inspector color-picker',
  ],
  [
    'pixel-art whiteboard',
    'canvas-editor collaborate co-editing-presence annotation color-picker',
  ],
  ['music-player video-player podcast-player', 'media-player playlist-queue'],
  ['spreadsheet data-table', 'spreadsheet data-table inline-edit'],
  ['markdown-editor notes-app', 'document-editor split-pane'],
  ['json-editor diff-viewer regex-tester', 'code-editor split-pane'],
  ['code-editor', 'code-editor split-pane command-palette'],
  ['calendar timetable', 'calendar date-picker'],
  ['kanban', 'kanban-board drag-reorder task-list'],
  ['project-management task-manager', 'task-list kanban-board drag-reorder'],
  ['gantt-chart', 'gantt-timeline schedule'],
  ['pricing-table', 'plan-picker comparison-table'],
  ['mind-map graph-visualization', 'node-editor zoomable-canvas focus-context'],
  ['video-chat', 'communicate video-call'],
  ['jupyter-notebook', 'analyze notebook'],
  ['collaborative-editor', 'collaborate co-editing-presence document-editor'],
  ['realtime-chat', 'communicate chat-thread reactions'],
  ['instagram-stories', 'consume-media stories'],
  ['code-completion', 'inline-suggestion autocomplete'],
  ['bottom-sheet', 'bottom-sheet'],
  ['ticket-booking', 'transact seat-map booking-flow'],
  ['pivot-table', 'analyze pivot-table'],
  ['product-configurator', 'configure product-configurator'],
  ['video-editor', 'create timeline-editor'],
  ['ai-agent', 'delegate-ai agent-run suggestion-chips ai-provenance'],
  ['image-generator', 'delegate-ai generative-variations prompt-input'],
  ['gantt', 'schedule gantt-timeline'],
  ['3d-viewer', 'explore-space object-viewer-3d'],
  ['onboarding', 'guide onboarding-tour'],
  ['notification-center', 'monitor notification-center'],
  ['email-client', 'inbox'],
  [
    'quiz-app flashcards language-learning',
    'choice-control progress-indicator',
  ],
  ['color-picker css-gradient', 'color-picker slider'],
  [
    'crossfilter linked-charts brushing-and-linking',
    'analyze coordinated-views chart filter-controls',
  ],
  [
    'fisheye-lens focus-context image-magnifier',
    'focus-context zoomable-canvas',
  ],
  ['notebook-editor computational-notebook', 'notebook analyze code-editor'],
  [
    'product-comparison comparison-table',
    'comparison-table browse-collections data-table',
  ],
  [
    'file-explorer web-file-manager',
    'file-manager tree-view breadcrumbs menu bulk-actions',
  ],
  ['kanban-board trello-clone', 'kanban-board drag-reorder task-list card'],
  ['todo-list todo-app', 'task-list inline-edit choice-control'],
  [
    'collaborative-whiteboard multiplayer-cursors',
    'collaborate co-editing-presence canvas-editor',
  ],
  ['pdf-annotation image-annotation', 'collaborate annotation'],
  ['nested-comments comment-system', 'comment-thread reactions'],
  ['emoji-reactions reaction-picker', 'reactions popover'],
  ['video-conferencing meeting-app', 'communicate video-call'],
  ['music-playlist audio-player', 'playlist-queue media-player slider'],
  ['story-viewer web-stories', 'stories consume-media progress-indicator'],
  [
    'node-editor workflow-builder react-flow',
    'create node-editor property-inspector zoomable-canvas',
  ],
  [
    'ai-image-generator text-to-image',
    'generative-variations prompt-input delegate-ai',
  ],
  ['ai-code-completion inline-completion', 'inline-suggestion code-editor'],
  [
    'ai-search chat-with-pdf',
    'ai-provenance ai-chat prompt-input search-results',
  ],
  [
    'chatgpt-clone ai-chatbot',
    'ai-chat prompt-input suggestion-chips delegate-ai',
  ],
  ['form-wizard step-form', 'wizard stepper form enter-data guide'],
  ['mapbox leaflet-map', 'explore-space map-explorer zoomable-canvas'],
  ['model-viewer gltf-viewer', 'object-viewer-3d explore-space'],
  ['seat-selection movie-ticket-booking', 'seat-map booking-flow transact'],
  ['toast-notification snackbar', 'toast'],
  ['command-palette command-menu', 'command-palette navigate'],
  ['bottom-drawer swipeable-drawer', 'bottom-sheet drawer'],
  ['popover popover-menu', 'popover menu'],
  ['stepper progress-steps', 'stepper progress-indicator'],
  [
    'appointment-scheduler meeting-scheduler',
    'schedule availability-picker date-picker calendar booking-flow',
  ],
  [
    'gantt-chart-component project-planner',
    'gantt-timeline schedule task-list',
  ],
  [
    'faceted-search instantsearch',
    'search faceted-search filter-controls search-results',
  ],
  ['search-engine search-ui', 'search search-results pagination sort-control'],
  ['approval-workflow leave-management-system', 'approval-flow status-tracker'],
  [
    'reservation-system appointment-booking',
    'transact booking-flow availability-picker',
  ],
  ['confirmation-dialog confirm-modal', 'confirmation modal-dialog'],
  ['audit-log activity-feed', 'activity-log feed monitor'],
  [
    'user-management permissions-manager',
    'sharing-permissions data-table settings',
  ],
  ['revision-history version-control', 'version-history'],
  [
    'notification-inbox mail-client',
    'inbox overview-detail notification-center',
  ],
  ['guided-tour product-tour', 'onboarding-tour guide contextual-help'],
  [
    'product-customizer 3d-configurator',
    'product-configurator configure property-inspector',
  ],
  ['video-editing timeline-editor', 'timeline-editor create'],
  ['pricing-plans subscription-plans', 'plan-picker comparison-table'],
  [
    'spreadsheet-editor data-grid',
    'spreadsheet inline-edit data-table sort-control',
  ],
  ['pivot-grid', 'pivot-table analyze'],
  ['task-automation ai-assistant', 'agent-run delegate-ai'],
  ['master-detail', 'overview-detail split-pane'],
  [
    'product-recommendation movie-recommendation',
    'recommendations browse-collections',
  ],
  ['order-tracking', 'status-tracker monitor'],
  ['autocomplete typeahead', 'autocomplete text-field'],
  ['tag-input tags-input', 'tag-input'],
  ['tooltip tooltips', 'tooltip contextual-help'],
  ['accordion faq', 'accordion'],
  ['image-slider carousel', 'carousel'],
  ['dashboard-template', 'app-shell stat-tile badge view-switcher tabs'],
  ['file-uploader file-upload', 'file-upload empty-state'],
  ['star-rating', 'rating'],
  ['undo-redo', 'undo'],
  ['settings-page', 'settings configure tabs'],
  ['navigation-menu', 'navigate menu drawer'],
  ['pagination', 'pagination'],
  ['alert-banner', 'banner'],
]
const hints = new Map(
  groups.flatMap(([terms, ids]) =>
    terms.split(' ').map((term) => [term, ids.split(' ')]),
  ),
)

export function coverage() {
  const counts = new Map(book().map((e) => [e.id, 0]))
  const observed = new Map()
  const samples = new Map()
  for (const { topic, labels } of retainedLabels()) {
    const ids = new Set(JSON.parse(labels).map((l) => l.id))
    if (!ids.size) continue
    samples.set(topic, (samples.get(topic) || 0) + 1)
    if (!observed.has(topic)) observed.set(topic, new Map())
    const hits = observed.get(topic)
    for (const id of ids) {
      if (!counts.has(id)) continue
      counts.set(id, counts.get(id) + 1)
      hits.set(id, (hits.get(id) || 0) + 1)
    }
  }
  return { counts, observed, samples }
}

// Accepted additions have no curated associations yet. Use the entry's name
// for discovery until retained screens provide evidence for other topics.
function entryTerm(entry) {
  if (!entry.id.startsWith('addition-')) return entry.id
  return (
    entry.name
      .toLowerCase()
      .normalize('NFKD')
      .replace(/[^a-z0-9]+/g, '-')
      .slice(0, 50)
      .replace(/^-|-$/g, '') || entry.id
  )
}

export function defaultTopics() {
  const extra = book()
    .filter((e) => e.id.startsWith('addition-'))
    .map(entryTerm)
  return [...new Set([...topics, ...extra])]
}

function candidates(terms, { counts, observed, samples }) {
  const priors = new Map(terms.map((t) => [t, new Set(hints.get(t))]))
  for (const entry of book()) {
    priors.get(entry.id)?.add(entry.id)
    if (entry.id.startsWith('addition-'))
      priors.get(entryTerm(entry))?.add(entry.id)
  }
  const pairs = []
  for (const [term, prior] of priors) {
    const hits = observed.get(term) || new Map()
    for (const focus of new Set([...prior, ...hits.keys()])) {
      if (!counts.has(focus)) continue
      const rate =
        ((hits.get(focus) || 0) + (prior.has(focus) ? 2 : 0)) /
        ((samples.get(term) || 0) + 4)
      pairs.push({ term, focus, rate })
    }
  }
  return pairs
}

const increment = (map, key) => map.set(key, (map.get(key) || 0) + 1)

// Count a request only once as it moves from discovery to capture to rating.
// A reservation affects scheduling, never observed label counts. Release it
// when the work fails, is excluded, or has finished rating.
function reservations(includeQueue = true) {
  const pending = new Map()
  const work = all(
    `
    select json_extract(payload,'$.focus') focus from jobs
      where kind in ('discover','capture','setup')
        and (stage='running' or (? and stage='queued'))
        and (kind='discover' or target not in (select repo from excluded))
    union all
    select c.focus from capture_context c join screens s on c.screen=s.id
      join jobs j on s.id=cast(j.target as integer)
      where j.kind in ('quality','rate') and j.stage in ('queued','running')
        and s.repo not in (select repo from excluded)
      group by s.repo,c.focus
  `,
    Number(includeQueue),
  )
  for (const { focus } of work) if (focus) increment(pending, focus)
  return pending
}

export function planRequests(n, terms = defaultTopics(), random = Math.random) {
  if (!terms.length) throw Error('At least one search term is required')
  const data = coverage()
  const byEntry = Map.groupBy(candidates(terms, data), (pair) => pair.focus)
  const pending = reservations()
  const attempts = new Map()
  const targeted = new Map()
  for (const {
    target,
    focus,
  } of all(`select target,json_extract(payload,'$.focus') focus
    from jobs where kind='discover'`)) {
    increment(attempts, target)
    if (focus) increment(targeted, focus)
  }
  const unique = [...new Set(terms)]
  const order = []
  while (order.length < n) {
    // Compare entries before topics so an entry with lots of search terms
    // cannot crowd out one with a single useful query.
    const previous = order.at(-1)?.term
    const ranked = []
    for (const [focus, options] of byEntry) {
      const actual = data.counts.get(focus)
      ranked.push({
        focus,
        options,
        actual,
        projected: actual + (pending.get(focus) || 0),
        prior: targeted.get(focus) || 0,
        tie: random(),
      })
    }
    ranked.sort(
      (a, b) =>
        a.projected - b.projected ||
        a.actual - b.actual ||
        a.prior - b.prior ||
        a.tie - b.tie,
    )
    let best
    for (const entry of ranked) {
      // Start with two distinct topics if possible. Beyond that, allow
      // reuse when a single topic is the only lead for a remaining gap.
      const alternatives = entry.options.filter((p) => p.term !== previous)
      if (!alternatives.length && order.length === 1 && unique.length > 1)
        continue
      let key = Infinity
      for (const pair of alternatives.length ? alternatives : entry.options) {
        const draw =
          (-Math.log(1 - random()) *
            Math.sqrt(1 + (attempts.get(pair.term) || 0))) /
          pair.rate
        if (draw < key) {
          key = draw
          best = pair
        }
      }
      if (best) break
    }
    if (best) {
      increment(pending, best.focus)
      increment(targeted, best.focus)
      order.push({ term: best.term, focus: best.focus })
    } else {
      // A custom topic can have neither a prior nor labeled screens yet.
      const term = shuffle(unique, random)
        .filter((t) => unique.length === 1 || t !== previous)
        .sort((a, b) => (attempts.get(a) || 0) - (attempts.get(b) || 0))[0]
      order.push({ term })
    }
    increment(attempts, order.at(-1).term)
  }
  return order
}

export function plan(n, terms, random) {
  return planRequests(n, terms, random).map((request) => request.term)
}

// Old batches have already selected their repositories. Match those topics
// to current gaps at dispatch, while keeping explicit targets stable on retry.
export function nextCapture(jobs) {
  if (!jobs.length) return
  const focuses = jobs.map((j) => JSON.parse(j.payload)?.focus)
  const first = focuses[0]
  // A shared target gives every job the same projected count and rate.
  // Retired targets fall through to the original row without a focus field.
  if (first && focuses.every((focus) => focus === first))
    return book().some((entry) => entry.id === first)
      ? { ...jobs[0], focus: first }
      : jobs[0]

  const data = coverage()
  const pending = reservations(false)
  const pairs = Map.groupBy(
    candidates(
      jobs.map((j) => j.topic),
      data,
    ),
    (p) => p.term,
  )
  let next = jobs[0],
    level = Infinity,
    score = 0
  for (const [i, j] of jobs.entries()) {
    const focus = focuses[i]
    const options = focus ? [{ focus, rate: 1 }] : pairs.get(j.topic) || []
    for (const p of options) {
      const projected = data.counts.get(p.focus) + (pending.get(p.focus) || 0)
      if (projected < level || (projected === level && p.rate > score)) {
        next = { ...j, focus: p.focus }
        level = projected
        score = p.rate
      }
    }
  }
  return next
}

export function shuffle(items, random = Math.random) {
  const result = [...items]
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1))
    ;[result[i], result[j]] = [result[j], result[i]]
  }
  return result
}

export function searches(term, keyword) {
  const queries = [
    'topic:' + term,
    '"' + term.replaceAll('-', ' ') + '" in:name,description',
  ]
  if (keyword) queries.reverse()
  const languages = shuffle([
    'HTML',
    'JavaScript',
    'TypeScript',
    'Vue',
    'Svelte',
    '',
  ])
  const searches = []
  for (const page of [1, 2, 3]) {
    for (const language of languages) {
      for (const query of queries) {
        const q =
          query +
          (language ? ' language:' + language : '') +
          ' size:8..25000 archived:false stars:>=2 is:public'
        searches.push({
          q,
          path:
            'search/repositories?q=' +
            encodeURIComponent(q) +
            '&per_page=50&page=' +
            page,
        })
      }
    }
  }
  return searches
}
