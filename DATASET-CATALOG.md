# Atlas Lab dataset catalog

Companion to the [dataset brief](./DATASET-BRIEF.md) · 13 December 2026, 20:58 UTC · 135 fully rated screens from 65 repositories

Use the index to check sample size, then follow an ID to see its definition, counting unit and allowed values. The same IDs appear in screen annotations. The 16 activity groups and dimension families come from the original [Pattern Atlas](./Pattern%20Atlas.html). The group describes the catalog entry. A screen can contain a component without its group’s archetype.

**Reading the index.** Repositories, screens and regions count machine consensus. Each region counts once even when several raters agree. Votes count individual detections across the three completed ratings per screen, including detections that did not reach consensus. The 558 unknown regions and 1,828 unknown votes are outside this index.

**Reading the tables.** Each count in parentheses is the number of consensus regions with that value. Coded counts regions with any value for the key. For `many`, one region can contribute to several value counts. A zero means no consensus observation here. An omitted key differs from a selected value named “None”. Definitions and units are quoted from the frozen codebook.

Codebook SHA-256 `6c2a1f2b7c23d7b70db8dbb209c4b8381d0b17056fab12fdf622d80d9c3488ea`

## Index

| Entry ID | Level | Repositories | Screens | Regions | Votes |
| --- | --- | ---: | ---: | ---: | ---: |
| [accordion](#accordion) | component | 5 | 9 | 9 | 32 |
| [activity-log](#activity-log) | pattern | 1 | 1 | 1 | 4 |
| [agent-run](#agent-run) | pattern | 1 | 1 | 1 | 3 |
| [ai-chat](#ai-chat) | pattern | 1 | 2 | 2 | 10 |
| [ai-provenance](#ai-provenance) | component | 0 | 0 | 0 | 0 |
| [analyze](#analyze) | archetype | 6 | 7 | 7 | 24 |
| [annotation](#annotation) | pattern | 0 | 0 | 0 | 0 |
| [app-shell](#app-shell) | pattern | 35 | 86 | 86 | 269 |
| [approval-flow](#approval-flow) | pattern | 0 | 0 | 0 | 1 |
| [autocomplete](#autocomplete) | component | 1 | 2 | 2 | 4 |
| [availability-picker](#availability-picker) | pattern | 0 | 0 | 0 | 0 |
| [badge](#badge) | component | 20 | 39 | 123 | 384 |
| [banner](#banner) | component | 6 | 6 | 6 | 17 |
| [booking-flow](#booking-flow) | pattern | 0 | 0 | 0 | 1 |
| [bottom-sheet](#bottom-sheet) | component | 0 | 0 | 0 | 0 |
| [breadcrumbs](#breadcrumbs) | component | 4 | 6 | 6 | 18 |
| [browse-collections](#browse-collections) | archetype | 16 | 27 | 27 | 94 |
| [bulk-actions](#bulk-actions) | component | 3 | 4 | 6 | 15 |
| [calendar](#calendar) | pattern | 3 | 3 | 4 | 12 |
| [canvas-editor](#canvas-editor) | pattern | 3 | 3 | 3 | 9 |
| [card](#card) | component | 24 | 45 | 156 | 465 |
| [carousel](#carousel) | component | 1 | 1 | 1 | 3 |
| [chart](#chart) | pattern | 8 | 11 | 24 | 66 |
| [chat-thread](#chat-thread) | pattern | 2 | 2 | 3 | 10 |
| [checkout](#checkout) | pattern | 2 | 3 | 3 | 10 |
| [choice-control](#choice-control) | component | 28 | 35 | 91 | 273 |
| [co-editing-presence](#co-editing-presence) | pattern | 0 | 0 | 0 | 0 |
| [code-editor](#code-editor) | pattern | 2 | 2 | 2 | 6 |
| [collaborate](#collaborate) | archetype | 0 | 0 | 0 | 0 |
| [color-picker](#color-picker) | component | 4 | 4 | 4 | 15 |
| [command-palette](#command-palette) | pattern | 0 | 0 | 0 | 0 |
| [comment-thread](#comment-thread) | pattern | 0 | 0 | 0 | 0 |
| [communicate](#communicate) | archetype | 5 | 5 | 5 | 18 |
| [comparison-table](#comparison-table) | pattern | 0 | 0 | 0 | 3 |
| [configure](#configure) | archetype | 4 | 5 | 5 | 18 |
| [confirmation](#confirmation) | component | 0 | 0 | 0 | 1 |
| [consume-media](#consume-media) | archetype | 8 | 10 | 10 | 31 |
| [contextual-help](#contextual-help) | pattern | 8 | 9 | 12 | 37 |
| [coordinated-views](#coordinated-views) | pattern | 0 | 0 | 0 | 1 |
| [create](#create) | archetype | 11 | 11 | 11 | 34 |
| [dashboard](#dashboard) | pattern | 6 | 7 | 7 | 20 |
| [data-table](#data-table) | pattern | 11 | 20 | 23 | 70 |
| [date-picker](#date-picker) | component | 2 | 3 | 4 | 16 |
| [delegate-ai](#delegate-ai) | archetype | 3 | 4 | 4 | 11 |
| [document-editor](#document-editor) | pattern | 2 | 2 | 2 | 6 |
| [drag-reorder](#drag-reorder) | component | 2 | 2 | 2 | 14 |
| [drawer](#drawer) | component | 3 | 10 | 10 | 34 |
| [empty-state](#empty-state) | component | 12 | 14 | 17 | 59 |
| [enter-data](#enter-data) | archetype | 19 | 24 | 24 | 81 |
| [explore-space](#explore-space) | archetype | 1 | 1 | 1 | 3 |
| [faceted-search](#faceted-search) | pattern | 0 | 0 | 0 | 0 |
| [feed](#feed) | pattern | 2 | 3 | 3 | 8 |
| [file-manager](#file-manager) | pattern | 0 | 0 | 0 | 0 |
| [file-upload](#file-upload) | component | 11 | 11 | 13 | 37 |
| [filter-controls](#filter-controls) | component | 7 | 9 | 10 | 36 |
| [focus-context](#focus-context) | pattern | 0 | 0 | 0 | 1 |
| [form](#form) | pattern | 27 | 38 | 40 | 118 |
| [gantt-timeline](#gantt-timeline) | pattern | 0 | 0 | 0 | 0 |
| [generative-variations](#generative-variations) | pattern | 0 | 0 | 0 | 0 |
| [guide](#guide) | archetype | 4 | 5 | 5 | 15 |
| [inbox](#inbox) | pattern | 1 | 1 | 1 | 6 |
| [inline-edit](#inline-edit) | component | 1 | 1 | 3 | 15 |
| [inline-suggestion](#inline-suggestion) | pattern | 0 | 0 | 0 | 0 |
| [kanban-board](#kanban-board) | pattern | 0 | 0 | 0 | 0 |
| [map-explorer](#map-explorer) | pattern | 0 | 0 | 0 | 0 |
| [media-player](#media-player) | pattern | 3 | 3 | 4 | 12 |
| [menu](#menu) | component | 16 | 32 | 50 | 192 |
| [modal-dialog](#modal-dialog) | component | 2 | 4 | 4 | 13 |
| [monitor](#monitor) | archetype | 9 | 12 | 12 | 39 |
| [navigate](#navigate) | archetype | 12 | 19 | 19 | 80 |
| [node-editor](#node-editor) | pattern | 0 | 0 | 0 | 0 |
| [notebook](#notebook) | pattern | 0 | 0 | 0 | 0 |
| [notification-center](#notification-center) | pattern | 2 | 3 | 3 | 12 |
| [object-viewer-3d](#object-viewer-3d) | pattern | 0 | 0 | 0 | 0 |
| [onboarding-tour](#onboarding-tour) | pattern | 1 | 1 | 1 | 3 |
| [overview-detail](#overview-detail) | pattern | 2 | 2 | 2 | 7 |
| [pagination](#pagination) | component | 3 | 3 | 3 | 13 |
| [pivot-table](#pivot-table) | pattern | 1 | 1 | 1 | 4 |
| [plan-picker](#plan-picker) | pattern | 3 | 3 | 3 | 9 |
| [playlist-queue](#playlist-queue) | pattern | 0 | 0 | 0 | 0 |
| [popover](#popover) | component | 0 | 0 | 0 | 1 |
| [product-configurator](#product-configurator) | pattern | 1 | 1 | 1 | 3 |
| [progress-indicator](#progress-indicator) | component | 7 | 7 | 7 | 25 |
| [prompt-input](#prompt-input) | component | 0 | 0 | 0 | 0 |
| [property-inspector](#property-inspector) | component | 1 | 1 | 1 | 3 |
| [rating](#rating) | component | 3 | 4 | 14 | 33 |
| [reactions](#reactions) | component | 0 | 0 | 0 | 0 |
| [reader](#reader) | pattern | 8 | 12 | 12 | 37 |
| [recommendations](#recommendations) | pattern | 2 | 2 | 2 | 7 |
| [schedule](#schedule) | archetype | 3 | 3 | 3 | 9 |
| [search](#search) | archetype | 7 | 8 | 8 | 26 |
| [search-results](#search-results) | pattern | 0 | 0 | 0 | 2 |
| [seat-map](#seat-map) | pattern | 0 | 0 | 0 | 0 |
| [settings](#settings) | pattern | 5 | 5 | 5 | 16 |
| [sharing-permissions](#sharing-permissions) | pattern | 1 | 1 | 1 | 2 |
| [slider](#slider) | component | 6 | 6 | 8 | 24 |
| [sort-control](#sort-control) | component | 1 | 1 | 1 | 3 |
| [split-pane](#split-pane) | component | 4 | 4 | 4 | 10 |
| [spreadsheet](#spreadsheet) | pattern | 1 | 1 | 1 | 2 |
| [stat-tile](#stat-tile) | component | 6 | 6 | 22 | 66 |
| [status-tracker](#status-tracker) | pattern | 1 | 1 | 1 | 4 |
| [stepper](#stepper) | component | 0 | 0 | 0 | 1 |
| [stories](#stories) | pattern | 0 | 0 | 0 | 0 |
| [suggestion-chips](#suggestion-chips) | component | 0 | 0 | 0 | 0 |
| [tabs](#tabs) | component | 8 | 12 | 23 | 75 |
| [tag-input](#tag-input) | component | 1 | 1 | 3 | 6 |
| [task-list](#task-list) | pattern | 0 | 0 | 0 | 2 |
| [text-field](#text-field) | component | 37 | 62 | 155 | 450 |
| [timeline-editor](#timeline-editor) | pattern | 1 | 1 | 1 | 3 |
| [toast](#toast) | component | 0 | 0 | 0 | 0 |
| [tooltip](#tooltip) | component | 1 | 1 | 1 | 16 |
| [transact](#transact) | archetype | 5 | 6 | 6 | 19 |
| [tree-view](#tree-view) | component | 5 | 11 | 13 | 41 |
| [undo](#undo) | component | 3 | 3 | 4 | 11 |
| [version-history](#version-history) | pattern | 1 | 1 | 1 | 3 |
| [video-call](#video-call) | pattern | 0 | 0 | 0 | 0 |
| [view-switcher](#view-switcher) | component | 4 | 7 | 8 | 26 |
| [wizard](#wizard) | pattern | 0 | 0 | 0 | 0 |
| [zoomable-canvas](#zoomable-canvas) | pattern | 2 | 2 | 2 | 6 |

## Activity group · Analyze and visualize

### analyze

**Analyze and visualize** · archetype · 7 consensus regions · [Index](#index)

> Find structure in data through representations of it: encode values as marks, link views, and interrogate what the encoding shows.
>
> **Unit**  One analytical surface over one dataset or model.

| Key | Dimension | Family | Select | Coded | Allowed values (regions) |
| --- | --- | --- | --- | ---: | --- |
| `encoding` | Mark and channel | encoding | many | 5 | Position (5) · Length or size (3) · Colour (5) · Shape (0) · Connection (1) · Text and number (3) |
| `linkage` | Linkage | composition | one | 7 | Single view (7) · Coordinated multiple views (0) · Overview plus focus in one field (0) · Sequential drill (0) |
| `interrogation` | Interrogation | invocation | many | 4 | Select and highlight (0) · Brush a region (0) · Filter and parameter (4) · Natural-language ask (0) · Compute a derived field (0) · Write a query (0) |
| `initiative` | Initiative | initiative | one | 7 | Person builds the view (3) · Recommended encodings (0) · Automated insights (0) · Conversational analysis (0) · Fixed authored view (4) |

### chart

**Chart** · pattern · 24 consensus regions · [Index](#index)

> A visual encoding of data values as marks and channels so a person can see distributions, comparisons and trends.
>
> **Unit**  One chart instance bound to one query or table.

| Key | Dimension | Family | Select | Coded | Allowed values (regions) |
| --- | --- | --- | --- | ---: | --- |
| `markType` | Mark type | encoding | one | 23 | Points (1) · Bars (10) · Lines (2) · Areas (1) · Arcs (3) · Cells (0) · Glyphs (6) |
| `channels` | Channels used | encoding | many | 18 | Position (15) · Length (8) · Colour hue or value (15) · Size (1) · Shape (0) · Opacity (0) · Animation (0) |
| `scale` | Scale | layout | one | 14 | Linear (6) · Logarithmic (0) · Ordinal or band (5) · Time (0) · Radial (3) |
| `faceting` | Facet or small multiples | layout | one | 23 | Single plot (19) · Small multiples (0) · Layered series (4) · Dual axis (0) |
| `inspectBy` | Inspect by | invocation | many | 0 | Hover tooltip (0) · Click to select (0) · Brush a region (0) · Cross-filter linked views (0) · Click-through to source rows (0) |
| `authorship` | Authorship | initiative | one | 24 | Author-specified (23) · Builder UI (1) · Recommended chart type (0) · Generated from a question (0) |
| `annotation` | Annotation | feedback | many | 20 | None (13) · Reference lines (5) · Callout labels (2) · Story points (0) · Automated insight captions (0) |
| `adaptation` | Adaptation | adaptation | one | 17 | Fixed desktop chart (17) · Reflow for narrow screens (0) · Aggregate when dense (0) · Switch mark type by size (0) |

### coordinated-views

**Coordinated views** · pattern · 0 consensus regions · [Index](#index)

> Several views of the same or related data that stay synchronized through shared selection, filter or navigation.
>
> **Unit**  One coordinated set of views over shared data.

| Key | Dimension | Family | Select | Coded | Allowed values (regions) |
| --- | --- | --- | --- | ---: | --- |
| `linkChannel` | Link channel | composition | many | 0 | Selection highlight (0) · Filter (0) · Navigation or camera (0) · Parameters (0) · Derived aggregates (0) |
| `arrangement` | Arrangement | layout | one | 0 | Tiled dashboard (0) · Split panes (0) · Tabbed views (0) · Overview–detail split (0) · Floating layers (0) |
| `trigger` | Trigger | invocation | many | 0 | Click a mark (0) · Brush a region (0) · Hover (0) · Change a control (0) · Follow a story beat (0) · Pan or zoom (0) · Pan or zoom the view (0) |
| `scope` | Scope | scope | one | 0 | One mark (0) · A brushed subset (0) · A categorical group (0) · All linked views (0) · One view only (0) |
| `feedback` | Feedback | feedback | many | 0 | Highlight in place (0) · Grey-out non-matches (0) · Count of selected rows (0) · Empty-state in a linked view (0) · Action breadcrumb (0) |
| `authorship` | Authorship | initiative | one | 0 | Fixed published dashboard (0) · Author arranges views (0) · Person adds a linked view (0) · Suggested companion views (0) |

### focus-context

**Focus + context** · pattern · 0 consensus regions · [Index](#index)

> A detailed focus region shown inside a continuously visible surrounding context in the same visual field—unlike overview–detail, which separates an overview of many items from a distinct detail view of one selected item.
>
> **Unit**  One focus region inside one continuous context field.

| Key | Dimension | Family | Select | Coded | Allowed values (regions) |
| --- | --- | --- | --- | ---: | --- |
| `relation` | Relation | composition | one | 0 | Embedded magnification (0) · Distortion of one space (0) · Semantic zoom levels (0) · Inset mini-map with live focus (0) · Salience-only focus (0) |
| `arrangement` | Arrangement | layout | one | 0 | Lens over a base map (0) · Fisheye stretch (0) · Overview inset (0) · Edge-aware focus panel (0) · XR egocentric focus (0) · Whole-field zoom (0) · Whole-view zoom (0) |
| `moveBy` | Move by | invocation | many | 0 | Drag the lens (0) · Pointer-driven fisheye (0) · Pan and zoom the space (0) · Search then frame (0) · Follow a selection (0) |
| `focusContent` | Focus content | content | many | 0 | Geometric magnification only (0) · Extra labels and attributes (0) · Editable detail controls (0) · Hidden context declutter (0) |
| `interest` | Interest scope | scope | one | 0 | Pointer locus (0) · Explicit selection (0) · Search match set (0) · Task-defined DOI function (0) · Uniform zoom (0) |
| `orientation` | Orientation | feedback | many | 0 | Visible surrounding context (0) · Locator inset (0) · Breadcrumb of scale (0) · Distortion cues (0) · Lost without leaving (0) |

### notebook

**Notebook** · pattern · 0 consensus regions · [Index](#index)

> An interleaved document of prose, code and outputs where analysis is authored as executable cells that produce tables, charts and narrative.
>
> **Unit**  One notebook document bound to one runtime.

| Key | Dimension | Family | Select | Coded | Allowed values (regions) |
| --- | --- | --- | --- | ---: | --- |
| `cellTypes` | Cell types | composition | many | 0 | Code cells (0) · Markdown cells (0) · SQL cells (0) · UI widget cells (0) · Chart-builder cells (0) |
| `deps` | Dependency model | composition | one | 0 | Top-to-bottom order (0) · Reactive graph (0) · Explicit run selection (0) · Parameterized notebooks (0) |
| `execution` | Execution | flow | one | 0 | Run all top-down (0) · Run selected (0) · Reactive recompute (0) · Scheduled or pipeline run (0) · Branching experiments (0) |
| `output` | Output | content | many | 0 | Text and tables (0) · Inline charts (0) · Interactive widgets (0) · Errors and stack traces (0) · Hidden or collapsed output (0) |
| `layout` | Layout | layout | one | 0 | Linear scroll (0) · Side-by-side editor and preview (0) · Outline sidebar (0) · App or dashboard mode (0) · Collaborative multiplayer canvas (0) |
| `feedback` | Feedback | feedback | many | 0 | Cell busy indicator (0) · Kernel status (0) · Stale output badges (0) · Progress for long jobs (0) · Diff of outputs after rerun (0) |
| `assistance` | Assistance | initiative | many | 0 | None (0) · Autocomplete and docs (0) · Generate a cell (0) · Explain this output (0) · Fix and rerun (0) |

### pivot-table

**Pivot table** · pattern · 1 consensus region · [Index](#index)

> A matrix that aggregates measures over chosen row and column dimensions, with drill, pivot and filter as first-class operations.
>
> **Unit**  One pivot configuration over one fact table or cube.

| Key | Dimension | Family | Select | Coded | Allowed values (regions) |
| --- | --- | --- | --- | ---: | --- |
| `binding` | Binding | composition | many | 1 | Flat row and column fields (1) · Hierarchical nesting (1) · Multiple measures (0) · Calculated measures (0) · Swap axes (0) |
| `aggregate` | Aggregate | encoding | one | 1 | Sum (1) · Count or distinct count (0) · Average (0) · Percent of total (0) · Running total (0) |
| `cellDisplay` | Cell display | encoding | one | 1 | Number only (1) · Heat colour on cells (0) · Inline mini-bars (0) · Sparklines in cells (0) |
| `drill` | Drill | flow | many | 0 | Expand hierarchy (0) · Drill down one level (0) · Drill through to rows (0) · Slice by filter (0) · Keep only / exclude (0) |
| `layout` | Layout | layout | one | 1 | Compact form (0) · Tabular form (1) · Outline form (0) · Frozen headers with scroll (0) |
| `authorship` | Authorship | initiative | one | 1 | Person builds the pivot (1) · Saved pivot views (0) · Recommended pivot (0) · Ask for a crosstab (0) |
| `refresh` | Refresh | lifecycle | one | 1 | Manual refresh (0) · On field change (1) · Scheduled extract refresh (0) · Streaming partial updates (0) |

## Activity group · Browse collections

### browse-collections

**Browse collections** · archetype · 27 consensus regions · [Index](#index)

> Scan many comparable things, narrow to the relevant few, and focus on one — the activity behind shopping, inboxes, file systems and search results alike.
>
> **Unit**  One presentation of one collection (a screen can hold several).

| Key | Dimension | Family | Select | Coded | Allowed values (regions) |
| --- | --- | --- | --- | ---: | --- |
| `depth` | Depth per item | content | one | 22 | Name only (1) · Summary (12) · Rich preview (7) · Full inline (1) · Media only (1) |
| `aggregate` | Collection-level abstraction | content | many | 19 | None (16) · Counts and totals (3) · Clusters (0) · Visual encoding (1) |
| `structure` | Structure | composition | one | 25 | Flat (22) · Grouped (2) · Hierarchical (1) · Networked (0) · Spatial (0) · Temporal (0) |
| `multiplicity` | Multiplicity | composition | one | 26 | Single collection (24) · Coordinated collections (0) · Nested collections (2) · Many collections (0) |
| `arrangement` | Arrangement | layout | one | 25 | List (7) · Grid (7) · Table (11) · Board (0) · Map (0) · Timeline (0) · Canvas (0) · Plot (0) · Shelves (0) · Graph (0) |
| `narrowing` | Narrowing mechanisms | scope | many | 25 | Scan (21) · Sort (1) · Filter (7) · Search (7) · Group (0) · Zoom (0) |
| `portion` | Portion present | scope | one | 19 | Everything (18) · Pages (1) · Infinite scroll (0) · Load more (0) · Virtualized (0) |

### comparison-table

**Comparison table** · pattern · 0 consensus regions · [Index](#index)

> A few selected items side by side against shared attributes, so that differences can be read and a choice made.
>
> **Unit**  One comparison of two or more items.

| Key | Dimension | Family | Select | Coded | Allowed values (regions) |
| --- | --- | --- | --- | ---: | --- |
| `criteria` | Attribute selection | content | one | 0 | Fixed spec rows (0) · All attributes (0) · User-built criteria (0) |
| `valueForm` | Value form | content | many | 0 | Raw values (0) · Normalized ratings (0) · Bars (0) · Checkmarks (0) |
| `origin` | Origin of items | composition | one | 0 | Curated by the vendor (0) · Added from the overview (0) · Suggested alternatives (0) · Picked on the compare page (0) · Gathered while browsing (0) |
| `orientation` | Orientation | layout | one | 0 | Items as columns (0) · Items as rows (0) · Cards with synchronized scroll (0) |
| `sticky` | Sticky parts | layout | many | 0 | Item headers (0) · Criteria labels (0) |
| `emphasis` | Emphasis | feedback | one | 0 | None (0) · Highlight differences (0) · Highlight the best value (0) · Hide identical rows (0) |
| `decision` | Decision support | scope | many | 0 | None (0) · Weighted scoring (0) · Notes per cell (0) · Pick a winner (0) |

### data-table

**Data table** · pattern · 23 consensus regions · [Index](#index)

> Items as rows against attributes as columns, built for scanning, comparing, sorting, filtering and acting on many items at once.
>
> **Unit**  One table over one record set.

| Key | Dimension | Family | Select | Coded | Allowed values (regions) |
| --- | --- | --- | --- | ---: | --- |
| `columnSet` | Column set | content | one | 23 | Fixed (22) · Show and hide (0) · Computed columns (1) · Generated columns (0) |
| `cellRendering` | Cell rendering | content | many | 21 | Plain text (20) · Chips and avatars (6) · In-cell charts (1) · Editable input (1) |
| `density` | Density | layout | one | 21 | Compact (6) · Standard (11) · Comfortable (4) |
| `frozen` | Frozen regions | layout | many | 3 | Sticky header (3) · Frozen first column (0) · Pinned columns (0) |
| `rowExpansion` | Row expansion | layout | one | 22 | None (18) · Detail row (1) · Tree rows (1) · Grouped rows (2) |
| `selection` | Selection | scope | one | 22 | None (21) · Single row (0) · Multiple rows (1) · Cell ranges (0) |
| `opScope` | Operations apply to | scope | many | 7 | Row (7) · Selection (1) · Column (0) · Whole table (4) |
| `aggregation` | Aggregation | composition | many | 22 | Flat (21) · Group by column (0) · Pivot (1) · Footer aggregates (0) |
| `openIn` | Row opens in | invocation | one | 11 | Side-by-side (0) · Modal (0) · New page (11) · In-place (0) · Bottom panel (0) |
| `smallScreen` | Small-screen behaviour | adaptation | one | 1 | Horizontal scroll (1) · Stack to cards (0) · Priority columns (0) · Column chooser (0) |

### feed

**Feed** · pattern · 3 consensus regions · [Index](#index)

> An unbounded, continuously arriving stream of heterogeneous items, ordered by time or by ranking and consumed by scrolling.
>
> **Unit**  One feed surface (home, following, a topic feed) within one app.

| Key | Dimension | Family | Select | Coded | Allowed values (regions) |
| --- | --- | --- | --- | ---: | --- |
| `density` | Density | content | one | 3 | Headline (1) · Card preview (1) · Full post (1) · Full-screen single item (0) |
| `heterogeneity` | Heterogeneity | content | many | 2 | Uniform posts (2) · Mixed media types (0) · Injected modules (0) · Ads (0) |
| `ordering` | Ordering | initiative | one | 3 | Chronological (3) · Ranked (0) · Sort by user (0) · Switchable (0) · Editorially curated (0) |
| `sources` | Sources | initiative | many | 3 | Followed accounts (0) · Topics (0) · Algorithmic discovery (0) · Custom feeds (0) · Lists (0) · All posts (3) · Global pool (0) |
| `arrangement` | Arrangement | layout | one | 3 | Single column (3) · Multi-column (0) · Masonry grid (0) · Vertical pager (0) |
| `loading` | Loading | lifecycle | many | 1 | Infinite scroll (0) · New-posts pill (0) · Pull to refresh (0) · Paged (0) · Live insertion (1) |
| `position` | End and position | lifecycle | one | 1 | Endless (1) · Caught-up marker (0) · Resume position (0) |
| `nesting` | Nesting | composition | many | 2 | Flat (2) · Expandable threads (0) · Embedded reposts (0) · Carousel inside post (0) · Clustered stories (0) · Clustered coverage (0) |

### file-manager

**File manager** · pattern · 0 consensus regions · [Index](#index)

> Browse, organize, preview and act on files and folders arranged in a hierarchy of locations.
>
> **Unit**  One location view within one file manager.

| Key | Dimension | Family | Select | Coded | Allowed values (regions) |
| --- | --- | --- | --- | ---: | --- |
| `view` | Item view | layout | one | 0 | Icons (0) · List (0) · Columns (0) · Gallery (0) · Details table (0) |
| `preview` | Preview placement | layout | one | 0 | None (0) · Preview pane (0) · Overlay preview (0) · Viewer page (0) |
| `traversal` | Traversal | composition | one | 0 | Tree plus content (0) · Miller columns (0) · Drill-down with breadcrumbs (0) · Search first (0) |
| `multi` | Multiple locations | composition | one | 0 | Single window (0) · Tabs (0) · Dual pane (0) |
| `metadata` | Metadata shown | content | many | 0 | Name (0) · Size and kind (0) · Dates (0) · Tags and colours (0) · Owner and sharing (0) · Thumbnails (0) · Last change (0) |
| `grouping` | Grouping | scope | one | 0 | None (0) · By kind (0) · By date (0) · Saved searches as folders (0) |
| `ownership` | Ownership surfaces | collaboration | many | 0 | Local only (0) · Shared-with-me area (0) · Activity panel (0) |

### kanban-board

**Kanban board** · pattern · 0 consensus regions · [Index](#index)

> Items as cards in columns that stand for states or categories; moving a card between columns changes its value.
>
> **Unit**  One board configuration over one set of items.

| Key | Dimension | Family | Select | Coded | Allowed values (regions) |
| --- | --- | --- | --- | ---: | --- |
| `columns` | Column source | composition | one | 0 | Workflow status (0) · Any single-select field (0) · Assignee (0) · Manual lists (0) |
| `swimlanes` | Swimlanes | composition | one | 0 | None (0) · By assignee (0) · By parent or epic (0) · By query (0) · Manual lanes (0) |
| `cardFields` | Card attributes | content | many | 0 | Title (0) · Assignee avatar (0) · Labels (0) · Due date (0) · Estimate (0) · Cover image (0) · Sub-task progress (0) · Amount or value (0) |
| `columnSummary` | Column summaries | content | many | 0 | None (0) · Card count (0) · WIP limit (0) · Sum of an attribute (0) |
| `transitions` | Transition rules | flow | many | 0 | Free movement (0) · Allowed transitions only (0) · Required fields (0) · Automation on move (0) |
| `cardSize` | Card size | layout | one | 0 | Compact (0) · Default (0) · Expanded (0) |
| `columnBehaviour` | Column behaviour | layout | many | 0 | Horizontal scroll (0) · Collapsible columns (0) · Fit to width (0) · One at a time (0) |
| `openIn` | Card opens in | invocation | one | 0 | Modal (0) · Side-by-side (0) · New page (0) · In-place (0) |
| `filters` | Filtering | scope | many | 0 | Quick filters (0) · Search (0) · Only my items (0) · Saved views (0) |

### overview-detail

**Overview–detail** · pattern · 2 consensus regions · [Index](#index)

> An overview of many items, each shown through a few key attributes, paired with a detail view that shows many or all attributes of a selected item.
>
> **Unit**  One overview→detail relationship; a page with two overviews linked to one detail view counts twice.

| Key | Dimension | Family | Select | Coded | Allowed values (regions) |
| --- | --- | --- | --- | ---: | --- |
| `attributePlacement` | Attribute is shown… | content | many | 0 | In overview only (0) · In detail view only (0) · In both views (0) |
| `abstraction` | Overview abstractions | content | many | 0 | Graphic (0) · Style (0) · Summary (0) · Category (0) · Sum or average (0) · Minimum or maximum (0) · Ranking or order (0) |
| `truncation` | Long text in the overview | content | one | 2 | Ellipsis (0) · Fade-out gradient (0) · Full text (2) |
| `relationship` | Relationships | composition | one | 1 | One-to-one (1) · Many overviews to one detail view (0) · One overview to many detail views (0) |
| `recursion` | Recursion | composition | many | 1 | None (1) · Overview inside detail view (0) · Detail views in between (0) |
| `linking` | Linking across overviews | composition | one | 1 | Independent (0) · Synchronized navigation (1) |
| `openIn` | Overview–detail arrangement | layout | one | 1 | Side-by-side (1) · New page (0) · Replace (0) · In-place (0) · Pop-up (0) · Popover (0) · Tooltip (0) · Picture-in-picture (0) · Side menu (0) · Table of contents (0) · Under overview (0) · Above overview (0) |
| `overviewType` | Overview layout | layout | many | 2 | List (1) · Grid (1) · Table (0) · Map (0) · Hierarchy (0) · Timeline (0) · Plot (0) · Canvas (0) |
| `detailMultiplicity` | Detail views open | layout | one | 1 | One at a time (1) · Many at a time (0) |
| `openBy` | Opened by | invocation | many | 1 | Click (1) · Hover (0) · Back button (0) · Custom event (0) |
| `openFrom` | Opened from | invocation | one | 2 | Whole item (1) · Specific attribute (0) · Several attributes, several details (1) |
| `attributeScope` | Attribute scope | scope | many | 2 | Per item (1) · Per collection (1) |

### accordion

**Accordion** · component · 9 consensus regions · [Index](#index)

> Stacked sections whose headers expand to reveal their content in place.
>
> **Unit**  One accordion group.

| Key | Dimension | Family | Select | Coded | Allowed values (regions) |
| --- | --- | --- | --- | ---: | --- |
| `policy` | Open at once | scope | one | 5 | One at a time (0) · Many at a time (5) · All open by default (0) |
| `header` | Header content | content | many | 9 | Title only (8) · Title plus summary value (1) · Status indicator (1) |
| `toggle` | Toggle by | invocation | many | 9 | Header click (8) · Indicator only (1) · Expand all control (0) · Keyboard (0) |
| `memory` | State memory | lifecycle | one | 0 | Resets (0) · Per session (0) · Persists (0) |

### bulk-actions

**Bulk actions** · component · 6 consensus regions · [Index](#index)

> Selecting many items and applying one action to all of them.
>
> **Unit**  One bulk-action flow.

| Key | Dimension | Family | Select | Coded | Allowed values (regions) |
| --- | --- | --- | --- | ---: | --- |
| `selection` | Selection | scope | many | 4 | Checkbox per row (4) · Shift-click range (0) · All matching, not just this page (0) · Marquee (0) · Pick up and gather (0) · Drag across (0) · Pick up and tap to add (0) |
| `surface` | Surface | layout | one | 6 | Contextual toolbar (6) · Floating action bar (0) · Context menu (0) · Drop onto a target (0) · Wizard (0) · Side panel (0) · Wizard page (0) · Keyboard shortcut (0) · Command palette (0) · Keyboard only (0) |
| `consequence` | Consequence | feedback | one | 3 | Count only (3) · Preview of affected items (0) · Undo afterwards (0) · Confirm first (0) · Toast only (0) |
| `execution` | Execution | flow | one | 4 | Immediate (4) · Background job with progress (0) · Scheduled (0) |

### card

**Card** · component · 156 consensus regions · [Index](#index)

> A bounded container that summarizes one item; the most common item view inside overviews.
>
> **Unit**  One card design used in one overview.

| Key | Dimension | Family | Select | Coded | Allowed values (regions) |
| --- | --- | --- | --- | ---: | --- |
| `media` | Media | content | one | 154 | None (111) · Top image (22) · Side thumbnail (15) · Full-bleed background (6) |
| `actions` | Actions | content | one | 149 | None (93) · One primary action (33) · Action row (23) · Overflow menu (0) |
| `shape` | Shape | layout | one | 152 | Vertical (110) · Horizontal (22) · Compact tile (20) |
| `style` | Container style | layout | one | 145 | Elevated (28) · Filled (25) · Outlined (78) · Borderless (14) |
| `target` | Tap target | invocation | one | 80 | Whole card (26) · Title only (2) · Separate targets per attribute (52) |

### carousel

**Carousel** · component · 1 consensus region · [Index](#index)

> A horizontally scrolling strip that shows a subset of items at once and hides the rest off-screen.
>
> **Unit**  One carousel instance.

| Key | Dimension | Family | Select | Coded | Allowed values (regions) |
| --- | --- | --- | --- | ---: | --- |
| `visible` | Visible items | layout | one | 1 | One at a time (1) · Peek next (0) · Multi-item strip (0) · Hero with smaller neighbours (0) |
| `advance` | Advance by | invocation | many | 1 | Swipe (0) · Arrow buttons (0) · Dots (1) · Autoplay (0) |
| `autoplay` | Autoplay | lifecycle | one | 0 | Off (0) · Timed, pausing on interaction (0) · Continuous marquee (0) |
| `indicator` | Position indicator | feedback | one | 1 | None (0) · Dots (1) · Counter (0) · Progress bar (0) |

### drag-reorder

**Drag to reorder** · component · 2 consensus regions · [Index](#index)

> Changing an item’s position, container or nesting by dragging it.
>
> **Unit**  One draggable collection.

| Key | Dimension | Family | Select | Coded | Allowed values (regions) |
| --- | --- | --- | --- | ---: | --- |
| `grab` | Grab by | invocation | many | 2 | Handle (2) · Long-press anywhere (0) · Keyboard lift and move (0) · Move up or down commands (0) · Drag anywhere (0) |
| `indication` | Indication | feedback | one | 0 | Insertion line (0) · Placeholder gap (0) · Live reflow (0) · Ghost preview (0) |
| `destinations` | Destinations | scope | many | 2 | Within the list (2) · Across lists (1) · Into nesting (0) · Onto a target to act (0) |
| `edge` | Edge behaviour | adaptation | one | 0 | Auto-scroll (0) · Spring-loaded folders (0) · Cut and paste instead (0) |

### filter-controls

**Filter controls** · component · 10 consensus regions · [Index](#index)

> Controls that narrow a collection to items whose attributes match chosen values.
>
> **Unit**  One filter surface over one collection.

| Key | Dimension | Family | Select | Coded | Allowed values (regions) |
| --- | --- | --- | --- | ---: | --- |
| `placement` | Placement | layout | one | 10 | Sidebar facets (0) · Filter bar with chips (5) · Modal or sheet (1) · Column header filters (0) · Toolbar popover (4) |
| `types` | Types | content | many | 5 | Checkbox values (0) · Range (0) · Toggle chips (5) · Text match (0) · Date range (0) · Map area (0) |
| `preview` | Preview | feedback | one | 3 | None (3) · Counts per value (0) · Live results (0) · Count on the apply button (0) |
| `origin` | Origin | initiative | one | 5 | Developer-defined (5) · Any attribute (0) · Natural language (0) |
| `logic` | Logic | scope | one | 1 | AND across, OR within (1) · Boolean builder (0) · Exclusions (0) |
| `persistence` | Persistence | scope | one | 2 | Per query (2) · Saved filters (0) · In the URL (0) |

### property-inspector

**Property inspector** · component · 1 consensus region · [Index](#index)

> A panel of key–value properties for the current selection, editable in place.
>
> **Unit**  One inspector over one selection type.

| Key | Dimension | Family | Select | Coded | Allowed values (regions) |
| --- | --- | --- | --- | ---: | --- |
| `set` | Property set | content | one | 1 | All properties (1) · Contextual to the selection type (0) · Pinned favourites (0) · Searchable (0) |
| `placement` | Placement | layout | one | 1 | Right sidebar (1) · Floating palette (0) · Popover near the object (0) · Bottom panel (0) · Left sidebar (0) |
| `multi` | Multi-selection | scope | one | 0 | Single object only (0) · Common properties with Mixed values (0) · List per object (0) |
| `grouping` | Grouping | composition | one | 1 | Flat (1) · Collapsible sections (0) · Tabs (0) |
| `apply` | Apply | feedback | one | 1 | Live (1) · Apply button (0) · Scrub to preview (0) |

### sort-control

**Sort control** · component · 1 consensus region · [Index](#index)

> A control that reorders a collection by one or more keys.
>
> **Unit**  One sort control over one collection.

| Key | Dimension | Family | Select | Coded | Allowed values (regions) |
| --- | --- | --- | --- | ---: | --- |
| `keys` | Keys | content | one | 1 | Fixed list (1) · Any column (0) · Multi-key (0) · Any surfaced attribute (0) |
| `form` | Form | layout | one | 1 | Dropdown (1) · Column header click (0) · Segmented tabs (0) · Manual drag (0) |
| `default` | Default | initiative | one | 1 | Relevance (0) · Recency (0) · Manual (0) · Personalized (0) · Alphabetical (1) |
| `indicator` | Indicator | feedback | one | 1 | Header arrow (0) · Label (1) · None (0) |

### split-pane

**Split pane** · component · 4 consensus regions · [Index](#index)

> Two or more resizable panes sharing one window, each holding its own view.
>
> **Unit**  One window layout.

| Key | Dimension | Family | Select | Coded | Allowed values (regions) |
| --- | --- | --- | --- | ---: | --- |
| `orientation` | Orientation | layout | one | 4 | Side by side (3) · Stacked (1) · Grid of panes (0) · Nested splits (0) |
| `sizing` | Sizing | layout | one | 4 | Fixed (3) · Draggable divider (1) · Snap presets (0) · Collapsible pane (0) · Keyboard resize (0) |
| `relationship` | Relationship | composition | one | 3 | Independent (0) · Linked selection (2) · Synchronized scroll (0) · Two views of one document (1) |
| `create` | Split by | invocation | many | 1 | Menu command (1) · Drag a tab to an edge (0) · Keyboard shortcut (0) |
| `persistence` | Layout persistence | lifecycle | one | 0 | Per session (0) · Saved layouts (0) · Per workspace (0) · App-wide (0) · Remembered as a preference (0) |

### view-switcher

**View switcher** · component · 8 consensus regions · [Index](#index)

> A control that changes how the same collection is represented.
>
> **Unit**  One switcher over one collection.

| Key | Dimension | Family | Select | Coded | Allowed values (regions) |
| --- | --- | --- | --- | ---: | --- |
| `views` | Views | content | many | 1 | List (1) · Grid (0) · Table (0) · Board (0) · Calendar (0) · Timeline (0) · Map (0) · Chart (1) · Gallery (0) · Columns (0) |
| `form` | Form | layout | one | 8 | Icon toggle group (6) · Tabs of saved views (2) · Sidebar of views (0) · Dropdown (0) |
| `persistence` | Persistence | lifecycle | one | 2 | Global preference (2) · Per collection (0) · Named views shared with a team (0) |
| `independence` | Independence | composition | one | 0 | Shared across views (0) · Each view owns its filters (0) |

## Activity group · Collaborate

### collaborate

**Collaborate** · archetype · 0 consensus regions · [Index](#index)

> Work on shared artifacts with others, at the same time or over time: see who is present, what changed, and what each person may do.
>
> **Unit**  One shared artifact with its people, changes and permissions.

| Key | Dimension | Family | Select | Coded | Allowed values (regions) |
| --- | --- | --- | --- | ---: | --- |
| `presence` | Presence | collaboration | many | 0 | Live cursors and avatars (0) · Named authorship on edits (0) · Async activity only (0) · Follow a collaborator (0) |
| `timeMode` | Time mode | lifecycle | one | 0 | Real-time (0) · Async with versions (0) · Turn-taking locks (0) · Mixed live and async (0) |
| `access` | Access | scope | one | 0 | Open to anyone with the link (0) · Role-based permissions (0) · Per-section permissions (0) · Branch isolation (0) · Inherited from a container's membership (0) |
| `conflicts` | Conflicts | feedback | one | 0 | Operational transform / CRDT merge (0) · Explicit merge conflicts (0) · Last-write wins (0) · Locked regions (0) · Duplicate on conflict (0) · Conflicted copy kept alongside (0) |

### annotation

**Annotation** · pattern · 0 consensus regions · [Index](#index)

> Attaching discussion or marks to a region of a shared artifact so feedback stays anchored to what it is about.
>
> **Unit**  One anchored thread on one artifact region.

| Key | Dimension | Family | Select | Coded | Allowed values (regions) |
| --- | --- | --- | --- | ---: | --- |
| `anchor` | Anchor | composition | one | 0 | Text range (0) · Canvas point or area (0) · Timeline range (0) · Cell or row (0) · Code line (0) · Whole page floating (0) · Block (0) · Content block (0) |
| `marker` | Marker | content | many | 0 | Highlight (0) · Avatar pin (0) · Margin glyph (0) · Inline suggestion mark (0) · Status colour (0) · Timeline marker (0) · Drawn mark (0) |
| `layout` | Layout | layout | one | 0 | Side margin panel (0) · Anchored popover (0) · Bottom sheet on mobile (0) · Inline under the block (0) · Review page list (0) |
| `createBy` | Create by | invocation | many | 0 | Select then comment (0) · Pin tool (0) · @mention while editing (0) · Suggestion mode edit (0) · From a review checklist (0) · Comment at the playhead (0) |
| `lifecycle` | Lifecycle | lifecycle | one | 0 | Open until resolved (0) · Resolved keeps history (0) · Converted to task (0) · Outdated when anchor moves (0) · Reopened on reply (0) |
| `feedback` | Feedback | feedback | many | 0 | Unread badges (0) · Email or chat notify (0) · Filter open only (0) · Anchor missing warning (0) · AI thread summary (0) |

### co-editing-presence

**Co-editing presence** · pattern · 0 consensus regions · [Index](#index)

> Showing who else is in a shared artifact right now, where they are looking or editing, and how to follow or avoid colliding with them.
>
> **Unit**  One shared session’s presence layer on one artifact.

| Key | Dimension | Family | Select | Coded | Allowed values (regions) |
| --- | --- | --- | --- | ---: | --- |
| `cues` | Cues | content | many | 0 | Avatar and colour (0) · Named cursor (0) · Active selection highlight (0) · Current tool or mode (0) · Idle or away state (0) · Ephemeral reactions or cursor chat (0) |
| `placement` | Placement | layout | many | 0 | In-canvas cursors (0) · Top avatar stack (0) · Sidebar people list (0) · Minimap dots (0) · Follow viewport frame (0) |
| `engageBy` | Engage by | invocation | many | 0 | Click avatar to find them (0) · Follow mode (0) · Summon or call in-file (0) · Watching badge only (0) · Hide my cursor (0) |
| `scope` | Scope | scope | one | 0 | This file (0) · This page or frame (0) · This selection only (0) · Organization-wide activity (0) · Anonymous viewers counted (0) |
| `lifecycle` | Lifecycle | lifecycle | one | 0 | While connected (0) · Linger after idle (0) · Ephemeral flash on edit (0) · Persistent last-seen (0) |
| `density` | Density | adaptation | one | 0 | Show everyone (0) · Collapse to count (0) · Show editors only (0) · Cluster distant cursors (0) |

### sharing-permissions

**Sharing and permissions** · pattern · 1 consensus region · [Index](#index)

> Granting, reviewing and revoking who can view, comment on or edit a shared artifact, and how they receive access.
>
> **Unit**  One share configuration for one artifact or container.

| Key | Dimension | Family | Select | Coded | Allowed values (regions) |
| --- | --- | --- | --- | ---: | --- |
| `roles` | Roles | collaboration | many | 0 | View (0) · Comment (0) · Edit (0) · Owner or admin (0) · Custom fine-grained (0) · Anonymous link access (0) |
| `openBy` | Open by | invocation | many | 1 | Share button (1) · Copy link (0) · Invite by email (0) · Request access flow (0) · From a parent folder policy (0) |
| `scope` | Scope | scope | one | 0 | Whole file (0) · Folder and children (0) · One section or page (0) · One branch or environment (0) · Time-limited access (0) |
| `feedback` | Feedback | feedback | many | 0 | People list with roles (0) · Link privacy summary (0) · Access warnings (0) · Audit of grants (0) · Notify on share (0) |
| `lifecycle` | Lifecycle | lifecycle | one | 0 | Until revoked (0) · Expiring access (0) · Pending request (0) · Transferred ownership (0) · Inherited then broken (0) |
| `initiative` | Initiative | initiative | one | 0 | Person chooses each time (0) · Org default policies (0) · Suggested recipients (0) · Risk-based prompts (0) |

### version-history

**Version history** · pattern · 1 consensus region · [Index](#index)

> A browsable record of past states of an artifact, with authorship, so a person can compare, restore or branch from an earlier version.
>
> **Unit**  One history timeline for one artifact.

| Key | Dimension | Family | Select | Coded | Allowed values (regions) |
| --- | --- | --- | --- | ---: | --- |
| `capture` | Capture | content | many | 0 | Full document snapshot (0) · Named checkpoint (0) · Commit with message (0) · Autosave generations (0) · Branch tip (0) · Field change log (0) · Field-level change log (0) |
| `layout` | Layout | layout | one | 0 | Chronological list (0) · Graph of commits (0) · Calendar of days (0) · Side-by-side compare (0) · Filmstrip of canvases (0) · Receding stack in 3D space (0) |
| `compare` | Compare | composition | one | 0 | Single snapshot preview (0) · Inline diff (0) · Split diff (0) · Three-way merge (0) · Blame or annotate view (0) |
| `restore` | Restore | flow | one | 0 | Restore in place (0) · Copy forward as new version (0) · Branch from here (0) · Cherry-pick a change (0) · Revert commit (0) |
| `openBy` | Open by | invocation | many | 1 | History panel (1) · Commit list page (0) · Named version menu (0) · From a conflict (0) · From an activity item (0) |
| `feedback` | Feedback | feedback | many | 0 | Preview before restore (0) · Diff summary counts (0) · Author and timestamp (0) · Warning that restore is undoable (0) · AI change summary (0) |

## Activity group · Communicate

### communicate

**Communicate** · archetype · 5 consensus regions · [Index](#index)

> Exchange messages with people over time, from a live call to an email answered next week.
>
> **Unit**  One product’s conversation experience.

| Key | Dimension | Family | Select | Coded | Allowed values (regions) |
| --- | --- | --- | --- | ---: | --- |
| `structure` | Structure | composition | one | 2 | One stream per contact (0) · Channels (1) · Threads inside channels (0) · Topic per message (1) · Email threads (0) · Proximity (0) · Proximity-based rooms (0) |
| `tempo` | Tempo | lifecycle | one | 5 | Synchronous (1) · Near-synchronous (1) · Asynchronous (3) · Ephemeral (0) |
| `arrangement` | Arrangement | layout | one | 4 | List beside thread (0) · One thread full screen (3) · Multiple threads side by side (0) · Spatial rooms (0) · Beside content (1) · Chat beside content (0) |
| `assistance` | Assistance | initiative | many | 3 | None (3) · Smart replies (0) · Unread summaries (0) · Drafting (0) · Translation (0) |
| `audience` | Audience | collaboration | one | 4 | One-to-one (1) · Small group (0) · Community (1) · Broadcast (2) |
| `signals` | Signals | feedback | many | 0 | Read receipts (0) · Typing indicators (0) · Online presence (0) · None (0) |

### chat-thread

**Chat thread** · pattern · 3 consensus regions · [Index](#index)

> A chronological sequence of messages between participants, with a composer at the edge.
>
> **Unit**  One conversation view.

| Key | Dimension | Family | Select | Coded | Allowed values (regions) |
| --- | --- | --- | --- | ---: | --- |
| `layout` | Layout | layout | one | 2 | Bubbles by sender (0) · Stream with avatars (2) · Compact lines (0) · Cozy (0) |
| `replies` | Replies | composition | one | 1 | Flat (1) · Quoted inline replies (0) · Side threads (0) · Topic threads (0) |
| `content` | Content | content | many | 2 | Text (2) · Media and files (1) · Link previews (1) · Interactive cards (0) · Voice messages (0) |
| `metadata` | Metadata | content | many | 2 | Timestamp (2) · Read receipts (0) · Edited marker (0) · Delivery status (0) |
| `lifetime` | Lifetime | lifecycle | one | 0 | Permanent (0) · Editable and deletable (0) · Disappearing (0) · Scheduled send (0) |
| `composer` | Composer | invocation | many | 1 | Send on Enter (0) · Slash commands (1) · Mentions (0) · Attachments (1) · Formatting toolbar (0) |
| `unread` | Unread | feedback | one | 0 | Latest message (0) · New messages divider (0) · First unread (0) |

### comment-thread

**Comment thread** · pattern · 0 consensus regions · [Index](#index)

> Discussion attached to an artifact or post, where replies nest and threads resolve.
>
> **Unit**  One comment thread or thread set on one artifact.

| Key | Dimension | Family | Select | Coded | Allowed values (regions) |
| --- | --- | --- | --- | ---: | --- |
| `nesting` | Nesting | composition | one | 0 | Flat (0) · One level of replies (0) · Deep nesting (0) · Anchored threads (0) |
| `ordering` | Ordering | initiative | one | 0 | Oldest first (0) · Newest first (0) · Top by votes (0) · Pinned by author (0) · Anchor order (0) · By anchor position (0) |
| `resolution` | Resolution | lifecycle | one | 0 | Never (0) · Resolve and hide (0) · Accepted answer (0) · Locked (0) · Marked status (0) |
| `placement` | Placement | layout | one | 0 | Below the content (0) · Margin beside the anchor (0) · Side panel (0) · Pins on a canvas (0) · Inline at the anchor (0) · Bottom sheet (0) · Inline at anchor (0) |
| `condensing` | Condensing | content | one | 0 | Show all (0) · Collapse deep branches (0) · Load more replies (0) · Hidden items summary (0) |
| `moderation` | Moderation | collaboration | many | 0 | None (0) · Voting (0) · Reporting (0) · Held for review (0) |

### inbox

**Inbox** · pattern · 1 consensus region · [Index](#index)

> A list of messages or requests awaiting attention, each opened, acted on and cleared.
>
> **Unit**  One inbox view.

| Key | Dimension | Family | Select | Coded | Allowed values (regions) |
| --- | --- | --- | --- | ---: | --- |
| `organization` | Organization | composition | one | 1 | Folders (0) · Labels (1) · Automatic categories (0) · Split inboxes by rule (0) |
| `grouping` | Message grouping | composition | one | 1 | Individual messages (1) · Conversation threads (0) · Bundles (0) |
| `openIn` | Reading pane | layout | one | 0 | Side-by-side (0) · Under overview (0) · Replace (0) · New page (0) |
| `density` | Row density | layout | one | 1 | Compact (0) · Default (1) · Comfortable (0) |
| `triage` | Triage | flow | one | 1 | Read and file (0) · Archive to zero (0) · Snooze until later (0) · Assign to a teammate (0) · Close or solve (0) · Reading is triage (0) · Mark as read (1) |
| `rowAttributes` | Attributes | content | many | 0 | Sender (0) · Subject (0) · Snippet (0) · Attachment chips (0) · Labels (0) · Generated summary or deadline (0) · Assignee (0) · Status (0) |
| `priority` | Priority | initiative | one | 1 | Chronological (1) · Importance markers (0) · Focused and Other (0) · Priority sections (0) |
| `deferral` | Deferral | lifecycle | many | 1 | None (1) · Snooze (0) · Scheduled send (0) · Follow-up nudges (0) |

### video-call

**Video call** · pattern · 0 consensus regions · [Index](#index)

> Real-time audio and video among several participants, with shared content and side channels.
>
> **Unit**  One call interface.

| Key | Dimension | Family | Select | Coded | Allowed values (regions) |
| --- | --- | --- | --- | ---: | --- |
| `people` | People | layout | one | 0 | Speaker view (0) · Gallery grid (0) · Pinned or spotlighted (0) · Shared scene (0) · Floating mini window (0) · Spatial tiles (0) · Tiles placed in the room (0) |
| `withContent` | With shared content | layout | one | 0 | Content with filmstrip (0) · Content beside speakers (0) · Presenter over slides (0) |
| `subspaces` | Sub-spaces | composition | one | 0 | One room (0) · Breakout rooms (0) · Persistent spatial rooms (0) · Persistent named rooms (0) |
| `tile` | Tile | content | many | 0 | Name (0) · Mute and hand raised (0) · Speaking indicator (0) · Live captions (0) · Reactions (0) |
| `assistance` | Assistance | initiative | many | 0 | None (0) · Transcript (0) · Notes and action items (0) · Noise suppression (0) |
| `attention` | Attention | scope | many | 0 | Hide self view (0) · Hide non-video participants (0) · Pin a participant (0) · Mute everyone (0) |
| `constraints` | Constraints | adaptation | one | 0 | Automatic quality (0) · Audio only (0) · Low-data mode (0) · Dial-in (0) |

### reactions

**Reactions** · component · 0 consensus regions · [Index](#index)

> Lightweight responses attached to content without composing a message.
>
> **Unit**  One reaction system.

| Key | Dimension | Family | Select | Coded | Allowed values (regions) |
| --- | --- | --- | --- | ---: | --- |
| `vocabulary` | Vocabulary | encoding | one | 0 | Single like (0) · Fixed small set (0) · Any emoji (0) · Custom emoji (0) · Graded intensity (0) |
| `aggregate` | Aggregate | content | one | 0 | Total count (0) · Count per reaction (0) · Who reacted (0) · Hidden counts (0) |
| `add` | Add by | invocation | many | 0 | Double-tap (0) · Long-press picker (0) · Hover picker (0) · Typed shortcut (0) · Single tap (0) · Click to open picker (0) · Tap a dedicated button (0) |
| `visibility` | Visibility | collaboration | one | 0 | Public with names (0) · Private to the author (0) · Anonymous aggregate (0) |

## Activity group · Configure and personalize

### configure

**Configure and personalize** · archetype · 5 consensus regions · [Index](#index)

> Change how a system or a product behaves or looks.
>
> **Unit**  One configuration surface over one target object.

| Key | Dimension | Family | Select | Coded | Allowed values (regions) |
| --- | --- | --- | --- | ---: | --- |
| `target` | Target | content | one | 4 | Account and app behaviour (4) · A product being bought (0) · A workspace or document (0) · A device in the environment (0) · Appearance of the UI (0) · A resource being provisioned (0) |
| `organization` | Organization | composition | one | 5 | Flat list (2) · Grouped sections (2) · Hierarchical panes (1) · Searchable index (0) · Wizard of decisions (0) |
| `application` | Application | feedback | one | 5 | Immediate (5) · Explicit save (0) · Live preview then commit (0) · Deferred until restart (0) · Scheduled (0) |
| `scope` | Scope | scope | one | 5 | This device (3) · This account everywhere (2) · This document or project (0) · Shared with a team (0) · One configured instance (0) |

### product-configurator

**Product configurator** · pattern · 1 consensus region · [Index](#index)

> Choosing options that compose a specific product instance — often with live preview, constraints and price — before purchase or build.
>
> **Unit**  One configuration session producing one product instance.

| Key | Dimension | Family | Select | Coded | Allowed values (regions) |
| --- | --- | --- | --- | ---: | --- |
| `options` | Options | content | many | 0 | Discrete variants (0) · Additive modules (0) · Continuous parameters (0) · Materials and finishes (0) · Personalization marks (0) |
| `preview` | Preview | feedback | one | 1 | Static swatches only (0) · 2D composite image (0) · Realtime 3D (0) · AR on body or room (0) · Summary list without visual (1) |
| `constraints` | Constraints | flow | many | 1 | Free combination (1) · Disable incompatible options (0) · Auto-resolve conflicts (0) · Warn but allow (0) · Guided recommendations (0) |
| `order` | Order | composition | one | 1 | Any-order panel (1) · Stepped wizard (0) · Progressive disclosure (0) · Start from a base model (0) · Start from a template (0) |
| `commit` | Commit | lifecycle | one | 1 | Live price update (1) · Price after quote (0) · Save configuration (0) · Add to cart (0) · Order to manufacture (0) |
| `collaboration` | Collaboration | collaboration | one | 1 | Solo (1) · Shareable link (0) · Sales-assisted (0) · Team approval (0) · Community gallery remix (0) |

### settings

**Settings** · pattern · 5 consensus regions · [Index](#index)

> A durable catalog of options that change how an app, account or device behaves, usually revisited rarely and in parts.
>
> **Unit**  One settings surface for one product or OS.

| Key | Dimension | Family | Select | Coded | Allowed values (regions) |
| --- | --- | --- | --- | ---: | --- |
| `ia` | IA | composition | one | 4 | Single long page (2) · Sectioned page (2) · Drill-down hierarchy (0) · Tabbed categories (0) · Command-palette jump (0) |
| `controls` | Controls | content | many | 3 | Boolean toggles (2) · Single and multi-select (0) · Numeric and ranges (1) · Text and credentials (1) · Complex nested objects (0) · Permissions prompts (0) |
| `discovery` | Discovery | invocation | many | 3 | Browse hierarchy (3) · Search by label (0) · Deep link from feature (0) · Suggested settings (0) · Natural-language find (0) |
| `timing` | Timing | lifecycle | one | 4 | Instant (4) · Save button (0) · Restart required (0) · Per-profile switch (0) · Scheduled (0) |
| `scope` | Scope | scope | one | 4 | Device-local (3) · Account-synced (1) · Workspace or org (0) · Override layers (0) · Guest without save (0) · Paired device (0) |
| `safety` | Safety | feedback | many | 4 | No confirm (2) · Confirm destructive (0) · Show side effects (0) · Reset to default (2) · Change history (0) |

## Activity group · Consume media

### consume-media

**Consume media** · archetype · 10 consensus regions · [Index](#index)

> Watch, listen or read with control over pace, position and what comes next.
>
> **Unit**  One consumption session of one media object or continuous queue.

| Key | Dimension | Family | Select | Coded | Allowed values (regions) |
| --- | --- | --- | --- | ---: | --- |
| `kind` | Kind | content | many | 10 | Video (1) · Audio (1) · Long text (8) · Ephemeral frames (0) · Live stream (0) |
| `transport` | Transport | flow | many | 9 | Play and pause (2) · Seek scrubber (1) · Skip intervals (1) · Playback rate (1) · Continuous scroll (7) |
| `continuation` | Continuation | lifecycle | one | 1 | Stop (0) · Autoplay next (0) · Queue (1) · Related suggestions (0) · Loop (0) |
| `surface` | Surface | layout | one | 10 | Full-bleed stage (1) · Inline in a page (8) · Mini player (1) · Picture-in-picture (0) · Background audio (0) |

### media-player

**Media player** · pattern · 4 consensus regions · [Index](#index)

> A stage and transport for playing video or audio, with position, quality and optional overlays under the person’s control.
>
> **Unit**  One player instance bound to one media object.

| Key | Dimension | Family | Select | Coded | Allowed values (regions) |
| --- | --- | --- | --- | ---: | --- |
| `controls` | Controls | flow | many | 3 | Play pause (3) · Scrubber (2) · Skip forward back (2) · Playback speed (0) · Volume and mute (2) · Fullscreen (1) |
| `position` | Position encoding | content | many | 3 | Time scrubber (3) · Chapter markers (0) · Heatmap of rewatches (0) · Lyrics synced to time (0) · Thumbnail previews on hover (0) |
| `mode` | Mode | layout | one | 3 | Inline embed (3) · Theater or immersive (0) · Fullscreen (0) · Mini or PiP (0) · Lock-screen / Now Playing (0) · Standalone window (0) |
| `adaptation` | Adaptation | adaptation | many | 0 | Adaptive bitrate (0) · Manual quality (0) · Offline download (0) · Audio-only fallback (0) · Data-saver mode (0) |
| `overlays` | Overlays | feedback | many | 0 | Captions (0) · End cards and annotations (0) · Live chat beside stage (0) · Ad breaks (0) · Ambient lyrics or visuals (0) · Scene metadata overlay (0) |
| `resume` | Resume | lifecycle | one | 0 | Always from start (0) · Resume position (0) · Synced across devices (0) · Live edge only (0) |

### playlist-queue

**Playlist and queue** · pattern · 0 consensus regions · [Index](#index)

> An ordered list of media items that defines what plays now and what comes after, editable during consumption.
>
> **Unit**  One active queue or playlist playback context.

| Key | Dimension | Family | Select | Coded | Allowed values (regions) |
| --- | --- | --- | --- | ---: | --- |
| `structure` | Structure | composition | one | 0 | Flat up-next list (0) · Manual queue over a context (0) · Episode season order (0) · Radio from a seed (0) · Collaborative playlist (0) · Rule-built playlist (0) |
| `edits` | Edits | flow | many | 0 | Play next (0) · Add to end (0) · Drag reorder (0) · Remove from queue (0) · Clear queue (0) |
| `policy` | Policy | initiative | one | 0 | Strict manual order (0) · Shuffle (0) · Algorithmic radio (0) · Autoplay similar after end (0) · Editorial continuation (0) |
| `representation` | Representation | content | many | 0 | Title and creator (0) · Artwork (0) · Duration (0) · Source playlist (0) · Who added it (0) · Tempo and key (0) |
| `surface` | Surface | layout | one | 0 | Full-screen list (0) · Side panel (0) · Sheet over player (0) · Voice readout only (0) · Inline under Now Playing (0) |
| `persistence` | Persistence | lifecycle | one | 0 | Session only (0) · Saved as playlist (0) · Synced devices (0) · Continue watching row (0) |

### reader

**Reader** · pattern · 12 consensus regions · [Index](#index)

> Reading long-form text with control over typography, position, annotations and how much of the work is present.
>
> **Unit**  One reading session of one document or ebook.

| Key | Dimension | Family | Select | Coded | Allowed values (regions) |
| --- | --- | --- | --- | ---: | --- |
| `typography` | Typography | encoding | many | 0 | Typeface choice (0) · Size and spacing (0) · Light dark sepia (0) · Column width (0) · Dyslexia-friendly face (0) |
| `pagination` | Model | layout | one | 12 | Paginated pages (0) · Continuous scroll (12) · Reflowable ebook (0) · Fixed layout (0) · Two-page spread (0) |
| `navigation` | Navigation | flow | many | 3 | Table of contents (3) · Scrubber by percentage (0) · Search in book (0) · Page flip gestures (0) · Audiobook sync (0) |
| `annotations` | Annotations | content | many | 0 | Highlights (0) · Notes (0) · Bookmarks (0) · Shared popular highlights (0) · Export to notes app (0) · Inline reader comments (0) |
| `assistance` | Assistance | initiative | many | 0 | Dictionary lookup (0) · Translate passage (0) · Summarize chapter (0) · Read aloud (0) · Focus line or RSVP (0) |
| `progress` | Progress | lifecycle | one | 0 | Location only (0) · Percent remaining (0) · Time left in chapter (0) · Daily reading goals (0) · Streaks (0) · Pages left in chapter (0) |

### stories

**Stories** · pattern · 0 consensus regions · [Index](#index)

> Full-bleed, timed, ephemeral frames advanced by tap or wait, usually from people you follow and gone within a day.
>
> **Unit**  One author stack viewed in one session.

| Key | Dimension | Family | Select | Coded | Allowed values (regions) |
| --- | --- | --- | --- | ---: | --- |
| `content` | Content | content | many | 0 | Photo or video (0) · Text stickers and polls (0) · Music attachment (0) · Link or product sticker (0) · Boomerang or layout (0) |
| `advance` | Advance | flow | many | 0 | Auto-advance on timer (0) · Tap next previous (0) · Hold to pause (0) · Swipe up for more (0) · Skip unwatched authors (0) |
| `ordering` | Ordering | composition | one | 0 | Unseen first (0) · Close friends priority (0) · Chronological authors (0) · Algorithmic ranking (0) · Self always first (0) |
| `lifetime` | Lifetime | lifecycle | one | 0 | 24-hour expiry (0) · View-once (0) · Highlights archive (0) · Story saved to profile grid (0) · Live story window (0) · No expiry (0) · 48-hour expiry (0) |
| `audience` | Audience | scope | one | 0 | All followers (0) · Close friends list (0) · Custom exclude list (0) · Public web (0) · Contacts only (0) · Just me (0) |
| `presentation` | Presentation | layout | one | 0 | Full-bleed vertical (0) · Tray above feed (0) · Standalone status tab (0) · Inline in chat list (0) · Desktop column (0) · On a profile (0) |

## Activity group · Create and compose

### create

**Create and compose** · archetype · 11 consensus regions · [Index](#index)

> Make an artifact by directly manipulating its parts: text, shapes, nodes, clips or code.
>
> **Unit**  One authoring environment for one artifact type.

| Key | Dimension | Family | Select | Coded | Allowed values (regions) |
| --- | --- | --- | --- | ---: | --- |
| `surface` | Surface model | layout | one | 10 | Flowing document (2) · Infinite canvas (1) · Pages or artboards (3) · Node graph (0) · Time tracks (1) · Source text (3) · 3D scene (0) |
| `structure` | Structure | composition | one | 10 | Flat objects (8) · Layers and groups (1) · Components with instances (0) · Blocks (1) · Nodes and edges (0) |
| `selection` | Selection | scope | many | 1 | Single object (1) · Multiple objects (0) · By similarity (0) · Text range (0) |
| `tools` | Tool access | invocation | many | 9 | Toolbar (9) · Contextual toolbar (0) · Slash commands (0) · Keyboard shortcuts (2) · Direct gestures (2) · Command palette (0) |
| `generation` | Generation | initiative | one | 11 | Manual (11) · Templates (0) · Generate from a prompt (0) · Variations to choose from (0) |
| `authorship` | Authorship | collaboration | one | 10 | Solo file (10) · Real-time multiplayer (0) · Branch and merge (0) |

### canvas-editor

**Canvas editor** · pattern · 3 consensus regions · [Index](#index)

> Arranging visual objects freely on a two-dimensional canvas, frames or artboards.
>
> **Unit**  One canvas editor.

| Key | Dimension | Family | Select | Coded | Allowed values (regions) |
| --- | --- | --- | --- | ---: | --- |
| `canvas` | Canvas | layout | one | 3 | Infinite canvas (1) · Frames on a canvas (0) · Fixed page size (2) · Slides (0) |
| `hierarchy` | Hierarchy | composition | one | 3 | Flat objects (3) · Layers and groups (0) · Auto-layout containers (0) · Components with overrides (0) |
| `selection` | Selection | scope | many | 0 | Click (0) · Marquee (0) · Select matching (0) · Deep select into groups (0) |
| `tools` | Tools | invocation | many | 2 | Persistent toolbar (2) · Contextual toolbar (0) · Quick actions search (0) · Pen and touch (0) |
| `generation` | Generation | initiative | one | 3 | Manual (3) · Templates (0) · Layouts from a prompt (0) · Tidying assistance (0) |
| `multiplayer` | Multiplayer | collaboration | many | 2 | Solo (2) · Live cursors (0) · Comments pinned to the canvas (0) · Branches (0) · Follow a collaborator (0) |
| `responsiveness` | Responsiveness | adaptation | one | 3 | Absolute positions (3) · Constraints (0) · Auto-layout (0) · Breakpoint variants (0) |

### code-editor

**Code editor** · pattern · 2 consensus regions · [Index](#index)

> Reading and writing source code with structure-aware tools around the text.
>
> **Unit**  One editor environment.

| Key | Dimension | Family | Select | Coded | Allowed values (regions) |
| --- | --- | --- | --- | ---: | --- |
| `representation` | Representation | content | many | 1 | Syntax colouring (1) · Inline diagnostics (0) · Inlay hints (0) · Reference lenses (0) · Folding (0) · Projections (0) |
| `layout` | Layout | layout | many | 2 | Single editor (2) · Split editor groups (0) · Panels (1) · Zen mode (0) · Minimap (1) |
| `commands` | Commands | invocation | many | 1 | Menus (1) · Command palette (0) · Keybindings (0) · Modal editing (0) · Hover actions (0) |
| `assistance` | Assistance | initiative | many | 2 | None (2) · Completion lists (0) · Ghost-text completion (0) · Chat panel (0) · Agent edits across files (0) |
| `review` | Review | feedback | one | 2 | Save only (2) · Diff in the gutter (0) · Accept or reject hunks (0) · Pull request review (0) |
| `collab` | Collaboration | collaboration | one | 2 | Solo (2) · Live shared session (0) · Review comments (0) |
| `depth` | Depth | adaptation | one | 1 | Themes (0) · Settings and keybindings (1) · Extensions (0) · Programmable environment (0) |

### document-editor

**Document editor** · pattern · 2 consensus regions · [Index](#index)

> Composing a flowing, structured document of text and embedded media.
>
> **Unit**  One editor for one document type.

| Key | Dimension | Family | Select | Coded | Allowed values (regions) |
| --- | --- | --- | --- | ---: | --- |
| `model` | Model | composition | one | 2 | Flowing rich text (1) · Blocks (0) · Markdown with live preview (1) · Structured source (0) · Free-form containers (0) · Free-form canvas (0) |
| `access` | Access | invocation | many | 1 | Ribbon or toolbar (0) · Floating selection toolbar (0) · Slash commands (0) · Markdown shortcuts while typing (0) · Keyboard shortcuts (1) |
| `page` | Page model | layout | one | 2 | Paginated print layout (0) · Pageless (1) · Fixed reading column (0) · Source beside preview (1) |
| `navAids` | Navigation aids | layout | many | 2 | None (2) · Outline sidebar (0) · Minimap (0) · Table of contents block (0) |
| `tracking` | Tracking | feedback | one | 2 | None (2) · Track changes (0) · Suggestion mode (0) · Version history (0) |
| `assistance` | Assistance | initiative | many | 0 | Spelling and grammar (0) · Rewrite suggestions (0) · Continue writing (0) · Summarize and restructure (0) |
| `modes` | Modes | adaptation | one | 2 | Standard (2) · Focus mode (0) · Read mode (0) · Typography settings (0) |

### node-editor

**Node editor** · pattern · 0 consensus regions · [Index](#index)

> Building logic or data flow by connecting nodes through typed ports.
>
> **Unit**  One node editor.

| Key | Dimension | Family | Select | Coded | Allowed values (regions) |
| --- | --- | --- | --- | ---: | --- |
| `semantics` | Semantics | composition | one | 0 | Dataflow (0) · Control flow (0) · Workflow automation (0) · State machine (0) · Model pipeline (0) |
| `encapsulation` | Encapsulation | composition | one | 0 | Flat graph (0) · Frames (0) · Subgraphs as nodes (0) · Reusable functions (0) |
| `content` | Content | content | many | 0 | Title and ports (0) · Inline parameter controls (0) · Live preview (0) · Values on edges (0) · Step summary (0) |
| `arrangement` | Arrangement | layout | one | 0 | Free placement (0) · Snap to grid (0) · Auto-arranged (0) · Linear steps (0) |
| `edges` | Edge routing | layout | one | 0 | Curves (0) · Orthogonal (0) · Straight (0) |
| `add` | Add by | invocation | many | 0 | Library sidebar (0) · Search at the cursor (0) · Drag from a port (0) · Generate a subgraph (0) |
| `feedback` | Feedback | feedback | many | 0 | None (0) · Per-node status (0) · Values on hover (0) · Error highlighting (0) |

### timeline-editor

**Timeline editor** · pattern · 1 consensus region · [Index](#index)

> Composing time-based media by arranging clips on tracks against a time axis.
>
> **Unit**  One timeline editor.

| Key | Dimension | Family | Select | Coded | Allowed values (regions) |
| --- | --- | --- | --- | ---: | --- |
| `tracks` | Track model | layout | one | 1 | Fixed tracks (1) · Magnetic storyline (0) · One main track (0) · Storyboard (0) |
| `nesting` | Nesting | composition | one | 1 | Flat (1) · Nested sequences (0) · Linked audio and video (0) · Groups (0) |
| `representation` | Representation | encoding | many | 1 | Name (1) · Filmstrip thumbnails (0) · Waveforms (0) · Colour labels (0) · Transcript text (0) · Keyframes on property rows (0) |
| `operations` | Operations | scope | many | 1 | Blade cut (1) · Ripple (0) · Slip and slide (0) · Delete words (0) |
| `navigation` | Navigation | invocation | many | 1 | Scrub the playhead (0) · Zoom the timeline (1) · J, K, L shuttle (0) · Markers (0) |
| `automation` | Automation | initiative | one | 1 | Manual (1) · Auto-captions (0) · Remove filler words and silences (0) · Edit from a script (0) · Auto-assemble (0) · Auto-assemble from media (0) |

## Activity group · Delegate to AI

### delegate-ai

**Delegate to AI** · archetype · 4 consensus regions · [Index](#index)

> Hand a model a goal, then steer, verify and accept its work—keeping intent, progress and provenance visible enough to trust or reject the result.
>
> **Unit**  One delegation episode from intent through acceptance.

| Key | Dimension | Family | Select | Coded | Allowed values (regions) |
| --- | --- | --- | --- | ---: | --- |
| `handoff` | Handoff | invocation | many | 3 | Chat prompt (3) · Inline in the editor (0) · Structured brief (0) · Voice (0) · Selection as context (0) |
| `initiative` | Initiative | initiative | one | 0 | Person asks each turn (0) · Model proposes next actions (0) · Autonomous multi-step agent (0) · Mixed: person approves steps (0) |
| `verification` | Verification | feedback | many | 0 | Raw output only (0) · Citations and sources (0) · Diffs before apply (0) · Provenance badges (0) · Tests or previews (0) |
| `scope` | Scope | scope | one | 0 | Whole response (0) · Selected span (0) · File or project patch (0) · Variant among alternatives (0) |

### agent-run

**Agent run** · pattern · 1 consensus region · [Index](#index)

> A goal-directed model session that plans and executes multiple steps with tools, while the person monitors, interrupts, approves and reviews the resulting changes.
>
> **Unit**  One goal-directed run with its trace and approvals.

| Key | Dimension | Family | Select | Coded | Allowed values (regions) |
| --- | --- | --- | --- | ---: | --- |
| `brief` | Brief | content | many | 0 | Natural-language goal (0) · Checklist of acceptance criteria (0) · Repo or workspace context (0) · Tool allowlist (0) · Budget or step limit (0) |
| `structure` | Structure | composition | one | 0 | Linear trace (0) · Plan then execute (0) · DAG of subagents (0) · Single tool loop (0) · Human-in-the-loop graph (0) |
| `control` | Control | invocation | many | 0 | Start from a prompt (0) · Continue / redirect mid-run (0) · Pause for approval (0) · Stop immediately (0) · Schedule or retry (0) |
| `lifecycle` | Lifecycle | lifecycle | one | 0 | Seconds, few tools (0) · Minutes with live trace (0) · Long-running background job (0) · Persistent memory across runs (0) · Expires without heartbeat (0) |
| `feedback` | Feedback | feedback | many | 0 | Streaming step log (0) · File diffs as they land (0) · Screenshots of a computer (0) · Todo checklist progress (0) · Errors and retries (0) · Live preview of the artifact (0) · Cost and usage meter (0) |
| `approvals` | Approvals | initiative | one | 0 | Fully autonomous until done (0) · Approve each tool call (0) · Approve only destructive steps (0) · Approve final diff only (0) · Policy-based auto-approve (0) · Approve at milestones (0) · Approve the plan (0) |

### ai-chat

**AI chat** · pattern · 2 consensus regions · [Index](#index)

> A turn-taking conversation with a model where prompts and replies accumulate, and the person steers by following up, editing context or starting anew.
>
> **Unit**  One chat thread with its composer and context bindings.

| Key | Dimension | Family | Select | Coded | Allowed values (regions) |
| --- | --- | --- | --- | ---: | --- |
| `turnContent` | Turn content | content | many | 0 | Plain text (0) · Markdown with code (0) · Citations (0) · Tool call traces (0) · Generated media (0) · Structured cards (0) · Spoken reply (0) |
| `composition` | Composition | composition | one | 0 | Linear thread (0) · Branching conversation tree (0) · Thread plus artifacts panel (0) · Multi-agent transcript (0) · Ephemeral single-turn (0) |
| `invokeBy` | Invoke by | invocation | many | 1 | Text field submit (1) · Voice input (0) · Attach file or image (0) · Slash or mention tools (0) · Suggestion chip (0) |
| `flow` | Flow | flow | one | 0 | Strict turn-taking (0) · Stop and regenerate (0) · Edit prior prompt and fork (0) · Continue in background (0) · Hand off to an agent run (0) · Barge-in (0) · Barge-in duplex (0) · Hand off to a person (0) |
| `feedback` | Feedback | feedback | many | 0 | Streaming tokens (0) · Stop button (0) · Citations inline (0) · Confidence or hedging cues (0) · Thumbs and free-text feedback (0) |
| `scope` | Scope | scope | one | 0 | This thread only (0) · Project knowledge (0) · Connected apps (0) · Live page or selection (0) · Organization memory (0) |

### generative-variations

**Generative variations** · pattern · 0 consensus regions · [Index](#index)

> A model produces multiple candidate outputs for one brief so a person can compare, pick, remix or regenerate along chosen dimensions.
>
> **Unit**  One generation set from one brief.

| Key | Dimension | Family | Select | Coded | Allowed values (regions) |
| --- | --- | --- | --- | ---: | --- |
| `representation` | Representation | content | one | 0 | Image thumbnail (0) · Text alternative (0) · Layout or frame (0) · Code or config snippet (0) · Audio or video take (0) |
| `setForm` | Set form | composition | one | 0 | Flat grid of N (0) · Ranked list (0) · Dimension axes (0) · Parent with remix children (0) · Single slot replace (0) |
| `layout` | Layout | layout | one | 0 | Uniform grid (0) · Carousel (0) · Side-by-side pair (0) · Scatter by attributes (0) · Stacked with expand (0) |
| `controls` | Controls | invocation | many | 0 | Prompt and parameters (0) · Vary strong / subtle (0) · Lock some attributes (0) · Pick winners to breed (0) · Natural-language restyle (0) |
| `selection` | Selection | flow | one | 0 | Pick one to upscale (0) · Multi-select to keep (0) · Blend selected (0) · Apply to canvas (0) · Reject all and rerun (0) |
| `feedback` | Feedback | feedback | many | 0 | Job id and seed (0) · Parameter chips (0) · Parent linkage (0) · Safety or filter flags (0) · None shown (0) |

### inline-suggestion

**Inline suggestion** · pattern · 0 consensus regions · [Index](#index)

> Model-proposed continuation or edit shown inside the artifact at the caret or selection, accepted, cycled or dismissed without leaving the editor.
>
> **Unit**  One inline proposal episode at a caret or selection.

| Key | Dimension | Family | Select | Coded | Allowed values (regions) |
| --- | --- | --- | --- | ---: | --- |
| `content` | Content | content | one | 0 | Ghost continuation (0) · Multi-line block (0) · Replacement of a selection (0) · Structured patch hunk (0) · Non-code completion (0) |
| `placement` | Placement | layout | one | 0 | Inline ghost at caret (0) · Beside the line (0) · Diff overlay on selection (0) · Floating rewrite card (0) · Status-bar only (0) |
| `trigger` | Trigger | invocation | many | 0 | As you type (0) · Explicit shortcut (0) · On pause (0) · On selection command (0) · Suppress in this file (0) |
| `acceptFlow` | Accept flow | flow | one | 0 | Tab to accept all (0) · Word-by-word accept (0) · Cycle alternatives (0) · Edit before accept (0) · Dismiss and learn-not (0) · Apply then revert (0) |
| `initiative` | Initiative | initiative | one | 0 | Only when asked (0) · Opportunistic while typing (0) · Proactive multi-file next edit (0) · Off unless enabled per language (0) |
| `feedback` | Feedback | feedback | many | 0 | Visual ghost styling (0) · Provider label (0) · No cue until hover (0) · Why this suggestion (0) · Blocked by policy banner (0) |

### ai-provenance

**AI provenance** · component · 0 consensus regions · [Index](#index)

> Visible markers of what a model produced, from which sources or tools, so a person can judge trust, reuse and responsibility.
>
> **Unit**  One provenance record for one AI-produced span or object.

| Key | Dimension | Family | Select | Coded | Allowed values (regions) |
| --- | --- | --- | --- | ---: | --- |
| `disclosure` | Disclosure | content | many | 0 | AI-generated badge (0) · Model identity (0) · Citations (0) · Tool calls used (0) · Human vs AI edit mix (0) · Training-data unknown (0) · Verification highlighting (0) |
| `placement` | Placement | layout | one | 0 | Inline beside the span (0) · Header of a reply (0) · Footnote citations (0) · Hover card (0) · Watermark on media (0) |
| `openBy` | Open by | invocation | many | 0 | Click citation (0) · Expand tool trace (0) · Hover for snippet (0) · Open audit panel (0) · Copy provenance bundle (0) |
| `trustCues` | Trust cues | feedback | many | 0 | Source count (0) · Conflict among sources (0) · Unverified claim mark (0) · Policy blocked (0) · Stale retrieval time (0) · Blanket disclaimer (0) |

### prompt-input

**Prompt input** · component · 0 consensus regions · [Index](#index)

> The control where a person enters or edits the instruction, context and attachments sent to a model.
>
> **Unit**  One composer instance bound to one model session.

| Key | Dimension | Family | Select | Coded | Allowed values (regions) |
| --- | --- | --- | --- | ---: | --- |
| `content` | Content | content | many | 0 | Plain prompt (0) · Mentions of files or symbols (0) · Attached images or docs (0) · Hidden system preamble (0) · Parameter flags (0) |
| `layout` | Layout | layout | one | 0 | Bottom sticky composer (0) · Inline caret popover (0) · Modal brief (0) · Sidebar composer (0) · Voice-first with transcript (0) · Centred hero box (0) · Terminal prompt line (0) |
| `submitBy` | Submit by | invocation | many | 0 | Enter key (0) · Click send (0) · Push to talk (0) · Queue while running (0) · Schedule send (0) · Open mic (0) |
| `assistance` | Assistance | initiative | many | 0 | None (0) · Placeholder examples (0) · Rewrite my prompt (0) · Suggestion chips (0) · Template slots (0) |

### suggestion-chips

**Suggestion chips** · component · 0 consensus regions · [Index](#index)

> Compact, tappable proposed prompts or next actions that fill or refine the composer when selected.
>
> **Unit**  One chip set bound to one composer or reply.

| Key | Dimension | Family | Select | Coded | Allowed values (regions) |
| --- | --- | --- | --- | ---: | --- |
| `content` | Content | content | one | 0 | Full starter prompt (0) · Follow-up question (0) · Constraint add-on (0) · Tool invocation (0) · Example query (0) |
| `placement` | Placement | layout | one | 0 | Under the composer (0) · Above the composer (0) · After the last reply (0) · Empty-state gallery (0) · Inline in a sidebar (0) |
| `onSelect` | On select | invocation | one | 0 | Send immediately (0) · Fill composer for edit (0) · Append to current prompt (0) · Open a picker of variants (0) |
| `lifecycle` | Lifecycle | lifecycle | one | 0 | Static starters (0) · Refresh after each reply (0) · Dismissed per session (0) · Personalized over time (0) |

## Activity group · Enter and edit data

### enter-data

**Enter and edit data** · archetype · 24 consensus regions · [Index](#index)

> Give a system structured information, have it checked, and correct it — from a single field to a multi-page application.
>
> **Unit**  One data-entry task.

| Key | Dimension | Family | Select | Coded | Allowed values (regions) |
| --- | --- | --- | --- | ---: | --- |
| `organization` | Organization | composition | one | 24 | Single field (2) · One page (18) · Sections (4) · Multi-step (0) · One question at a time (0) · Grid entry (0) |
| `modality` | Modality | adaptation | many | 22 | Typing (21) · Choosing from options (5) · Direct manipulation (0) · Voice dictation (0) · Camera scan (0) · Import or paste (1) |
| `prefill` | Prefill | initiative | one | 24 | Empty (15) · Defaults (8) · Autofill from a profile (1) · Extracted from a document (0) |
| `timing` | Timing | feedback | one | 10 | On submit (3) · On leaving a field (0) · While typing (1) · Asynchronous (0) · None (6) |
| `commit` | Commit | lifecycle | one | 22 | Explicit submit (21) · Autosave (1) · Draft, then publish (0) · Undo window (0) |

### form

**Form** · pattern · 40 consensus regions · [Index](#index)

> A set of labelled fields that collects structured data and submits it together.
>
> **Unit**  One form.

| Key | Dimension | Family | Select | Coded | Allowed values (regions) |
| --- | --- | --- | --- | ---: | --- |
| `labels` | Label placement | layout | one | 36 | Top-aligned (13) · Left-aligned (4) · Floating label (3) · Placeholder as label (16) · Conversational prompt (0) · Prompt bubble (0) |
| `columns` | Columns | layout | one | 40 | Single column (30) · Multiple columns (9) · Sentence form (1) |
| `grouping` | Grouping | composition | one | 40 | Flat (37) · Sections with headings (3) · Collapsible optional sections (0) · Split across pages (0) |
| `timing` | Timing | feedback | one | 7 | On submit (0) · On leaving a field (0) · While typing (0) · Asynchronous check (0) · None (7) |
| `errors` | Error presentation | feedback | many | 0 | Inline under the field (0) · Summary linking to fields (0) · Field highlight (0) · Toast (0) |
| `prefill` | Prefill | initiative | one | 40 | Blank (25) · Smart defaults (14) · Browser autofill (1) · Extracted from a document (0) · From account profile (0) · Autofill from a profile (0) · Looked up from records (0) |
| `help` | Help | content | many | 34 | None (25) · Hint text (7) · Format examples (2) · Tooltip help (0) · Why we ask (0) |
| `commit` | Commit | lifecycle | one | 32 | Submit button (30) · Autosave per field (2) · Save draft (0) · Review page before submit (0) · Save the file (0) |

### spreadsheet

**Spreadsheet** · pattern · 1 consensus region · [Index](#index)

> A grid of cells holding values and formulas, where the person defines both the structure and the computation.
>
> **Unit**  One sheet in use.

| Key | Dimension | Family | Select | Coded | Allowed values (regions) |
| --- | --- | --- | --- | ---: | --- |
| `cells` | Cell content | content | many | 0 | Values (0) · Formulas (0) · Rich data types (0) · Smart chips (0) · Checkboxes and dropdowns (0) · Model-powered functions (0) · Action buttons (0) |
| `structure` | Structure | composition | one | 0 | Free grid (0) · Tables inside the grid (0) · Linked sheets (0) · Typed records (0) · Tables on a canvas (0) · Tables in a canvas or document (0) |
| `encoding` | Encoding | encoding | many | 1 | Plain values (1) · Conditional formatting (0) · In-cell bars and sparklines (0) · Floating charts (0) |
| `views` | Views | layout | many | 1 | Plain grid (1) · Frozen panes (0) · Personal filter views (0) · Grouped rows (0) · Non-grid views (0) |
| `concurrency` | Concurrency | collaboration | one | 0 | Single-user file (0) · Real-time co-editing (0) · Comments and assignments (0) |
| `assistance` | Assistance | initiative | many | 0 | None (0) · Autofill series (0) · Fill by example (0) · Formulas from natural language (0) · Cleanup suggestions (0) |

### wizard

**Wizard** · pattern · 0 consensus regions · [Index](#index)

> A multi-step flow that breaks a complex task into ordered screens, often branching on earlier answers.
>
> **Unit**  One multi-step flow.

| Key | Dimension | Family | Select | Coded | Allowed values (regions) |
| --- | --- | --- | --- | ---: | --- |
| `sequence` | Sequence | flow | one | 0 | Fixed linear (0) · Branching (0) · Task list (0) · Adaptive skipping (0) |
| `resume` | Resumability | flow | one | 0 | One sitting (0) · Save and return (0) · Automatic resume (0) |
| `progress` | Progress | feedback | one | 0 | None (0) · Stepper with titles (0) · Percentage bar (0) · Task list with status (0) · Step counter (0) |
| `density` | Density | content | one | 0 | One thing per page (0) · Grouped questions (0) · Whole sections (0) |
| `presentation` | Presentation | layout | one | 0 | Full page (0) · Modal (0) · Inline accordion (0) · Conversational (0) |
| `review` | Review | scope | one | 0 | No review (0) · Summary page with change links (0) · Running summary (0) |
| `assistance` | Assistance | initiative | one | 0 | None (0) · Recommended answers (0) · Interview that fills steps (0) |

### autocomplete

**Autocomplete** · component · 2 consensus regions · [Index](#index)

> Suggestions that appear as a person types, completing or replacing the input.
>
> **Unit**  One autocomplete input.

| Key | Dimension | Family | Select | Coded | Allowed values (regions) |
| --- | --- | --- | --- | ---: | --- |
| `types` | Types | content | many | 2 | Query completions (0) · Entities with images (0) · Recent inputs (0) · Commands (2) · People (0) · Text continuation (0) · Places and addresses (0) · Records or entities (0) · Code symbols (0) · Symbols in scope (0) |
| `source` | Source | initiative | one | 2 | Prefix match (2) · Popular queries (0) · Personal history (0) · Model prediction (0) |
| `presentation` | Presentation | layout | one | 2 | Dropdown list (1) · Ghost text inline (0) · Grouped sections (1) · Full screen on mobile (0) · Suggestion bar (0) |
| `accept` | Accept by | invocation | many | 1 | Click (1) · Enter (0) · Tab (0) · Arrow keys (0) |
| `freedom` | Freedom | scope | one | 0 | Must choose (0) · Free text allowed (0) · Creates new values (0) |

### choice-control

**Choice control** · component · 91 consensus regions · [Index](#index)

> A control for picking one or several options from a known set.
>
> **Unit**  One choice control.

| Key | Dimension | Family | Select | Coded | Allowed values (regions) |
| --- | --- | --- | --- | ---: | --- |
| `cardinality` | Cardinality | scope | one | 88 | Single choice (47) · Multiple choice (3) · On or off (38) · Ranked order (0) |
| `form` | Form | layout | one | 90 | Radio list (4) · Checkbox list (16) · Dropdown select (34) · Segmented control (5) · Switch (26) · Chips (2) · Option cards (3) |
| `option` | Option content | content | many | 87 | Label only (77) · Label and description (0) · Icon or image (8) · Price or consequence (2) · Recommended badge (0) |
| `timing` | Timing | feedback | one | 51 | Immediately (50) · On submit (1) · Previewed (0) |
| `largeSets` | Large sets | adaptation | one | 27 | Show all (25) · Scrolling list (2) · Searchable select (0) · Show more (0) |

### color-picker

**Colour picker** · component · 4 consensus regions · [Index](#index)

> A control for choosing a colour, by sight, by value or by name.
>
> **Unit**  One colour picker.

| Key | Dimension | Family | Select | Coded | Allowed values (regions) |
| --- | --- | --- | --- | ---: | --- |
| `form` | Form | layout | one | 4 | Swatch palette (4) · Area and hue strip (0) · Colour wheel (0) · Channel sliders (0) · Value field (0) · Palette bars with regenerate (0) |
| `model` | Model | encoding | one | 2 | RGB or hex (2) · HSL or HSB (0) · OKLCH (0) · Named tokens (0) · CMYK (0) |
| `helpers` | Helpers | content | many | 0 | Recent colours (0) · Document colours (0) · Eyedropper (0) · Contrast check (0) · Harmonies (0) |
| `target` | Target | scope | one | 4 | One object (1) · Selection with mixed values (0) · A token used everywhere (0) · The active tool or brush (3) |

### date-picker

**Date picker** · component · 4 consensus regions · [Index](#index)

> A control for choosing a date, a time or a range of dates.
>
> **Unit**  One picker.

| Key | Dimension | Family | Select | Coded | Allowed values (regions) |
| --- | --- | --- | --- | ---: | --- |
| `presentation` | Presentation | layout | one | 3 | Calendar popover (2) · Inline calendar (0) · Scroll wheels (0) · Formatted text field (1) · Natural language (0) · Dropdowns per part (0) · Week strip with paging (0) |
| `selection` | Selection | scope | one | 3 | Single date (1) · Range (2) · Date and time (0) · Several dates (0) · Flexible (0) · Recurring rule (0) |
| `annotations` | Annotations | content | many | 1 | None (1) · Unavailable days disabled (0) · Price per day (0) · Busy indicators (0) · Holidays (0) |
| `openBy` | Opened by | invocation | one | 4 | Focusing the field (2) · Calendar icon (2) · Always visible (0) |
| `locale` | Locale | adaptation | many | 2 | Week start (0) · Date format (2) · Calendar system (0) |

### file-upload

**File upload** · component · 13 consensus regions · [Index](#index)

> Handing files to a system: choosing them, sending them and seeing that they arrived.
>
> **Unit**  One upload control.

| Key | Dimension | Family | Select | Coded | Allowed values (regions) |
| --- | --- | --- | --- | ---: | --- |
| `entry` | Entry | invocation | many | 12 | Browse button (11) · Drag-and-drop zone (5) · Paste (0) · Camera capture (0) · Cloud import (0) · Automatic sync (0) · Automatic from the device (0) |
| `progress` | Progress | feedback | one | 0 | None (0) · Per-file progress (0) · Background with notification (0) · Resumable (0) · Overall progress (0) |
| `multiplicity` | Multiplicity | scope | one | 12 | Single file (12) · Multiple files (0) · Folders (0) |
| `preview` | Preview | content | one | 3 | Filename (3) · Thumbnail (0) · Extracted contents (0) |
| `checks` | Checks | lifecycle | one | 1 | After upload (0) · Before upload (1) · Scanned (0) |

### inline-edit

**Inline edit** · component · 3 consensus regions · [Index](#index)

> Editing a value where it is displayed, without a separate form.
>
> **Unit**  One editable value.

| Key | Dimension | Family | Select | Coded | Allowed values (regions) |
| --- | --- | --- | --- | ---: | --- |
| `enter` | Enter by | invocation | one | 3 | Click (0) · Double-click (0) · Pencil on hover (3) · Always editable (0) |
| `commit` | Commit | lifecycle | one | 0 | On leaving the field (0) · Enter saves, Escape cancels (0) · Save and cancel buttons (0) · Every keystroke (0) |
| `saved` | Saved state | feedback | one | 0 | Nothing (0) · Saved indicator (0) · Undo toast (0) · Conflict warning (0) |
| `unit` | Unit | scope | one | 3 | One field (0) · Whole row (3) · Many cells (0) |

### rating

**Rating** · component · 14 consensus regions · [Index](#index)

> An input for expressing quality or preference on a scale.
>
> **Unit**  One rating input.

| Key | Dimension | Family | Select | Coded | Allowed values (regions) |
| --- | --- | --- | --- | ---: | --- |
| `scale` | Scale | encoding | one | 13 | Thumbs (0) · Two-level thumbs (0) · Five stars (13) · Numeric 1–10 (0) · Emoji faces (0) |
| `context` | Context | content | many | 14 | Rating only (9) · Written review (5) · Aspect ratings (0) · Photos (0) · Quick tags (0) · Reason or compliment tags (0) |
| `moment` | Moment | lifecycle | one | 1 | On demand (1) · After completion (0) · Periodic survey (0) |
| `visibility` | Visibility | collaboration | one | 14 | Private preference (1) · Public review (5) · Aggregate only (8) |

### slider

**Slider** · component · 8 consensus regions · [Index](#index)

> A control for choosing a value or range by dragging along a track.
>
> **Unit**  One slider.

| Key | Dimension | Family | Select | Coded | Allowed values (regions) |
| --- | --- | --- | --- | ---: | --- |
| `values` | Values | scope | one | 8 | Single value (8) · Range (0) · Discrete steps (0) |
| `labels` | Labels | content | many | 8 | None (3) · Minimum and maximum (1) · Current value (5) · Tick marks (0) · Distribution behind the track (0) |
| `scale` | Scale | encoding | one | 7 | Linear (7) · Logarithmic (0) · Custom breakpoints (0) |
| `precision` | Precision | adaptation | many | 7 | Drag only (7) · Paired number field (0) · Arrow keys (0) · Slow scrubbing (0) · Scrub the label (0) |

### tag-input

**Tag input** · component · 3 consensus regions · [Index](#index)

> An input that turns typed or chosen values into removable tokens.
>
> **Unit**  One token field.

| Key | Dimension | Family | Select | Coded | Allowed values (regions) |
| --- | --- | --- | --- | ---: | --- |
| `token` | Token content | content | many | 3 | Text (3) · Avatar (0) · Colour (0) · Validation state (0) |
| `vocabulary` | Vocabulary | scope | one | 3 | Free creation (0) · Existing values only (3) · Create with confirmation (0) |
| `create` | Create by | invocation | many | 0 | Enter (0) · Comma (0) · Pasting a list (0) · Choosing a suggestion (0) · Space (0) |
| `overflow` | Overflow | layout | one | 1 | Wrap (1) · Scroll on one line (0) · Collapse with a count (0) · Stacked list (0) · Stacked list of rows (0) |

### text-field

**Text field** · component · 155 consensus regions · [Index](#index)

> A single- or multi-line input for typed text, together with its label, help and validation.
>
> **Unit**  One field.

| Key | Dimension | Family | Select | Coded | Allowed values (regions) |
| --- | --- | --- | --- | ---: | --- |
| `supporting` | Supporting content | content | many | 117 | Label (58) · Placeholder (81) · Hint text (5) · Character counter (1) · Prefix or suffix (10) · Clear button (1) · Format examples (4) · Reveal toggle (4) |
| `validation` | Validation | feedback | one | 40 | None (39) · On leaving the field (0) · While typing (1) · Strength meter (0) · On submit (0) |
| `style` | Style | layout | one | 132 | Outlined (117) · Filled (6) · Underline only (0) · Borderless inline (9) |
| `assistance` | Assistance | initiative | many | 47 | None (44) · Autofill (2) · Suggestions (1) · Autocorrect and prediction (0) · Rewrite (0) |
| `inputType` | Input type | adaptation | one | 154 | Plain (124) · Specialized keyboard (18) · Masked format (0) · Forgiving format (0) · Obscured entry (12) |

## Activity group · Explore space

### explore-space

**Explore space** · archetype · 1 consensus region · [Index](#index)

> Understand, navigate and select within a spatial world — geographic, diagrammatic, seating or three-dimensional — where position itself carries meaning.
>
> **Unit**  One spatial viewport over one world (a product may host several worlds).

| Key | Dimension | Family | Select | Coded | Allowed values (regions) |
| --- | --- | --- | --- | ---: | --- |
| `projection` | Projection | encoding | one | 1 | Cartographic map (0) · Schematic diagram (1) · 2D plan (0) · Infinite canvas (0) · 3D scene (0) · XR situated (0) |
| `scaleBehaviour` | Scale behaviour | encoding | one | 1 | Discrete zoom levels (0) · Continuous zoom (1) · Semantic zoom (0) · Fixed scale (0) |
| `moveBy` | Move by | invocation | many | 0 | Pan and drag (0) · Zoom gestures (0) · Search to a place (0) · Orbit / rotate (0) · Follow a route (0) · Teleport / jump cuts (0) · Locomotion (0) · Move your body (0) |
| `marksLayers` | Marks and layers | content | many | 1 | Points of interest (0) · Paths and regions (0) · Live positions (0) · Selectable units (0) · Annotations by people (0) · Imagery / photogrammetry (0) · Authored objects (1) · Placed models (0) · Continuous field (0) |
| `selectionModel` | Selection model | composition | one | 1 | Tap mark for detail (1) · Multi-select region (0) · Hover inspect (0) · Enter / immersive focus (0) |

### map-explorer

**Map explorer** · pattern · 0 consensus regions · [Index](#index)

> A pannable, zoomable geographic map with layers of places, routes or data, used to find, compare and open things in the world.
>
> **Unit**  One map viewport with its active layers and coupled list/detail, if any.

| Key | Dimension | Family | Select | Coded | Allowed values (regions) |
| --- | --- | --- | --- | ---: | --- |
| `basemap` | Basemap | content | one | 0 | Streets (0) · Satellite / aerial (0) · Terrain (0) · Transit schematic emphasis (0) · Minimal / light (0) |
| `overlays` | Overlay types | content | many | 0 | POI pins (0) · Clusters at low zoom (0) · Routes and polylines (0) · Choropleth / heat (0) · Live traffic or vehicles (0) · User-generated marks (0) |
| `mapNav` | Navigation | invocation | many | 0 | Drag pan (0) · Pinch / scroll zoom (0) · Rotate and tilt (0) · Recenter on me (0) · Search and fly-to (0) · Bounds fit to results (0) |
| `coupling` | Coupling | composition | one | 0 | Map only (0) · Synchronized list + map (0) · Detail card over map (0) · Split indoor + outdoor (0) · Directions panel takes over (0) |
| `markDesign` | Mark design | encoding | many | 0 | Category icon (0) · Price or value label (0) · Colour of a metric (0) · Size by magnitude (0) · Selected elevation (0) · Availability shading (0) |
| `mapNarrowing` | Narrowing | scope | many | 0 | Category chips (0) · Faceted filters (0) · Draw a search area (0) · Time of day / live (0) · Saved lists only (0) |
| `mapAdapt` | Adaptation | adaptation | many | 0 | Follow user while navigating (0) · Offline packs (0) · Compact mobile sheet (0) · Desktop side panel (0) · Dark / night style (0) |

### object-viewer-3d

**3D object viewer** · pattern · 0 consensus regions · [Index](#index)

> A three-dimensional model presented for inspection — orbit, pan, zoom and sometimes explode or cross-section — to understand form, fit or configuration.
>
> **Unit**  One model in one viewer session (including AR placement if offered).

| Key | Dimension | Family | Select | Coded | Allowed values (regions) |
| --- | --- | --- | --- | ---: | --- |
| `modelContent` | Model content | content | many | 0 | Single mesh beauty shot (0) · Part hierarchy / BOM (0) · Measurements and PMI (0) · Hotspot callouts (0) · Configured variants (0) · Scientific overlays (0) |
| `appearanceModes` | Appearance modes | content | many | 0 | Realistic materials (0) · Wireframe / x-ray (0) · Exploded view (0) · Section plane (0) · AR in the room (0) · Abstract representation (0) |
| `cameraControls` | Controls | invocation | many | 0 | Orbit drag (0) · Turntable auto-spin (0) · Zoom to cursor / pinch (0) · Pan (0) · Preset cameras (0) · Walkthrough / first person (0) · XR grab and scale (0) · Move the device (0) |
| `partSelection` | Selection | composition | one | 0 | Whole-object only (0) · Click part for properties (0) · Hotspot anchors only (0) · Linked BOM table (0) · Configure then refresh (0) |
| `viewerChrome` | Chrome | layout | one | 0 | Full-bleed with floating tools (0) · Side BOM + view (0) · Thumbnail strip of cameras (0) · Inline in a product gallery (0) · Immersive fullscreen / XR (0) |
| `modelLoading` | Loading | lifecycle | one | 0 | Single download then view (0) · Progressive LOD (0) · Streamed tiles (0) · Placeholder then enhance (0) |
| `sceneGuidance` | Guidance | initiative | one | 0 | Free explore (0) · Guided tour of hotspots (0) · Assisted find a part (0) · AI explain this view (0) |

### seat-map

**Seat map** · pattern · 0 consensus regions · [Index](#index)

> A diagram of a venue’s seats or sections where people browse availability and price, then select one or more seats to book.
>
> **Unit**  One venue inventory map for one event or voyage leg.

| Key | Dimension | Family | Select | Coded | Allowed values (regions) |
| --- | --- | --- | --- | ---: | --- |
| `perSeatInfo` | Per-seat info | content | many | 0 | Available vs taken (0) · Price tier colour (0) · Seat identifier (0) · View-from-seat photo (0) · Accessibility markers (0) · Bundle or package badge (0) |
| `sectionSummary` | Section summary | content | one | 0 | Lowest price in section (0) · Availability count (0) · Sold-out grey (0) · No section aggregate (0) · Value score per section (0) |
| `seatHierarchy` | Hierarchy | composition | one | 0 | Flat all seats (0) · Section then seats (0) · Deck / level tabs (0) · Ship or plane deck plans (0) · General admission regions (0) |
| `seatInteract` | Interact by | invocation | many | 0 | Pan and zoom the SVG (0) · Tap section to zoom in (0) · Click seats to toggle (0) · Best-available button (0) · Filter then highlight (0) · Pinch on mobile (0) |
| `seatEncoding` | Visual encoding | encoding | many | 0 | Tier colours (0) · Grey unavailable (0) · Heat of remaining (0) · Selected outline (0) · Hold countdown styling (0) |
| `seatConstraints` | Constraints | scope | many | 0 | Max quantity (0) · Must be contiguous (0) · Leave no single seats (0) · Accessible-only filter (0) · Resale vs primary inventory (0) |
| `seatHold` | Hold | lifecycle | one | 0 | Timed hold into checkout (0) · Release on navigate away (0) · Queue before map (0) · Request without hold (0) |

### zoomable-canvas

**Zoomable canvas** · pattern · 2 consensus regions · [Index](#index)

> An unbounded 2D plane of free-placed objects that is navigated by pan and zoom, used to organize, present or explore spatial arrangements of content.
>
> **Unit**  One canvas document’s viewport and object set.

| Key | Dimension | Family | Select | Coded | Allowed values (regions) |
| --- | --- | --- | --- | ---: | --- |
| `objectTypes` | Object types | content | many | 2 | Sticky notes and text (1) · Shapes and connectors (2) · Frames / artboards (0) · Embedded files and media (1) · Live app regions (0) · AI-generated clusters (0) |
| `lod` | Level-of-detail | content | one | 2 | Constant detail (2) · Semantic zoom (0) · Frame as portal (0) · Thumbnailify when small (0) |
| `canvasStructure` | Structure | composition | one | 2 | Free placement (1) · Frames as regions (0) · Graph with edges (1) · Aligned grid or columns (0) · Sections owned by people (0) |
| `canvasNav` | Navigate by | invocation | many | 2 | Hand tool / middle-drag pan (2) · Scroll-wheel zoom to cursor (1) · Zoom to selection / fit (1) · Minimap jump (0) · Follow someone’s view (0) · Deep-link to a region (0) |
| `canvasChrome` | Chrome | layout | many | 2 | Floating toolbars (2) · Side property inspector (0) · Minimap corner (0) · Presentation / spotlight mode (0) · Grid and rulers (0) |
| `canvasPresence` | Presence | collaboration | many | 0 | Live cursors (0) · Viewport avatars (0) · Comments pinned in space (0) · Follow and present (0) · Async trails (0) |
| `canvasMode` | Mode | initiative | one | 2 | Authoring (1) · Facilitation (0) · Read-only explore (0) · AI-laid-out then edit (0) · Guided path (1) |

## Activity group · Guide and onboard

### guide

**Guide and onboard** · archetype · 5 consensus regions · [Index](#index)

> Learn a system while using it: first-run introductions, help at the moment of a question, and support when stuck.
>
> **Unit**  One guidance system.

| Key | Dimension | Family | Select | Coded | Allowed values (regions) |
| --- | --- | --- | --- | ---: | --- |
| `trigger` | Trigger | invocation | many | 5 | First run (1) · Reaching a feature (0) · On request (4) · Detected struggle (0) · Help search (0) |
| `placement` | Placement | layout | one | 4 | Overlay tour (1) · Anchored tooltip (0) · Side panel (0) · Separate help site (3) · Inside empty states (0) · Live session (0) |
| `progression` | Progression | flow | one | 4 | Linear tour (4) · Checklist of tasks (0) · Disclosure over time (0) · Just in time only (0) |
| `guide` | Guide | initiative | one | 5 | Static content (3) · Interactive walkthrough (1) · Human support (1) · AI assistant (0) |
| `adaptation` | Adaptation | adaptation | one | 5 | Same for everyone (4) · Skippable for experts (1) · Adapts to demonstrated skill (0) · By role (0) |

### contextual-help

**Contextual help** · pattern · 12 consensus regions · [Index](#index)

> Explanations available where a question arises, without leaving the task.
>
> **Unit**  One help system.

| Key | Dimension | Family | Select | Coded | Allowed values (regions) |
| --- | --- | --- | --- | ---: | --- |
| `access` | Access | invocation | many | 10 | Info icon (2) · Help panel link (6) · Shortcut sheet (2) · Searchable help menu (0) · Assistant chat (1) · Hover (0) · The control itself (0) |
| `content` | Content | content | many | 8 | Definitions (2) · Step instructions (1) · Video (0) · Links to documentation (2) · Community answers (0) · Shortcut reference (3) |
| `placement` | Placement | layout | one | 9 | Popover at the field (0) · Side panel beside the task (0) · Overlay (1) · New tab (5) · Inline with the field (0) · Inline static text (3) |
| `proactivity` | Proactivity | initiative | one | 9 | On request (5) · Suggested when stuck (0) · Always-visible hints (4) |
| `relevance` | Relevance | scope | one | 10 | Page (7) · Field (1) · The person’s current state (0) · Whole product (2) |

### onboarding-tour

**Onboarding tour** · pattern · 1 consensus region · [Index](#index)

> A sequence of screens or coach marks that introduces a product’s key features on first use.
>
> **Unit**  One tour.

| Key | Dimension | Family | Select | Coded | Allowed values (regions) |
| --- | --- | --- | --- | ---: | --- |
| `form` | Form | layout | one | 1 | Welcome screens (1) · Coach marks (0) · Hotspots (0) · Checklist panel (0) · Sample content (0) · Live session (0) |
| `progression` | Progression | flow | one | 1 | Linear, forced (0) · Linear, skippable (1) · Self-paced checklist (0) · Spread over days (0) |
| `action` | Action | initiative | one | 1 | Read and continue (1) · Do the real action (0) · Sandbox with sample data (0) |
| `personalization` | Personalization | content | one | 1 | Same for all (1) · Branch by a role question (0) · Adapts to what was already done (0) |
| `reaccess` | Re-access | lifecycle | one | 1 | Once only (1) · Replay from help (0) · Resume where left (0) |

### empty-state

**Empty state** · component · 17 consensus regions · [Index](#index)

> What a view shows when it has nothing in it yet, or when nothing matches.
>
> **Unit**  One empty state.

| Key | Dimension | Family | Select | Coded | Allowed values (regions) |
| --- | --- | --- | --- | ---: | --- |
| `cause` | Cause | content | one | 16 | First use (13) · No results (2) · Cleared (0) · No access or error (1) |
| `content` | Content | content | many | 12 | Illustration (1) · Explanation (12) · Create action (2) · Templates or samples (0) · Tips (0) |
| `starters` | Starters | initiative | one | 16 | None (16) · Templates (0) · Sample data (0) · Generated from a prompt (0) · Recommendations (0) · Suggested items (0) |
| `recovery` | Recovery | invocation | one | 15 | None (13) · Clear filters (0) · Create the first item (2) · Import (0) · Suggested searches (0) · Request access (0) · Try another query (0) |

### tooltip

**Tooltip** · component · 1 consensus region · [Index](#index)

> A short label or explanation that appears on hover or focus.
>
> **Unit**  One tooltip.

| Key | Dimension | Family | Select | Coded | Allowed values (regions) |
| --- | --- | --- | --- | ---: | --- |
| `trigger` | Trigger | invocation | many | 1 | Hover (1) · Keyboard focus (0) · Long-press (0) · Info icon click (0) |
| `timing` | Timing | lifecycle | one | 1 | Delayed (1) · Instant after the first (0) · Until the pointer leaves (0) · Timed (0) · Until dismissed (0) |
| `content` | Content | content | one | 1 | Label (0) · Label and shortcut (0) · Rich content (0) · Why it is disabled (1) |
| `placement` | Placement | layout | one | 0 | Above (0) · Auto-flip (0) · Following the pointer (0) · Beside (0) · Below (0) |

## Activity group · Monitor and get notified

### monitor

**Monitor and get notified** · archetype · 12 consensus regions · [Index](#index)

> Keep track of changing state, and be interrupted only when it matters.
>
> **Unit**  One monitoring experience.

| Key | Dimension | Family | Select | Coded | Allowed values (regions) |
| --- | --- | --- | --- | ---: | --- |
| `signal` | Signal type | content | many | 12 | Metrics (6) · Events (3) · Object status (5) · People’s activity (0) · External conditions (0) |
| `surface` | Surface | layout | many | 7 | Dashboard (4) · Notification list (2) · Badge on navigation (3) · Ambient indicator (0) · Interruptive alert (0) · On the object (0) · In-app banner (2) |
| `timing` | Timing | lifecycle | one | 6 | Real time (6) · Batched digest (0) · Scheduled (0) · On threshold crossing (0) |
| `definition` | Definition | initiative | one | 7 | System defaults (7) · Person’s rules and thresholds (0) · Learned importance (0) · Anomaly detection (0) |
| `severity` | Severity | feedback | one | 5 | None (2) · Status colour with icon and label (3) · Levels (0) · Escalation over time (0) |
| `granularity` | Granularity | scope | one | 12 | Per object (7) · Per group (0) · Summary (5) · Global health (0) |

### activity-log

**Activity log** · pattern · 1 consensus region · [Index](#index)

> A time-ordered record of what happened to an object or account, and who did it.
>
> **Unit**  One activity record view.

| Key | Dimension | Family | Select | Coded | Allowed values (regions) |
| --- | --- | --- | --- | ---: | --- |
| `detail` | Detail | content | one | 1 | One-line summary (1) · Before and after values (0) · Full diff (0) · Expandable groups (0) |
| `subject` | Subject | scope | one | 1 | One object (0) · A workspace (0) · The person’s own (0) · The whole system (1) |
| `aggregation` | Aggregation | composition | one | 1 | Every event (1) · Consecutive edits collapsed (0) · Daily digests (0) · Merged with comments (0) |
| `presentation` | Presentation | layout | one | 1 | Vertical timeline (0) · Filterable table (1) · Sidebar in a detail view (0) · Calendar heatmap (0) |
| `actions` | Actions | invocation | one | 0 | Read-only (0) · Restore a version (0) · Revert one event (0) · Replay (0) · Erase the record (0) |

### dashboard

**Dashboard** · pattern · 7 consensus regions · [Index](#index)

> Several metrics and states on one view, arranged to be scanned at a glance and drilled into.
>
> **Unit**  One dashboard.

| Key | Dimension | Family | Select | Coded | Allowed values (regions) |
| --- | --- | --- | --- | ---: | --- |
| `widgets` | Widget types | content | many | 5 | KPI tiles (3) · Time-series charts (4) · Tables (1) · Maps (0) · Status lists (1) · Narrative text (1) · Categorical charts (3) · Control widgets (3) · Categorical chart (0) |
| `purpose` | Purpose | content | one | 7 | Strategic decisions (0) · Operational decisions (7) · Organizational awareness (0) · Motivation and learning (0) |
| `arrangement` | Arrangement | layout | one | 7 | Fixed grid (4) · Free-form canvas (0) · Single scrolling column (3) · Story layout (0) |
| `density` | Density | layout | one | 6 | A few glanceable tiles (6) · Dense wall (0) · Adaptive (0) |
| `linking` | Linking | composition | one | 7 | Independent (5) · Global filters (2) · Cross-filtering (0) · Drill-through (0) |
| `refresh` | Refresh | lifecycle | one | 4 | Static snapshot (0) · Periodic refresh (0) · Live stream (2) · On visit (2) |
| `alerting` | Alerting | feedback | one | 6 | None (3) · Threshold colours (3) · Alerts on panels (0) · Event annotations on charts (0) |
| `ownership` | Ownership | collaboration | one | 3 | Personal (2) · Shared read-only (1) · Team-editable (0) · Forkable copies (0) |

### notification-center

**Notification center** · pattern · 3 consensus regions · [Index](#index)

> A collected list of notifications from many sources, reviewed and cleared after the fact.
>
> **Unit**  One notification surface.

| Key | Dimension | Family | Select | Coded | Allowed values (regions) |
| --- | --- | --- | --- | ---: | --- |
| `grouping` | Grouping | composition | one | 2 | Chronological list (2) · By app (0) · By object (0) · Priority sections (0) |
| `filtering` | Filtering | initiative | one | 2 | Everything (2) · Per-source toggles (0) · Focus modes (0) · Summaries (0) |
| `clearing` | Clearing | lifecycle | one | 2 | Dismiss (0) · Mark done (0) · Expire (0) · Snooze (0) · Mark read (2) · Read on view (0) |
| `content` | Content | content | many | 2 | Title and source (2) · Preview text (2) · Rich media (0) · Inline actions (2) · Reason (0) |
| `surface` | Surface | layout | one | 3 | Pull-down shade (0) · Side panel (0) · Dedicated page (2) · Bell popover (1) |
| `bulk` | Bulk | scope | many | 2 | Clear all (0) · Clear a group (0) · Mark all read (2) · Filter by reason (0) |

### status-tracker

**Status tracker** · pattern · 1 consensus region · [Index](#index)

> Showing where a process, order or journey is in its sequence of stages, and what happens next.
>
> **Unit**  One tracked process.

| Key | Dimension | Family | Select | Coded | Allowed values (regions) |
| --- | --- | --- | --- | ---: | --- |
| `stages` | Stages | flow | one | 1 | Fixed stages (1) · Stages with estimates (0) · Live location (0) · Exception branches (0) |
| `detail` | Detail | content | many | 1 | Stage names (1) · Timestamps (0) · Estimated time (0) · Responsible party (0) · Map (0) |
| `presentation` | Presentation | layout | one | 1 | Horizontal progress bar (0) · Vertical timeline (0) · Map with moving marker (0) · Lock-screen live activity (0) · Status statement (1) · Narrative status text (0) |
| `updates` | Updates | lifecycle | one | 1 | On visit (1) · Notification per stage (0) · Continuous live (0) |
| `exceptions` | Exceptions | feedback | one | 1 | Silent (1) · Explaining banner (0) · Options offered (0) |

### badge

**Badge** · component · 123 consensus regions · [Index](#index)

> A small indicator on another element showing a count or a status.
>
> **Unit**  One badge rule.

| Key | Dimension | Family | Select | Coded | Allowed values (regions) |
| --- | --- | --- | --- | ---: | --- |
| `meaning` | Meaning | content | one | 123 | Count (19) · Dot (0) · Status (45) · Label (59) |
| `overflow` | Overflow | encoding | one | 19 | Exact count (19) · Capped (0) · Dot past a threshold (0) |
| `rule` | Counting rule | initiative | one | 23 | Everything unread (7) · Only mentions (0) · The person’s rule (1) · Pending actions (15) |
| `aggregation` | Aggregation | scope | one | 93 | Per item (76) · Rolled up to parent (10) · App icon total (5) · Device total (2) |

### banner

**Banner** · component · 6 consensus regions · [Index](#index)

> A persistent message across a region or page about a condition that needs attention.
>
> **Unit**  One banner instance.

| Key | Dimension | Family | Select | Coded | Allowed values (regions) |
| --- | --- | --- | --- | ---: | --- |
| `scope` | Scope | scope | one | 6 | Whole app (1) · Page (5) · Section (0) · Field (0) |
| `severity` | Severity | feedback | one | 6 | Information (2) · Success (1) · Warning (2) · Critical (1) |
| `dismissal` | Dismissal | lifecycle | one | 4 | Not until resolved (2) · Dismissible (0) · Returns later (0) · Clears with the condition (2) |
| `action` | Action | content | one | 6 | None (3) · Link to fix (1) · Primary action (2) · Several actions (0) |
| `placement` | Placement | layout | one | 6 | Top of the app (0) · Top of content (6) · Beside the problem (0) · Bottom bar (0) |

### progress-indicator

**Progress indicator** · component · 7 consensus regions · [Index](#index)

> Showing that work is happening, and how far along it is.
>
> **Unit**  One indicator.

| Key | Dimension | Family | Select | Coded | Allowed values (regions) |
| --- | --- | --- | --- | ---: | --- |
| `determinacy` | Determinacy | feedback | one | 6 | Indeterminate (2) · Percentage (2) · Steps completed (1) · Time remaining (1) |
| `form` | Form | layout | one | 7 | Spinner (0) · Linear bar (4) · Circular determinate (0) · Skeleton placeholders (1) · Inside a button (0) · Text status (2) |
| `delay` | Delay | lifecycle | one | 3 | Immediately (3) · After a short delay (0) · Moves to background (0) |
| `coverage` | Coverage | scope | one | 7 | Whole page (0) · A region (5) · One control (2) · Background task tray (0) |
| `control` | Control | invocation | one | 7 | No control (7) · Cancel (0) · Pause and resume (0) |

### stat-tile

**Stat tile** · component · 22 consensus regions · [Index](#index)

> A compact tile showing one key number with its context: label, change and trend.
>
> **Unit**  One tile.

| Key | Dimension | Family | Select | Coded | Allowed values (regions) |
| --- | --- | --- | --- | ---: | --- |
| `context` | Context | content | many | 22 | Label (22) · Change vs previous period (10) · Target (0) · Sparkline (0) · Benchmark (0) |
| `encoding` | Encoding | encoding | one | 22 | Number only (12) · Signed change with arrow (10) · Sparkline (0) · Bullet chart against target (0) |
| `window` | Window | scope | one | 19 | Fixed (17) · Follows the dashboard filter (2) · Chosen per tile (0) |
| `drill` | Drill-down | invocation | one | 20 | None (20) · Open a detail chart (0) · Breakdown on hover (0) |

### toast

**Toast** · component · 0 consensus regions · [Index](#index)

> A brief, non-blocking message about the outcome of an action that goes away on its own.
>
> **Unit**  One toast system.

| Key | Dimension | Family | Select | Coded | Allowed values (regions) |
| --- | --- | --- | --- | ---: | --- |
| `duration` | Duration | lifecycle | one | 0 | Auto-dismiss (0) · Until dismissed (0) · Pause while hovered (0) · Queued (0) |
| `content` | Content | content | many | 0 | Message only (0) · Action (0) · Progress (0) · Status icon (0) |
| `position` | Position | layout | one | 0 | Bottom centre (0) · Bottom left (0) · Top right stack (0) · Near the control (0) · Bottom right stack (0) · Centre of screen (0) · Centre overlay (0) |
| `severity` | Severity | feedback | one | 0 | Neutral (0) · Success (0) · Warning (0) · Error (0) |

## Activity group · Navigate and wayfind

### navigate

**Navigate and wayfind** · archetype · 19 consensus regions · [Index](#index)

> Know where you are, where you can go, and get there — the structure of places in a product and the means of moving between them.
>
> **Unit**  One product’s navigation system on one platform.

| Key | Dimension | Family | Select | Coded | Allowed values (regions) |
| --- | --- | --- | --- | ---: | --- |
| `architecture` | Information architecture | composition | one | 18 | Flat (8) · Hierarchy (10) · Hub and spoke (0) · Sequential (0) · Networked (0) · Faceted (0) |
| `depth` | Depth | composition | one | 17 | Shallow and wide (15) · Deep and narrow (0) · Mixed (2) |
| `placement` | Placement | layout | one | 18 | Top bar (11) · Sidebar (7) · Navigation rail (0) · Bottom tab bar (0) · Hidden drawer (0) · None (0) · Hardware-summoned overlay (0) |
| `cues` | Location cues | feedback | many | 15 | Highlighted destination (10) · Breadcrumbs (2) · Page title (10) · Progress through a sequence (0) · Address (0) · Where it sits in the room (0) |
| `routes` | Ways to move | invocation | many | 16 | Menu selection (15) · Search (1) · Command palette (0) · Back and history (0) · Gestures (0) · Voice (0) · Deep links (0) · Content links (5) |
| `responsive` | Responsive navigation | adaptation | one | 1 | Same everywhere (1) · Sidebar becomes bottom tabs (0) · Sidebar becomes drawer (0) · Rail on medium screens (0) · Split view becomes stack (0) · Split view collapses to a stack (0) · Top bar collapses to a menu button (0) |

### app-shell

**App shell** · pattern · 86 consensus regions · [Index](#index)

> The persistent frame around an application’s content: global navigation, identity, search, and the region where content changes.
>
> **Unit**  One product’s shell on one platform.

| Key | Dimension | Family | Select | Coded | Allowed values (regions) |
| --- | --- | --- | --- | ---: | --- |
| `primary` | Primary navigation | layout | one | 85 | Top navigation bar (55) · Sidebar (28) · Navigation rail (0) · Bottom tab bar (2) · Drawer (0) · Tab bar that expands to sidebar (0) |
| `secondary` | Secondary navigation | layout | one | 85 | None (78) · Second sidebar column (0) · Sub-tabs under the header (4) · Contextual panel (3) |
| `items` | Items | content | many | 85 | Fixed destinations (85) · User-pinned items (0) · Recents (0) · Live counts (4) · Workspace switcher (0) |
| `visibility` | Visibility | invocation | one | 86 | Always visible (71) · Toggle button (15) · Collapse on scroll (0) · Reveal on hover (0) |
| `narrowing` | Narrowing | adaptation | one | 1 | Collapse to icons (1) · Become bottom tabs (0) · Become drawer (0) · Hide in immersive mode (0) |
| `structure` | Structure | composition | one | 85 | Single app (85) · Multi-workspace rail (0) · Mini-apps inside an app (0) · Document tabs (0) |

### command-palette

**Command palette** · pattern · 0 consensus regions · [Index](#index)

> A keyboard-summoned search box that finds and runs commands, jumps to places and objects, and teaches shortcuts along the way.
>
> **Unit**  One palette within one product.

| Key | Dimension | Family | Select | Coded | Allowed values (regions) |
| --- | --- | --- | --- | ---: | --- |
| `types` | Result types | content | many | 0 | Commands (0) · Places (0) · Objects and files (0) · Settings toggles (0) · System and web results (0) · AI answers (0) · People (0) · Code symbols (0) |
| `detail` | Result detail | content | one | 0 | Name only (0) · Name and shortcut (0) · Name and description (0) · Preview pane (0) |
| `summon` | Summon by | invocation | many | 0 | In-app shortcut (0) · System-wide hotkey (0) · Visible search button (0) · Prefix characters (0) |
| `arguments` | Argument collection | flow | one | 0 | Runs immediately (0) · Nested pages (0) · Inline argument fields (0) · Conversational follow-up (0) |
| `ranking` | Ranking | initiative | one | 0 | Fuzzy match (0) · Frequency and recency (0) · Context of the selection (0) · Predicted next action (0) · Pinned by the person (0) · Manually pinned (0) |
| `scope` | Scope | scope | one | 0 | Current app (0) · Current selection (0) · Operating system (0) · Connected apps (0) |
| `placement` | Placement | layout | one | 0 | Centered overlay (0) · Top-anchored dropdown (0) · Full screen (0) · Inline in the toolbar (0) · Prompt line at the bottom edge (0) |

### bottom-sheet

**Bottom sheet** · component · 0 consensus regions · [Index](#index)

> A surface anchored to the bottom edge that can be dragged between heights, common on phones.
>
> **Unit**  One sheet.

| Key | Dimension | Family | Select | Coded | Allowed values (regions) |
| --- | --- | --- | --- | ---: | --- |
| `detents` | Detents | layout | one | 0 | Single height (0) · Medium and large (0) · Continuous (0) · Peek bar (0) |
| `modality` | Modality | scope | one | 0 | Modal with scrim (0) · Non-modal (0) |
| `holds` | Holds | content | one | 0 | Actions (0) · Selection detail (0) · Filters (0) · Player that expands (0) · Form (0) · A list of results or options (0) · A form or transaction (0) · Comments or discussion thread (0) · Status or tracking timeline (0) · Search input (0) |
| `dismissBy` | Dismissed by | invocation | many | 0 | Swipe down (0) · Tap the scrim (0) · Close button (0) · Minimize to the lowest detent (0) |

### breadcrumbs

**Breadcrumbs** · component · 6 consensus regions · [Index](#index)

> A trail showing the path to the current place, each step a way back.
>
> **Unit**  One breadcrumb trail.

| Key | Dimension | Family | Select | Coded | Allowed values (regions) |
| --- | --- | --- | --- | ---: | --- |
| `type` | Trail type | content | one | 6 | Location (6) · History (0) · Attribute (0) |
| `truncation` | Truncation | content | one | 5 | Full path (5) · Collapsed middle (0) · Last few steps (0) |
| `interaction` | Interaction | invocation | many | 4 | Click to go up (4) · Sibling menu per step (0) · Drop onto a step (0) · Edit as text (0) |
| `placement` | Placement | layout | one | 5 | Above the title (2) · In the top bar (3) · Bottom path bar (0) |

### drawer

**Drawer** · component · 10 consensus regions · [Index](#index)

> A panel that slides in from a screen edge, holding navigation, detail, filters or an assistant beside the main content.
>
> **Unit**  One drawer.

| Key | Dimension | Family | Select | Coded | Allowed values (regions) |
| --- | --- | --- | --- | ---: | --- |
| `edge` | Edge | layout | one | 10 | Left (10) · Right (0) · Top (0) |
| `relationship` | Relationship to content | layout | one | 10 | Overlay with scrim (0) · Push content (0) · Docked (10) · Overlay, no scrim (0) |
| `holds` | Holds | content | one | 10 | Navigation (10) · Item detail (0) · Filters (0) · Settings (0) · Assistant (0) · System status and controls (0) · Companion apps (0) · Notifications and system controls (0) · A companion app (0) |
| `openBy` | Opened by | invocation | many | 10 | Menu button (10) · Edge swipe (0) · Selecting an item (0) · Keyboard shortcut (0) |
| `responsive` | Responsive | adaptation | one | 0 | Modal when small, docked when large (0) · Always modal (0) · Always docked (0) |

### menu

**Menu** · component · 50 consensus regions · [Index](#index)

> A transient list of choices or commands revealed from a trigger.
>
> **Unit**  One menu.

| Key | Dimension | Family | Select | Coded | Allowed values (regions) |
| --- | --- | --- | --- | ---: | --- |
| `openBy` | Opened by | invocation | one | 44 | Button click (40) · Right-click or long-press (0) · Menu bar (4) · Hover (0) · Keyboard (0) |
| `structure` | Structure | composition | one | 11 | Flat (8) · Sections (2) · Cascading submenus (1) · Mega menu (0) |
| `item` | Item content | content | many | 20 | Label (20) · Icon (9) · Shortcut hint (0) · Checkmark state (0) · Description (0) |
| `itemSet` | Item set | initiative | one | 14 | Fixed (13) · Depends on selection (1) · Adaptive (0) · Adaptable (0) |
| `form` | Form | layout | one | 17 | Vertical list (14) · Radial (0) · Icon grid (0) · Horizontal bar (3) |

### modal-dialog

**Modal dialog** · component · 4 consensus regions · [Index](#index)

> A window over the page that holds interaction until it is dismissed, used for focused tasks, confirmations and quick detail.
>
> **Unit**  One dialog in one flow.

| Key | Dimension | Family | Select | Coded | Allowed values (regions) |
| --- | --- | --- | --- | ---: | --- |
| `form` | Form | layout | one | 4 | Centered small (0) · Centered large (1) · Full screen (3) · Sheet from an edge (0) · Lightbox (0) · Anchored bubble (0) |
| `openBy` | Opened by | invocation | many | 2 | User action (1) · System-initiated (1) · URL (0) · Keyboard shortcut (0) |
| `dismissBy` | Dismissed by | invocation | many | 4 | Close button (3) · Escape (0) · Click the backdrop (0) · Swipe down (0) · Only by completing (1) |
| `modality` | Modality | scope | one | 4 | Blocking (4) · Modeless (0) · Stacked (0) |
| `purpose` | Purpose | content | one | 3 | Confirmation (0) · Form (0) · Detail view (2) · Media (1) · Multi-step task (0) · Selection list (0) |
| `onDismiss` | On dismiss | feedback | one | 0 | Discard silently (0) · Confirm before discarding (0) · Keep a draft (0) · Already saved (0) |

### pagination

**Pagination** · component · 3 consensus regions · [Index](#index)

> Dividing a long collection into portions and moving between them.
>
> **Unit**  One paginated collection.

| Key | Dimension | Family | Select | Coded | Allowed values (regions) |
| --- | --- | --- | --- | ---: | --- |
| `mechanism` | Mechanism | flow | one | 3 | Numbered pages (2) · Next and previous (1) · Load more (0) · Infinite scroll (0) · Continuous virtual list (0) |
| `position` | Position | feedback | one | 3 | Page N of M (2) · Item range (0) · Scroll position only (0) · Index scrubber (1) · Count only (0) |
| `pageSize` | Page size | scope | one | 0 | Fixed (0) · Chosen by the person (0) · Fits the viewport (0) |
| `memory` | Memory | lifecycle | one | 0 | Lost on back (0) · Restored on back (0) · In the URL (0) |

### popover

**Popover** · component · 0 consensus regions · [Index](#index)

> A small, non-blocking surface anchored to an element that shows detail or controls about it.
>
> **Unit**  One popover type.

| Key | Dimension | Family | Select | Coded | Allowed values (regions) |
| --- | --- | --- | --- | ---: | --- |
| `openBy` | Opened by | invocation | one | 0 | Click (0) · Hover (0) · Focus (0) · Long-press (0) |
| `dismissBy` | Dismissed by | invocation | many | 0 | Click outside (0) · Escape (0) · Pointer leaves (0) · Close button (0) |
| `placement` | Placement | layout | one | 0 | Below the anchor (0) · Auto-flip to fit (0) · Beside, with an arrow (0) |
| `contents` | Contents | content | one | 0 | Read-only preview (0) · Quick actions (0) · Mini form (0) · Nested choices (0) |
| `persistence` | Persistence | lifecycle | one | 0 | Transient (0) · Until dismissed (0) · Detachable into a window (0) |

### stepper

**Stepper** · component · 0 consensus regions · [Index](#index)

> A visual trail of ordered steps showing how far a person has come and, often, letting them move between steps.
>
> **Unit**  One stepper within one flow.

| Key | Dimension | Family | Select | Coded | Allowed values (regions) |
| --- | --- | --- | --- | ---: | --- |
| `rule` | Rule | flow | one | 0 | Linear, locked (0) · Linear with back (0) · Free jump (0) · Branching (0) |
| `form` | Form | layout | one | 0 | Horizontal (0) · Vertical with content (0) · Compact count (0) · Progress bar only (0) · Vertical list (0) |
| `states` | States | feedback | many | 0 | Current (0) · Completed (0) · Error (0) · Optional (0) · Not started (0) · In progress (0) |
| `labels` | Labels | content | one | 0 | Numbers only (0) · Titles (0) · Titles with entered values (0) · No labels (0) |

### tabs

**Tabs** · component · 23 consensus regions · [Index](#index)

> A set of peer views sharing one space, one visible at a time, switched by labelled controls.
>
> **Unit**  One tab set.

| Key | Dimension | Family | Select | Coded | Allowed values (regions) |
| --- | --- | --- | --- | ---: | --- |
| `placement` | Placement | layout | one | 23 | Top (20) · Bottom (2) · Vertical (1) · Segmented control (0) |
| `overflow` | Overflow | layout | one | 4 | Scroll (1) · Shrink (0) · More menu (1) · Wrap (2) |
| `label` | Label content | content | many | 23 | Text (23) · Icon (14) · Badge count (1) · Favicon and title (0) · Close button (0) |
| `origin` | Origin | composition | one | 23 | Fixed by the designer (23) · Created by the person (0) · Saved views (0) · Pinned and preview tabs (0) |
| `grouping` | Grouping | composition | one | 13 | Flat (13) · Tab groups (0) · Nested tabs (0) |
| `background` | Background state | lifecycle | one | 0 | Unloaded on switch (0) · Kept alive (0) · Put to sleep (0) |
| `switchBy` | Switch by | invocation | many | 13 | Click (13) · Swipe between panels (0) · Keyboard (0) · Search tabs (0) |

### tree-view

**Tree view** · component · 13 consensus regions · [Index](#index)

> A hierarchical list whose nodes expand to reveal their children.
>
> **Unit**  One tree.

| Key | Dimension | Family | Select | Coded | Allowed values (regions) |
| --- | --- | --- | --- | ---: | --- |
| `content` | Content | content | many | 13 | Label (13) · Type icon (12) · Count badge (1) · Status decoration (0) · Hover actions (0) |
| `expandBy` | Expand by | invocation | many | 11 | Disclosure triangle (11) · Double-click (0) · Arrow keys (0) · Hover while dragging (0) · Expand all (1) |
| `selection` | Selection | scope | one | 6 | Single node (6) · Multiple nodes (0) · Tri-state checkboxes (0) |
| `source` | Source | composition | one | 11 | Containment (3) · Grouped by attribute (0) · Authored outline (8) · Multiple parents (0) |
| `density` | Density | adaptation | one | 12 | Compact (1) · With indent guides (0) · Comfortable (11) |

## Activity group · Plan in time

### schedule

**Plan in time** · archetype · 3 consensus regions · [Index](#index)

> Arrange things along time and coordinate availability with others — the activity behind calendars, booking slots, project plans and personal to-dos.
>
> **Unit**  One schedule surface for one set of people or resources (a screen can hold several).

| Key | Dimension | Family | Select | Coded | Allowed values (regions) |
| --- | --- | --- | --- | ---: | --- |
| `granularity` | Granularity | encoding | one | 3 | Day grid (0) · Week grid (1) · Month mosaic (2) · Continuous timeline (0) · List of moments (0) |
| `scale` | Scale control | encoding | one | 3 | Fixed views (2) · Zoomable span (0) · Jump to date (1) |
| `placement` | Placement model | composition | one | 2 | Absolute on a calendar (1) · Relative among tasks (0) · Slots from availability (0) · Duration on a Gantt (0) · Pinned to a day (1) |
| `conflicts` | Conflicts | composition | many | 1 | Allow overlaps (1) · Warn on clash (0) · Block double-booking (0) · Find a mutual time (0) |
| `whoseTime` | Scope of people and resources | scope | one | 3 | Personal only (3) · Shared calendar (0) · Multi-person overlay (0) · Resource schedules (0) · Anonymous availability (0) |
| `commitment` | Commitment | lifecycle | one | 0 | Draft then invite (0) · Immediate hold (0) · Proposal awaiting accept (0) · Recurring series (0) |

### availability-picker

**Availability picker** · pattern · 0 consensus regions · [Index](#index)

> A surface for choosing a free time from offered or computed availability — for booking someone else, polling a group, or finding mutual free slots.
>
> **Unit**  One booking or find-a-time session between host(s) and guest(s).

| Key | Dimension | Family | Select | Coded | Allowed values (regions) |
| --- | --- | --- | --- | ---: | --- |
| `availSource` | Source of free/busy | content | one | 0 | Host-declared windows (0) · Live calendar free/busy (0) · Polled preferences (0) · Resource inventory (0) · Computed mutual free (0) |
| `slotDisclosure` | Slot disclosure | content | one | 0 | Times only (0) · Busy blocks visible (0) · Named conflicts for owner (0) · Price or type per slot (0) |
| `selectionPath` | Selection path | flow | one | 0 | Pick one slot (0) · Pick duration then slot (0) · Propose several options (0) · Assist then confirm (0) · Recurring series pick (0) |
| `slotLayout` | Arrangement | layout | one | 0 | Calendar month then list (0) · Week strip of slots (0) · Timeline with busy shading (0) · Ranked suggestion list (0) · Map plus time (0) · Options table (0) · Chips around requested time (0) · Poll grid of options (0) |
| `constraints` | Constraints | scope | many | 0 | Working hours (0) · Minimum notice (0) · Buffers before/after (0) · Duration presets (0) · Timezone of guest (0) · Travel or location rules (0) · Party size or capacity (0) |
| `holdBehaviour` | Hold behaviour | lifecycle | one | 0 | Instant book (0) · Timed hold then pay (0) · Request awaiting approval (0) · Poll closes later (0) |
| `initiative` | Initiative | initiative | one | 0 | Guest picks from host offer (0) · Host picks after seeing polls (0) · System suggests mutual times (0) · AI negotiates async (0) |

### calendar

**Calendar** · pattern · 4 consensus regions · [Index](#index)

> A time-grid or agenda of events with start and end times, browsed by day, week or month and edited by creating, dragging or inviting.
>
> **Unit**  One calendar surface (one account’s visible calendars in one view mode).

| Key | Dimension | Family | Select | Coded | Allowed values (regions) |
| --- | --- | --- | --- | ---: | --- |
| `gridFields` | Grid fields | content | many | 3 | Title only (3) · Title and time (0) · Location or Meet link (0) · Attendee avatars (0) · Calendar colour (0) · Status marks (1) |
| `detailDepth` | Detail depth | content | one | 0 | Popover summary (0) · Side panel (0) · Full page or modal (0) · Inline expand (0) |
| `primaryView` | Primary view | layout | one | 4 | Day (0) · Week (1) · Month (3) · Agenda / schedule list (0) · Multi-day custom (0) · Year (0) |
| `multiLayout` | Multi-calendar layout | layout | one | 1 | Overlay on one grid (1) · Side-by-side columns (0) · Stacked agendas (0) |
| `createBy` | Create by | invocation | many | 1 | Click empty slot (0) · Drag a duration (0) · Compose button (1) · Natural language (0) · From email or chat (0) |
| `moveResize` | Move and resize | invocation | many | 0 | Drag to new time (0) · Resize ends (0) · Edit fields only (0) · Propose new time (0) |
| `inviteFlow` | Invite flow | collaboration | one | 0 | Send on save (0) · Optional guests (0) · RSVP required (0) · Hold for rooms first (0) |
| `rsvpVisibility` | Response visibility | collaboration | many | 0 | Yes / No / Maybe list (0) · Free/busy only to others (0) · Hide event details (0) · See guest calendars while scheduling (0) |
| `contextAdapt` | Context adaptation | adaptation | many | 0 | Working hours shading (0) · Timezone labels (0) · Dense mobile agenda (0) · Focus / do-not-disturb mute (0) |
| `filtering` | Filtering | scope | many | 1 | Toggle calendars (1) · Search events (0) · Hide declined (0) · Only mine / only invited (0) |

### gantt-timeline

**Gantt timeline** · pattern · 0 consensus regions · [Index](#index)

> Tasks or phases as bars on a horizontal time axis, often with dependencies, progress and a hierarchical work breakdown beside the bars.
>
> **Unit**  One timeline view over one project or portfolio.

| Key | Dimension | Family | Select | Coded | Allowed values (regions) |
| --- | --- | --- | --- | ---: | --- |
| `barAttrs` | Bar attributes | content | many | 0 | Title on bar (0) · Progress fill (0) · Assignee colour or avatar (0) · Milestone diamond (0) · Baseline vs actual (0) · Health or status colour (0) |
| `rowHierarchy` | Row hierarchy | content | one | 0 | Flat list (0) · Collapsible WBS (0) · Swimlanes by person or team (0) · Grouped by project (0) |
| `linking` | Linking | composition | many | 0 | No links (0) · Finish-to-start arrows (0) · Multiple dependency types (0) · Parent roll-up (0) · Critical path highlight (0) |
| `chrome` | Chrome | layout | one | 0 | List plus timeline (0) · Timeline only (0) · Multi-tier time header (0) · Compact mobile strip (0) |
| `ganttScale` | Scale | layout | one | 0 | Day (0) · Week (0) · Month / quarter (0) · Zoom slider (0) |
| `editGestures` | Edit gestures | invocation | many | 0 | Drag bar to move (0) · Drag ends to resize (0) · Draw dependency (0) · Edit in row fields (0) · Bulk shift (0) |
| `statusFeedback` | Status feedback | feedback | many | 0 | Today line (0) · Late bars flagged (0) · Baseline variance (0) · Percent complete (0) · Load or capacity hints (0) |
| `sharing` | Sharing | collaboration | one | 0 | Single editor (0) · Co-editing live (0) · Publish read-only roadmap (0) · Suggest dates for approval (0) |

### task-list

**Task list** · pattern · 0 consensus regions · [Index](#index)

> Ordered or grouped actionable items with completion state, often carrying due dates, assignees and priority without requiring a full time grid.
>
> **Unit**  One list or smart view over a set of tasks.

| Key | Dimension | Family | Select | Coded | Allowed values (regions) |
| --- | --- | --- | --- | ---: | --- |
| `rowFields` | Row fields | content | many | 0 | Title only (0) · Due date (0) · Assignee (0) · Priority or score (0) · Project or tags (0) · Sub-task progress (0) · Estimate (0) |
| `itemRichness` | Item richness | content | one | 0 | Checkbox item (0) · Issue-like task (0) · Checklist inside a doc (0) · Recurring template (0) |
| `taskStructure` | Structure | composition | one | 0 | Manual order (0) · Grouped by date (0) · Grouped by project or list (0) · Grouped by assignee or status (0) · Hierarchical outline (0) · Filter-defined smart list (0) |
| `timeBinding` | Time binding | encoding | one | 0 | No dates (0) · Due date only (0) · Due date and time (0) · Time block on calendar (0) · Deadline plus soft plan date (0) |
| `completionPath` | Completion path | flow | many | 0 | Check off (0) · Status workflow (0) · Snooze / defer (0) · Migrate to another day (0) · Convert to event or issue (0) |
| `createOpen` | Create and open | invocation | many | 0 | Inline add row (0) · Quick-add shortcut (0) · Natural language parse (0) · Open detail pane (0) · Open full page (0) · Save from elsewhere (0) |
| `sharingModel` | Sharing model | collaboration | one | 0 | Private list (0) · Shared list (0) · Assigned from a team backlog (0) · Delegated with visibility (0) |

## Activity group · Search and discover

### search

**Search and discover** · archetype · 8 consensus regions · [Index](#index)

> Express what you want and get candidates back, or be shown what you might want before you ask.
>
> **Unit**  One search experience: query surface, results and refinement.

| Key | Dimension | Family | Select | Coded | Allowed values (regions) |
| --- | --- | --- | --- | ---: | --- |
| `queryForm` | Query form | invocation | many | 8 | Keywords (7) · Natural-language question (0) · Voice (0) · Image or camera (1) · Query by example (1) · Structured query builder (0) |
| `initiative` | Initiative | initiative | one | 7 | Person pulls (7) · System pushes (0) · Suggestions while typing (0) · Clarifying questions (0) |
| `resultForm` | Result form | content | many | 0 | Ranked links (0) · Direct answer (0) · Generated synthesis with citations (0) · Entity cards (0) · Grouped by type (0) · In-place highlights (0) · Matches in place (0) |
| `refinement` | Refinement | flow | many | 0 | Reformulate (0) · Facets (0) · Follow-up conversation (0) · Related searches (0) |
| `scope` | Scope | scope | one | 8 | This page (0) · This app (7) · Everything local (1) · The web (0) · Connected sources (0) |

### faceted-search

**Faceted search** · pattern · 0 consensus regions · [Index](#index)

> Search combined with attribute facets whose values and counts update as the result set narrows.
>
> **Unit**  One faceted results page.

| Key | Dimension | Family | Select | Coded | Allowed values (regions) |
| --- | --- | --- | --- | ---: | --- |
| `types` | Facet types | content | many | 0 | Categorical (0) · Hierarchical categories (0) · Numeric range (0) · Dates (0) · Rating (0) · Geographic area (0) |
| `valueDisplay` | Value display | content | one | 0 | Values only (0) · Values with counts (0) · Distribution histogram (0) · Zero-count values disabled (0) |
| `facetSet` | Facet set | composition | one | 0 | Fixed per category (0) · Dynamic by relevance (0) · Added by the person (0) · Derived from the query (0) |
| `update` | Update | feedback | one | 0 | Instant per click (0) · Apply button (0) · Count preview before applying (0) |
| `placement` | Placement | layout | one | 0 | Left rail (0) · Horizontal bar (0) · Sheet on mobile (0) · Chips above results (0) · Modal dialog (0) |
| `logic` | Logic | scope | one | 0 | OR within, AND across (0) · One value per facet (0) · Exclusions (0) |
| `visual` | Visual facets | encoding | many | 0 | Text lists (0) · Histograms (0) · Map as facet (0) · Colour swatches (0) |

### recommendations

**Recommendations** · pattern · 2 consensus regions · [Index](#index)

> Items proposed by the system from a person’s behaviour, context or the current item, rather than from a query.
>
> **Unit**  One shelf or recommendation surface.

| Key | Dimension | Family | Select | Coded | Allowed values (regions) |
| --- | --- | --- | --- | ---: | --- |
| `basis` | Basis | initiative | many | 2 | Similar to this item (0) · Viewing or purchase history (0) · Trending (2) · Social (0) · Editorial curation (0) · Context (0) |
| `rationale` | Rationale shown | content | one | 2 | None (1) · Short label (1) · Explanation on demand (0) · Editable reason (0) |
| `placement` | Placement | layout | one | 2 | Home shelves (1) · Inside a detail view (1) · Up next at the end (0) · Digest (0) · Dedicated queue (0) |
| `controls` | Controls | feedback | many | 0 | Thumbs (0) · Not interested (0) · Exclude from taste profile (0) · Interest settings (0) |
| `freshness` | Freshness | lifecycle | one | 0 | Per session (0) · Live with actions (0) · Periodic (0) |
| `nesting` | Nesting | composition | one | 2 | Single shelf (2) · Many themed shelves (0) · Shelves inside detail views (0) |

### search-results

**Search results** · pattern · 0 consensus regions · [Index](#index)

> A ranked presentation of items matching a query, with the cues needed to judge relevance and the tools to refine.
>
> **Unit**  One results page for one query.

| Key | Dimension | Family | Select | Coded | Allowed values (regions) |
| --- | --- | --- | --- | ---: | --- |
| `representation` | Representation | content | one | 0 | Title, address and snippet (0) · Rich result card (0) · Thumbnail grid (0) · Answer box (0) · Summary with citations (0) |
| `snippet` | Snippet | content | one | 0 | Static description (0) · Query-biased with highlights (0) · Generated per result (0) |
| `grouping` | Grouping | composition | one | 0 | Single ranked list (0) · Verticals as tabs (0) · Blended modules (0) · Clustered by topic (0) · Grouped by type (0) |
| `ranking` | Ranking | initiative | one | 0 | Opaque relevance (0) · Sort by the person (0) · Personalized (0) · Source weighting (0) |
| `cues` | Cues | feedback | many | 0 | Highlighted matches (0) · Result count (0) · Freshness date (0) · Source identity (0) · Why this matched (0) · Rating and popularity (0) |
| `openIn` | Opens in | layout | one | 0 | New page (0) · Side-by-side (0) · In-place (0) · Popover (0) |
| `updating` | Updating | lifecycle | one | 0 | On submit (0) · As you type (0) · Saved search with alerts (0) |

## Activity group · Transact and commit

### transact

**Transact and commit** · archetype · 6 consensus regions · [Index](#index)

> Make a consequential choice, commit to it, and be able to take it back.
>
> **Unit**  One commit flow.

| Key | Dimension | Family | Select | Coded | Allowed values (regions) |
| --- | --- | --- | --- | ---: | --- |
| `structure` | Structure | flow | one | 4 | One-click (1) · Review then confirm (3) · Multi-party approval (0) · Hold, then commit (0) |
| `disclosure` | Disclosure | feedback | many | 3 | Cost breakdown (2) · Irreversibility warning (0) · Timing estimate (1) · Terms summary (1) |
| `reversal` | Reversal | lifecycle | one | 1 | Irreversible (1) · Undo window (0) · Cancel within a period (0) · Return process (0) |
| `nudges` | Nudges | initiative | one | 6 | Neutral (3) · Recommended option (3) · Pre-selected add-ons (0) · Personalized suggestion (0) · Scarcity pressure (0) |
| `unit` | Unit | scope | one | 6 | One item (1) · A cart (2) · A subscription (3) · A group transaction (0) |

### approval-flow

**Approval flow** · pattern · 0 consensus regions · [Index](#index)

> Routing a request to people who approve it, reject it or ask for changes.
>
> **Unit**  One approval workflow.

| Key | Dimension | Family | Select | Coded | Allowed values (regions) |
| --- | --- | --- | --- | ---: | --- |
| `routing` | Routing | flow | one | 0 | Single approver (0) · Sequential chain (0) · Parallel reviewers (0) · Conditional by rule (0) |
| `surface` | Surface | content | many | 0 | Request summary (0) · Diff of changes (0) · Evidence attachments (0) · Policy checks (0) |
| `actions` | Actions | invocation | many | 0 | Approve (0) · Reject (0) · Request changes (0) · Delegate (0) · Approve from a notification (0) |
| `timing` | Timing | lifecycle | one | 0 | No deadline (0) · Reminders (0) · Escalation after timeout (0) · Auto-approve under threshold (0) |
| `visibility` | Visibility | collaboration | one | 0 | Status only (0) · Full audit trail (0) · Comments on items (0) |
| `status` | Status | feedback | one | 0 | Final result only (0) · Stage by stage (0) · Who is holding it (0) |

### booking-flow

**Booking flow** · pattern · 0 consensus regions · [Index](#index)

> Choosing a time, place or seat from what is available, then reserving it.
>
> **Unit**  One booking flow.

| Key | Dimension | Family | Select | Coded | Allowed values (regions) |
| --- | --- | --- | --- | ---: | --- |
| `order` | Order | flow | one | 0 | Date first (0) · Venue first, then time (0) · Seat map first (0) · Flexible across dates (0) |
| `presentation` | Presentation | content | one | 0 | List of slots (0) · Calendar with availability (0) · Price calendar (0) · Seat map with price tiers (0) |
| `hold` | Hold | lifecycle | one | 0 | No hold (0) · Timed hold with countdown (0) · Waitlist (0) · Request pending approval (0) |
| `signals` | Signals | encoding | many | 0 | Price per option (0) · Few left (0) · Demand level (0) · Price change warning (0) |
| `extras` | Extras | scope | many | 0 | Party size (0) · Add-ons (0) · Several units (0) · Group coordination (0) |
| `confirmation` | Confirmation | feedback | one | 0 | On screen (0) · Email and calendar invite (0) · Wallet pass (0) |

### checkout

**Checkout** · pattern · 3 consensus regions · [Index](#index)

> The flow that turns a cart into a paid order: contact, delivery, payment and review.
>
> **Unit**  One checkout flow.

| Key | Dimension | Family | Select | Coded | Allowed values (regions) |
| --- | --- | --- | --- | ---: | --- |
| `structure` | Structure | flow | one | 2 | Multi-page steps (0) · One page (2) · Express wallet (0) · Guest or account (0) |
| `summary` | Summary | content | one | 2 | Only at review (1) · Collapsible on mobile (0) · Persistent side summary (0) · Editable in place (1) |
| `prefill` | Prefill | initiative | one | 2 | Blank (2) · Saved details (0) · Wallet autofill (0) · Address autocomplete (0) |
| `disclosure` | Disclosure | feedback | one | 1 | Only at the end (0) · Running total with estimates (1) · Everything up front (0) |
| `payment` | Payment | layout | many | 1 | Card form (1) · Wallet buttons (0) · Pay later (0) · Saved methods (0) |
| `abandonment` | Abandonment | lifecycle | one | 0 | Nothing kept (0) · Saved cart (0) · Reminder (0) · Synced across devices (0) |

### plan-picker

**Plan picker** · pattern · 3 consensus regions · [Index](#index)

> Presenting tiers of a product or subscription to choose among.
>
> **Unit**  One pricing surface.

| Key | Dimension | Family | Select | Coded | Allowed values (regions) |
| --- | --- | --- | --- | ---: | --- |
| `presentation` | Presentation | layout | one | 3 | Tier cards side by side (3) · Comparison table (0) · Usage slider (0) · Recommendation quiz (0) · Stacked list (0) |
| `disclosure` | Disclosure | content | one | 3 | Highlights per tier (3) · Full matrix below (0) · Only differences (0) |
| `recommendation` | Recommendation | initiative | one | 3 | None (0) · Most popular highlight (3) · Personalized (0) · Preselected (0) |
| `framing` | Framing | encoding | many | 0 | Monthly or annual toggle (0) · Per seat (0) · Usage estimate (0) · Local currency (0) |
| `commitment` | Commitment | lifecycle | one | 3 | Upgrade now (2) · Free trial (1) · Change any time (0) · Contract (0) |

### confirmation

**Confirmation** · component · 0 consensus regions · [Index](#index)

> A deliberate pause asking a person to confirm a consequential action.
>
> **Unit**  One confirmation.

| Key | Dimension | Family | Select | Coded | Allowed values (regions) |
| --- | --- | --- | --- | ---: | --- |
| `friction` | Friction | feedback | one | 0 | Simple confirm (0) · Consequence in the button (0) · Type to confirm (0) · Hold to confirm (0) · Swipe to confirm (0) · Physical button plus biometric (0) · Biometric confirm (0) · Re-authenticate (0) |
| `explanation` | Explanation | content | many | 0 | What will happen (0) · What cannot be undone (0) · Affected items (0) · An alternative (0) |
| `when` | When | initiative | one | 0 | Always (0) · Only irreversible actions (0) · Above a threshold (0) · Never, rely on undo (0) · On a likely mistake (0) · On a detected condition (0) |
| `form` | Form | layout | one | 0 | Modal (0) · Inline at the control (0) · Popover (0) · Full page (0) |

### undo

**Undo** · component · 4 consensus regions · [Index](#index)

> Reversing recent actions.
>
> **Unit**  One undo system.

| Key | Dimension | Family | Select | Coded | Allowed values (regions) |
| --- | --- | --- | --- | ---: | --- |
| `unit` | Unit | scope | one | 4 | Last action only (0) · Many levels (4) · Per-object history (0) · Jump to a past state (0) |
| `access` | Access | invocation | many | 4 | Keyboard shortcut (1) · Toolbar button (4) · Undo in a toast (0) · Shake (0) · History panel (0) · Multi-finger gesture (0) · Context menu on the item (0) · Touch gesture (0) · Context menu on the object (0) |
| `window` | Window | lifecycle | one | 4 | Session (4) · Seconds (0) · Version history (0) |
| `multiUser` | Multi-user | collaboration | one | 4 | Single-user stack (4) · Only my own changes (0) · Everyone’s (0) |
| `preview` | Preview | feedback | one | 4 | No (4) · Named action (0) · Visual preview (0) |
