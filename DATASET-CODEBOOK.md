# Atlas Lab design vocabulary

17 December 2026 · [Dataset description](./DATASET-DESCRIPTION.md)

The current codebook contains 146 entries. Its SHA-256 identifier is `36059c6fa0c54bc7333c9829170274ad38b69800cbcf9c1d53bf401199cdd361`. Names, definitions, units, dimension names and choices below come from this version. Entries with an `addition-` identifier came from accepted proposals.

Counts cover the 1,536 screen records eligible for export. Consensus counts reflect each screen’s original version. Current counts include reviews and accepted proposal labels. These are two views of the same screens. Each screen counts once per entry, while each region counts separately. The unclassified label `?` falls outside the vocabulary and accounts for 1,552 consensus regions and 1,192 current regions.

The tables under each definition give the dimension name, key and permitted selections. **One** allows one value when present. **Many** allows several. Counts in parentheses give the number of current regions carrying each value. The **Coded** column counts regions with any selection for that dimension. A zero means the value is absent from current labels in this snapshot.

## Archetypes

| Entry | Consensus screens | Consensus regions | Current screens | Current regions |
| --- | ---: | ---: | ---: | ---: |
| [Analyze and visualize](#analyze) | 19 | 19 | 19 | 19 |
| [Browse collections](#browse-collections) | 76 | 76 | 75 | 75 |
| [Collaborate](#collaborate) | 0 | 0 | 0 | 0 |
| [Communicate](#communicate) | 6 | 6 | 6 | 6 |
| [Configure and personalize](#configure) | 21 | 21 | 21 | 21 |
| [Consume media](#consume-media) | 21 | 21 | 21 | 21 |
| [Create and compose](#create) | 48 | 48 | 48 | 48 |
| [Delegate to AI](#delegate-ai) | 5 | 5 | 5 | 5 |
| [Enter and edit data](#enter-data) | 47 | 47 | 47 | 47 |
| [Explore space](#explore-space) | 7 | 7 | 7 | 7 |
| [Guide and onboard](#guide) | 18 | 18 | 18 | 18 |
| [Monitor and get notified](#monitor) | 32 | 32 | 32 | 32 |
| [Navigate and wayfind](#navigate) | 38 | 38 | 38 | 38 |
| [Plan in time](#schedule) | 14 | 14 | 13 | 13 |
| [Search and discover](#search) | 52 | 53 | 55 | 57 |
| [Transact and commit](#transact) | 8 | 8 | 8 | 8 |

## Patterns

| Entry | Consensus screens | Consensus regions | Current screens | Current regions |
| --- | ---: | ---: | ---: | ---: |
| [Chart](#chart) | 137 | 230 | 135 | 227 |
| [Coordinated views](#coordinated-views) | 36 | 45 | 35 | 44 |
| [Focus + context](#focus-context) | 5 | 5 | 4 | 4 |
| [Notebook](#notebook) | 1 | 1 | 1 | 1 |
| [Pivot table](#pivot-table) | 3 | 6 | 3 | 6 |
| [Comparison table](#comparison-table) | 13 | 14 | 12 | 13 |
| [Data table](#data-table) | 145 | 168 | 145 | 168 |
| [Feed](#feed) | 32 | 38 | 32 | 38 |
| [File manager](#file-manager) | 3 | 3 | 3 | 3 |
| [Kanban board](#kanban-board) | 3 | 3 | 3 | 3 |
| [Overview–detail](#overview-detail) | 161 | 223 | 161 | 223 |
| [Annotation](#annotation) | 18 | 25 | 18 | 25 |
| [Co-editing presence](#co-editing-presence) | 9 | 16 | 9 | 16 |
| [Sharing and permissions](#sharing-permissions) | 11 | 14 | 12 | 16 |
| [Version history](#version-history) | 11 | 15 | 11 | 15 |
| [Chat thread](#chat-thread) | 17 | 21 | 17 | 21 |
| [Comment thread](#comment-thread) | 12 | 14 | 12 | 14 |
| [Inbox](#inbox) | 12 | 21 | 12 | 21 |
| [Video call](#video-call) | 7 | 12 | 7 | 12 |
| [Product configurator](#product-configurator) | 6 | 6 | 6 | 6 |
| [Settings](#settings) | 60 | 77 | 58 | 75 |
| [Media player](#media-player) | 47 | 60 | 47 | 60 |
| [Playlist and queue](#playlist-queue) | 13 | 15 | 13 | 15 |
| [Reader](#reader) | 36 | 42 | 36 | 42 |
| [Stories](#stories) | 0 | 0 | 0 | 0 |
| [Canvas editor](#canvas-editor) | 28 | 38 | 28 | 38 |
| [Code editor](#code-editor) | 24 | 32 | 24 | 32 |
| [Document editor](#document-editor) | 15 | 20 | 15 | 20 |
| [Node editor](#node-editor) | 3 | 5 | 3 | 5 |
| [Timeline editor](#timeline-editor) | 4 | 5 | 4 | 5 |
| [Agent run](#agent-run) | 7 | 8 | 7 | 8 |
| [AI chat](#ai-chat) | 21 | 30 | 21 | 30 |
| [Generative variations](#generative-variations) | 3 | 4 | 3 | 4 |
| [Inline suggestion](#inline-suggestion) | 0 | 0 | 0 | 0 |
| [Form](#form) | 125 | 136 | 125 | 136 |
| [Spreadsheet](#spreadsheet) | 4 | 5 | 4 | 5 |
| [Wizard](#wizard) | 14 | 19 | 14 | 19 |
| [Map explorer](#map-explorer) | 27 | 48 | 27 | 48 |
| [3D object viewer](#object-viewer-3d) | 7 | 10 | 7 | 10 |
| [Seat map](#seat-map) | 1 | 2 | 1 | 2 |
| [Zoomable canvas](#zoomable-canvas) | 16 | 22 | 16 | 22 |
| [Contextual help](#contextual-help) | 88 | 116 | 88 | 117 |
| [Onboarding tour](#onboarding-tour) | 11 | 15 | 11 | 15 |
| [Activity log](#activity-log) | 40 | 43 | 40 | 43 |
| [Dashboard](#dashboard) | 88 | 101 | 88 | 101 |
| [Notification center](#notification-center) | 12 | 15 | 12 | 15 |
| [Status tracker](#status-tracker) | 4 | 4 | 4 | 4 |
| [App shell](#app-shell) | 586 | 709 | 587 | 711 |
| [Command palette](#command-palette) | 27 | 28 | 25 | 26 |
| [Availability picker](#availability-picker) | 8 | 10 | 8 | 10 |
| [Calendar](#calendar) | 14 | 18 | 14 | 18 |
| [Gantt timeline](#gantt-timeline) | 4 | 6 | 4 | 6 |
| [Task list](#task-list) | 35 | 38 | 36 | 39 |
| [Faceted search](#faceted-search) | 31 | 35 | 29 | 33 |
| [Recommendations](#recommendations) | 23 | 25 | 23 | 25 |
| [Search results](#search-results) | 40 | 49 | 39 | 48 |
| [Approval flow](#approval-flow) | 13 | 17 | 13 | 17 |
| [Booking flow](#booking-flow) | 9 | 11 | 9 | 11 |
| [Checkout](#checkout) | 11 | 14 | 11 | 14 |
| [Plan picker](#plan-picker) | 5 | 5 | 5 | 5 |
| [Legal footer](#addition-1754) | 2 | 2 | 15 | 19 |
| [Input–output transformer](#addition-1760) | 4 | 4 | 7 | 8 |

## Components

| Entry | Consensus screens | Consensus regions | Current screens | Current regions |
| --- | ---: | ---: | ---: | ---: |
| [Accordion](#accordion) | 104 | 162 | 104 | 163 |
| [Bulk actions](#bulk-actions) | 13 | 15 | 13 | 15 |
| [Card](#card) | 359 | 1022 | 359 | 1019 |
| [Carousel](#carousel) | 23 | 31 | 23 | 31 |
| [Drag to reorder](#drag-reorder) | 13 | 18 | 13 | 15 |
| [Filter controls](#filter-controls) | 156 | 211 | 156 | 210 |
| [Property inspector](#property-inspector) | 24 | 28 | 26 | 30 |
| [Sort control](#sort-control) | 78 | 82 | 78 | 84 |
| [Split pane](#split-pane) | 62 | 65 | 62 | 65 |
| [View switcher](#view-switcher) | 45 | 46 | 43 | 44 |
| [Reactions](#reactions) | 7 | 8 | 7 | 8 |
| [AI provenance](#ai-provenance) | 16 | 23 | 16 | 23 |
| [Prompt input](#prompt-input) | 22 | 24 | 22 | 24 |
| [Suggestion chips](#suggestion-chips) | 4 | 4 | 4 | 4 |
| [Autocomplete](#autocomplete) | 25 | 30 | 22 | 27 |
| [Choice control](#choice-control) | 320 | 629 | 321 | 633 |
| [Colour picker](#color-picker) | 23 | 35 | 22 | 33 |
| [Date picker](#date-picker) | 30 | 38 | 30 | 38 |
| [File upload](#file-upload) | 36 | 44 | 35 | 43 |
| [Inline edit](#inline-edit) | 19 | 24 | 19 | 24 |
| [Rating](#rating) | 12 | 35 | 12 | 35 |
| [Slider](#slider) | 68 | 94 | 68 | 94 |
| [Tag input](#tag-input) | 6 | 8 | 6 | 8 |
| [Text field](#text-field) | 373 | 603 | 373 | 603 |
| [Empty state](#empty-state) | 62 | 74 | 61 | 73 |
| [Tooltip](#tooltip) | 67 | 90 | 63 | 78 |
| [Badge](#badge) | 340 | 846 | 338 | 841 |
| [Banner](#banner) | 94 | 118 | 94 | 118 |
| [Progress indicator](#progress-indicator) | 68 | 100 | 68 | 100 |
| [Stat tile](#stat-tile) | 113 | 261 | 112 | 249 |
| [Toast](#toast) | 8 | 8 | 7 | 7 |
| [Bottom sheet](#bottom-sheet) | 0 | 0 | 0 | 0 |
| [Breadcrumbs](#breadcrumbs) | 55 | 59 | 55 | 59 |
| [Drawer](#drawer) | 51 | 55 | 50 | 54 |
| [Menu](#menu) | 214 | 413 | 213 | 405 |
| [Modal dialog](#modal-dialog) | 55 | 58 | 53 | 56 |
| [Pagination](#pagination) | 47 | 48 | 45 | 46 |
| [Popover](#popover) | 31 | 51 | 29 | 43 |
| [Stepper](#stepper) | 19 | 19 | 19 | 19 |
| [Tabs](#tabs) | 215 | 281 | 213 | 279 |
| [Tree view](#tree-view) | 66 | 71 | 66 | 71 |
| [Confirmation](#confirmation) | 8 | 8 | 8 | 8 |
| [Undo](#undo) | 40 | 45 | 40 | 45 |
| [Home logo link](#addition-155) | 0 | 0 | 49 | 49 |
| [Theme toggle](#addition-157) | 0 | 0 | 50 | 51 |
| [Copy to clipboard](#addition-182) | 0 | 0 | 9 | 23 |
| [Submit button](#addition-469) | 0 | 0 | 45 | 49 |
| [Button](#addition-491) | 0 | 0 | 26 | 67 |
| [Navigation link](#addition-1234) | 0 | 0 | 21 | 73 |
| [Upsell button](#addition-1356) | 0 | 0 | 4 | 4 |
| [Navigation group](#addition-1369) | 0 | 0 | 4 | 10 |
| [Map point of interest marker](#addition-1465) | 0 | 0 | 1 | 10 |
| [Swap button](#addition-1554) | 1 | 1 | 6 | 6 |
| [Panel toggle](#addition-1555) | 0 | 0 | 30 | 33 |
| [On-screen keypad](#addition-1595) | 0 | 0 | 3 | 5 |
| [Action list item](#addition-1635) | 1 | 1 | 4 | 14 |
| [Navigation rail](#addition-1720) | 0 | 0 | 85 | 113 |
| [Highlighted menu item](#addition-1910) | 2 | 2 | 2 | 2 |
| [Icon grid](#addition-1940) | 1 | 1 | 2 | 3 |
| [Promotional overlay](#addition-1982) | 0 | 0 | 1 | 1 |
| [Layout toggle toolbar](#addition-1986) | 2 | 2 | 4 | 4 |
| [Keyboard shortcut hint](#addition-1990) | 0 | 0 | 12 | 18 |
| [Carousel paging buttons](#addition-2024) | 2 | 3 | 4 | 7 |
| [Tag list](#addition-2034) | 2 | 8 | 7 | 26 |
| [Expand view toggle](#addition-2047) | 1 | 1 | 2 | 2 |
| [Window state controls](#addition-3201) | 0 | 0 | 2 | 2 |
| [sign-in-form](#addition-3540) | 0 | 0 | 10 | 14 |
| [current-time marker](#addition-5296) | 0 | 0 | 2 | 4 |

## analyze

**Analyze and visualize** · archetype

Find structure in data through representations of it: encode values as marks, link views, and interrogate what the encoding shows.

**Counting unit** — One analytical surface over one dataset or model.

| Dimension | Key | Selection | Coded | Permitted values (current regions) |
| --- | --- | --- | ---: | --- |
| Mark and channel | `encoding` | Many | 16 | Position (15) · Length or size (7) · Colour (9) · Shape (0) · Connection (1) · Text and number (14) |
| Linkage | `linkage` | One | 15 | Single view (13) · Coordinated multiple views (2) · Overview plus focus in one field (0) · Sequential drill (0) |
| Interrogation | `interrogation` | Many | 11 | Select and highlight (0) · Brush a region (0) · Filter and parameter (11) · Natural-language ask (0) · Compute a derived field (0) · Write a query (0) |
| Initiative | `initiative` | One | 19 | Person builds the view (10) · Recommended encodings (0) · Automated insights (0) · Conversational analysis (0) · Fixed authored view (9) |

## chart

**Chart** · pattern

A visual encoding of data values as marks and channels so a person can see distributions, comparisons and trends.

**Counting unit** — One chart instance bound to one query or table.

| Dimension | Key | Selection | Coded | Permitted values (current regions) |
| --- | --- | --- | ---: | --- |
| Mark type | `markType` | One | 221 | Points (22) · Bars (89) · Lines (50) · Areas (35) · Arcs (19) · Cells (0) · Glyphs (6) |
| Channels used | `channels` | Many | 212 | Position (184) · Length (97) · Colour hue or value (166) · Size (20) · Shape (2) · Opacity (0) · Animation (2) |
| Scale | `scale` | One | 200 | Linear (54) · Logarithmic (3) · Ordinal or band (23) · Time (101) · Radial (19) |
| Facet or small multiples | `faceting` | One | 219 | Single plot (125) · Small multiples (34) · Layered series (60) · Dual axis (0) |
| Inspect by | `inspectBy` | Many | 83 | Hover tooltip (64) · Click to select (28) · Brush a region (22) · Cross-filter linked views (9) · Click-through to source rows (11) |
| Authorship | `authorship` | One | 212 | Author-specified (195) · Builder UI (15) · Recommended chart type (2) · Generated from a question (0) |
| Annotation | `annotation` | Many | 214 | None (86) · Reference lines (74) · Callout labels (104) · Story points (2) · Automated insight captions (14) |
| Adaptation | `adaptation` | One | 140 | Fixed desktop chart (140) · Reflow for narrow screens (0) · Aggregate when dense (0) · Switch mark type by size (0) |

## coordinated-views

**Coordinated views** · pattern

Several views of the same or related data that stay synchronized through shared selection, filter or navigation.

**Counting unit** — One coordinated set of views over shared data.

| Dimension | Key | Selection | Coded | Permitted values (current regions) |
| --- | --- | --- | ---: | --- |
| Link channel | `linkChannel` | Many | 28 | Selection highlight (22) · Filter (8) · Navigation or camera (5) · Parameters (16) · Derived aggregates (4) |
| Arrangement | `arrangement` | One | 38 | Tiled dashboard (14) · Split panes (10) · Tabbed views (0) · Overview–detail split (12) · Floating layers (2) |
| Trigger | `trigger` | Many | 33 | Click a mark (24) · Brush a region (7) · Hover (1) · Change a control (24) · Follow a story beat (1) · Pan or zoom (0) · Pan or zoom the view (0) |
| Scope | `scope` | One | 34 | One mark (13) · A brushed subset (3) · A categorical group (4) · All linked views (14) · One view only (0) |
| Feedback | `feedback` | Many | 31 | Highlight in place (30) · Grey-out non-matches (4) · Count of selected rows (2) · Empty-state in a linked view (0) · Action breadcrumb (4) |
| Authorship | `authorship` | One | 41 | Fixed published dashboard (38) · Author arranges views (2) · Person adds a linked view (1) · Suggested companion views (0) |

## focus-context

**Focus + context** · pattern

A detailed focus region shown inside a continuously visible surrounding context in the same visual field—unlike overview–detail, which separates an overview of many items from a distinct detail view of one selected item.

**Counting unit** — One focus region inside one continuous context field.

| Dimension | Key | Selection | Coded | Permitted values (current regions) |
| --- | --- | --- | ---: | --- |
| Relation | `relation` | One | 4 | Embedded magnification (1) · Distortion of one space (0) · Semantic zoom levels (0) · Inset mini-map with live focus (3) · Salience-only focus (0) |
| Arrangement | `arrangement` | One | 4 | Lens over a base map (0) · Fisheye stretch (0) · Overview inset (4) · Edge-aware focus panel (0) · XR egocentric focus (0) · Whole-field zoom (0) · Whole-view zoom (0) |
| Move by | `moveBy` | Many | 0 | Drag the lens (0) · Pointer-driven fisheye (0) · Pan and zoom the space (0) · Search then frame (0) · Follow a selection (0) |
| Focus content | `focusContent` | Many | 1 | Geometric magnification only (0) · Extra labels and attributes (1) · Editable detail controls (0) · Hidden context declutter (0) |
| Interest scope | `interest` | One | 3 | Pointer locus (0) · Explicit selection (0) · Search match set (0) · Task-defined DOI function (0) · Uniform zoom (3) |
| Orientation | `orientation` | Many | 3 | Visible surrounding context (1) · Locator inset (2) · Breadcrumb of scale (2) · Distortion cues (0) · Lost without leaving (0) |

## notebook

**Notebook** · pattern

An interleaved document of prose, code and outputs where analysis is authored as executable cells that produce tables, charts and narrative.

**Counting unit** — One notebook document bound to one runtime.

| Dimension | Key | Selection | Coded | Permitted values (current regions) |
| --- | --- | --- | ---: | --- |
| Cell types | `cellTypes` | Many | 1 | Code cells (1) · Markdown cells (0) · SQL cells (0) · UI widget cells (0) · Chart-builder cells (0) |
| Dependency model | `deps` | One | 1 | Top-to-bottom order (0) · Reactive graph (1) · Explicit run selection (0) · Parameterized notebooks (0) |
| Execution | `execution` | One | 1 | Run all top-down (0) · Run selected (0) · Reactive recompute (1) · Scheduled or pipeline run (0) · Branching experiments (0) |
| Output | `output` | Many | 0 | Text and tables (0) · Inline charts (0) · Interactive widgets (0) · Errors and stack traces (0) · Hidden or collapsed output (0) |
| Layout | `layout` | One | 0 | Linear scroll (0) · Side-by-side editor and preview (0) · Outline sidebar (0) · App or dashboard mode (0) · Collaborative multiplayer canvas (0) |
| Feedback | `feedback` | Many | 0 | Cell busy indicator (0) · Kernel status (0) · Stale output badges (0) · Progress for long jobs (0) · Diff of outputs after rerun (0) |
| Assistance | `assistance` | Many | 0 | None (0) · Autocomplete and docs (0) · Generate a cell (0) · Explain this output (0) · Fix and rerun (0) |

## pivot-table

**Pivot table** · pattern

A matrix that aggregates measures over chosen row and column dimensions, with drill, pivot and filter as first-class operations.

**Counting unit** — One pivot configuration over one fact table or cube.

| Dimension | Key | Selection | Coded | Permitted values (current regions) |
| --- | --- | --- | ---: | --- |
| Binding | `binding` | Many | 5 | Flat row and column fields (1) · Hierarchical nesting (5) · Multiple measures (0) · Calculated measures (0) · Swap axes (2) |
| Aggregate | `aggregate` | One | 6 | Sum (6) · Count or distinct count (0) · Average (0) · Percent of total (0) · Running total (0) |
| Cell display | `cellDisplay` | One | 4 | Number only (4) · Heat colour on cells (0) · Inline mini-bars (0) · Sparklines in cells (0) |
| Drill | `drill` | Many | 5 | Expand hierarchy (0) · Drill down one level (0) · Drill through to rows (0) · Slice by filter (5) · Keep only / exclude (0) |
| Layout | `layout` | One | 4 | Compact form (0) · Tabular form (4) · Outline form (0) · Frozen headers with scroll (0) |
| Authorship | `authorship` | One | 6 | Person builds the pivot (6) · Saved pivot views (0) · Recommended pivot (0) · Ask for a crosstab (0) |
| Refresh | `refresh` | One | 6 | Manual refresh (0) · On field change (6) · Scheduled extract refresh (0) · Streaming partial updates (0) |

## browse-collections

**Browse collections** · archetype

Scan many comparable things, narrow to the relevant few, and focus on one — the activity behind shopping, inboxes, file systems and search results alike.

**Counting unit** — One presentation of one collection (a screen can hold several).

| Dimension | Key | Selection | Coded | Permitted values (current regions) |
| --- | --- | --- | ---: | --- |
| Depth per item | `depth` | One | 68 | Name only (2) · Summary (33) · Rich preview (28) · Full inline (2) · Media only (3) |
| Collection-level abstraction | `aggregate` | Many | 64 | None (34) · Counts and totals (29) · Clusters (0) · Visual encoding (2) |
| Structure | `structure` | One | 71 | Flat (53) · Grouped (16) · Hierarchical (2) · Networked (0) · Spatial (0) · Temporal (0) |
| Multiplicity | `multiplicity` | One | 69 | Single collection (61) · Coordinated collections (2) · Nested collections (2) · Many collections (4) |
| Arrangement | `arrangement` | One | 71 | List (25) · Grid (25) · Table (15) · Board (1) · Map (0) · Timeline (0) · Canvas (0) · Plot (0) · Shelves (5) · Graph (0) |
| Narrowing mechanisms | `narrowing` | Many | 69 | Scan (60) · Sort (23) · Filter (38) · Search (37) · Group (5) · Zoom (0) |
| Portion present | `portion` | One | 40 | Everything (29) · Pages (7) · Infinite scroll (4) · Load more (0) · Virtualized (0) |

## comparison-table

**Comparison table** · pattern

A few selected items side by side against shared attributes, so that differences can be read and a choice made.

**Counting unit** — One comparison of two or more items.

| Dimension | Key | Selection | Coded | Permitted values (current regions) |
| --- | --- | --- | ---: | --- |
| Attribute selection | `criteria` | One | 12 | Fixed spec rows (12) · All attributes (0) · User-built criteria (0) |
| Value form | `valueForm` | Many | 12 | Raw values (12) · Normalized ratings (0) · Bars (4) · Checkmarks (4) |
| Origin of items | `origin` | One | 13 | Curated by the vendor (3) · Added from the overview (3) · Suggested alternatives (3) · Picked on the compare page (4) · Gathered while browsing (0) |
| Orientation | `orientation` | One | 12 | Items as columns (11) · Items as rows (1) · Cards with synchronized scroll (0) |
| Sticky parts | `sticky` | Many | 0 | Item headers (0) · Criteria labels (0) |
| Emphasis | `emphasis` | One | 12 | None (3) · Highlight differences (6) · Highlight the best value (3) · Hide identical rows (0) |
| Decision support | `decision` | Many | 11 | None (5) · Weighted scoring (0) · Notes per cell (0) · Pick a winner (6) |

## data-table

**Data table** · pattern

Items as rows against attributes as columns, built for scanning, comparing, sorting, filtering and acting on many items at once.

**Counting unit** — One table over one record set.

| Dimension | Key | Selection | Coded | Permitted values (current regions) |
| --- | --- | --- | ---: | --- |
| Column set | `columnSet` | One | 167 | Fixed (159) · Show and hide (7) · Computed columns (1) · Generated columns (0) |
| Cell rendering | `cellRendering` | Many | 163 | Plain text (161) · Chips and avatars (84) · In-cell charts (28) · Editable input (17) |
| Density | `density` | One | 159 | Compact (24) · Standard (85) · Comfortable (50) |
| Frozen regions | `frozen` | Many | 19 | Sticky header (18) · Frozen first column (2) · Pinned columns (0) |
| Row expansion | `rowExpansion` | One | 167 | None (129) · Detail row (21) · Tree rows (2) · Grouped rows (15) |
| Selection | `selection` | One | 157 | None (123) · Single row (23) · Multiple rows (11) · Cell ranges (0) |
| Operations apply to | `opScope` | Many | 94 | Row (80) · Selection (10) · Column (29) · Whole table (36) |
| Aggregation | `aggregation` | Many | 166 | Flat (146) · Group by column (14) · Pivot (1) · Footer aggregates (19) |
| Row opens in | `openIn` | One | 90 | Side-by-side (13) · Modal (12) · New page (46) · In-place (17) · Bottom panel (2) |
| Small-screen behaviour | `smallScreen` | One | 10 | Horizontal scroll (10) · Stack to cards (0) · Priority columns (0) · Column chooser (0) |

## feed

**Feed** · pattern

An unbounded, continuously arriving stream of heterogeneous items, ordered by time or by ranking and consumed by scrolling.

**Counting unit** — One feed surface (home, following, a topic feed) within one app.

| Dimension | Key | Selection | Coded | Permitted values (current regions) |
| --- | --- | --- | ---: | --- |
| Density | `density` | One | 38 | Headline (9) · Card preview (14) · Full post (15) · Full-screen single item (0) |
| Heterogeneity | `heterogeneity` | Many | 35 | Uniform posts (20) · Mixed media types (15) · Injected modules (0) · Ads (0) |
| Ordering | `ordering` | One | 36 | Chronological (29) · Ranked (7) · Sort by user (0) · Switchable (0) · Editorially curated (0) |
| Sources | `sources` | Many | 33 | Followed accounts (21) · Topics (0) · Algorithmic discovery (4) · Custom feeds (0) · Lists (0) · All posts (3) · Global pool (5) |
| Arrangement | `arrangement` | One | 35 | Single column (35) · Multi-column (0) · Masonry grid (0) · Vertical pager (0) |
| Loading | `loading` | Many | 17 | Infinite scroll (5) · New-posts pill (0) · Pull to refresh (0) · Paged (11) · Live insertion (1) |
| End and position | `position` | One | 18 | Endless (1) · Caught-up marker (17) · Resume position (0) |
| Nesting | `nesting` | Many | 37 | Flat (29) · Expandable threads (5) · Embedded reposts (3) · Carousel inside post (0) · Clustered stories (0) · Clustered coverage (0) |

## file-manager

**File manager** · pattern

Browse, organize, preview and act on files and folders arranged in a hierarchy of locations.

**Counting unit** — One location view within one file manager.

| Dimension | Key | Selection | Coded | Permitted values (current regions) |
| --- | --- | --- | ---: | --- |
| Item view | `view` | One | 3 | Icons (2) · List (0) · Columns (0) · Gallery (0) · Details table (1) |
| Preview placement | `preview` | One | 2 | None (2) · Preview pane (0) · Overlay preview (0) · Viewer page (0) |
| Traversal | `traversal` | One | 3 | Tree plus content (1) · Miller columns (0) · Drill-down with breadcrumbs (2) · Search first (0) |
| Multiple locations | `multi` | One | 3 | Single window (3) · Tabs (0) · Dual pane (0) |
| Metadata shown | `metadata` | Many | 3 | Name (3) · Size and kind (0) · Dates (0) · Tags and colours (1) · Owner and sharing (0) · Thumbnails (0) · Last change (0) |
| Grouping | `grouping` | One | 2 | None (2) · By kind (0) · By date (0) · Saved searches as folders (0) |
| Ownership surfaces | `ownership` | Many | 3 | Local only (2) · Shared-with-me area (1) · Activity panel (0) |

## kanban-board

**Kanban board** · pattern

Items as cards in columns that stand for states or categories; moving a card between columns changes its value.

**Counting unit** — One board configuration over one set of items.

| Dimension | Key | Selection | Coded | Permitted values (current regions) |
| --- | --- | --- | ---: | --- |
| Column source | `columns` | One | 2 | Workflow status (2) · Any single-select field (0) · Assignee (0) · Manual lists (0) |
| Swimlanes | `swimlanes` | One | 2 | None (2) · By assignee (0) · By parent or epic (0) · By query (0) · Manual lanes (0) |
| Card attributes | `cardFields` | Many | 2 | Title (2) · Assignee avatar (1) · Labels (2) · Due date (1) · Estimate (1) · Cover image (0) · Sub-task progress (0) · Amount or value (0) |
| Column summaries | `columnSummary` | Many | 2 | None (0) · Card count (2) · WIP limit (0) · Sum of an attribute (0) |
| Transition rules | `transitions` | Many | 0 | Free movement (0) · Allowed transitions only (0) · Required fields (0) · Automation on move (0) |
| Card size | `cardSize` | One | 2 | Compact (0) · Default (2) · Expanded (0) |
| Column behaviour | `columnBehaviour` | Many | 2 | Horizontal scroll (1) · Collapsible columns (0) · Fit to width (1) · One at a time (0) |
| Card opens in | `openIn` | One | 0 | Modal (0) · Side-by-side (0) · New page (0) · In-place (0) |
| Filtering | `filters` | Many | 1 | Quick filters (1) · Search (1) · Only my items (0) · Saved views (0) |

## overview-detail

**Overview–detail** · pattern

An overview of many items, each shown through a few key attributes, paired with a detail view that shows many or all attributes of a selected item.

**Counting unit** — One overview→detail relationship; a page with two overviews linked to one detail view counts twice.

| Dimension | Key | Selection | Coded | Permitted values (current regions) |
| --- | --- | --- | ---: | --- |
| Attribute is shown… | `attributePlacement` | Many | 183 | In overview only (26) · In detail view only (138) · In both views (180) |
| Overview abstractions | `abstraction` | Many | 150 | Graphic (34) · Style (54) · Summary (57) · Category (121) · Sum or average (24) · Minimum or maximum (3) · Ranking or order (10) |
| Long text in the overview | `truncation` | One | 180 | Ellipsis (60) · Fade-out gradient (0) · Full text (120) |
| Relationships | `relationship` | One | 197 | One-to-one (134) · Many overviews to one detail view (41) · One overview to many detail views (22) |
| Recursion | `recursion` | Many | 134 | None (94) · Overview inside detail view (40) · Detail views in between (0) |
| Linking across overviews | `linking` | One | 26 | Independent (0) · Synchronized navigation (26) |
| Overview–detail arrangement | `openIn` | One | 215 | Side-by-side (136) · New page (38) · Replace (9) · In-place (2) · Pop-up (21) · Popover (0) · Tooltip (0) · Picture-in-picture (1) · Side menu (2) · Table of contents (0) · Under overview (1) · Above overview (5) |
| Overview layout | `overviewType` | Many | 214 | List (141) · Grid (54) · Table (18) · Map (18) · Hierarchy (6) · Timeline (7) · Plot (7) · Canvas (4) |
| Detail views open | `detailMultiplicity` | One | 174 | One at a time (174) · Many at a time (0) |
| Opened by | `openBy` | Many | 215 | Click (215) · Hover (0) · Back button (6) · Custom event (3) |
| Opened from | `openFrom` | One | 205 | Whole item (173) · Specific attribute (12) · Several attributes, several details (20) |
| Attribute scope | `attributeScope` | Many | 148 | Per item (147) · Per collection (41) |

## accordion

**Accordion** · component

Stacked sections whose headers expand to reveal their content in place.

**Counting unit** — One accordion group.

| Dimension | Key | Selection | Coded | Permitted values (current regions) |
| --- | --- | --- | ---: | --- |
| Open at once | `policy` | One | 119 | One at a time (10) · Many at a time (107) · All open by default (2) |
| Header content | `header` | Many | 146 | Title only (111) · Title plus summary value (43) · Status indicator (14) |
| Toggle by | `toggle` | Many | 152 | Header click (134) · Indicator only (18) · Expand all control (2) · Keyboard (6) |
| State memory | `memory` | One | 6 | Resets (6) · Per session (0) · Persists (0) |

## bulk-actions

**Bulk actions** · component

Selecting many items and applying one action to all of them.

**Counting unit** — One bulk-action flow.

| Dimension | Key | Selection | Coded | Permitted values (current regions) |
| --- | --- | --- | ---: | --- |
| Selection | `selection` | Many | 10 | Checkbox per row (10) · Shift-click range (0) · All matching, not just this page (0) · Marquee (0) · Pick up and gather (0) · Drag across (0) · Pick up and tap to add (0) |
| Surface | `surface` | One | 14 | Contextual toolbar (12) · Floating action bar (2) · Context menu (0) · Drop onto a target (0) · Wizard (0) · Side panel (0) · Wizard page (0) · Keyboard shortcut (0) · Command palette (0) · Keyboard only (0) |
| Consequence | `consequence` | One | 8 | Count only (7) · Preview of affected items (0) · Undo afterwards (0) · Confirm first (1) · Toast only (0) |
| Execution | `execution` | One | 5 | Immediate (5) · Background job with progress (0) · Scheduled (0) |

## card

**Card** · component

A bounded container that summarizes one item; the most common item view inside overviews.

**Counting unit** — One card design used in one overview.

| Dimension | Key | Selection | Coded | Permitted values (current regions) |
| --- | --- | --- | ---: | --- |
| Media | `media` | One | 998 | None (559) · Top image (326) · Side thumbnail (102) · Full-bleed background (11) |
| Actions | `actions` | One | 955 | None (576) · One primary action (228) · Action row (117) · Overflow menu (34) |
| Shape | `shape` | One | 988 | Vertical (640) · Horizontal (310) · Compact tile (38) |
| Container style | `style` | One | 988 | Elevated (105) · Filled (123) · Outlined (598) · Borderless (162) |
| Tap target | `target` | One | 676 | Whole card (376) · Title only (30) · Separate targets per attribute (270) |

## carousel

**Carousel** · component

A horizontally scrolling strip that shows a subset of items at once and hides the rest off-screen.

**Counting unit** — One carousel instance.

| Dimension | Key | Selection | Coded | Permitted values (current regions) |
| --- | --- | --- | ---: | --- |
| Visible items | `visible` | One | 30 | One at a time (5) · Peek next (7) · Multi-item strip (18) · Hero with smaller neighbours (0) |
| Advance by | `advance` | Many | 26 | Swipe (8) · Arrow buttons (17) · Dots (10) · Autoplay (0) |
| Autoplay | `autoplay` | One | 23 | Off (23) · Timed, pausing on interaction (0) · Continuous marquee (0) |
| Position indicator | `indicator` | One | 30 | None (19) · Dots (10) · Counter (1) · Progress bar (0) |

## drag-reorder

**Drag to reorder** · component

Changing an item’s position, container or nesting by dragging it.

**Counting unit** — One draggable collection.

| Dimension | Key | Selection | Coded | Permitted values (current regions) |
| --- | --- | --- | ---: | --- |
| Grab by | `grab` | Many | 13 | Handle (11) · Long-press anywhere (0) · Keyboard lift and move (4) · Move up or down commands (6) · Drag anywhere (1) |
| Indication | `indication` | One | 0 | Insertion line (0) · Placeholder gap (0) · Live reflow (0) · Ghost preview (0) |
| Destinations | `destinations` | Many | 15 | Within the list (15) · Across lists (3) · Into nesting (2) · Onto a target to act (0) |
| Edge behaviour | `edge` | One | 0 | Auto-scroll (0) · Spring-loaded folders (0) · Cut and paste instead (0) |

## filter-controls

**Filter controls** · component

Controls that narrow a collection to items whose attributes match chosen values.

**Counting unit** — One filter surface over one collection.

| Dimension | Key | Selection | Coded | Permitted values (current regions) |
| --- | --- | --- | ---: | --- |
| Placement | `placement` | One | 179 | Sidebar facets (62) · Filter bar with chips (85) · Modal or sheet (4) · Column header filters (1) · Toolbar popover (27) |
| Types | `types` | Many | 169 | Checkbox values (69) · Range (17) · Toggle chips (104) · Text match (51) · Date range (28) · Map area (0) |
| Preview | `preview` | One | 150 | None (29) · Counts per value (73) · Live results (48) · Count on the apply button (0) |
| Origin | `origin` | One | 186 | Developer-defined (174) · Any attribute (8) · Natural language (4) |
| Logic | `logic` | One | 21 | AND across, OR within (20) · Boolean builder (0) · Exclusions (1) |
| Persistence | `persistence` | One | 37 | Per query (20) · Saved filters (3) · In the URL (14) |

## property-inspector

**Property inspector** · component

A panel of key–value properties for the current selection, editable in place.

**Counting unit** — One inspector over one selection type.

| Dimension | Key | Selection | Coded | Permitted values (current regions) |
| --- | --- | --- | ---: | --- |
| Property set | `set` | One | 28 | All properties (5) · Contextual to the selection type (23) · Pinned favourites (0) · Searchable (0) |
| Placement | `placement` | One | 25 | Right sidebar (18) · Floating palette (2) · Popover near the object (0) · Bottom panel (0) · Left sidebar (5) |
| Multi-selection | `multi` | One | 19 | Single object only (19) · Common properties with Mixed values (0) · List per object (0) |
| Grouping | `grouping` | One | 28 | Flat (14) · Collapsible sections (5) · Tabs (9) |
| Apply | `apply` | One | 21 | Live (18) · Apply button (3) · Scrub to preview (0) |

## sort-control

**Sort control** · component

A control that reorders a collection by one or more keys.

**Counting unit** — One sort control over one collection.

| Dimension | Key | Selection | Coded | Permitted values (current regions) |
| --- | --- | --- | ---: | --- |
| Keys | `keys` | One | 79 | Fixed list (60) · Any column (17) · Multi-key (0) · Any surfaced attribute (2) |
| Form | `form` | One | 82 | Dropdown (53) · Column header click (19) · Segmented tabs (10) · Manual drag (0) |
| Default | `default` | One | 50 | Relevance (16) · Recency (21) · Manual (4) · Personalized (4) · Alphabetical (5) |
| Indicator | `indicator` | One | 72 | Header arrow (13) · Label (50) · None (9) |

## split-pane

**Split pane** · component

Two or more resizable panes sharing one window, each holding its own view.

**Counting unit** — One window layout.

| Dimension | Key | Selection | Coded | Permitted values (current regions) |
| --- | --- | --- | ---: | --- |
| Orientation | `orientation` | One | 62 | Side by side (55) · Stacked (2) · Grid of panes (0) · Nested splits (5) |
| Sizing | `sizing` | One | 45 | Fixed (15) · Draggable divider (23) · Snap presets (0) · Collapsible pane (7) · Keyboard resize (0) |
| Relationship | `relationship` | One | 50 | Independent (6) · Linked selection (32) · Synchronized scroll (0) · Two views of one document (12) |
| Split by | `create` | Many | 5 | Menu command (5) · Drag a tab to an edge (0) · Keyboard shortcut (1) |
| Layout persistence | `persistence` | One | 0 | Per session (0) · Saved layouts (0) · Per workspace (0) · App-wide (0) · Remembered as a preference (0) |

## view-switcher

**View switcher** · component

A control that changes how the same collection is represented.

**Counting unit** — One switcher over one collection.

| Dimension | Key | Selection | Coded | Permitted values (current regions) |
| --- | --- | --- | ---: | --- |
| Views | `views` | Many | 25 | List (18) · Grid (9) · Table (3) · Board (0) · Calendar (3) · Timeline (1) · Map (3) · Chart (4) · Gallery (1) · Columns (0) |
| Form | `form` | One | 41 | Icon toggle group (27) · Tabs of saved views (4) · Sidebar of views (2) · Dropdown (8) |
| Persistence | `persistence` | One | 7 | Global preference (6) · Per collection (0) · Named views shared with a team (1) |
| Independence | `independence` | One | 2 | Shared across views (2) · Each view owns its filters (0) |

## collaborate

**Collaborate** · archetype

Work on shared artifacts with others, at the same time or over time: see who is present, what changed, and what each person may do.

**Counting unit** — One shared artifact with its people, changes and permissions.

| Dimension | Key | Selection | Coded | Permitted values (current regions) |
| --- | --- | --- | ---: | --- |
| Presence | `presence` | Many | 0 | Live cursors and avatars (0) · Named authorship on edits (0) · Async activity only (0) · Follow a collaborator (0) |
| Time mode | `timeMode` | One | 0 | Real-time (0) · Async with versions (0) · Turn-taking locks (0) · Mixed live and async (0) |
| Access | `access` | One | 0 | Open to anyone with the link (0) · Role-based permissions (0) · Per-section permissions (0) · Branch isolation (0) · Inherited from a container's membership (0) |
| Conflicts | `conflicts` | One | 0 | Operational transform / CRDT merge (0) · Explicit merge conflicts (0) · Last-write wins (0) · Locked regions (0) · Duplicate on conflict (0) · Conflicted copy kept alongside (0) |

## annotation

**Annotation** · pattern

Attaching discussion or marks to a region of a shared artifact so feedback stays anchored to what it is about.

**Counting unit** — One anchored thread on one artifact region.

| Dimension | Key | Selection | Coded | Permitted values (current regions) |
| --- | --- | --- | ---: | --- |
| Anchor | `anchor` | One | 22 | Text range (0) · Canvas point or area (5) · Timeline range (11) · Cell or row (4) · Code line (0) · Whole page floating (0) · Block (0) · Content block (2) |
| Marker | `marker` | Many | 21 | Highlight (3) · Avatar pin (3) · Margin glyph (8) · Inline suggestion mark (0) · Status colour (1) · Timeline marker (9) · Drawn mark (1) |
| Layout | `layout` | One | 21 | Side margin panel (17) · Anchored popover (1) · Bottom sheet on mobile (0) · Inline under the block (3) · Review page list (0) |
| Create by | `createBy` | Many | 10 | Select then comment (0) · Pin tool (4) · @mention while editing (0) · Suggestion mode edit (0) · From a review checklist (0) · Comment at the playhead (6) |
| Lifecycle | `lifecycle` | One | 11 | Open until resolved (10) · Resolved keeps history (1) · Converted to task (0) · Outdated when anchor moves (0) · Reopened on reply (0) |
| Feedback | `feedback` | Many | 12 | Unread badges (12) · Email or chat notify (0) · Filter open only (1) · Anchor missing warning (0) · AI thread summary (0) |

## co-editing-presence

**Co-editing presence** · pattern

Showing who else is in a shared artifact right now, where they are looking or editing, and how to follow or avoid colliding with them.

**Counting unit** — One shared session’s presence layer on one artifact.

| Dimension | Key | Selection | Coded | Permitted values (current regions) |
| --- | --- | --- | ---: | --- |
| Cues | `cues` | Many | 15 | Avatar and colour (15) · Named cursor (3) · Active selection highlight (3) · Current tool or mode (10) · Idle or away state (9) · Ephemeral reactions or cursor chat (0) |
| Placement | `placement` | Many | 16 | In-canvas cursors (4) · Top avatar stack (12) · Sidebar people list (4) · Minimap dots (0) · Follow viewport frame (0) |
| Engage by | `engageBy` | Many | 1 | Click avatar to find them (1) · Follow mode (1) · Summon or call in-file (0) · Watching badge only (0) · Hide my cursor (0) |
| Scope | `scope` | One | 16 | This file (16) · This page or frame (0) · This selection only (0) · Organization-wide activity (0) · Anonymous viewers counted (0) |
| Lifecycle | `lifecycle` | One | 12 | While connected (5) · Linger after idle (0) · Ephemeral flash on edit (0) · Persistent last-seen (7) |
| Density | `density` | One | 15 | Show everyone (15) · Collapse to count (0) · Show editors only (0) · Cluster distant cursors (0) |

## sharing-permissions

**Sharing and permissions** · pattern

Granting, reviewing and revoking who can view, comment on or edit a shared artifact, and how they receive access.

**Counting unit** — One share configuration for one artifact or container.

| Dimension | Key | Selection | Coded | Permitted values (current regions) |
| --- | --- | --- | ---: | --- |
| Roles | `roles` | Many | 6 | View (5) · Comment (0) · Edit (5) · Owner or admin (3) · Custom fine-grained (5) · Anonymous link access (1) |
| Open by | `openBy` | Many | 13 | Share button (8) · Copy link (2) · Invite by email (5) · Request access flow (0) · From a parent folder policy (0) |
| Scope | `scope` | One | 4 | Whole file (2) · Folder and children (0) · One section or page (2) · One branch or environment (0) · Time-limited access (0) |
| Feedback | `feedback` | Many | 5 | People list with roles (5) · Link privacy summary (3) · Access warnings (0) · Audit of grants (0) · Notify on share (0) |
| Lifecycle | `lifecycle` | One | 4 | Until revoked (2) · Expiring access (0) · Pending request (2) · Transferred ownership (0) · Inherited then broken (0) |
| Initiative | `initiative` | One | 2 | Person chooses each time (2) · Org default policies (0) · Suggested recipients (0) · Risk-based prompts (0) |

## version-history

**Version history** · pattern

A browsable record of past states of an artifact, with authorship, so a person can compare, restore or branch from an earlier version.

**Counting unit** — One history timeline for one artifact.

| Dimension | Key | Selection | Coded | Permitted values (current regions) |
| --- | --- | --- | ---: | --- |
| Capture | `capture` | Many | 11 | Full document snapshot (2) · Named checkpoint (6) · Commit with message (3) · Autosave generations (0) · Branch tip (3) · Field change log (0) · Field-level change log (0) |
| Layout | `layout` | One | 12 | Chronological list (12) · Graph of commits (0) · Calendar of days (0) · Side-by-side compare (0) · Filmstrip of canvases (0) · Receding stack in 3D space (0) |
| Compare | `compare` | One | 8 | Single snapshot preview (2) · Inline diff (4) · Split diff (2) · Three-way merge (0) · Blame or annotate view (0) |
| Restore | `restore` | One | 2 | Restore in place (2) · Copy forward as new version (0) · Branch from here (0) · Cherry-pick a change (0) · Revert commit (0) |
| Open by | `openBy` | Many | 13 | History panel (10) · Commit list page (0) · Named version menu (1) · From a conflict (0) · From an activity item (2) |
| Feedback | `feedback` | Many | 10 | Preview before restore (0) · Diff summary counts (2) · Author and timestamp (10) · Warning that restore is undoable (0) · AI change summary (0) |

## communicate

**Communicate** · archetype

Exchange messages with people over time, from a live call to an email answered next week.

**Counting unit** — One product’s conversation experience.

| Dimension | Key | Selection | Coded | Permitted values (current regions) |
| --- | --- | --- | ---: | --- |
| Structure | `structure` | One | 2 | One stream per contact (0) · Channels (1) · Threads inside channels (0) · Topic per message (1) · Email threads (0) · Proximity (0) · Proximity-based rooms (0) |
| Tempo | `tempo` | One | 5 | Synchronous (1) · Near-synchronous (1) · Asynchronous (3) · Ephemeral (0) |
| Arrangement | `arrangement` | One | 4 | List beside thread (0) · One thread full screen (3) · Multiple threads side by side (0) · Spatial rooms (0) · Beside content (1) · Chat beside content (0) |
| Assistance | `assistance` | Many | 3 | None (3) · Smart replies (0) · Unread summaries (0) · Drafting (0) · Translation (0) |
| Audience | `audience` | One | 4 | One-to-one (1) · Small group (0) · Community (1) · Broadcast (2) |
| Signals | `signals` | Many | 0 | Read receipts (0) · Typing indicators (0) · Online presence (0) · None (0) |

## chat-thread

**Chat thread** · pattern

A chronological sequence of messages between participants, with a composer at the edge.

**Counting unit** — One conversation view.

| Dimension | Key | Selection | Coded | Permitted values (current regions) |
| --- | --- | --- | ---: | --- |
| Layout | `layout` | One | 17 | Bubbles by sender (5) · Stream with avatars (12) · Compact lines (0) · Cozy (0) |
| Replies | `replies` | One | 18 | Flat (14) · Quoted inline replies (4) · Side threads (0) · Topic threads (0) |
| Content | `content` | Many | 19 | Text (19) · Media and files (11) · Link previews (7) · Interactive cards (0) · Voice messages (3) |
| Metadata | `metadata` | Many | 19 | Timestamp (19) · Read receipts (3) · Edited marker (0) · Delivery status (0) |
| Lifetime | `lifetime` | One | 0 | Permanent (0) · Editable and deletable (0) · Disappearing (0) · Scheduled send (0) |
| Composer | `composer` | Many | 14 | Send on Enter (9) · Slash commands (1) · Mentions (0) · Attachments (9) · Formatting toolbar (0) |
| Unread | `unread` | One | 13 | Latest message (3) · New messages divider (10) · First unread (0) |

## comment-thread

**Comment thread** · pattern

Discussion attached to an artifact or post, where replies nest and threads resolve.

**Counting unit** — One comment thread or thread set on one artifact.

| Dimension | Key | Selection | Coded | Permitted values (current regions) |
| --- | --- | --- | ---: | --- |
| Nesting | `nesting` | One | 13 | Flat (2) · One level of replies (4) · Deep nesting (0) · Anchored threads (7) |
| Ordering | `ordering` | One | 7 | Oldest first (4) · Newest first (3) · Top by votes (0) · Pinned by author (0) · Anchor order (0) · By anchor position (0) |
| Resolution | `resolution` | One | 3 | Never (0) · Resolve and hide (2) · Accepted answer (0) · Locked (0) · Marked status (1) |
| Placement | `placement` | One | 14 | Below the content (4) · Margin beside the anchor (0) · Side panel (10) · Pins on a canvas (0) · Inline at the anchor (0) · Bottom sheet (0) · Inline at anchor (0) |
| Condensing | `condensing` | One | 6 | Show all (6) · Collapse deep branches (0) · Load more replies (0) · Hidden items summary (0) |
| Moderation | `moderation` | Many | 9 | None (8) · Voting (0) · Reporting (1) · Held for review (1) |

## inbox

**Inbox** · pattern

A list of messages or requests awaiting attention, each opened, acted on and cleared.

**Counting unit** — One inbox view.

| Dimension | Key | Selection | Coded | Permitted values (current regions) |
| --- | --- | --- | ---: | --- |
| Organization | `organization` | One | 10 | Folders (5) · Labels (1) · Automatic categories (0) · Split inboxes by rule (4) |
| Message grouping | `grouping` | One | 19 | Individual messages (9) · Conversation threads (10) · Bundles (0) |
| Reading pane | `openIn` | One | 20 | Side-by-side (20) · Under overview (0) · Replace (0) · New page (0) |
| Row density | `density` | One | 21 | Compact (0) · Default (6) · Comfortable (15) |
| Triage | `triage` | One | 13 | Read and file (4) · Archive to zero (3) · Snooze until later (0) · Assign to a teammate (0) · Close or solve (3) · Reading is triage (2) · Mark as read (1) |
| Attributes | `rowAttributes` | Many | 17 | Sender (16) · Subject (11) · Snippet (16) · Attachment chips (4) · Labels (8) · Generated summary or deadline (5) · Assignee (0) · Status (8) |
| Priority | `priority` | One | 18 | Chronological (15) · Importance markers (0) · Focused and Other (0) · Priority sections (3) |
| Deferral | `deferral` | Many | 3 | None (3) · Snooze (0) · Scheduled send (0) · Follow-up nudges (0) |

## video-call

**Video call** · pattern

Real-time audio and video among several participants, with shared content and side channels.

**Counting unit** — One call interface.

| Dimension | Key | Selection | Coded | Permitted values (current regions) |
| --- | --- | --- | ---: | --- |
| People | `people` | One | 7 | Speaker view (0) · Gallery grid (7) · Pinned or spotlighted (0) · Shared scene (0) · Floating mini window (0) · Spatial tiles (0) · Tiles placed in the room (0) |
| With shared content | `withContent` | One | 0 | Content with filmstrip (0) · Content beside speakers (0) · Presenter over slides (0) |
| Sub-spaces | `subspaces` | One | 11 | One room (11) · Breakout rooms (0) · Persistent spatial rooms (0) · Persistent named rooms (0) |
| Tile | `tile` | Many | 7 | Name (7) · Mute and hand raised (7) · Speaking indicator (0) · Live captions (0) · Reactions (0) |
| Assistance | `assistance` | Many | 0 | None (0) · Transcript (0) · Notes and action items (0) · Noise suppression (0) |
| Attention | `attention` | Many | 7 | Hide self view (0) · Hide non-video participants (0) · Pin a participant (7) · Mute everyone (0) |
| Constraints | `constraints` | One | 0 | Automatic quality (0) · Audio only (0) · Low-data mode (0) · Dial-in (0) |

## reactions

**Reactions** · component

Lightweight responses attached to content without composing a message.

**Counting unit** — One reaction system.

| Dimension | Key | Selection | Coded | Permitted values (current regions) |
| --- | --- | --- | ---: | --- |
| Vocabulary | `vocabulary` | One | 7 | Single like (4) · Fixed small set (3) · Any emoji (0) · Custom emoji (0) · Graded intensity (0) |
| Aggregate | `aggregate` | One | 8 | Total count (3) · Count per reaction (3) · Who reacted (1) · Hidden counts (1) |
| Add by | `add` | Many | 6 | Double-tap (0) · Long-press picker (0) · Hover picker (0) · Typed shortcut (0) · Single tap (2) · Click to open picker (1) · Tap a dedicated button (3) |
| Visibility | `visibility` | One | 4 | Public with names (1) · Private to the author (0) · Anonymous aggregate (3) |

## configure

**Configure and personalize** · archetype

Change how a system or a product behaves or looks.

**Counting unit** — One configuration surface over one target object.

| Dimension | Key | Selection | Coded | Permitted values (current regions) |
| --- | --- | --- | ---: | --- |
| Target | `target` | One | 17 | Account and app behaviour (6) · A product being bought (0) · A workspace or document (9) · A device in the environment (0) · Appearance of the UI (2) · A resource being provisioned (0) |
| Organization | `organization` | One | 19 | Flat list (8) · Grouped sections (10) · Hierarchical panes (1) · Searchable index (0) · Wizard of decisions (0) |
| Application | `application` | One | 20 | Immediate (15) · Explicit save (4) · Live preview then commit (1) · Deferred until restart (0) · Scheduled (0) |
| Scope | `scope` | One | 18 | This device (8) · This account everywhere (3) · This document or project (6) · Shared with a team (0) · One configured instance (1) |

## product-configurator

**Product configurator** · pattern

Choosing options that compose a specific product instance — often with live preview, constraints and price — before purchase or build.

**Counting unit** — One configuration session producing one product instance.

| Dimension | Key | Selection | Coded | Permitted values (current regions) |
| --- | --- | --- | ---: | --- |
| Options | `options` | Many | 4 | Discrete variants (4) · Additive modules (0) · Continuous parameters (1) · Materials and finishes (1) · Personalization marks (0) |
| Preview | `preview` | One | 6 | Static swatches only (2) · 2D composite image (3) · Realtime 3D (0) · AR on body or room (0) · Summary list without visual (1) |
| Constraints | `constraints` | Many | 6 | Free combination (5) · Disable incompatible options (1) · Auto-resolve conflicts (0) · Warn but allow (0) · Guided recommendations (0) |
| Order | `order` | One | 6 | Any-order panel (5) · Stepped wizard (1) · Progressive disclosure (0) · Start from a base model (0) · Start from a template (0) |
| Commit | `commit` | One | 5 | Live price update (2) · Price after quote (0) · Save configuration (1) · Add to cart (2) · Order to manufacture (0) |
| Collaboration | `collaboration` | One | 6 | Solo (6) · Shareable link (0) · Sales-assisted (0) · Team approval (0) · Community gallery remix (0) |

## settings

**Settings** · pattern

A durable catalog of options that change how an app, account or device behaves, usually revisited rarely and in parts.

**Counting unit** — One settings surface for one product or OS.

| Dimension | Key | Selection | Coded | Permitted values (current regions) |
| --- | --- | --- | ---: | --- |
| IA | `ia` | One | 66 | Single long page (12) · Sectioned page (27) · Drill-down hierarchy (3) · Tabbed categories (24) · Command-palette jump (0) |
| Controls | `controls` | Many | 52 | Boolean toggles (35) · Single and multi-select (39) · Numeric and ranges (20) · Text and credentials (24) · Complex nested objects (5) · Permissions prompts (0) |
| Discovery | `discovery` | Many | 49 | Browse hierarchy (47) · Search by label (7) · Deep link from feature (2) · Suggested settings (0) · Natural-language find (0) |
| Timing | `timing` | One | 57 | Instant (40) · Save button (13) · Restart required (0) · Per-profile switch (0) · Scheduled (4) |
| Scope | `scope` | One | 40 | Device-local (21) · Account-synced (1) · Workspace or org (11) · Override layers (7) · Guest without save (0) · Paired device (0) |
| Safety | `safety` | Many | 52 | No confirm (31) · Confirm destructive (4) · Show side effects (22) · Reset to default (24) · Change history (2) |

## consume-media

**Consume media** · archetype

Watch, listen or read with control over pace, position and what comes next.

**Counting unit** — One consumption session of one media object or continuous queue.

| Dimension | Key | Selection | Coded | Permitted values (current regions) |
| --- | --- | --- | ---: | --- |
| Kind | `kind` | Many | 21 | Video (4) · Audio (7) · Long text (10) · Ephemeral frames (0) · Live stream (0) |
| Transport | `transport` | Many | 19 | Play and pause (10) · Seek scrubber (4) · Skip intervals (5) · Playback rate (1) · Continuous scroll (9) |
| Continuation | `continuation` | One | 4 | Stop (2) · Autoplay next (0) · Queue (1) · Related suggestions (0) · Loop (1) |
| Surface | `surface` | One | 20 | Full-bleed stage (3) · Inline in a page (15) · Mini player (2) · Picture-in-picture (0) · Background audio (0) |

## media-player

**Media player** · pattern

A stage and transport for playing video or audio, with position, quality and optional overlays under the person’s control.

**Counting unit** — One player instance bound to one media object.

| Dimension | Key | Selection | Coded | Permitted values (current regions) |
| --- | --- | --- | ---: | --- |
| Controls | `controls` | Many | 58 | Play pause (58) · Scrubber (43) · Skip forward back (51) · Playback speed (28) · Volume and mute (37) · Fullscreen (17) |
| Position encoding | `position` | Many | 47 | Time scrubber (44) · Chapter markers (18) · Heatmap of rewatches (0) · Lyrics synced to time (15) · Thumbnail previews on hover (0) |
| Mode | `mode` | One | 40 | Inline embed (29) · Theater or immersive (1) · Fullscreen (0) · Mini or PiP (5) · Lock-screen / Now Playing (0) · Standalone window (5) |
| Adaptation | `adaptation` | Many | 4 | Adaptive bitrate (0) · Manual quality (0) · Offline download (4) · Audio-only fallback (0) · Data-saver mode (0) |
| Overlays | `overlays` | Many | 12 | Captions (11) · End cards and annotations (0) · Live chat beside stage (0) · Ad breaks (0) · Ambient lyrics or visuals (1) · Scene metadata overlay (4) |
| Resume | `resume` | One | 11 | Always from start (2) · Resume position (9) · Synced across devices (0) · Live edge only (0) |

## playlist-queue

**Playlist and queue** · pattern

An ordered list of media items that defines what plays now and what comes after, editable during consumption.

**Counting unit** — One active queue or playlist playback context.

| Dimension | Key | Selection | Coded | Permitted values (current regions) |
| --- | --- | --- | ---: | --- |
| Structure | `structure` | One | 13 | Flat up-next list (10) · Manual queue over a context (0) · Episode season order (0) · Radio from a seed (0) · Collaborative playlist (0) · Rule-built playlist (3) |
| Edits | `edits` | Many | 5 | Play next (1) · Add to end (4) · Drag reorder (1) · Remove from queue (4) · Clear queue (0) |
| Policy | `policy` | One | 4 | Strict manual order (4) · Shuffle (0) · Algorithmic radio (0) · Autoplay similar after end (0) · Editorial continuation (0) |
| Representation | `representation` | Many | 9 | Title and creator (9) · Artwork (1) · Duration (9) · Source playlist (5) · Who added it (0) · Tempo and key (0) |
| Surface | `surface` | One | 14 | Full-screen list (0) · Side panel (10) · Sheet over player (0) · Voice readout only (0) · Inline under Now Playing (4) |
| Persistence | `persistence` | One | 0 | Session only (0) · Saved as playlist (0) · Synced devices (0) · Continue watching row (0) |

## reader

**Reader** · pattern

Reading long-form text with control over typography, position, annotations and how much of the work is present.

**Counting unit** — One reading session of one document or ebook.

| Dimension | Key | Selection | Coded | Permitted values (current regions) |
| --- | --- | --- | ---: | --- |
| Typography | `typography` | Many | 12 | Typeface choice (7) · Size and spacing (12) · Light dark sepia (7) · Column width (7) · Dyslexia-friendly face (0) |
| Model | `pagination` | One | 42 | Paginated pages (0) · Continuous scroll (31) · Reflowable ebook (0) · Fixed layout (11) · Two-page spread (0) |
| Navigation | `navigation` | Many | 6 | Table of contents (6) · Scrubber by percentage (0) · Search in book (0) · Page flip gestures (0) · Audiobook sync (0) |
| Annotations | `annotations` | Many | 6 | Highlights (3) · Notes (0) · Bookmarks (6) · Shared popular highlights (0) · Export to notes app (0) · Inline reader comments (0) |
| Assistance | `assistance` | Many | 12 | Dictionary lookup (0) · Translate passage (7) · Summarize chapter (9) · Read aloud (0) · Focus line or RSVP (0) |
| Progress | `progress` | One | 9 | Location only (9) · Percent remaining (0) · Time left in chapter (0) · Daily reading goals (0) · Streaks (0) · Pages left in chapter (0) |

## stories

**Stories** · pattern

Full-bleed, timed, ephemeral frames advanced by tap or wait, usually from people you follow and gone within a day.

**Counting unit** — One author stack viewed in one session.

| Dimension | Key | Selection | Coded | Permitted values (current regions) |
| --- | --- | --- | ---: | --- |
| Content | `content` | Many | 0 | Photo or video (0) · Text stickers and polls (0) · Music attachment (0) · Link or product sticker (0) · Boomerang or layout (0) |
| Advance | `advance` | Many | 0 | Auto-advance on timer (0) · Tap next previous (0) · Hold to pause (0) · Swipe up for more (0) · Skip unwatched authors (0) |
| Ordering | `ordering` | One | 0 | Unseen first (0) · Close friends priority (0) · Chronological authors (0) · Algorithmic ranking (0) · Self always first (0) |
| Lifetime | `lifetime` | One | 0 | 24-hour expiry (0) · View-once (0) · Highlights archive (0) · Story saved to profile grid (0) · Live story window (0) · No expiry (0) · 48-hour expiry (0) |
| Audience | `audience` | One | 0 | All followers (0) · Close friends list (0) · Custom exclude list (0) · Public web (0) · Contacts only (0) · Just me (0) |
| Presentation | `presentation` | One | 0 | Full-bleed vertical (0) · Tray above feed (0) · Standalone status tab (0) · Inline in chat list (0) · Desktop column (0) · On a profile (0) |

## create

**Create and compose** · archetype

Make an artifact by directly manipulating its parts: text, shapes, nodes, clips or code.

**Counting unit** — One authoring environment for one artifact type.

| Dimension | Key | Selection | Coded | Permitted values (current regions) |
| --- | --- | --- | ---: | --- |
| Surface model | `surface` | One | 45 | Flowing document (7) · Infinite canvas (12) · Pages or artboards (9) · Node graph (0) · Time tracks (1) · Source text (16) · 3D scene (0) |
| Structure | `structure` | One | 40 | Flat objects (30) · Layers and groups (2) · Components with instances (0) · Blocks (4) · Nodes and edges (4) |
| Selection | `selection` | Many | 9 | Single object (8) · Multiple objects (1) · By similarity (0) · Text range (1) |
| Tool access | `tools` | Many | 34 | Toolbar (34) · Contextual toolbar (0) · Slash commands (0) · Keyboard shortcuts (11) · Direct gestures (4) · Command palette (1) |
| Generation | `generation` | One | 48 | Manual (44) · Templates (4) · Generate from a prompt (0) · Variations to choose from (0) |
| Authorship | `authorship` | One | 42 | Solo file (41) · Real-time multiplayer (1) · Branch and merge (0) |

## canvas-editor

**Canvas editor** · pattern

Arranging visual objects freely on a two-dimensional canvas, frames or artboards.

**Counting unit** — One canvas editor.

| Dimension | Key | Selection | Coded | Permitted values (current regions) |
| --- | --- | --- | ---: | --- |
| Canvas | `canvas` | One | 34 | Infinite canvas (12) · Frames on a canvas (5) · Fixed page size (17) · Slides (0) |
| Hierarchy | `hierarchy` | One | 38 | Flat objects (23) · Layers and groups (13) · Auto-layout containers (2) · Components with overrides (0) |
| Selection | `selection` | Many | 25 | Click (25) · Marquee (3) · Select matching (0) · Deep select into groups (1) |
| Tools | `tools` | Many | 28 | Persistent toolbar (28) · Contextual toolbar (0) · Quick actions search (1) · Pen and touch (3) |
| Generation | `generation` | One | 34 | Manual (33) · Templates (1) · Layouts from a prompt (0) · Tidying assistance (0) |
| Multiplayer | `multiplayer` | Many | 35 | Solo (35) · Live cursors (0) · Comments pinned to the canvas (0) · Branches (0) · Follow a collaborator (0) |
| Responsiveness | `responsiveness` | One | 31 | Absolute positions (31) · Constraints (0) · Auto-layout (0) · Breakpoint variants (0) |

## code-editor

**Code editor** · pattern

Reading and writing source code with structure-aware tools around the text.

**Counting unit** — One editor environment.

| Dimension | Key | Selection | Coded | Permitted values (current regions) |
| --- | --- | --- | ---: | --- |
| Representation | `representation` | Many | 20 | Syntax colouring (20) · Inline diagnostics (0) · Inlay hints (1) · Reference lenses (0) · Folding (3) · Projections (0) |
| Layout | `layout` | Many | 28 | Single editor (26) · Split editor groups (2) · Panels (12) · Zen mode (0) · Minimap (1) |
| Commands | `commands` | Many | 9 | Menus (7) · Command palette (2) · Keybindings (4) · Modal editing (0) · Hover actions (0) |
| Assistance | `assistance` | Many | 14 | None (14) · Completion lists (0) · Ghost-text completion (0) · Chat panel (0) · Agent edits across files (0) |
| Review | `review` | One | 11 | Save only (11) · Diff in the gutter (0) · Accept or reject hunks (0) · Pull request review (0) |
| Collaboration | `collab` | One | 24 | Solo (24) · Live shared session (0) · Review comments (0) |
| Depth | `depth` | One | 6 | Themes (3) · Settings and keybindings (1) · Extensions (2) · Programmable environment (0) |

## document-editor

**Document editor** · pattern

Composing a flowing, structured document of text and embedded media.

**Counting unit** — One editor for one document type.

| Dimension | Key | Selection | Coded | Permitted values (current regions) |
| --- | --- | --- | ---: | --- |
| Model | `model` | One | 19 | Flowing rich text (9) · Blocks (2) · Markdown with live preview (7) · Structured source (1) · Free-form containers (0) · Free-form canvas (0) |
| Access | `access` | Many | 11 | Ribbon or toolbar (10) · Floating selection toolbar (0) · Slash commands (0) · Markdown shortcuts while typing (0) · Keyboard shortcuts (7) |
| Page model | `page` | One | 17 | Paginated print layout (3) · Pageless (5) · Fixed reading column (5) · Source beside preview (4) |
| Navigation aids | `navAids` | Many | 19 | None (13) · Outline sidebar (6) · Minimap (0) · Table of contents block (0) |
| Tracking | `tracking` | One | 14 | None (11) · Track changes (0) · Suggestion mode (0) · Version history (3) |
| Assistance | `assistance` | Many | 0 | Spelling and grammar (0) · Rewrite suggestions (0) · Continue writing (0) · Summarize and restructure (0) |
| Modes | `modes` | One | 12 | Standard (10) · Focus mode (2) · Read mode (0) · Typography settings (0) |

## node-editor

**Node editor** · pattern

Building logic or data flow by connecting nodes through typed ports.

**Counting unit** — One node editor.

| Dimension | Key | Selection | Coded | Permitted values (current regions) |
| --- | --- | --- | ---: | --- |
| Semantics | `semantics` | One | 2 | Dataflow (0) · Control flow (0) · Workflow automation (2) · State machine (0) · Model pipeline (0) |
| Encapsulation | `encapsulation` | One | 3 | Flat graph (0) · Frames (3) · Subgraphs as nodes (0) · Reusable functions (0) |
| Content | `content` | Many | 3 | Title and ports (2) · Inline parameter controls (1) · Live preview (0) · Values on edges (0) · Step summary (1) |
| Arrangement | `arrangement` | One | 3 | Free placement (0) · Snap to grid (0) · Auto-arranged (1) · Linear steps (2) |
| Edge routing | `edges` | One | 5 | Curves (3) · Orthogonal (0) · Straight (2) |
| Add by | `add` | Many | 0 | Library sidebar (0) · Search at the cursor (0) · Drag from a port (0) · Generate a subgraph (0) |
| Feedback | `feedback` | Many | 1 | None (0) · Per-node status (1) · Values on hover (0) · Error highlighting (0) |

## timeline-editor

**Timeline editor** · pattern

Composing time-based media by arranging clips on tracks against a time axis.

**Counting unit** — One timeline editor.

| Dimension | Key | Selection | Coded | Permitted values (current regions) |
| --- | --- | --- | ---: | --- |
| Track model | `tracks` | One | 5 | Fixed tracks (2) · Magnetic storyline (3) · One main track (0) · Storyboard (0) |
| Nesting | `nesting` | One | 5 | Flat (5) · Nested sequences (0) · Linked audio and video (0) · Groups (0) |
| Representation | `representation` | Many | 4 | Name (4) · Filmstrip thumbnails (0) · Waveforms (3) · Colour labels (3) · Transcript text (3) · Keyframes on property rows (0) |
| Operations | `operations` | Many | 4 | Blade cut (4) · Ripple (0) · Slip and slide (0) · Delete words (3) |
| Navigation | `navigation` | Many | 5 | Scrub the playhead (4) · Zoom the timeline (4) · J, K, L shuttle (0) · Markers (3) |
| Automation | `automation` | One | 5 | Manual (2) · Auto-captions (3) · Remove filler words and silences (0) · Edit from a script (0) · Auto-assemble (0) · Auto-assemble from media (0) |

## delegate-ai

**Delegate to AI** · archetype

Hand a model a goal, then steer, verify and accept its work—keeping intent, progress and provenance visible enough to trust or reject the result.

**Counting unit** — One delegation episode from intent through acceptance.

| Dimension | Key | Selection | Coded | Permitted values (current regions) |
| --- | --- | --- | ---: | --- |
| Handoff | `handoff` | Many | 4 | Chat prompt (4) · Inline in the editor (0) · Structured brief (0) · Voice (0) · Selection as context (0) |
| Initiative | `initiative` | One | 1 | Person asks each turn (1) · Model proposes next actions (0) · Autonomous multi-step agent (0) · Mixed: person approves steps (0) |
| Verification | `verification` | Many | 0 | Raw output only (0) · Citations and sources (0) · Diffs before apply (0) · Provenance badges (0) · Tests or previews (0) |
| Scope | `scope` | One | 0 | Whole response (0) · Selected span (0) · File or project patch (0) · Variant among alternatives (0) |

## agent-run

**Agent run** · pattern

A goal-directed model session that plans and executes multiple steps with tools, while the person monitors, interrupts, approves and reviews the resulting changes.

**Counting unit** — One goal-directed run with its trace and approvals.

| Dimension | Key | Selection | Coded | Permitted values (current regions) |
| --- | --- | --- | ---: | --- |
| Brief | `brief` | Many | 7 | Natural-language goal (7) · Checklist of acceptance criteria (0) · Repo or workspace context (4) · Tool allowlist (0) · Budget or step limit (3) |
| Structure | `structure` | One | 7 | Linear trace (4) · Plan then execute (3) · DAG of subagents (0) · Single tool loop (0) · Human-in-the-loop graph (0) |
| Control | `control` | Many | 7 | Start from a prompt (7) · Continue / redirect mid-run (3) · Pause for approval (2) · Stop immediately (0) · Schedule or retry (3) |
| Lifecycle | `lifecycle` | One | 4 | Seconds, few tools (1) · Minutes with live trace (3) · Long-running background job (0) · Persistent memory across runs (0) · Expires without heartbeat (0) |
| Feedback | `feedback` | Many | 7 | Streaming step log (4) · File diffs as they land (0) · Screenshots of a computer (0) · Todo checklist progress (3) · Errors and retries (3) · Live preview of the artifact (2) · Cost and usage meter (0) |
| Approvals | `approvals` | One | 5 | Fully autonomous until done (0) · Approve each tool call (0) · Approve only destructive steps (0) · Approve final diff only (3) · Policy-based auto-approve (0) · Approve at milestones (2) · Approve the plan (0) |

## ai-chat

**AI chat** · pattern

A turn-taking conversation with a model where prompts and replies accumulate, and the person steers by following up, editing context or starting anew.

**Counting unit** — One chat thread with its composer and context bindings.

| Dimension | Key | Selection | Coded | Permitted values (current regions) |
| --- | --- | --- | ---: | --- |
| Turn content | `turnContent` | Many | 22 | Plain text (2) · Markdown with code (21) · Citations (4) · Tool call traces (4) · Generated media (0) · Structured cards (1) · Spoken reply (0) |
| Composition | `composition` | One | 26 | Linear thread (23) · Branching conversation tree (0) · Thread plus artifacts panel (3) · Multi-agent transcript (0) · Ephemeral single-turn (0) |
| Invoke by | `invokeBy` | Many | 28 | Text field submit (28) · Voice input (6) · Attach file or image (5) · Slash or mention tools (0) · Suggestion chip (5) |
| Flow | `flow` | One | 7 | Strict turn-taking (3) · Stop and regenerate (3) · Edit prior prompt and fork (0) · Continue in background (0) · Hand off to an agent run (1) · Barge-in (0) · Barge-in duplex (0) · Hand off to a person (0) |
| Feedback | `feedback` | Many | 0 | Streaming tokens (0) · Stop button (0) · Citations inline (0) · Confidence or hedging cues (0) · Thumbs and free-text feedback (0) |
| Scope | `scope` | One | 17 | This thread only (8) · Project knowledge (2) · Connected apps (0) · Live page or selection (7) · Organization memory (0) |

## generative-variations

**Generative variations** · pattern

A model produces multiple candidate outputs for one brief so a person can compare, pick, remix or regenerate along chosen dimensions.

**Counting unit** — One generation set from one brief.

| Dimension | Key | Selection | Coded | Permitted values (current regions) |
| --- | --- | --- | ---: | --- |
| Representation | `representation` | One | 4 | Image thumbnail (0) · Text alternative (0) · Layout or frame (4) · Code or config snippet (0) · Audio or video take (0) |
| Set form | `setForm` | One | 4 | Flat grid of N (1) · Ranked list (0) · Dimension axes (3) · Parent with remix children (0) · Single slot replace (0) |
| Layout | `layout` | One | 1 | Uniform grid (1) · Carousel (0) · Side-by-side pair (0) · Scatter by attributes (0) · Stacked with expand (0) |
| Controls | `controls` | Many | 3 | Prompt and parameters (0) · Vary strong / subtle (0) · Lock some attributes (0) · Pick winners to breed (0) · Natural-language restyle (3) |
| Selection | `selection` | One | 4 | Pick one to upscale (0) · Multi-select to keep (3) · Blend selected (0) · Apply to canvas (1) · Reject all and rerun (0) |
| Feedback | `feedback` | Many | 4 | Job id and seed (3) · Parameter chips (3) · Parent linkage (0) · Safety or filter flags (0) · None shown (1) |

## inline-suggestion

**Inline suggestion** · pattern

Model-proposed continuation or edit shown inside the artifact at the caret or selection, accepted, cycled or dismissed without leaving the editor.

**Counting unit** — One inline proposal episode at a caret or selection.

| Dimension | Key | Selection | Coded | Permitted values (current regions) |
| --- | --- | --- | ---: | --- |
| Content | `content` | One | 0 | Ghost continuation (0) · Multi-line block (0) · Replacement of a selection (0) · Structured patch hunk (0) · Non-code completion (0) |
| Placement | `placement` | One | 0 | Inline ghost at caret (0) · Beside the line (0) · Diff overlay on selection (0) · Floating rewrite card (0) · Status-bar only (0) |
| Trigger | `trigger` | Many | 0 | As you type (0) · Explicit shortcut (0) · On pause (0) · On selection command (0) · Suppress in this file (0) |
| Accept flow | `acceptFlow` | One | 0 | Tab to accept all (0) · Word-by-word accept (0) · Cycle alternatives (0) · Edit before accept (0) · Dismiss and learn-not (0) · Apply then revert (0) |
| Initiative | `initiative` | One | 0 | Only when asked (0) · Opportunistic while typing (0) · Proactive multi-file next edit (0) · Off unless enabled per language (0) |
| Feedback | `feedback` | Many | 0 | Visual ghost styling (0) · Provider label (0) · No cue until hover (0) · Why this suggestion (0) · Blocked by policy banner (0) |

## ai-provenance

**AI provenance** · component

Visible markers of what a model produced, from which sources or tools, so a person can judge trust, reuse and responsibility.

**Counting unit** — One provenance record for one AI-produced span or object.

| Dimension | Key | Selection | Coded | Permitted values (current regions) |
| --- | --- | --- | ---: | --- |
| Disclosure | `disclosure` | Many | 13 | AI-generated badge (5) · Model identity (6) · Citations (3) · Tool calls used (3) · Human vs AI edit mix (0) · Training-data unknown (0) · Verification highlighting (0) |
| Placement | `placement` | One | 11 | Inline beside the span (6) · Header of a reply (2) · Footnote citations (3) · Hover card (0) · Watermark on media (0) |
| Open by | `openBy` | Many | 11 | Click citation (4) · Expand tool trace (4) · Hover for snippet (0) · Open audit panel (3) · Copy provenance bundle (0) |
| Trust cues | `trustCues` | Many | 13 | Source count (3) · Conflict among sources (3) · Unverified claim mark (8) · Policy blocked (2) · Stale retrieval time (0) · Blanket disclaimer (2) |

## prompt-input

**Prompt input** · component

The control where a person enters or edits the instruction, context and attachments sent to a model.

**Counting unit** — One composer instance bound to one model session.

| Dimension | Key | Selection | Coded | Permitted values (current regions) |
| --- | --- | --- | ---: | --- |
| Content | `content` | Many | 23 | Plain prompt (23) · Mentions of files or symbols (0) · Attached images or docs (6) · Hidden system preamble (0) · Parameter flags (2) |
| Layout | `layout` | One | 23 | Bottom sticky composer (14) · Inline caret popover (0) · Modal brief (0) · Sidebar composer (7) · Voice-first with transcript (0) · Centred hero box (2) · Terminal prompt line (0) |
| Submit by | `submitBy` | Many | 24 | Enter key (9) · Click send (23) · Push to talk (3) · Queue while running (0) · Schedule send (0) · Open mic (0) |
| Assistance | `assistance` | Many | 16 | None (3) · Placeholder examples (12) · Rewrite my prompt (0) · Suggestion chips (4) · Template slots (0) |

## suggestion-chips

**Suggestion chips** · component

Compact, tappable proposed prompts or next actions that fill or refine the composer when selected.

**Counting unit** — One chip set bound to one composer or reply.

| Dimension | Key | Selection | Coded | Permitted values (current regions) |
| --- | --- | --- | ---: | --- |
| Content | `content` | One | 3 | Full starter prompt (1) · Follow-up question (0) · Constraint add-on (1) · Tool invocation (1) · Example query (0) |
| Placement | `placement` | One | 4 | Under the composer (0) · Above the composer (3) · After the last reply (1) · Empty-state gallery (0) · Inline in a sidebar (0) |
| On select | `onSelect` | One | 0 | Send immediately (0) · Fill composer for edit (0) · Append to current prompt (0) · Open a picker of variants (0) |
| Lifecycle | `lifecycle` | One | 3 | Static starters (3) · Refresh after each reply (0) · Dismissed per session (0) · Personalized over time (0) |

## enter-data

**Enter and edit data** · archetype

Give a system structured information, have it checked, and correct it — from a single field to a multi-page application.

**Counting unit** — One data-entry task.

| Dimension | Key | Selection | Coded | Permitted values (current regions) |
| --- | --- | --- | ---: | --- |
| Organization | `organization` | One | 44 | Single field (7) · One page (28) · Sections (7) · Multi-step (0) · One question at a time (0) · Grid entry (2) |
| Modality | `modality` | Many | 44 | Typing (38) · Choosing from options (13) · Direct manipulation (2) · Voice dictation (0) · Camera scan (0) · Import or paste (4) |
| Prefill | `prefill` | One | 47 | Empty (31) · Defaults (15) · Autofill from a profile (1) · Extracted from a document (0) |
| Timing | `timing` | One | 15 | On submit (4) · On leaving a field (0) · While typing (2) · Asynchronous (0) · None (9) |
| Commit | `commit` | One | 41 | Explicit submit (37) · Autosave (4) · Draft, then publish (0) · Undo window (0) |

## form

**Form** · pattern

A set of labelled fields that collects structured data and submits it together.

**Counting unit** — One form.

| Dimension | Key | Selection | Coded | Permitted values (current regions) |
| --- | --- | --- | ---: | --- |
| Label placement | `labels` | One | 129 | Top-aligned (67) · Left-aligned (16) · Floating label (3) · Placeholder as label (42) · Conversational prompt (1) · Prompt bubble (0) |
| Columns | `columns` | One | 129 | Single column (84) · Multiple columns (39) · Sentence form (6) |
| Grouping | `grouping` | One | 130 | Flat (101) · Sections with headings (23) · Collapsible optional sections (6) · Split across pages (0) |
| Timing | `timing` | One | 10 | On submit (2) · On leaving a field (0) · While typing (0) · Asynchronous check (0) · None (8) |
| Error presentation | `errors` | Many | 11 | Inline under the field (8) · Summary linking to fields (7) · Field highlight (8) · Toast (0) |
| Prefill | `prefill` | One | 121 | Blank (56) · Smart defaults (56) · Browser autofill (1) · Extracted from a document (2) · From account profile (5) · Autofill from a profile (0) · Looked up from records (1) |
| Help | `help` | Many | 104 | None (58) · Hint text (34) · Format examples (13) · Tooltip help (10) · Why we ask (7) |
| Commit | `commit` | One | 120 | Submit button (108) · Autosave per field (6) · Save draft (0) · Review page before submit (5) · Save the file (1) |

## spreadsheet

**Spreadsheet** · pattern

A grid of cells holding values and formulas, where the person defines both the structure and the computation.

**Counting unit** — One sheet in use.

| Dimension | Key | Selection | Coded | Permitted values (current regions) |
| --- | --- | --- | ---: | --- |
| Cell content | `cells` | Many | 4 | Values (4) · Formulas (4) · Rich data types (0) · Smart chips (0) · Checkboxes and dropdowns (0) · Model-powered functions (0) · Action buttons (0) |
| Structure | `structure` | One | 3 | Free grid (1) · Tables inside the grid (2) · Linked sheets (0) · Typed records (0) · Tables on a canvas (0) · Tables in a canvas or document (0) |
| Encoding | `encoding` | Many | 5 | Plain values (2) · Conditional formatting (3) · In-cell bars and sparklines (0) · Floating charts (0) |
| Views | `views` | Many | 5 | Plain grid (2) · Frozen panes (3) · Personal filter views (0) · Grouped rows (3) · Non-grid views (0) |
| Concurrency | `concurrency` | One | 4 | Single-user file (1) · Real-time co-editing (3) · Comments and assignments (0) |
| Assistance | `assistance` | Many | 1 | None (1) · Autofill series (0) · Fill by example (0) · Formulas from natural language (0) · Cleanup suggestions (0) |

## wizard

**Wizard** · pattern

A multi-step flow that breaks a complex task into ordered screens, often branching on earlier answers.

**Counting unit** — One multi-step flow.

| Dimension | Key | Selection | Coded | Permitted values (current regions) |
| --- | --- | --- | ---: | --- |
| Sequence | `sequence` | One | 17 | Fixed linear (14) · Branching (0) · Task list (3) · Adaptive skipping (0) |
| Resumability | `resume` | One | 8 | One sitting (0) · Save and return (5) · Automatic resume (3) |
| Progress | `progress` | One | 18 | None (0) · Stepper with titles (15) · Percentage bar (0) · Task list with status (3) · Step counter (0) |
| Density | `density` | One | 19 | One thing per page (2) · Grouped questions (8) · Whole sections (9) |
| Presentation | `presentation` | One | 19 | Full page (16) · Modal (0) · Inline accordion (3) · Conversational (0) |
| Review | `review` | One | 13 | No review (0) · Summary page with change links (1) · Running summary (12) |
| Assistance | `assistance` | One | 13 | None (0) · Recommended answers (13) · Interview that fills steps (0) |

## autocomplete

**Autocomplete** · component

Suggestions that appear as a person types, completing or replacing the input.

**Counting unit** — One autocomplete input.

| Dimension | Key | Selection | Coded | Permitted values (current regions) |
| --- | --- | --- | ---: | --- |
| Types | `types` | Many | 15 | Query completions (3) · Entities with images (0) · Recent inputs (0) · Commands (2) · People (0) · Text continuation (0) · Places and addresses (5) · Records or entities (5) · Code symbols (0) · Symbols in scope (0) |
| Source | `source` | One | 3 | Prefix match (3) · Popular queries (0) · Personal history (0) · Model prediction (0) |
| Presentation | `presentation` | One | 25 | Dropdown list (23) · Ghost text inline (0) · Grouped sections (2) · Full screen on mobile (0) · Suggestion bar (0) |
| Accept by | `accept` | Many | 3 | Click (3) · Enter (0) · Tab (0) · Arrow keys (0) |
| Freedom | `freedom` | One | 23 | Must choose (8) · Free text allowed (15) · Creates new values (0) |

## choice-control

**Choice control** · component

A control for picking one or several options from a known set.

**Counting unit** — One choice control.

| Dimension | Key | Selection | Coded | Permitted values (current regions) |
| --- | --- | --- | ---: | --- |
| Cardinality | `cardinality` | One | 614 | Single choice (416) · Multiple choice (54) · On or off (144) · Ranked order (0) |
| Form | `form` | One | 619 | Radio list (40) · Checkbox list (100) · Dropdown select (171) · Segmented control (144) · Switch (75) · Chips (46) · Option cards (43) |
| Option content | `option` | Many | 606 | Label only (495) · Label and description (62) · Icon or image (98) · Price or consequence (13) · Recommended badge (7) |
| Timing | `timing` | One | 452 | Immediately (400) · On submit (37) · Previewed (15) |
| Large sets | `largeSets` | One | 403 | Show all (355) · Scrolling list (31) · Searchable select (7) · Show more (10) |

## color-picker

**Colour picker** · component

A control for choosing a colour, by sight, by value or by name.

**Counting unit** — One colour picker.

| Dimension | Key | Selection | Coded | Permitted values (current regions) |
| --- | --- | --- | ---: | --- |
| Form | `form` | One | 29 | Swatch palette (18) · Area and hue strip (7) · Colour wheel (0) · Channel sliders (0) · Value field (4) · Palette bars with regenerate (0) |
| Model | `model` | One | 25 | RGB or hex (18) · HSL or HSB (4) · OKLCH (0) · Named tokens (3) · CMYK (0) |
| Helpers | `helpers` | Many | 1 | Recent colours (0) · Document colours (0) · Eyedropper (1) · Contrast check (0) · Harmonies (0) |
| Target | `target` | One | 29 | One object (15) · Selection with mixed values (0) · A token used everywhere (3) · The active tool or brush (11) |

## date-picker

**Date picker** · component

A control for choosing a date, a time or a range of dates.

**Counting unit** — One picker.

| Dimension | Key | Selection | Coded | Permitted values (current regions) |
| --- | --- | --- | ---: | --- |
| Presentation | `presentation` | One | 35 | Calendar popover (13) · Inline calendar (4) · Scroll wheels (0) · Formatted text field (11) · Natural language (0) · Dropdowns per part (2) · Week strip with paging (5) |
| Selection | `selection` | One | 36 | Single date (16) · Range (15) · Date and time (3) · Several dates (0) · Flexible (0) · Recurring rule (2) |
| Annotations | `annotations` | Many | 15 | None (9) · Unavailable days disabled (5) · Price per day (0) · Busy indicators (3) · Holidays (0) |
| Opened by | `openBy` | One | 36 | Focusing the field (12) · Calendar icon (16) · Always visible (8) |
| Locale | `locale` | Many | 11 | Week start (7) · Date format (4) · Calendar system (0) |

## file-upload

**File upload** · component

Handing files to a system: choosing them, sending them and seeing that they arrived.

**Counting unit** — One upload control.

| Dimension | Key | Selection | Coded | Permitted values (current regions) |
| --- | --- | --- | ---: | --- |
| Entry | `entry` | Many | 39 | Browse button (36) · Drag-and-drop zone (13) · Paste (0) · Camera capture (0) · Cloud import (1) · Automatic sync (0) · Automatic from the device (0) |
| Progress | `progress` | One | 3 | None (3) · Per-file progress (0) · Background with notification (0) · Resumable (0) · Overall progress (0) |
| Multiplicity | `multiplicity` | One | 35 | Single file (30) · Multiple files (4) · Folders (1) |
| Preview | `preview` | One | 13 | Filename (10) · Thumbnail (1) · Extracted contents (2) |
| Checks | `checks` | One | 3 | After upload (0) · Before upload (3) · Scanned (0) |

## inline-edit

**Inline edit** · component

Editing a value where it is displayed, without a separate form.

**Counting unit** — One editable value.

| Dimension | Key | Selection | Coded | Permitted values (current regions) |
| --- | --- | --- | ---: | --- |
| Enter by | `enter` | One | 22 | Click (7) · Double-click (0) · Pencil on hover (3) · Always editable (12) |
| Commit | `commit` | One | 5 | On leaving the field (0) · Enter saves, Escape cancels (2) · Save and cancel buttons (3) · Every keystroke (0) |
| Saved state | `saved` | One | 2 | Nothing (0) · Saved indicator (2) · Undo toast (0) · Conflict warning (0) |
| Unit | `unit` | One | 22 | One field (17) · Whole row (4) · Many cells (1) |

## rating

**Rating** · component

An input for expressing quality or preference on a scale.

**Counting unit** — One rating input.

| Dimension | Key | Selection | Coded | Permitted values (current regions) |
| --- | --- | --- | ---: | --- |
| Scale | `scale` | One | 34 | Thumbs (0) · Two-level thumbs (0) · Five stars (34) · Numeric 1–10 (0) · Emoji faces (0) |
| Context | `context` | Many | 34 | Rating only (27) · Written review (7) · Aspect ratings (0) · Photos (0) · Quick tags (0) · Reason or compliment tags (0) |
| Moment | `moment` | One | 4 | On demand (4) · After completion (0) · Periodic survey (0) |
| Visibility | `visibility` | One | 35 | Private preference (2) · Public review (7) · Aggregate only (26) |

## slider

**Slider** · component

A control for choosing a value or range by dragging along a track.

**Counting unit** — One slider.

| Dimension | Key | Selection | Coded | Permitted values (current regions) |
| --- | --- | --- | ---: | --- |
| Values | `values` | One | 91 | Single value (75) · Range (13) · Discrete steps (3) |
| Labels | `labels` | Many | 82 | None (27) · Minimum and maximum (18) · Current value (39) · Tick marks (10) · Distribution behind the track (16) |
| Scale | `scale` | One | 75 | Linear (71) · Logarithmic (0) · Custom breakpoints (4) |
| Precision | `precision` | Many | 56 | Drag only (35) · Paired number field (16) · Arrow keys (7) · Slow scrubbing (0) · Scrub the label (0) |

## tag-input

**Tag input** · component

An input that turns typed or chosen values into removable tokens.

**Counting unit** — One token field.

| Dimension | Key | Selection | Coded | Permitted values (current regions) |
| --- | --- | --- | ---: | --- |
| Token content | `token` | Many | 8 | Text (8) · Avatar (0) · Colour (2) · Validation state (0) |
| Vocabulary | `vocabulary` | One | 5 | Free creation (2) · Existing values only (3) · Create with confirmation (0) |
| Create by | `create` | Many | 1 | Enter (1) · Comma (0) · Pasting a list (0) · Choosing a suggestion (0) · Space (0) |
| Overflow | `overflow` | One | 5 | Wrap (5) · Scroll on one line (0) · Collapse with a count (0) · Stacked list (0) · Stacked list of rows (0) |

## text-field

**Text field** · component

A single- or multi-line input for typed text, together with its label, help and validation.

**Counting unit** — One field.

| Dimension | Key | Selection | Coded | Permitted values (current regions) |
| --- | --- | --- | ---: | --- |
| Supporting content | `supporting` | Many | 490 | Label (216) · Placeholder (373) · Hint text (42) · Character counter (13) · Prefix or suffix (94) · Clear button (15) · Format examples (16) · Reveal toggle (12) |
| Validation | `validation` | One | 126 | None (119) · On leaving the field (0) · While typing (6) · Strength meter (0) · On submit (1) |
| Style | `style` | One | 567 | Outlined (444) · Filled (68) · Underline only (16) · Borderless inline (39) |
| Assistance | `assistance` | Many | 129 | None (117) · Autofill (2) · Suggestions (10) · Autocorrect and prediction (0) · Rewrite (0) |
| Input type | `inputType` | One | 486 | Plain (410) · Specialized keyboard (47) · Masked format (0) · Forgiving format (6) · Obscured entry (23) |

## explore-space

**Explore space** · archetype

Understand, navigate and select within a spatial world — geographic, diagrammatic, seating or three-dimensional — where position itself carries meaning.

**Counting unit** — One spatial viewport over one world (a product may host several worlds).

| Dimension | Key | Selection | Coded | Permitted values (current regions) |
| --- | --- | --- | ---: | --- |
| Projection | `projection` | One | 7 | Cartographic map (6) · Schematic diagram (1) · 2D plan (0) · Infinite canvas (0) · 3D scene (0) · XR situated (0) |
| Scale behaviour | `scaleBehaviour` | One | 6 | Discrete zoom levels (1) · Continuous zoom (2) · Semantic zoom (3) · Fixed scale (0) |
| Move by | `moveBy` | Many | 6 | Pan and drag (6) · Zoom gestures (6) · Search to a place (5) · Orbit / rotate (1) · Follow a route (0) · Teleport / jump cuts (0) · Locomotion (0) · Move your body (0) |
| Marks and layers | `marksLayers` | Many | 7 | Points of interest (5) · Paths and regions (6) · Live positions (0) · Selectable units (0) · Annotations by people (0) · Imagery / photogrammetry (0) · Authored objects (1) · Placed models (0) · Continuous field (0) |
| Selection model | `selectionModel` | One | 6 | Tap mark for detail (6) · Multi-select region (0) · Hover inspect (0) · Enter / immersive focus (0) |

## map-explorer

**Map explorer** · pattern

A pannable, zoomable geographic map with layers of places, routes or data, used to find, compare and open things in the world.

**Counting unit** — One map viewport with its active layers and coupled list/detail, if any.

| Dimension | Key | Selection | Coded | Permitted values (current regions) |
| --- | --- | --- | ---: | --- |
| Basemap | `basemap` | One | 35 | Streets (4) · Satellite / aerial (13) · Terrain (3) · Transit schematic emphasis (4) · Minimal / light (11) |
| Overlay types | `overlays` | Many | 43 | POI pins (40) · Clusters at low zoom (2) · Routes and polylines (32) · Choropleth / heat (13) · Live traffic or vehicles (9) · User-generated marks (10) |
| Navigation | `mapNav` | Many | 40 | Drag pan (33) · Pinch / scroll zoom (33) · Rotate and tilt (22) · Recenter on me (5) · Search and fly-to (12) · Bounds fit to results (6) |
| Coupling | `coupling` | One | 43 | Map only (16) · Synchronized list + map (9) · Detail card over map (17) · Split indoor + outdoor (0) · Directions panel takes over (1) |
| Mark design | `markDesign` | Many | 36 | Category icon (28) · Price or value label (0) · Colour of a metric (13) · Size by magnitude (8) · Selected elevation (5) · Availability shading (0) |
| Narrowing | `mapNarrowing` | Many | 14 | Category chips (9) · Faceted filters (2) · Draw a search area (0) · Time of day / live (4) · Saved lists only (0) |
| Adaptation | `mapAdapt` | Many | 42 | Follow user while navigating (0) · Offline packs (0) · Compact mobile sheet (0) · Desktop side panel (39) · Dark / night style (24) |

## object-viewer-3d

**3D object viewer** · pattern

A three-dimensional model presented for inspection — orbit, pan, zoom and sometimes explode or cross-section — to understand form, fit or configuration.

**Counting unit** — One model in one viewer session (including AR placement if offered).

| Dimension | Key | Selection | Coded | Permitted values (current regions) |
| --- | --- | --- | ---: | --- |
| Model content | `modelContent` | Many | 8 | Single mesh beauty shot (0) · Part hierarchy / BOM (3) · Measurements and PMI (0) · Hotspot callouts (3) · Configured variants (0) · Scientific overlays (3) |
| Appearance modes | `appearanceModes` | Many | 8 | Realistic materials (4) · Wireframe / x-ray (0) · Exploded view (0) · Section plane (3) · AR in the room (0) · Abstract representation (4) |
| Controls | `cameraControls` | Many | 2 | Orbit drag (1) · Turntable auto-spin (0) · Zoom to cursor / pinch (1) · Pan (1) · Preset cameras (1) · Walkthrough / first person (1) · XR grab and scale (0) · Move the device (0) |
| Selection | `partSelection` | One | 8 | Whole-object only (3) · Click part for properties (5) · Hotspot anchors only (0) · Linked BOM table (0) · Configure then refresh (0) |
| Chrome | `viewerChrome` | One | 10 | Full-bleed with floating tools (8) · Side BOM + view (2) · Thumbnail strip of cameras (0) · Inline in a product gallery (0) · Immersive fullscreen / XR (0) |
| Loading | `modelLoading` | One | 4 | Single download then view (0) · Progressive LOD (4) · Streamed tiles (0) · Placeholder then enhance (0) |
| Guidance | `sceneGuidance` | One | 10 | Free explore (8) · Guided tour of hotspots (2) · Assisted find a part (0) · AI explain this view (0) |

## seat-map

**Seat map** · pattern

A diagram of a venue’s seats or sections where people browse availability and price, then select one or more seats to book.

**Counting unit** — One venue inventory map for one event or voyage leg.

| Dimension | Key | Selection | Coded | Permitted values (current regions) |
| --- | --- | --- | ---: | --- |
| Per-seat info | `perSeatInfo` | Many | 2 | Available vs taken (2) · Price tier colour (0) · Seat identifier (2) · View-from-seat photo (0) · Accessibility markers (0) · Bundle or package badge (0) |
| Section summary | `sectionSummary` | One | 2 | Lowest price in section (0) · Availability count (0) · Sold-out grey (0) · No section aggregate (2) · Value score per section (0) |
| Hierarchy | `seatHierarchy` | One | 2 | Flat all seats (2) · Section then seats (0) · Deck / level tabs (0) · Ship or plane deck plans (0) · General admission regions (0) |
| Interact by | `seatInteract` | Many | 2 | Pan and zoom the SVG (0) · Tap section to zoom in (0) · Click seats to toggle (2) · Best-available button (0) · Filter then highlight (2) · Pinch on mobile (0) |
| Visual encoding | `seatEncoding` | Many | 2 | Tier colours (0) · Grey unavailable (2) · Heat of remaining (0) · Selected outline (2) · Hold countdown styling (0) |
| Constraints | `seatConstraints` | Many | 0 | Max quantity (0) · Must be contiguous (0) · Leave no single seats (0) · Accessible-only filter (0) · Resale vs primary inventory (0) |
| Hold | `seatHold` | One | 0 | Timed hold into checkout (0) · Release on navigate away (0) · Queue before map (0) · Request without hold (0) |

## zoomable-canvas

**Zoomable canvas** · pattern

An unbounded 2D plane of free-placed objects that is navigated by pan and zoom, used to organize, present or explore spatial arrangements of content.

**Counting unit** — One canvas document’s viewport and object set.

| Dimension | Key | Selection | Coded | Permitted values (current regions) |
| --- | --- | --- | ---: | --- |
| Object types | `objectTypes` | Many | 21 | Sticky notes and text (9) · Shapes and connectors (20) · Frames / artboards (14) · Embedded files and media (3) · Live app regions (0) · AI-generated clusters (0) |
| Level-of-detail | `lod` | One | 18 | Constant detail (17) · Semantic zoom (1) · Frame as portal (0) · Thumbnailify when small (0) |
| Structure | `canvasStructure` | One | 22 | Free placement (4) · Frames as regions (8) · Graph with edges (10) · Aligned grid or columns (0) · Sections owned by people (0) |
| Navigate by | `canvasNav` | Many | 17 | Hand tool / middle-drag pan (10) · Scroll-wheel zoom to cursor (4) · Zoom to selection / fit (10) · Minimap jump (6) · Follow someone’s view (0) · Deep-link to a region (0) |
| Chrome | `canvasChrome` | Many | 15 | Floating toolbars (15) · Side property inspector (2) · Minimap corner (3) · Presentation / spotlight mode (0) · Grid and rulers (7) |
| Presence | `canvasPresence` | Many | 0 | Live cursors (0) · Viewport avatars (0) · Comments pinned in space (0) · Follow and present (0) · Async trails (0) |
| Mode | `canvasMode` | One | 22 | Authoring (13) · Facilitation (0) · Read-only explore (8) · AI-laid-out then edit (0) · Guided path (1) |

## guide

**Guide and onboard** · archetype

Learn a system while using it: first-run introductions, help at the moment of a question, and support when stuck.

**Counting unit** — One guidance system.

| Dimension | Key | Selection | Coded | Permitted values (current regions) |
| --- | --- | --- | ---: | --- |
| Trigger | `trigger` | Many | 14 | First run (7) · Reaching a feature (0) · On request (7) · Detected struggle (0) · Help search (0) |
| Placement | `placement` | One | 13 | Overlay tour (1) · Anchored tooltip (0) · Side panel (0) · Separate help site (6) · Inside empty states (6) · Live session (0) |
| Progression | `progression` | One | 13 | Linear tour (8) · Checklist of tasks (3) · Disclosure over time (0) · Just in time only (2) |
| Guide | `guide` | One | 18 | Static content (14) · Interactive walkthrough (3) · Human support (1) · AI assistant (0) |
| Adaptation | `adaptation` | One | 18 | Same for everyone (15) · Skippable for experts (3) · Adapts to demonstrated skill (0) · By role (0) |

## contextual-help

**Contextual help** · pattern

Explanations available where a question arises, without leaving the task.

**Counting unit** — One help system.

| Dimension | Key | Selection | Coded | Permitted values (current regions) |
| --- | --- | --- | ---: | --- |
| Access | `access` | Many | 75 | Info icon (26) · Help panel link (36) · Shortcut sheet (9) · Searchable help menu (2) · Assistant chat (1) · Hover (0) · The control itself (13) |
| Content | `content` | Many | 94 | Definitions (43) · Step instructions (46) · Video (0) · Links to documentation (30) · Community answers (0) · Shortcut reference (32) |
| Placement | `placement` | One | 93 | Popover at the field (16) · Side panel beside the task (12) · Overlay (9) · New tab (11) · Inline with the field (2) · Inline static text (43) |
| Proactivity | `proactivity` | One | 102 | On request (37) · Suggested when stuck (6) · Always-visible hints (59) |
| Relevance | `relevance` | One | 100 | Page (37) · Field (24) · The person’s current state (20) · Whole product (19) |

## onboarding-tour

**Onboarding tour** · pattern

A sequence of screens or coach marks that introduces a product’s key features on first use.

**Counting unit** — One tour.

| Dimension | Key | Selection | Coded | Permitted values (current regions) |
| --- | --- | --- | ---: | --- |
| Form | `form` | One | 15 | Welcome screens (4) · Coach marks (2) · Hotspots (0) · Checklist panel (9) · Sample content (0) · Live session (0) |
| Progression | `progression` | One | 11 | Linear, forced (0) · Linear, skippable (3) · Self-paced checklist (7) · Spread over days (1) |
| Action | `action` | One | 12 | Read and continue (4) · Do the real action (8) · Sandbox with sample data (0) |
| Personalization | `personalization` | One | 10 | Same for all (7) · Branch by a role question (0) · Adapts to what was already done (3) |
| Re-access | `reaccess` | One | 11 | Once only (1) · Replay from help (2) · Resume where left (8) |

## empty-state

**Empty state** · component

What a view shows when it has nothing in it yet, or when nothing matches.

**Counting unit** — One empty state.

| Dimension | Key | Selection | Coded | Permitted values (current regions) |
| --- | --- | --- | ---: | --- |
| Cause | `cause` | One | 70 | First use (56) · No results (6) · Cleared (1) · No access or error (7) |
| Content | `content` | Many | 64 | Illustration (17) · Explanation (60) · Create action (15) · Templates or samples (4) · Tips (9) |
| Starters | `starters` | One | 71 | None (68) · Templates (1) · Sample data (1) · Generated from a prompt (0) · Recommendations (0) · Suggested items (1) |
| Recovery | `recovery` | One | 66 | None (44) · Clear filters (0) · Create the first item (14) · Import (6) · Suggested searches (1) · Request access (1) · Try another query (0) |

## tooltip

**Tooltip** · component

A short label or explanation that appears on hover or focus.

**Counting unit** — One tooltip.

| Dimension | Key | Selection | Coded | Permitted values (current regions) |
| --- | --- | --- | ---: | --- |
| Trigger | `trigger` | Many | 66 | Hover (65) · Keyboard focus (2) · Long-press (0) · Info icon click (1) |
| Timing | `timing` | One | 34 | Delayed (1) · Instant after the first (0) · Until the pointer leaves (33) · Timed (0) · Until dismissed (0) |
| Content | `content` | One | 59 | Label (40) · Label and shortcut (4) · Rich content (14) · Why it is disabled (1) |
| Placement | `placement` | One | 55 | Above (11) · Auto-flip (1) · Following the pointer (17) · Beside (8) · Below (18) |

## monitor

**Monitor and get notified** · archetype

Keep track of changing state, and be interrupted only when it matters.

**Counting unit** — One monitoring experience.

| Dimension | Key | Selection | Coded | Permitted values (current regions) |
| --- | --- | --- | ---: | --- |
| Signal type | `signal` | Many | 28 | Metrics (14) · Events (3) · Object status (15) · People’s activity (0) · External conditions (5) |
| Surface | `surface` | Many | 26 | Dashboard (21) · Notification list (2) · Badge on navigation (7) · Ambient indicator (1) · Interruptive alert (0) · On the object (2) · In-app banner (3) |
| Timing | `timing` | One | 22 | Real time (18) · Batched digest (2) · Scheduled (0) · On threshold crossing (2) |
| Definition | `definition` | One | 26 | System defaults (24) · Person’s rules and thresholds (2) · Learned importance (0) · Anomaly detection (0) |
| Severity | `severity` | One | 23 | None (17) · Status colour with icon and label (6) · Levels (0) · Escalation over time (0) |
| Granularity | `granularity` | One | 30 | Per object (18) · Per group (0) · Summary (11) · Global health (1) |

## activity-log

**Activity log** · pattern

A time-ordered record of what happened to an object or account, and who did it.

**Counting unit** — One activity record view.

| Dimension | Key | Selection | Coded | Permitted values (current regions) |
| --- | --- | --- | ---: | --- |
| Detail | `detail` | One | 42 | One-line summary (28) · Before and after values (3) · Full diff (4) · Expandable groups (7) |
| Subject | `subject` | One | 43 | One object (15) · A workspace (14) · The person’s own (11) · The whole system (3) |
| Aggregation | `aggregation` | One | 40 | Every event (24) · Consecutive edits collapsed (6) · Daily digests (6) · Merged with comments (4) |
| Presentation | `presentation` | One | 40 | Vertical timeline (33) · Filterable table (1) · Sidebar in a detail view (6) · Calendar heatmap (0) |
| Actions | `actions` | One | 38 | Read-only (36) · Restore a version (0) · Revert one event (0) · Replay (0) · Erase the record (2) |

## dashboard

**Dashboard** · pattern

Several metrics and states on one view, arranged to be scanned at a glance and drilled into.

**Counting unit** — One dashboard.

| Dimension | Key | Selection | Coded | Permitted values (current regions) |
| --- | --- | --- | ---: | --- |
| Widget types | `widgets` | Many | 89 | KPI tiles (73) · Time-series charts (55) · Tables (43) · Maps (6) · Status lists (32) · Narrative text (29) · Categorical charts (41) · Control widgets (17) · Categorical chart (0) |
| Purpose | `purpose` | One | 96 | Strategic decisions (11) · Operational decisions (45) · Organizational awareness (9) · Motivation and learning (31) |
| Arrangement | `arrangement` | One | 98 | Fixed grid (71) · Free-form canvas (0) · Single scrolling column (26) · Story layout (1) |
| Density | `density` | One | 80 | A few glanceable tiles (54) · Dense wall (23) · Adaptive (3) |
| Linking | `linking` | One | 90 | Independent (48) · Global filters (30) · Cross-filtering (8) · Drill-through (4) |
| Refresh | `refresh` | One | 68 | Static snapshot (9) · Periodic refresh (1) · Live stream (8) · On visit (50) |
| Alerting | `alerting` | One | 87 | None (52) · Threshold colours (28) · Alerts on panels (0) · Event annotations on charts (7) |
| Ownership | `ownership` | One | 73 | Personal (55) · Shared read-only (17) · Team-editable (1) · Forkable copies (0) |

## notification-center

**Notification center** · pattern

A collected list of notifications from many sources, reviewed and cleared after the fact.

**Counting unit** — One notification surface.

| Dimension | Key | Selection | Coded | Permitted values (current regions) |
| --- | --- | --- | ---: | --- |
| Grouping | `grouping` | One | 12 | Chronological list (8) · By app (0) · By object (4) · Priority sections (0) |
| Filtering | `filtering` | One | 9 | Everything (5) · Per-source toggles (4) · Focus modes (0) · Summaries (0) |
| Clearing | `clearing` | One | 5 | Dismiss (0) · Mark done (0) · Expire (0) · Snooze (0) · Mark read (2) · Read on view (3) |
| Content | `content` | Many | 10 | Title and source (10) · Preview text (7) · Rich media (2) · Inline actions (4) · Reason (8) |
| Surface | `surface` | One | 12 | Pull-down shade (0) · Side panel (0) · Dedicated page (9) · Bell popover (3) |
| Bulk | `bulk` | Many | 8 | Clear all (0) · Clear a group (0) · Mark all read (2) · Filter by reason (6) |

## status-tracker

**Status tracker** · pattern

Showing where a process, order or journey is in its sequence of stages, and what happens next.

**Counting unit** — One tracked process.

| Dimension | Key | Selection | Coded | Permitted values (current regions) |
| --- | --- | --- | ---: | --- |
| Stages | `stages` | One | 4 | Fixed stages (3) · Stages with estimates (1) · Live location (0) · Exception branches (0) |
| Detail | `detail` | Many | 4 | Stage names (4) · Timestamps (0) · Estimated time (1) · Responsible party (1) · Map (0) |
| Presentation | `presentation` | One | 4 | Horizontal progress bar (1) · Vertical timeline (1) · Map with moving marker (0) · Lock-screen live activity (0) · Status statement (2) · Narrative status text (0) |
| Updates | `updates` | One | 2 | On visit (1) · Notification per stage (0) · Continuous live (1) |
| Exceptions | `exceptions` | One | 2 | Silent (2) · Explaining banner (0) · Options offered (0) |

## badge

**Badge** · component

A small indicator on another element showing a count or a status.

**Counting unit** — One badge rule.

| Dimension | Key | Selection | Coded | Permitted values (current regions) |
| --- | --- | --- | ---: | --- |
| Meaning | `meaning` | One | 826 | Count (298) · Dot (20) · Status (295) · Label (213) |
| Overflow | `overflow` | One | 317 | Exact count (315) · Capped (2) · Dot past a threshold (0) |
| Counting rule | `rule` | One | 157 | Everything unread (50) · Only mentions (0) · The person’s rule (1) · Pending actions (106) |
| Aggregation | `aggregation` | One | 743 | Per item (692) · Rolled up to parent (38) · App icon total (11) · Device total (2) |

## banner

**Banner** · component

A persistent message across a region or page about a condition that needs attention.

**Counting unit** — One banner instance.

| Dimension | Key | Selection | Coded | Permitted values (current regions) |
| --- | --- | --- | ---: | --- |
| Scope | `scope` | One | 117 | Whole app (30) · Page (43) · Section (43) · Field (1) |
| Severity | `severity` | One | 114 | Information (41) · Success (6) · Warning (55) · Critical (12) |
| Dismissal | `dismissal` | One | 80 | Not until resolved (20) · Dismissible (34) · Returns later (0) · Clears with the condition (26) |
| Action | `action` | One | 114 | None (39) · Link to fix (32) · Primary action (22) · Several actions (21) |
| Placement | `placement` | One | 115 | Top of the app (17) · Top of content (67) · Beside the problem (29) · Bottom bar (2) |

## progress-indicator

**Progress indicator** · component

Showing that work is happening, and how far along it is.

**Counting unit** — One indicator.

| Dimension | Key | Selection | Coded | Permitted values (current regions) |
| --- | --- | --- | ---: | --- |
| Determinacy | `determinacy` | One | 93 | Indeterminate (11) · Percentage (28) · Steps completed (53) · Time remaining (1) |
| Form | `form` | One | 99 | Spinner (7) · Linear bar (80) · Circular determinate (4) · Skeleton placeholders (3) · Inside a button (0) · Text status (5) |
| Delay | `delay` | One | 11 | Immediately (9) · After a short delay (0) · Moves to background (2) |
| Coverage | `coverage` | One | 85 | Whole page (2) · A region (70) · One control (12) · Background task tray (1) |
| Control | `control` | One | 99 | No control (93) · Cancel (2) · Pause and resume (4) |

## stat-tile

**Stat tile** · component

A compact tile showing one key number with its context: label, change and trend.

**Counting unit** — One tile.

| Dimension | Key | Selection | Coded | Permitted values (current regions) |
| --- | --- | --- | ---: | --- |
| Context | `context` | Many | 241 | Label (241) · Change vs previous period (52) · Target (37) · Sparkline (18) · Benchmark (18) |
| Encoding | `encoding` | One | 246 | Number only (183) · Signed change with arrow (50) · Sparkline (3) · Bullet chart against target (10) |
| Window | `window` | One | 176 | Fixed (124) · Follows the dashboard filter (51) · Chosen per tile (1) |
| Drill-down | `drill` | One | 197 | None (191) · Open a detail chart (6) · Breakdown on hover (0) |

## toast

**Toast** · component

A brief, non-blocking message about the outcome of an action that goes away on its own.

**Counting unit** — One toast system.

| Dimension | Key | Selection | Coded | Permitted values (current regions) |
| --- | --- | --- | ---: | --- |
| Duration | `duration` | One | 3 | Auto-dismiss (3) · Until dismissed (0) · Pause while hovered (0) · Queued (0) |
| Content | `content` | Many | 6 | Message only (6) · Action (0) · Progress (0) · Status icon (6) |
| Position | `position` | One | 3 | Bottom centre (0) · Bottom left (0) · Top right stack (3) · Near the control (0) · Bottom right stack (0) · Centre of screen (0) · Centre overlay (0) |
| Severity | `severity` | One | 6 | Neutral (3) · Success (3) · Warning (0) · Error (0) |

## navigate

**Navigate and wayfind** · archetype

Know where you are, where you can go, and get there — the structure of places in a product and the means of moving between them.

**Counting unit** — One product’s navigation system on one platform.

| Dimension | Key | Selection | Coded | Permitted values (current regions) |
| --- | --- | --- | ---: | --- |
| Information architecture | `architecture` | One | 34 | Flat (15) · Hierarchy (16) · Hub and spoke (3) · Sequential (0) · Networked (0) · Faceted (0) |
| Depth | `depth` | One | 34 | Shallow and wide (29) · Deep and narrow (0) · Mixed (5) |
| Placement | `placement` | One | 37 | Top bar (22) · Sidebar (11) · Navigation rail (1) · Bottom tab bar (0) · Hidden drawer (1) · None (2) · Hardware-summoned overlay (0) |
| Location cues | `cues` | Many | 30 | Highlighted destination (21) · Breadcrumbs (5) · Page title (22) · Progress through a sequence (0) · Address (0) · Where it sits in the room (0) |
| Ways to move | `routes` | Many | 33 | Menu selection (31) · Search (7) · Command palette (0) · Back and history (0) · Gestures (0) · Voice (0) · Deep links (0) · Content links (16) |
| Responsive navigation | `responsive` | One | 2 | Same everywhere (1) · Sidebar becomes bottom tabs (0) · Sidebar becomes drawer (0) · Rail on medium screens (0) · Split view becomes stack (0) · Split view collapses to a stack (0) · Top bar collapses to a menu button (1) |

## app-shell

**App shell** · pattern

The persistent frame around an application’s content: global navigation, identity, search, and the region where content changes.

**Counting unit** — One product’s shell on one platform.

| Dimension | Key | Selection | Coded | Permitted values (current regions) |
| --- | --- | --- | ---: | --- |
| Primary navigation | `primary` | One | 695 | Top navigation bar (278) · Sidebar (328) · Navigation rail (68) · Bottom tab bar (15) · Drawer (6) · Tab bar that expands to sidebar (0) |
| Secondary navigation | `secondary` | One | 661 | None (497) · Second sidebar column (58) · Sub-tabs under the header (59) · Contextual panel (47) |
| Items | `items` | Many | 628 | Fixed destinations (611) · User-pinned items (80) · Recents (43) · Live counts (156) · Workspace switcher (24) |
| Visibility | `visibility` | One | 673 | Always visible (523) · Toggle button (150) · Collapse on scroll (0) · Reveal on hover (0) |
| Narrowing | `narrowing` | One | 8 | Collapse to icons (8) · Become bottom tabs (0) · Become drawer (0) · Hide in immersive mode (0) |
| Structure | `structure` | One | 701 | Single app (656) · Multi-workspace rail (0) · Mini-apps inside an app (7) · Document tabs (38) |

## command-palette

**Command palette** · pattern

A keyboard-summoned search box that finds and runs commands, jumps to places and objects, and teaches shortcuts along the way.

**Counting unit** — One palette within one product.

| Dimension | Key | Selection | Coded | Permitted values (current regions) |
| --- | --- | --- | ---: | --- |
| Result types | `types` | Many | 18 | Commands (10) · Places (7) · Objects and files (11) · Settings toggles (5) · System and web results (0) · AI answers (0) · People (3) · Code symbols (0) |
| Result detail | `detail` | One | 11 | Name only (1) · Name and shortcut (3) · Name and description (7) · Preview pane (0) |
| Summon by | `summon` | Many | 24 | In-app shortcut (22) · System-wide hotkey (0) · Visible search button (22) · Prefix characters (0) |
| Argument collection | `arguments` | One | 3 | Runs immediately (3) · Nested pages (0) · Inline argument fields (0) · Conversational follow-up (0) |
| Ranking | `ranking` | One | 2 | Fuzzy match (1) · Frequency and recency (0) · Context of the selection (1) · Predicted next action (0) · Pinned by the person (0) · Manually pinned (0) |
| Scope | `scope` | One | 14 | Current app (14) · Current selection (0) · Operating system (0) · Connected apps (0) |
| Placement | `placement` | One | 21 | Centered overlay (13) · Top-anchored dropdown (4) · Full screen (0) · Inline in the toolbar (3) · Prompt line at the bottom edge (1) |

## bottom-sheet

**Bottom sheet** · component

A surface anchored to the bottom edge that can be dragged between heights, common on phones.

**Counting unit** — One sheet.

| Dimension | Key | Selection | Coded | Permitted values (current regions) |
| --- | --- | --- | ---: | --- |
| Detents | `detents` | One | 0 | Single height (0) · Medium and large (0) · Continuous (0) · Peek bar (0) |
| Modality | `modality` | One | 0 | Modal with scrim (0) · Non-modal (0) |
| Holds | `holds` | One | 0 | Actions (0) · Selection detail (0) · Filters (0) · Player that expands (0) · Form (0) · A list of results or options (0) · A form or transaction (0) · Comments or discussion thread (0) · Status or tracking timeline (0) · Search input (0) |
| Dismissed by | `dismissBy` | Many | 0 | Swipe down (0) · Tap the scrim (0) · Close button (0) · Minimize to the lowest detent (0) |

## breadcrumbs

**Breadcrumbs** · component

A trail showing the path to the current place, each step a way back.

**Counting unit** — One breadcrumb trail.

| Dimension | Key | Selection | Coded | Permitted values (current regions) |
| --- | --- | --- | ---: | --- |
| Trail type | `type` | One | 59 | Location (59) · History (0) · Attribute (0) |
| Truncation | `truncation` | One | 58 | Full path (58) · Collapsed middle (0) · Last few steps (0) |
| Interaction | `interaction` | Many | 34 | Click to go up (34) · Sibling menu per step (1) · Drop onto a step (0) · Edit as text (0) |
| Placement | `placement` | One | 55 | Above the title (27) · In the top bar (28) · Bottom path bar (0) |

## drawer

**Drawer** · component

A panel that slides in from a screen edge, holding navigation, detail, filters or an assistant beside the main content.

**Counting unit** — One drawer.

| Dimension | Key | Selection | Coded | Permitted values (current regions) |
| --- | --- | --- | ---: | --- |
| Edge | `edge` | One | 49 | Left (33) · Right (16) · Top (0) |
| Relationship to content | `relationship` | One | 41 | Overlay with scrim (12) · Push content (4) · Docked (19) · Overlay, no scrim (6) |
| Holds | `holds` | One | 48 | Navigation (32) · Item detail (9) · Filters (3) · Settings (4) · Assistant (0) · System status and controls (0) · Companion apps (0) · Notifications and system controls (0) · A companion app (0) |
| Opened by | `openBy` | Many | 49 | Menu button (45) · Edge swipe (0) · Selecting an item (4) · Keyboard shortcut (3) |
| Responsive | `responsive` | One | 3 | Modal when small, docked when large (0) · Always modal (0) · Always docked (3) |

## menu

**Menu** · component

A transient list of choices or commands revealed from a trigger.

**Counting unit** — One menu.

| Dimension | Key | Selection | Coded | Permitted values (current regions) |
| --- | --- | --- | ---: | --- |
| Opened by | `openBy` | One | 391 | Button click (368) · Right-click or long-press (0) · Menu bar (11) · Hover (9) · Keyboard (3) |
| Structure | `structure` | One | 131 | Flat (78) · Sections (38) · Cascading submenus (10) · Mega menu (5) |
| Item content | `item` | Many | 192 | Label (188) · Icon (97) · Shortcut hint (14) · Checkmark state (16) · Description (19) |
| Item set | `itemSet` | One | 147 | Fixed (143) · Depends on selection (3) · Adaptive (1) · Adaptable (0) |
| Form | `form` | One | 209 | Vertical list (197) · Radial (0) · Icon grid (6) · Horizontal bar (6) |

## modal-dialog

**Modal dialog** · component

A window over the page that holds interaction until it is dismissed, used for focused tasks, confirmations and quick detail.

**Counting unit** — One dialog in one flow.

| Dimension | Key | Selection | Coded | Permitted values (current regions) |
| --- | --- | --- | ---: | --- |
| Form | `form` | One | 52 | Centered small (10) · Centered large (32) · Full screen (8) · Sheet from an edge (0) · Lightbox (2) · Anchored bubble (0) |
| Opened by | `openBy` | Many | 49 | User action (45) · System-initiated (3) · URL (0) · Keyboard shortcut (7) |
| Dismissed by | `dismissBy` | Many | 43 | Close button (40) · Escape (25) · Click the backdrop (9) · Swipe down (0) · Only by completing (1) |
| Modality | `modality` | One | 50 | Blocking (49) · Modeless (1) · Stacked (0) |
| Purpose | `purpose` | One | 42 | Confirmation (1) · Form (20) · Detail view (7) · Media (3) · Multi-step task (1) · Selection list (10) |
| On dismiss | `onDismiss` | One | 15 | Discard silently (1) · Confirm before discarding (0) · Keep a draft (0) · Already saved (14) |

## pagination

**Pagination** · component

Dividing a long collection into portions and moving between them.

**Counting unit** — One paginated collection.

| Dimension | Key | Selection | Coded | Permitted values (current regions) |
| --- | --- | --- | ---: | --- |
| Mechanism | `mechanism` | One | 46 | Numbered pages (13) · Next and previous (13) · Load more (20) · Infinite scroll (0) · Continuous virtual list (0) |
| Position | `position` | One | 40 | Page N of M (12) · Item range (12) · Scroll position only (10) · Index scrubber (3) · Count only (3) |
| Page size | `pageSize` | One | 25 | Fixed (18) · Chosen by the person (7) · Fits the viewport (0) |
| Memory | `memory` | One | 4 | Lost on back (0) · Restored on back (0) · In the URL (4) |

## popover

**Popover** · component

A small, non-blocking surface anchored to an element that shows detail or controls about it.

**Counting unit** — One popover type.

| Dimension | Key | Selection | Coded | Permitted values (current regions) |
| --- | --- | --- | ---: | --- |
| Opened by | `openBy` | One | 40 | Click (39) · Hover (1) · Focus (0) · Long-press (0) |
| Dismissed by | `dismissBy` | Many | 9 | Click outside (3) · Escape (2) · Pointer leaves (0) · Close button (5) |
| Placement | `placement` | One | 25 | Below the anchor (21) · Auto-flip to fit (1) · Beside, with an arrow (3) |
| Contents | `contents` | One | 31 | Read-only preview (10) · Quick actions (7) · Mini form (12) · Nested choices (2) |
| Persistence | `persistence` | One | 19 | Transient (1) · Until dismissed (18) · Detachable into a window (0) |

## stepper

**Stepper** · component

A visual trail of ordered steps showing how far a person has come and, often, letting them move between steps.

**Counting unit** — One stepper within one flow.

| Dimension | Key | Selection | Coded | Permitted values (current regions) |
| --- | --- | --- | ---: | --- |
| Rule | `rule` | One | 8 | Linear, locked (0) · Linear with back (1) · Free jump (7) · Branching (0) |
| Form | `form` | One | 18 | Horizontal (13) · Vertical with content (0) · Compact count (0) · Progress bar only (0) · Vertical list (5) |
| States | `states` | Many | 19 | Current (15) · Completed (13) · Error (1) · Optional (0) · Not started (5) · In progress (1) |
| Labels | `labels` | One | 19 | Numbers only (1) · Titles (17) · Titles with entered values (0) · No labels (1) |

## tabs

**Tabs** · component

A set of peer views sharing one space, one visible at a time, switched by labelled controls.

**Counting unit** — One tab set.

| Dimension | Key | Selection | Coded | Permitted values (current regions) |
| --- | --- | --- | ---: | --- |
| Placement | `placement` | One | 275 | Top (208) · Bottom (5) · Vertical (15) · Segmented control (47) |
| Overflow | `overflow` | One | 37 | Scroll (10) · Shrink (7) · More menu (8) · Wrap (12) |
| Label content | `label` | Many | 269 | Text (258) · Icon (94) · Badge count (70) · Favicon and title (4) · Close button (18) |
| Origin | `origin` | One | 274 | Fixed by the designer (246) · Created by the person (24) · Saved views (2) · Pinned and preview tabs (2) |
| Grouping | `grouping` | One | 269 | Flat (247) · Tab groups (2) · Nested tabs (20) |
| Background state | `background` | One | 8 | Unloaded on switch (0) · Kept alive (8) · Put to sleep (0) |
| Switch by | `switchBy` | Many | 264 | Click (264) · Swipe between panels (0) · Keyboard (3) · Search tabs (0) |

## tree-view

**Tree view** · component

A hierarchical list whose nodes expand to reveal their children.

**Counting unit** — One tree.

| Dimension | Key | Selection | Coded | Permitted values (current regions) |
| --- | --- | --- | ---: | --- |
| Content | `content` | Many | 67 | Label (67) · Type icon (60) · Count badge (27) · Status decoration (3) · Hover actions (23) |
| Expand by | `expandBy` | Many | 60 | Disclosure triangle (59) · Double-click (0) · Arrow keys (3) · Hover while dragging (0) · Expand all (2) |
| Selection | `selection` | One | 58 | Single node (55) · Multiple nodes (3) · Tri-state checkboxes (0) |
| Source | `source` | One | 67 | Containment (46) · Grouped by attribute (2) · Authored outline (19) · Multiple parents (0) |
| Density | `density` | One | 65 | Compact (20) · With indent guides (12) · Comfortable (33) |

## schedule

**Plan in time** · archetype

Arrange things along time and coordinate availability with others — the activity behind calendars, booking slots, project plans and personal to-dos.

**Counting unit** — One schedule surface for one set of people or resources (a screen can hold several).

| Dimension | Key | Selection | Coded | Permitted values (current regions) |
| --- | --- | --- | ---: | --- |
| Granularity | `granularity` | One | 11 | Day grid (2) · Week grid (2) · Month mosaic (5) · Continuous timeline (2) · List of moments (0) |
| Scale control | `scale` | One | 12 | Fixed views (8) · Zoomable span (1) · Jump to date (3) |
| Placement model | `placement` | One | 9 | Absolute on a calendar (5) · Relative among tasks (0) · Slots from availability (0) · Duration on a Gantt (2) · Pinned to a day (2) |
| Conflicts | `conflicts` | Many | 6 | Allow overlaps (6) · Warn on clash (0) · Block double-booking (0) · Find a mutual time (0) |
| Scope of people and resources | `whoseTime` | One | 12 | Personal only (9) · Shared calendar (0) · Multi-person overlay (1) · Resource schedules (2) · Anonymous availability (0) |
| Commitment | `commitment` | One | 2 | Draft then invite (1) · Immediate hold (1) · Proposal awaiting accept (0) · Recurring series (0) |

## availability-picker

**Availability picker** · pattern

A surface for choosing a free time from offered or computed availability — for booking someone else, polling a group, or finding mutual free slots.

**Counting unit** — One booking or find-a-time session between host(s) and guest(s).

| Dimension | Key | Selection | Coded | Permitted values (current regions) |
| --- | --- | --- | ---: | --- |
| Source of free/busy | `availSource` | One | 10 | Host-declared windows (1) · Live calendar free/busy (0) · Polled preferences (0) · Resource inventory (3) · Computed mutual free (6) |
| Slot disclosure | `slotDisclosure` | One | 7 | Times only (1) · Busy blocks visible (1) · Named conflicts for owner (2) · Price or type per slot (3) |
| Selection path | `selectionPath` | One | 10 | Pick one slot (4) · Pick duration then slot (0) · Propose several options (0) · Assist then confirm (6) · Recurring series pick (0) |
| Arrangement | `slotLayout` | One | 10 | Calendar month then list (2) · Week strip of slots (7) · Timeline with busy shading (1) · Ranked suggestion list (0) · Map plus time (0) · Options table (0) · Chips around requested time (0) · Poll grid of options (0) |
| Constraints | `constraints` | Many | 10 | Working hours (10) · Minimum notice (2) · Buffers before/after (0) · Duration presets (1) · Timezone of guest (1) · Travel or location rules (3) · Party size or capacity (3) |
| Hold behaviour | `holdBehaviour` | One | 4 | Instant book (0) · Timed hold then pay (3) · Request awaiting approval (1) · Poll closes later (0) |
| Initiative | `initiative` | One | 7 | Guest picks from host offer (1) · Host picks after seeing polls (0) · System suggests mutual times (6) · AI negotiates async (0) |

## calendar

**Calendar** · pattern

A time-grid or agenda of events with start and end times, browsed by day, week or month and edited by creating, dragging or inviting.

**Counting unit** — One calendar surface (one account’s visible calendars in one view mode).

| Dimension | Key | Selection | Coded | Permitted values (current regions) |
| --- | --- | --- | ---: | --- |
| Grid fields | `gridFields` | Many | 15 | Title only (5) · Title and time (6) · Location or Meet link (4) · Attendee avatars (0) · Calendar colour (9) · Status marks (9) |
| Detail depth | `detailDepth` | One | 6 | Popover summary (0) · Side panel (6) · Full page or modal (0) · Inline expand (0) |
| Primary view | `primaryView` | One | 18 | Day (2) · Week (1) · Month (14) · Agenda / schedule list (0) · Multi-day custom (0) · Year (1) |
| Multi-calendar layout | `multiLayout` | One | 11 | Overlay on one grid (11) · Side-by-side columns (0) · Stacked agendas (0) |
| Create by | `createBy` | Many | 3 | Click empty slot (1) · Drag a duration (0) · Compose button (2) · Natural language (0) · From email or chat (0) |
| Move and resize | `moveResize` | Many | 1 | Drag to new time (0) · Resize ends (0) · Edit fields only (1) · Propose new time (0) |
| Invite flow | `inviteFlow` | One | 0 | Send on save (0) · Optional guests (0) · RSVP required (0) · Hold for rooms first (0) |
| Response visibility | `rsvpVisibility` | Many | 0 | Yes / No / Maybe list (0) · Free/busy only to others (0) · Hide event details (0) · See guest calendars while scheduling (0) |
| Context adaptation | `contextAdapt` | Many | 0 | Working hours shading (0) · Timezone labels (0) · Dense mobile agenda (0) · Focus / do-not-disturb mute (0) |
| Filtering | `filtering` | Many | 1 | Toggle calendars (1) · Search events (0) · Hide declined (0) · Only mine / only invited (0) |

## gantt-timeline

**Gantt timeline** · pattern

Tasks or phases as bars on a horizontal time axis, often with dependencies, progress and a hierarchical work breakdown beside the bars.

**Counting unit** — One timeline view over one project or portfolio.

| Dimension | Key | Selection | Coded | Permitted values (current regions) |
| --- | --- | --- | ---: | --- |
| Bar attributes | `barAttrs` | Many | 4 | Title on bar (4) · Progress fill (0) · Assignee colour or avatar (0) · Milestone diamond (0) · Baseline vs actual (0) · Health or status colour (4) |
| Row hierarchy | `rowHierarchy` | One | 5 | Flat list (4) · Collapsible WBS (0) · Swimlanes by person or team (1) · Grouped by project (0) |
| Linking | `linking` | Many | 5 | No links (5) · Finish-to-start arrows (0) · Multiple dependency types (0) · Parent roll-up (0) · Critical path highlight (0) |
| Chrome | `chrome` | One | 6 | List plus timeline (4) · Timeline only (1) · Multi-tier time header (1) · Compact mobile strip (0) |
| Scale | `ganttScale` | One | 5 | Day (1) · Week (0) · Month / quarter (0) · Zoom slider (4) |
| Edit gestures | `editGestures` | Many | 0 | Drag bar to move (0) · Drag ends to resize (0) · Draw dependency (0) · Edit in row fields (0) · Bulk shift (0) |
| Status feedback | `statusFeedback` | Many | 5 | Today line (5) · Late bars flagged (0) · Baseline variance (0) · Percent complete (0) · Load or capacity hints (0) |
| Sharing | `sharing` | One | 0 | Single editor (0) · Co-editing live (0) · Publish read-only roadmap (0) · Suggest dates for approval (0) |

## task-list

**Task list** · pattern

Ordered or grouped actionable items with completion state, often carrying due dates, assignees and priority without requiring a full time grid.

**Counting unit** — One list or smart view over a set of tasks.

| Dimension | Key | Selection | Coded | Permitted values (current regions) |
| --- | --- | --- | ---: | --- |
| Row fields | `rowFields` | Many | 31 | Title only (18) · Due date (12) · Assignee (5) · Priority or score (3) · Project or tags (6) · Sub-task progress (2) · Estimate (3) |
| Item richness | `itemRichness` | One | 31 | Checkbox item (18) · Issue-like task (10) · Checklist inside a doc (3) · Recurring template (0) |
| Structure | `taskStructure` | One | 23 | Manual order (10) · Grouped by date (2) · Grouped by project or list (11) · Grouped by assignee or status (0) · Hierarchical outline (0) · Filter-defined smart list (0) |
| Time binding | `timeBinding` | One | 30 | No dates (15) · Due date only (11) · Due date and time (3) · Time block on calendar (1) · Deadline plus soft plan date (0) |
| Completion path | `completionPath` | Many | 27 | Check off (26) · Status workflow (3) · Snooze / defer (2) · Migrate to another day (0) · Convert to event or issue (0) |
| Create and open | `createOpen` | Many | 12 | Inline add row (7) · Quick-add shortcut (0) · Natural language parse (0) · Open detail pane (1) · Open full page (3) · Save from elsewhere (1) |
| Sharing model | `sharingModel` | One | 28 | Private list (20) · Shared list (7) · Assigned from a team backlog (1) · Delegated with visibility (0) |

## search

**Search and discover** · archetype

Express what you want and get candidates back, or be shown what you might want before you ask.

**Counting unit** — One search experience: query surface, results and refinement.

| Dimension | Key | Selection | Coded | Permitted values (current regions) |
| --- | --- | --- | ---: | --- |
| Query form | `queryForm` | Many | 55 | Keywords (51) · Natural-language question (3) · Voice (2) · Image or camera (1) · Query by example (1) · Structured query builder (2) |
| Initiative | `initiative` | One | 52 | Person pulls (48) · System pushes (0) · Suggestions while typing (4) · Clarifying questions (0) |
| Result form | `resultForm` | Many | 16 | Ranked links (11) · Direct answer (0) · Generated synthesis with citations (0) · Entity cards (2) · Grouped by type (3) · In-place highlights (0) · Matches in place (1) |
| Refinement | `refinement` | Many | 17 | Reformulate (16) · Facets (15) · Follow-up conversation (0) · Related searches (0) |
| Scope | `scope` | One | 55 | This page (0) · This app (52) · Everything local (1) · The web (1) · Connected sources (1) |

## faceted-search

**Faceted search** · pattern

Search combined with attribute facets whose values and counts update as the result set narrows.

**Counting unit** — One faceted results page.

| Dimension | Key | Selection | Coded | Permitted values (current regions) |
| --- | --- | --- | ---: | --- |
| Facet types | `types` | Many | 33 | Categorical (32) · Hierarchical categories (1) · Numeric range (9) · Dates (12) · Rating (0) · Geographic area (0) |
| Value display | `valueDisplay` | One | 31 | Values only (12) · Values with counts (18) · Distribution histogram (1) · Zero-count values disabled (0) |
| Facet set | `facetSet` | One | 30 | Fixed per category (30) · Dynamic by relevance (0) · Added by the person (0) · Derived from the query (0) |
| Update | `update` | One | 22 | Instant per click (18) · Apply button (4) · Count preview before applying (0) |
| Placement | `placement` | One | 32 | Left rail (26) · Horizontal bar (5) · Sheet on mobile (0) · Chips above results (0) · Modal dialog (1) |
| Logic | `logic` | One | 14 | OR within, AND across (8) · One value per facet (5) · Exclusions (1) |
| Visual facets | `visual` | Many | 29 | Text lists (29) · Histograms (6) · Map as facet (0) · Colour swatches (2) |

## recommendations

**Recommendations** · pattern

Items proposed by the system from a person’s behaviour, context or the current item, rather than from a query.

**Counting unit** — One shelf or recommendation surface.

| Dimension | Key | Selection | Coded | Permitted values (current regions) |
| --- | --- | --- | ---: | --- |
| Basis | `basis` | Many | 21 | Similar to this item (7) · Viewing or purchase history (9) · Trending (9) · Social (2) · Editorial curation (5) · Context (1) |
| Rationale shown | `rationale` | One | 21 | None (4) · Short label (17) · Explanation on demand (0) · Editable reason (0) |
| Placement | `placement` | One | 21 | Home shelves (13) · Inside a detail view (8) · Up next at the end (0) · Digest (0) · Dedicated queue (0) |
| Controls | `controls` | Many | 0 | Thumbs (0) · Not interested (0) · Exclude from taste profile (0) · Interest settings (0) |
| Freshness | `freshness` | One | 2 | Per session (2) · Live with actions (0) · Periodic (0) |
| Nesting | `nesting` | One | 23 | Single shelf (13) · Many themed shelves (10) · Shelves inside detail views (0) |

## search-results

**Search results** · pattern

A ranked presentation of items matching a query, with the cues needed to judge relevance and the tools to refine.

**Counting unit** — One results page for one query.

| Dimension | Key | Selection | Coded | Permitted values (current regions) |
| --- | --- | --- | ---: | --- |
| Representation | `representation` | One | 44 | Title, address and snippet (5) · Rich result card (34) · Thumbnail grid (5) · Answer box (0) · Summary with citations (0) |
| Snippet | `snippet` | One | 36 | Static description (26) · Query-biased with highlights (7) · Generated per result (3) |
| Grouping | `grouping` | One | 47 | Single ranked list (43) · Verticals as tabs (1) · Blended modules (1) · Clustered by topic (1) · Grouped by type (1) |
| Ranking | `ranking` | One | 41 | Opaque relevance (12) · Sort by the person (29) · Personalized (0) · Source weighting (0) |
| Cues | `cues` | Many | 37 | Highlighted matches (6) · Result count (30) · Freshness date (17) · Source identity (12) · Why this matched (11) · Rating and popularity (18) |
| Opens in | `openIn` | One | 34 | New page (23) · Side-by-side (11) · In-place (0) · Popover (0) |
| Updating | `updating` | One | 27 | On submit (23) · As you type (4) · Saved search with alerts (0) |

## transact

**Transact and commit** · archetype

Make a consequential choice, commit to it, and be able to take it back.

**Counting unit** — One commit flow.

| Dimension | Key | Selection | Coded | Permitted values (current regions) |
| --- | --- | --- | ---: | --- |
| Structure | `structure` | One | 6 | One-click (1) · Review then confirm (5) · Multi-party approval (0) · Hold, then commit (0) |
| Disclosure | `disclosure` | Many | 4 | Cost breakdown (3) · Irreversibility warning (0) · Timing estimate (1) · Terms summary (1) |
| Reversal | `reversal` | One | 1 | Irreversible (1) · Undo window (0) · Cancel within a period (0) · Return process (0) |
| Nudges | `nudges` | One | 7 | Neutral (4) · Recommended option (3) · Pre-selected add-ons (0) · Personalized suggestion (0) · Scarcity pressure (0) |
| Unit | `unit` | One | 8 | One item (3) · A cart (2) · A subscription (3) · A group transaction (0) |

## approval-flow

**Approval flow** · pattern

Routing a request to people who approve it, reject it or ask for changes.

**Counting unit** — One approval workflow.

| Dimension | Key | Selection | Coded | Permitted values (current regions) |
| --- | --- | --- | ---: | --- |
| Routing | `routing` | One | 16 | Single approver (11) · Sequential chain (2) · Parallel reviewers (0) · Conditional by rule (3) |
| Surface | `surface` | Many | 13 | Request summary (11) · Diff of changes (2) · Evidence attachments (2) · Policy checks (11) |
| Actions | `actions` | Many | 9 | Approve (9) · Reject (6) · Request changes (5) · Delegate (0) · Approve from a notification (0) |
| Timing | `timing` | One | 3 | No deadline (2) · Reminders (0) · Escalation after timeout (0) · Auto-approve under threshold (1) |
| Visibility | `visibility` | One | 11 | Status only (0) · Full audit trail (4) · Comments on items (7) |
| Status | `status` | One | 8 | Final result only (0) · Stage by stage (2) · Who is holding it (6) |

## booking-flow

**Booking flow** · pattern

Choosing a time, place or seat from what is available, then reserving it.

**Counting unit** — One booking flow.

| Dimension | Key | Selection | Coded | Permitted values (current regions) |
| --- | --- | --- | ---: | --- |
| Order | `order` | One | 7 | Date first (5) · Venue first, then time (0) · Seat map first (0) · Flexible across dates (2) |
| Presentation | `presentation` | One | 10 | List of slots (2) · Calendar with availability (6) · Price calendar (0) · Seat map with price tiers (2) |
| Hold | `hold` | One | 3 | No hold (1) · Timed hold with countdown (2) · Waitlist (0) · Request pending approval (0) |
| Signals | `signals` | Many | 8 | Price per option (6) · Few left (4) · Demand level (0) · Price change warning (0) |
| Extras | `extras` | Many | 11 | Party size (5) · Add-ons (2) · Several units (4) · Group coordination (2) |
| Confirmation | `confirmation` | One | 0 | On screen (0) · Email and calendar invite (0) · Wallet pass (0) |

## checkout

**Checkout** · pattern

The flow that turns a cart into a paid order: contact, delivery, payment and review.

**Counting unit** — One checkout flow.

| Dimension | Key | Selection | Coded | Permitted values (current regions) |
| --- | --- | --- | ---: | --- |
| Structure | `structure` | One | 10 | Multi-page steps (0) · One page (10) · Express wallet (0) · Guest or account (0) |
| Summary | `summary` | One | 13 | Only at review (1) · Collapsible on mobile (0) · Persistent side summary (7) · Editable in place (5) |
| Prefill | `prefill` | One | 6 | Blank (2) · Saved details (4) · Wallet autofill (0) · Address autocomplete (0) |
| Disclosure | `disclosure` | One | 12 | Only at the end (0) · Running total with estimates (6) · Everything up front (6) |
| Payment | `payment` | Many | 4 | Card form (1) · Wallet buttons (0) · Pay later (3) · Saved methods (3) |
| Abandonment | `abandonment` | One | 0 | Nothing kept (0) · Saved cart (0) · Reminder (0) · Synced across devices (0) |

## plan-picker

**Plan picker** · pattern

Presenting tiers of a product or subscription to choose among.

**Counting unit** — One pricing surface.

| Dimension | Key | Selection | Coded | Permitted values (current regions) |
| --- | --- | --- | ---: | --- |
| Presentation | `presentation` | One | 4 | Tier cards side by side (3) · Comparison table (1) · Usage slider (0) · Recommendation quiz (0) · Stacked list (0) |
| Disclosure | `disclosure` | One | 4 | Highlights per tier (3) · Full matrix below (1) · Only differences (0) |
| Recommendation | `recommendation` | One | 4 | None (0) · Most popular highlight (3) · Personalized (1) · Preselected (0) |
| Framing | `framing` | Many | 0 | Monthly or annual toggle (0) · Per seat (0) · Usage estimate (0) · Local currency (0) |
| Commitment | `commitment` | One | 4 | Upgrade now (2) · Free trial (2) · Change any time (0) · Contract (0) |

## confirmation

**Confirmation** · component

A deliberate pause asking a person to confirm a consequential action.

**Counting unit** — One confirmation.

| Dimension | Key | Selection | Coded | Permitted values (current regions) |
| --- | --- | --- | ---: | --- |
| Friction | `friction` | One | 6 | Simple confirm (2) · Consequence in the button (3) · Type to confirm (1) · Hold to confirm (0) · Swipe to confirm (0) · Physical button plus biometric (0) · Biometric confirm (0) · Re-authenticate (0) |
| Explanation | `explanation` | Many | 6 | What will happen (6) · What cannot be undone (3) · Affected items (2) · An alternative (0) |
| When | `when` | One | 5 | Always (1) · Only irreversible actions (3) · Above a threshold (0) · Never, rely on undo (0) · On a likely mistake (0) · On a detected condition (1) |
| Form | `form` | One | 7 | Modal (3) · Inline at the control (3) · Popover (0) · Full page (1) |

## undo

**Undo** · component

Reversing recent actions.

**Counting unit** — One undo system.

| Dimension | Key | Selection | Coded | Permitted values (current regions) |
| --- | --- | --- | ---: | --- |
| Unit | `unit` | One | 34 | Last action only (2) · Many levels (32) · Per-object history (0) · Jump to a past state (0) |
| Access | `access` | Many | 44 | Keyboard shortcut (13) · Toolbar button (43) · Undo in a toast (0) · Shake (0) · History panel (1) · Multi-finger gesture (0) · Context menu on the item (0) · Touch gesture (0) · Context menu on the object (0) |
| Window | `window` | One | 22 | Session (22) · Seconds (0) · Version history (0) |
| Multi-user | `multiUser` | One | 21 | Single-user stack (20) · Only my own changes (0) · Everyone’s (1) |
| Preview | `preview` | One | 36 | No (34) · Named action (2) · Visual preview (0) |

## addition-155

**Home logo link** · component

Users need a consistent way back to the start page; a persistent brand mark in the header links home.

| Dimension | Key | Selection | Coded | Permitted values (current regions) |
| --- | --- | --- | ---: | --- |
| Shell placement | `shellPlacement` | One | 49 | Left side of top bar (44) · Right side of top bar (1) · Top of left sidebar (2) · Center of top bar (2) |
| Visible cues | `visibleCues` | Many | 49 | Brand symbol (33) · Wordmark (45) · Tagline (5) · Home label (1) · Home icon (1) · Text badge (3) |
| Icon position | `iconPosition` | One | 31 | Left of text (29) · Right of text (1) · Above text (1) |
| Wordmark weight | `wordmarkWeight` | One | 45 | Regular (16) · Bold (27) · Mixed (2) |
| Wordmark layout | `wordmarkLayout` | One | 45 | Single line (41) · Stacked lines (3) · Single line with lowered suffix (1) |
| Wordmark case | `wordmarkCase` | One | 45 | Lowercase (10) · Title case (17) · Uppercase (11) · Mixed case (6) · Sentence case (1) |
| Symbol container | `symbolContainer` | One | 34 | Unframed (22) · Circular badge (5) · Rounded square badge (4) · Hexagonal badge (3) |
| Wordmark color | `wordmarkColor` | One | 14 | Light cyan (2) · Multicolor (5) · Blue (1) · Dark green (1) · Gray (1) · Dark navy (3) · Black (1) |
| Symbol style | `symbolStyle` | One | 6 | Outline (2) · Filled (4) |
| Symbol fill color | `symbolFillColor` | One | 3 | Magenta (2) · Dark navy (1) |
| Symbol stroke color | `symbolStrokeColor` | One | 1 | White (1) |
| Symbol container color | `symbolContainerColor` | One | 1 | Blue (1) |
| Wordmark typeface | `wordmarkTypeface` | One | 1 | Monospace (1) |

## addition-157

**Theme toggle** · component

Users want light or dark appearance; a single icon button switches the display theme.

| Dimension | Key | Selection | Coded | Permitted values (current regions) |
| --- | --- | --- | ---: | --- |
| Placement | `placement` | One | 51 | Header toolbar (46) · Floating bottom toolbar (3) · Panel toolbar (2) |
| Button content | `buttonContent` | One | 50 | Icon only (49) · No visible content (1) |
| Theme icon | `themeIcon` | One | 49 | Crescent moon (34) · Sun (14) · Half-filled circle (1) |
| Icon style | `iconStyle` | One | 49 | Colored glyph (14) · Monochrome outline (22) · Monochrome filled glyph (13) |
| Button frame | `buttonFrame` | One | 50 | Outlined oval (6) · Borderless (28) · Outlined circle (6) · Outlined rounded rectangle (9) · Filled circle (1) |
| Displayed theme | `displayedTheme` | One | 51 | Light (40) · Dark (11) |
| Control form | `controlForm` | One | 50 | Icon button (48) · Thumb switch (1) · Plain button (1) |
| Icon accent | `iconAccent` | Many | 1 | Stars (1) |

## addition-182

**Copy to clipboard** · component

People need to transfer a short value such as a code into another field without retyping; the value is displayed with an adjacent copy button that places it on the clipboard.

| Dimension | Key | Selection | Coded | Permitted values (current regions) |
| --- | --- | --- | ---: | --- |
| Associated content display | `contentDisplay` | One | 23 | Code badge (7) · Visual preview (2) · Single-line output field (2) · Multiline output field (2) · Link title and URL (4) · Linked name (6) |
| Copy control label | `triggerLabel` | One | 22 | Text only (11) · Icon only (11) |
| Copy control placement | `triggerPlacement` | One | 22 | Opposite end of the same row (5) · Centered over the content (2) · Attached to the field end (2) · In an action group below the content (2) · In an action group at the row end (4) · Immediately after the text (7) |
| Copy control surface | `triggerSurface` | One | 22 | Outlined pill (5) · Translucent rectangle (2) · Solid rectangle (1) · Outlined rectangle (3) · Filled rounded square (5) · Unboxed icon (6) |
| Displayed value format | `valueFormat` | One | 2 | URL path (1) · Shell command (1) |

## addition-469

**Submit button** · component

People need a clear way to commit entered form data; a labelled button at the end of the form sends all fields together.

| Dimension | Key | Selection | Coded | Permitted values (current regions) |
| --- | --- | --- | ---: | --- |
| Visual emphasis | `visualEmphasis` | One | 48 | Filled accent colour (34) · Native default styling (2) · Filled dark neutral (7) · Gradient fill (2) · Filled light neutral (1) · Filled grey (2) |
| Button width | `buttonWidth` | One | 48 | Fit to label (23) · Full container width (24) · Half container width (1) |
| Placement relative to inputs | `placement` | One | 49 | Inline beside field (5) · Embedded in field (5) · Below fields (30) · Standalone (9) |
| Label content | `labelContent` | One | 48 | Text only (36) · Icon and text (10) · Icon only (2) |
| Label case | `labelCase` | One | 46 | Mixed case (39) · All caps (7) |
| Corner style | `cornerStyle` | One | 48 | Rounded corners (37) · Square corners (2) · Pill shaped (8) · Opposite corners rounded (1) |
| Visible state | `visibleState` | One | 48 | Dimmed or inactive (3) · Enabled (45) |
| Surface theme | `surfaceTheme` | One | 49 | Dark (14) · Light (35) |
| Icon position | `iconPosition` | One | 2 | Before text (2) |
| Action grouping | `actionGrouping` | One | 9 | Beside a secondary action (2) · Standalone action (7) |
| Horizontal alignment | `horizontalAlignment` | One | 9 | Aligned with input leading edge (3) · Aligned with input trailing edge (1) · Centered relative to inputs (5) |
| Label alignment | `labelAlignment` | One | 4 | Centered (4) |
| Label color | `labelColor` | One | 4 | White (4) |
| Fill hue | `fillHue` | One | 2 | Blue (1) · Purple (1) |

## addition-491

**Button** · component

Triggering a single action; a labelled clickable control starts the associated operation

| Dimension | Key | Selection | Coded | Permitted values (current regions) |
| --- | --- | --- | ---: | --- |
| Visual style | `visualStyle` | One | 67 | Filled (26) · Text-only (21) · Outlined (20) |
| Content composition | `content` | One | 67 | Text only (43) · Leading icon and text (12) · Trailing icon and text (4) · Icon only (8) |
| Shape | `shape` | One | 67 | Rounded rectangle (37) · Pill (8) · No visible container (21) · Circle (1) |
| Width behavior | `widthBehavior` | One | 67 | Content-fitted (53) · Stretched to fill (14) |
| Placement context | `placement` | One | 67 | Toolbar row (12) · Inline with input (3) · Bottom action bar (2) · Form footer (7) · Settings row trailing (6) · Content section (22) · Header bar (14) · Status bar (1) |
| Grouping | `grouping` | One | 67 | Button group (34) · Standalone (33) |
| Interaction state | `state` | One | 67 | Enabled (62) · Disabled (5) |
| Label case | `labelCase` | One | 59 | Mixed case (55) · All caps (4) |

## addition-1234

**Navigation link** · component

People need to jump to a section; an icon-labelled list item navigates to it.

| Dimension | Key | Selection | Coded | Permitted values (current regions) |
| --- | --- | --- | ---: | --- |
| Placement | `placement` | One | 73 | Top bar (28) · Side panel (43) · Main content (2) |
| Group layout | `groupLayout` | One | 73 | Horizontal row (28) · Vertical list (45) |
| Group alignment | `groupAlignment` | One | 73 | Left-aligned (51) · Right-aligned (14) · Centered (8) |
| Label content | `labelContent` | One | 73 | Text only (34) · Icon and text (39) |
| Text case | `textCase` | One | 73 | Uppercase (4) · Title case (63) · Sentence case (4) · Lowercase (2) |
| Label lines | `labelLines` | One | 73 | Single line (72) · Multiple lines (1) |
| Container style | `containerStyle` | One | 73 | Colored bar (5) · Plain background (68) |
| Current state | `currentState` | One | 71 | Not current (63) · Current (8) |
| Current indicator | `currentIndicator` | One | 73 | None (65) · Underline (1) · Text color (2) · Tinted row background (4) · Outlined row (1) |
| Icon position | `iconPosition` | One | 73 | Leading icon (36) · No icon (34) · Icon above label (3) |
| Icon container | `iconContainer` | One | 73 | Rounded tile (3) · None (70) |
| Availability | `availability` | One | 73 | Enabled (72) · Disabled (1) |
| Label weight | `labelWeight` | One | 2 | Bold (2) |

## addition-1356

**Upsell button** · component

Prompts people to upgrade to a paid tier from anywhere in the product; a prominent, persistently placed call-to-action links to the upgrade offer.

| Dimension | Key | Selection | Coded | Permitted values (current regions) |
| --- | --- | --- | ---: | --- |
| Placement | `placement` | One | 4 | Top-right header (4) |
| Visual style | `visualStyle` | One | 4 | Dark solid fill (1) · Tinted fill with border (3) |
| Icon usage | `iconUsage` | Many | 4 | Leading brand or premium icon (1) · Trailing external-link icon (1) · Leading gift icon (3) |
| Label structure | `labelStructure` | One | 4 | Single-line label (1) · Title with subtitle (3) |
| Offer messaging | `offerMessaging` | Many | 4 | Premium tier name (4) · Free trial duration (3) |
| Neighboring controls | `neighboringControls` | Many | 4 | Secondary text link (1) · Primary action button (3) · Panel toggle button (3) |
| Visibility state | `visibilityState` | One | 4 | Fully visible (3) · Obscured by modal overlay (1) |

## addition-1369

**Navigation group** · component

People need related destinations kept together; a heading labels a short list of links so sections can be scanned by topic.

| Dimension | Key | Selection | Coded | Permitted values (current regions) |
| --- | --- | --- | ---: | --- |
| Placement | `placement` | One | 10 | Page footer (1) · Side navigation panel (8) · Bottom edge overlay (1) |
| Heading treatment | `headingTreatment` | One | 10 | Small uppercase label (9) · No heading (1) |
| Link orientation | `linkOrientation` | One | 10 | Vertical stack (9) · Horizontal row (1) |
| Item decoration | `itemDecoration` | Many | 10 | Text only (2) · Leading icon (8) · Separator dividers (1) |
| Current item indicator | `currentItemIndicator` | One | 10 | None visible (8) · Filled background highlight (2) |
| Visible item count | `itemCount` | One | 10 | 2–3 items (6) · 4–6 items (4) |
| Link tone | `linkTone` | One | 10 | Muted text (10) |
| Surface tone | `surfaceTone` | One | 10 | Dark background (1) · Light background (9) |

## addition-1465

**Map point of interest marker** · component

Users need to identify and open places on a map; labelled icons positioned on the map represent selectable locations.

| Dimension | Key | Selection | Coded | Permitted values (current regions) |
| --- | --- | --- | ---: | --- |
| Marker form | `markerForm` | One | 10 | Photo thumbnail circle (2) · Glyph rounded square (1) · Glyph circle (7) |
| Marker prominence | `markerProminence` | One | 10 | Large featured (2) · Small standard (8) |
| Category color | `categoryColor` | One | 10 | Neutral (2) · Blue (1) · Brown (1) · Yellow (3) · Green (3) |
| Label placement | `labelPlacement` | One | 10 | Below marker (3) · Right of marker (7) |
| Label color treatment | `labelColorTreatment` | One | 10 | Neutral grey (2) · Matches category color (8) |
| Label case | `labelCase` | One | 10 | Uppercase (2) · Title case (8) |
| Label line count | `labelLineCount` | One | 10 | Single line (5) · Two lines (5) |
| Label legibility treatment | `labelLegibilityTreatment` | One | 10 | Halo outlined text (10) |

## addition-1554

**Swap button** · component

Users need to reverse two related values; a single button exchanges them in one action.

| Dimension | Key | Selection | Coded | Permitted values (current regions) |
| --- | --- | --- | ---: | --- |
| Icon glyph | `iconGlyph` | One | 6 | Horizontal opposing arrows (4) · Vertical opposing arrows (2) |
| Label type | `labelType` | One | 6 | Icon only (6) |
| Paired fields layout | `pairLayout` | One | 6 | Side by side (4) · Stacked vertically (2) |
| Placement | `placement` | One | 6 | Centered between fields (4) · Overlapping field boundary (1) · Beside fields (1) |
| Paired control type | `pairedControlType` | One | 6 | Dropdown selector (1) · Text input field (3) · Tab-style option list (2) |
| Container style | `containerStyle` | One | 6 | Filled rounded square (2) · Outlined circle (1) · Bare icon (3) |
| Visual state | `visualState` | One | 6 | Muted (4) · Default (2) |

## addition-1555

**Panel toggle** · component

Users need to show or hide a side panel; a button collapses or expands it.

| Dimension | Key | Selection | Coded | Permitted values (current regions) |
| --- | --- | --- | ---: | --- |
| Icon glyph | `iconGlyph` | One | 33 | Double chevron (3) · Panel outline (7) · Hamburger (11) · Menu with arrow (5) · No icon (2) · Close cross (1) · Single chevron (2) · Bar chart (2) |
| Directional cue | `directionalCue` | One | 33 | Directional (11) · Neutral (20) · Action label text (2) |
| Button placement | `buttonPlacement` | One | 33 | Inside panel below brand (2) · Top bar leading edge (11) · Panel header beside brand (6) · Leading column above panel content (2) · Panel header leading corner (1) · Panel toolbar trailing end (3) · Panel footer (1) · Panel outer edge midpoint (1) · Top bar after document title (1) · Top bar trailing end (1) · View toolbar trailing end (3) · Canvas overlay at top leading corner (1) |
| Button style | `buttonStyle` | One | 33 | Borderless icon-only (20) · Filled text button (1) · Tinted icon-only (6) · Borderless icon with text (1) · Edge tab (1) · Outlined icon-only (3) · Outlined button with no visible label (1) |
| Panel side | `panelSide` | One | 31 | Left (25) · Right (6) |
| Visible panel state | `panelState` | One | 33 | Expanded (28) · Hidden (5) |

## addition-1595

**On-screen keypad** · component

People need to enter symbols that are hard to type on a physical keyboard; a grid of tappable keys inserts characters, operators and navigation commands into the active input.

| Dimension | Key | Selection | Coded | Permitted values (current regions) |
| --- | --- | --- | ---: | --- |
| Placement | `placement` | One | 5 | Docked full-width below content (4) · Centered below content (1) |
| Key clusters | `keyClusters` | Many | 5 | Variables and math symbols (4) · Numeric digits (4) · Arithmetic operators (4) · Editing and navigation commands (5) · Alphabetic letters (1) |
| Layout switching | `layoutSwitching` | One | 4 | Toggle key for alternate layout (2) · Tab row of named layouts (2) |
| Command keys | `commandKeys` | Many | 5 | Backspace (5) · Caret left and right (4) · Enter or submit (5) · Function menu (2) · Audio feedback toggle (2) · Previous answer (2) |
| Template key style | `templateKeyStyle` | One | 4 | Letter placeholders (2) · Dotted box placeholders (2) |
| Key styling | `keyStyling` | Many | 5 | Tone varies by key category (4) · Accent-colored submit key (2) · Uniform key fill (1) · Wider command keys (1) |
| Panel controls | `panelControls` | Many | 4 | Keypad visibility toggle tab (2) · Close button (2) · Overflow menu (2) |
| Key layout | `keyLayout` | One | 1 | Staggered QWERTY rows (1) |

## addition-1635

**Action list item** · component

Users need to trigger a command from a list; each row pairs an icon, label and keyboard shortcut hint.

| Dimension | Key | Selection | Coded | Permitted values (current regions) |
| --- | --- | --- | ---: | --- |
| Region scope | `regionScope` | One | 14 | Single row (11) · Multiple rows (3) |
| Icon position | `iconPosition` | One | 13 | Leading (13) |
| Icon style | `iconStyle` | One | 13 | Outline (9) · Filled (4) |
| Label tone | `labelTone` | One | 14 | Muted (4) · Standard (10) |
| Label ellipsis | `labelEllipsis` | One | 14 | Plain label (8) · Ellipsis (6) |
| Shortcut hint | `shortcutHint` | One | 14 | Modifier combination (2) · Single key (3) · None (7) · Key sequence (2) |
| Shortcut style | `shortcutStyle` | One | 14 | Plain text (2) · None (7) · Keycap boxes (5) |
| Item state | `itemState` | One | 14 | Default (12) · Highlighted (2) |
| Container context | `containerContext` | One | 14 | Inline on canvas (4) · Side drawer menu (4) · Command palette (6) |
| Grouping cue | `groupingCue` | One | 14 | None (5) · Divider lines (4) · Section headings (5) |

## addition-1720

**Navigation rail** · component

Users need persistent access to top-level destinations without consuming width; a narrow vertical strip of labelled icon buttons along the edge provides it

| Dimension | Key | Selection | Coded | Permitted values (current regions) |
| --- | --- | --- | ---: | --- |
| Rail visibility | `visibility` | One | 113 | Fully visible (112) · Covered by overlay navigation drawer (1) |
| Edge placement | `edgePlacement` | One | 110 | Flush to screen edge, full height (14) · Inset below top header (5) · Full-width bar at top of page (9) · Full-width bar below main content (2) · Below header within a sidebar (32) · Within top header (40) · Full-width bar below top header (7) · Inset along bottom edge over main content (1) |
| Label placement | `labelPlacement` | One | 112 | Label below icon (4) · Text-only destinations (62) · Label beside icon (42) · Mixed text-only and icon-labelled destinations (3) · Icon-only destinations (1) |
| Active destination indicator | `activeIndicator` | One | 112 | None visible (56) · Filled rounded background on current item (20) · Filled rectangular background on current item (9) · Underline beneath current item (10) · Dimmed icon and label on current item (1) · Bold, darker label on current item (8) · Accent-colored label on current item (6) · Accent-colored label and rounded outline on current item (1) · Accent-colored label and underline beneath current item (1) |
| Rail surface | `railSurface` | One | 112 | Tinted surface distinct from content (29) · Same as page background (33) · Shares the header surface (48) · Translucent tinted surface distinct from content (2) · Shares the leads header surface (0) |
| Destination count | `destinationCount` | One | 112 | 2–4 destinations (61) · 5–7 destinations (36) · 8 or more destinations (14) · 1 destination (1) |
| Icon style | `iconStyle` | Many | 50 | Outline icons (36) · Filled colored badge icons (1) · Filled icons (33) |
| Auxiliary features | `auxiliaryFeatures` | Many | 70 | Menu toggle button at top (4) · Secondary item pinned at bottom with divider (2) · Disabled item shown dimmed (6) · Promotional items with colored badge icons (1) · Multi-line labels (6) · Account entry above destinations (6) · Numeric badge on a destination (3) · Section headings and dividers (4) · Trailing chevron on a destination (8) · Branding alongside destinations (13) · Trailing dropdown caret on a destination (12) · Search field (4) · Dividers between destinations (10) · Section headings (8) · Branding above destinations (13) · Account entry pinned at bottom (2) · Search button (2) · Shopping bag button (1) · Menu button (3) · Trailing account actions separated by a divider (3) · Status badge on a destination (2) · External link indicator on a destination (2) · Trailing account action (5) |
| Adjacent content | `adjacentContent` | One | 110 | Full-bleed map canvas (4) · Scrolling page content (43) · Page content (63) |
| Navigation orientation | `orientation` | One | 110 | Horizontal row (59) · Vertical list (51) |
| Destination hierarchy | `destinationHierarchy` | One | 110 | Top-level destinations with collapsed groups (14) · Top-level destinations with visible sublists (3) · Sublist with group headings (3) · Sublist without group headings (10) · Flat destination list (74) · Top-level destinations grouped by section (6) |
| Active destination accent | `activeAccent` | One | 3 | Accent bar on leading edge (3) |
| Destination row inset | `itemInset` | One | 39 | Full-width rows (13) · Inset rows (26) |
| Destination alignment | `destinationAlignment` | One | 107 | Start-aligned (71) · End-aligned (24) · Centered (12) |
| Backdrop dimming | `backdropDimming` | One | 110 | No backdrop dimming (109) · Dimmed by overlay backdrop (1) |
| Destination distribution | `destinationDistribution` | One | 0 | Evenly distributed across the bar (0) |

## addition-1754

**Legal footer** · pattern

People need access to attribution, terms, privacy and feedback; a compact strip of links at the bottom edge provides them without interrupting the main task.

| Dimension | Key | Selection | Coded | Permitted values (current regions) |
| --- | --- | --- | ---: | --- |
| Placement | `placement` | One | 19 | Directly below content (6) · Bottom of viewport (12) · Top of viewport (1) |
| Content types | `contentTypes` | Many | 19 | Source repository link (5) · Affiliated service links (2) · Copyright year (3) · Contact link (3) · Site title (1) · Primary navigation (5) · Brand logo (1) · Contact details (1) · Legal links (9) · Attribution (4) · License notice (1) · Data attribution (2) · Region setting (1) · Feedback link (6) · Scale indicator (1) · Disclaimer notice (4) · Help link (4) · Donation link (1) · Secondary navigation (2) |
| Link presentation | `linkPresentation` | Many | 19 | Icon links (1) · Text links (18) |
| Alignment | `alignment` | One | 19 | Right-aligned (6) · Centered (6) · Split left and right (7) |
| Background treatment | `backgroundTreatment` | One | 19 | Tinted band (1) · Divider line on page background (3) · Elevated bar with shadow (1) · Dark contrasting band (1) · Same as page background (11) · Translucent overlay on content (2) |
| Type scale | `typeScale` | One | 19 | Icon only (1) · Body-size text (4) · Small muted text (14) |
| Layout | `layout` | One | 19 | Single row (16) · Multi-column (1) · Stacked rows (2) |

## addition-1760

**Input–output transformer** · pattern

People need to convert content from one form to another and compare the result. Side-by-side source and result panes with paired option selectors show the input and its transformed output together.

| Dimension | Key | Selection | Coded | Permitted values (current regions) |
| --- | --- | --- | ---: | --- |
| Source/result pane arrangement | `paneArrangement` | One | 7 | Side-by-side equal panes (6) · Single upload container spanning both columns (1) · Vertically stacked fields (0) |
| Paired option selector style | `optionSelectorStyle` | One | 6 | Dropdown selectors (3) · Inline tab list with overflow dropdown (3) |
| Source–target swap control | `swapControl` | One | 5 | Icon button between selectors (5) |
| Source auto-detect option | `sourceAutoDetect` | One | 4 | Auto-detect option offered (4) |
| Visible input methods | `inputMethods` | Many | 8 | Text entry (7) · File drag-and-drop (2) · Voice input (2) · Virtual keyboard (2) · File browse button (1) |
| Result pane empty state | `outputPaneState` | One | 4 | Blank pane (1) · Placeholder label on tinted pane (2) · No result pane shown (1) |
| Selector placement | `selectorPlacement` | One | 5 | Centered shared bar above panes (1) · Above each pane (4) · Inside each field at the trailing edge (0) |
| Conversion rate placement | `conversionRatePlacement` | One | 0 | Centered above both fields (0) |

## addition-1910

**Highlighted menu item** · component

People need to see which option will run when they press Enter. The highlighted row shows the active option in the list.

| Dimension | Key | Selection | Coded | Permitted values (current regions) |
| --- | --- | --- | ---: | --- |
| Highlight style | `highlightStyle` | One | 2 | Subtle background fill (2) |
| Highlight shape | `highlightShape` | One | 2 | Rounded rectangle (2) |
| Row contents | `rowContents` | Many | 2 | Leading icon (1) · Text label (2) · Trailing keyboard shortcut (1) |
| List context | `listContext` | One | 2 | Command palette with grouped sections (2) |
| Highlight position | `highlightPosition` | One | 2 | First item in list (2) |

## addition-1940

**Icon grid** · component

Users scan many visual items quickly; a uniform grid of tiles shows each item's glyph for rapid visual recognition and selection.

| Dimension | Key | Selection | Coded | Permitted values (current regions) |
| --- | --- | --- | ---: | --- |
| Tile content | `tileContent` | Many | 3 | Glyph only (3) |
| Tile shape | `tileShape` | One | 3 | Square rounded (1) · Square sharp-cornered (2) |
| Tile sizing | `tileSizing` | One | 3 | Uniform fixed size (3) |
| Tile background | `tileBackground` | One | 3 | Subtle filled (1) · Contrasting filled (2) |
| Item density | `itemDensity` | One | 3 | High (1) · Low (2) |
| Grid overflow | `gridOverflow` | One | 1 | Vertical scroll (1) |
| Companion controls | `companionControls` | Many | 1 | Search field (1) · Sort control (1) · Category filter sidebar (1) |
| Tile edge treatment | `tileEdgeTreatment` | One | 2 | Inset shadow (2) |
| Grid columns | `gridColumns` | One | 2 | Three columns (2) |
| Grid alignment | `gridAlignment` | One | 2 | Centered (2) |
| Glyph style | `glyphStyle` | One | 2 | Monochrome silhouette (2) |

## addition-1982

**Promotional overlay** · component

Sites need to surface an offer without blocking the task; a dismissible floating panel anchored to a corner shows the promotion while the main content stays usable.

| Dimension | Key | Selection | Coded | Permitted values (current regions) |
| --- | --- | --- | ---: | --- |
| Anchor position | `anchorPosition` | One | 1 | Bottom-right corner (1) |
| Dismiss control | `dismissControl` | One | 1 | Close icon in header (1) |
| Header label | `headerLabel` | One | 1 | Uppercase small caption (1) |
| Promotion content | `promotionContent` | Many | 1 | Product image (1) · Product title (1) · Price text (1) |
| Multi-item navigation | `multiItemNavigation` | One | 1 | Pagination dots carousel (1) |
| Panel styling | `panelStyling` | Many | 1 | Rounded corners (1) · Subtle border (1) · Light background distinct from page (1) |
| Background interaction | `backgroundInteraction` | One | 1 | No backdrop, page remains visible (1) |
| Media state | `mediaState` | One | 1 | Image placeholder not loaded (1) |

## addition-1986

**Layout toggle toolbar** · component

Lets people show or hide workspace regions with a row of icon toggle buttons that keep their pressed state.

| Dimension | Key | Selection | Coded | Permitted values (current regions) |
| --- | --- | --- | ---: | --- |
| Placement | `placement` | One | 4 | Title bar trailing edge (3) · Title bar center (1) |
| Button content | `buttonContent` | One | 4 | Icon only (3) · Text only (1) |
| Toggled regions | `toggledRegions` | Many | 2 | Primary sidebar (1) · Bottom panel (1) · Secondary sidebar (1) · Code editor panes (1) · Output pane (1) |
| State indication | `stateIndication` | Many | 4 | Filled region in icon (3) · Darker background for pressed buttons (1) |
| Additional controls | `additionalControls` | Many | 1 | Layout customization button (1) |
| Icon metaphor | `iconMetaphor` | One | 3 | Window schematic with highlighted region (3) |
| Visual style | `visualStyle` | One | 4 | Borderless monochrome icons (3) · Bordered segmented buttons (1) |

## addition-1990

**Keyboard shortcut hint** · component

Teaches keyboard shortcuts by showing key caps next to the command they trigger.

| Dimension | Key | Selection | Coded | Permitted values (current regions) |
| --- | --- | --- | ---: | --- |
| Hint placement | `hintPlacement` | One | 18 | Inline after label (11) · Inline before label (1) · On the control (4) · Inline within instructional text (2) |
| Key cap style | `keyCapStyle` | One | 18 | Filled rounded chip per key (11) · Bold text, no cap (1) · Plain text, no cap (3) · Single outlined rounded chip for the combination (3) |
| Key composition | `keyComposition` | One | 18 | Modifier plus symbol key (2) · Multiple modifiers plus letter key (4) · Single key (4) · Mixed across rows (2) · Modifier plus letter key (5) · Single key and sequential keys (1) |
| Modifier keys shown | `modifierKeys` | Many | 18 | Shift (9) · Ctrl (4) · Alt (4) · None (4) · Command (6) |
| Combination separator | `comboSeparator` | One | 18 | Plus sign between caps (4) · No combination shown (4) · Adjacent caps, no separator (6) · Word between sequential keys (1) · No separator within shared cap (2) · Plus sign within shared cap (1) |
| Host context | `hostContext` | One | 18 | Sidebar footer link (2) · Command palette list item (2) · Page help list (1) · Help dialog shortcut table (3) · Dropdown menu item (4) · On-screen piano keyboard (1) · Canvas help tip (1) · Editor help text (1) · Search field (2) · Link input field (1) |
| Command label presence | `commandLabel` | One | 18 | Text label present (15) · No separate text label (3) |
| Hint alignment | `hintAlignment` | One | 18 | Right-aligned in row (11) · Left-aligned before label (1) · Centered near bottom of control (1) · Centered below canvas (1) · Left-aligned below editor (1) · Right-aligned inside control (3) |
| Input types shown | `inputTypes` | Many | 14 | Keyboard key (14) · Mouse action (3) |
| Alternative bindings | `alternativeBindings` | One | 14 | No alternatives shown (11) · Alternatives joined by word (3) |
| List grouping | `listGrouping` | One | 9 | Ungrouped (6) · Multiple category groups (1) · Single category group (2) |
| Modifier notation | `modifierNotation` | One | 8 | Symbols (6) · Key names (2) |

## addition-2024

**Carousel paging buttons** · component

Users need to reveal off-screen items in a strip; previous/next arrows shift the visible window, disabled at the ends.

| Dimension | Key | Selection | Coded | Permitted values (current regions) |
| --- | --- | --- | ---: | --- |
| Arrow glyph | `arrowGlyph` | One | 7 | Chevron (7) |
| Button container | `buttonContainer` | One | 4 | Bare icon, no background (4) |
| Control placement | `controlPlacement` | One | 4 | Section header, right-aligned (2) · Vertically centered in carousel (2) |
| Button grouping | `buttonGrouping` | One | 4 | Adjacent pair (2) · Split pair at opposite edges (2) |
| Page indicator | `pageIndicator` | One | 7 | None (5) · Dots with active dot highlighted (2) |

## addition-2034

**Tag list** · component

Users need to see which categories an item belongs to without crowding the item. A row of compact tags with a '+N' overflow count shows the main tags and how many more exist.

| Dimension | Key | Selection | Coded | Permitted values (current regions) |
| --- | --- | --- | ---: | --- |
| Tag shape | `tagShape` | One | 26 | Pill (11) · Rectangle (6) · Plain text (9) |
| Tag fill | `tagFill` | One | 26 | Filled (17) · None (9) |
| Tag text color | `tagTextColor` | One | 26 | Neutral color (15) · Link color (11) |
| Tag text case | `tagTextCase` | One | 26 | Natural case (20) · Uppercase (6) |
| Tag prefix or label | `tagPrefix` | One | 26 | None (17) · Group label (6) · Hash symbol (3) |
| Separation between tags | `tagSeparation` | One | 22 | Gap between tags (16) · Divider lines between tags (6) |
| Tag layout | `tagLayout` | One | 26 | Single row (19) · Wrapped rows (4) · Inline in text (3) |
| Overflow indicator | `overflowIndicator` | One | 26 | None (16) · +N count (10) |
| Host context | `hostContext` | One | 26 | Page header (1) · Card (10) · List row (15) |

## addition-2047

**Expand view toggle** · component

Users need a larger view of a compact visualization; a toggle expands it in place

| Dimension | Key | Selection | Coded | Permitted values (current regions) |
| --- | --- | --- | ---: | --- |
| Icon glyph | `iconGlyph` | One | 2 | Diagonal outward arrows (2) |
| Labeling | `labeling` | One | 2 | Icon only (2) |
| Button container style | `buttonContainer` | One | 1 | Outlined square button (1) |
| Placement relative to visualization | `placementRelativeToVisualization` | One | 1 | Above visualization, left-aligned (1) |
| Adjacent controls | `adjacentControls` | Many | 1 | Download button (1) |
| Target visualization type | `targetVisualization` | One | 1 | Bar histogram with range slider (1) |
| Page context | `pageContext` | One | 1 | Sidebar filter panel (1) |

## addition-3201

**Window state controls** · component

Pop-out, exit-fullscreen, minimize and close buttons for a floating panel

| Dimension | Key | Selection | Coded | Permitted values (current regions) |
| --- | --- | --- | ---: | --- |
| Window actions | `windowActions` | Many | 2 | Pop out (1) · Fullscreen toggle (1) · Minimize (2) · Close (2) · Maximize (1) |
| Placement | `placement` | One | 2 | Upper-right corner (2) |
| Control layout | `layout` | One | 2 | Horizontal row (2) |
| Label style | `labelStyle` | One | 2 | Icon only (2) |
| Button background | `buttonBackground` | One | 2 | No distinct background (1) · Circular background (1) |

## addition-3540

**sign-in-form** · component

Owner-password-only login form with brand header, credential field, submit and connection-recovery action

| Dimension | Key | Selection | Coded | Permitted values (current regions) |
| --- | --- | --- | ---: | --- |
| Entry fields | `fields` | Many | 14 | Passcode (1) · Personal access token (1) · Password (11) · Username (1) · Email address (7) · Account identifier (2) · Verification code (2) |
| Field label placement | `fieldLabelPlacement` | One | 14 | Inside fields (4) · No dedicated label (1) · Above fields (8) · Beside fields (1) |
| Header content | `headerContent` | Many | 10 | Product name (4) · Sign-in heading (5) · Supporting description (7) · Brand mark (4) · Password recovery heading (1) |
| Field features | `fieldFeatures` | Many | 4 | Password visibility toggle (4) · Required field markers (2) · Leading field icons (2) · Image CAPTCHA (2) |
| Form actions | `actions` | Many | 14 | Submit credentials (13) · External credential setup link (1) · Retry connection (2) · Password recovery (4) · Reset form (2) · Register account (2) · Third-party sign-in (1) · Reset session (1) · Request password reset link (1) · Return to sign-in (1) |
| Submit button layout | `submitLayout` | One | 14 | Full-width button (8) · Shared action row (5) · Standalone compact button (1) |
| Supporting content | `supportContent` | Many | 5 | Numbered setup steps (1) · Data-handling reassurance (1) · Inline error message (2) · Terms consent checkbox (2) |
| Form purpose | `formPurpose` | One | 14 | Password recovery (1) · Sign in (13) |

## addition-5296

**current-time marker** · component

A red vertical line across all lanes and both gantts, with a timestamp flag at the top, showing the current time.

| Dimension | Key | Selection | Coded | Permitted values (current regions) |
| --- | --- | --- | ---: | --- |
| Line style | `lineStyle` | One | 4 | Thin solid vertical line (4) |
| Marker color | `markerColor` | One | 4 | Red (4) |
| Lane coverage | `laneCoverage` | One | 4 | All visible lanes across stacked timelines (4) |
| Label placement | `labelPlacement` | One | 4 | Top of each timeline, extending right from the line (4) |
| Label style | `labelStyle` | One | 4 | Filled rectangular flag with white text (4) |
| Timestamp precision | `timestampPrecision` | One | 4 | Seconds (4) |

