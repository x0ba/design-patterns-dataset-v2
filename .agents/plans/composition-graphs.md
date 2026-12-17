# Composition graphs

Generate inspectable inferred graphs for every stored screen and recurring higher-level structures. Show hierarchy and the seven relationships in the Atlas web dashboard. Validate against the pricing example on screen 15, sparse and dense screens, and a recurring pattern with traceable source examples.

Target origin/main at 2e66f2e. Keep current labels, capture, default export, eligibility rules and unrelated dashboard workflows intact. Treat parent links as inferred. Retain empty screens, distinguish peer links from hierarchy, and use browser ancestry where available. A repeated pattern is a recurring typed substructure with children, including repeated siblings and recurring layouts across exportable screens. Show a real representative graph and source occurrences. No new annotations, training, or recapture.

The PRs share a JSON contract. T1 advertises graphs via the state response. T2 works against a fixture of that contract and only exposes navigation when enabled, so either branch can land independently. Validate combined behavior on a local copy.

## T1 · Infer and serve screen and pattern graphs
- Generate deterministic hierarchy, peer relationships and recurring subgraphs with evidence. Include a batch command and on-demand authenticated JSON endpoints, docs and automated tests. Own server, graph modules, package scripts and backend tests. No UI edits.
- Depends on: none
- Run npm test, exercise the API on fixtures, generate on an isolated database copy and check all screen IDs, references, coverage and the screen 15 structure.
- Review path: start with graph tests and parent selection. Look for cycles, duplicate containment, misleading repeats and leakage from ineligible screens into pattern summaries.

## T2 · Explore compositions in the dashboard
- Add a discoverable, capability-gated viewer with navigation for screens and repeated patterns, labeled links, inspection of evidence, and links to the source. Own ui/ and browser tests. No server or package edits.
- Depends on: none. Use mocked JSON in browser tests, no module imports from T1.
- Run npm run test:ui with fixtures, check navigation, empty state, repeat links, responsiveness and dense graphs.
- Review path: start at Graphs navigation and graph layout. Check hierarchy versus peer links, legibility and source inspection.

Both start now. Prefer T1 then T2 for rollout. Review local diffs separately in Hunk before publication.

## Viewer revision
Daniel requested canvas panning and visual browsing after round 1. T2 replaces the main screen and pattern dropdowns with searchable galleries, using screenshot and graph previews. Preserve keyboard, wheel, touch and direct navigation. Check updates after background labeling and ensure gallery browsing does not download all source images. Review the new viewer separately in Hunk.
