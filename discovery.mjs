import fs from 'node:fs'
import { all, book } from './db.mjs'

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
    'form-builder survey multi-step-form invoice-generator resume-builder login-form',
    'form wizard text-field',
  ],
  [
    'photo-gallery image-search job-board movie-app icon-pack',
    'faceted-search search-results card',
  ],
  ['chat-application online-chat', 'chat-thread reactions'],
  ['chatbot', 'ai-chat prompt-input'],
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
  ['file-manager bookmark-manager', 'file-manager tree-view bulk-actions'],
  [
    'image-editor drawing-app svg-editor pixel-art whiteboard meme-generator',
    'canvas-editor property-inspector color-picker',
  ],
  ['music-player video-player podcast-player', 'media-player playlist-queue'],
  ['spreadsheet data-table', 'spreadsheet data-table inline-edit'],
  ['markdown-editor notes-app', 'document-editor split-pane'],
  [
    'code-editor json-editor diff-viewer regex-tester',
    'code-editor split-pane',
  ],
  ['calendar timetable', 'calendar date-picker'],
  [
    'kanban project-management task-manager gantt-chart',
    'task-list kanban-board gantt-timeline drag-reorder',
  ],
  ['pricing-table', 'plan-picker comparison-table'],
  ['mind-map graph-visualization', 'node-editor zoomable-canvas'],
  ['video-chat', 'video-call'],
  ['email-client', 'inbox'],
  [
    'quiz-app flashcards language-learning',
    'choice-control progress-indicator',
  ],
  ['color-picker css-gradient', 'color-picker slider'],
]
const hints = new Map(
  groups.flatMap(([terms, ids]) =>
    terms.split(' ').map((term) => [term, ids.split(' ')]),
  ),
)

export function coverage() {
  const counts = new Map(book().map((e) => [e.id, 0]))
  const observed = new Map()
  for (const { topic, labels } of all(`
    select r.topic, coalesce(
      (select labels from edits where screen=s.id order by id desc limit 1),
      json_extract(s.report,'$.consensus'), '[]') labels
    from screens s join repos r on s.repo=r.name
    where s.repo not in (select repo from excluded)`)) {
    if (!observed.has(topic)) observed.set(topic, new Set())
    for (const id of new Set(JSON.parse(labels).map((l) => l.id))) {
      if (!counts.has(id)) continue
      counts.set(id, counts.get(id) + 1)
      observed.get(topic).add(id)
    }
  }
  return { counts, observed }
}

export function plan(n, terms, random = Math.random) {
  if (!terms.length) throw Error('At least one search term is required')
  const { counts, observed } = coverage()
  const attempts = new Map(
    all(`select target,count(*) n from jobs
    where kind='discover' group by target`).map((r) => [r.target, r.n]),
  )
  const unique = [...new Set(terms)]
  const weights = unique.map((term) => {
    const ids = new Set([
      term,
      ...(hints.get(term) || []),
      ...(observed.get(term) || []),
    ])
    const scores = [...ids]
      .filter((id) => counts.has(id))
      .map((id) => 1 / Math.sqrt(1 + counts.get(id)))
    // Keep exploration possible even when there is no prior for this term.
    const rarity = scores.length
      ? scores.reduce((a, b) => a + b) / scores.length
      : 0.5
    return {
      term,
      weight: (1 + 4 * rarity) / Math.sqrt(1 + (attempts.get(term) || 0)),
    }
  })
  const order = []
  while (order.length < n) {
    // Exponential race gives a weighted shuffle without replacement.
    const cycle = weights.map(({ term, weight }) => ({
      term,
      key: -Math.log(1 - random()) / weight,
    }))
    cycle.sort((a, b) => a.key - b.key)
    for (const { term } of cycle) {
      order.push(term)
      if (order.length === n) break
    }
  }
  return order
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
  const languages = shuffle(['HTML', 'JavaScript', 'TypeScript', 'Vue', 'Svelte', ''])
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
