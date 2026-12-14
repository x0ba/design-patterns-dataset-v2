# Atlas counterfactuals

## Implementation plan · 14 December 2026

1. Audit eligible consensus by frozen book, entry and dimension. Keep a separate view of current labels for design work. Count values once per instance, including repeated instances on a screen. Separate missing evidence from explicit negatives, source pins from replay tests and visual agreement from ground truth.
2. Reproduce screen 15 at its GitHub commit with the saved webpack setup. Change the React pricing component, then measure tier content, highlight and actual button callbacks. Preserve failed evidence. The example uses an alert, so it cannot establish checkout equivalence.
3. Generalize the offline capture path to apply source edits, collect browser evidence and expose bounded source excerpts. Reuse the Atlas model adapter, job queue, validated codebooks and setup plans. Keep an offline reproducible intervention available during model quota pauses.
4. Extend the dashboard with a region canvas, design controls, example crops, branch history and evidence comparison. Keep executable previews inside the network-disabled runner.
5. Use the same immutable specifications for matrix expansion, export, human ratings and repository-separated benchmark runs. Keep generated artifacts outside screens, ratings and review feedback.

The embedded Atlas entries include design questions, component roles, techniques and examples. Their versioned coding projection has no executable constraint graph. Treat cross-dimension links as suggestions, record exceptions explicitly and let a lock override a suggestion.

## Workspace design

The workspace uses IBM Plex Sans for labels and IBM Plex Mono for identifiers. It shares the Screens palette of ink #202631, muted #596574, blue #2456cf, selection #eaf1ff, paper #ffffff and green #197452.

```
Screen picker       Source / Alternative / Compare
[ selected polygon on a fitted canvas ] [ decisions ]
[ current branch and sibling previews ] [ evidence  ]
```

An early gallery layout hid the selected instance among repeated cards. The canvas takes the main column instead. One outline maps the selected instance to the inspector. A filmstrip keeps the parent visible while the right column switches from editing to evidence. On narrow screens the inspector follows the image.

## Run the workspace

Use Node 24, Docker and the existing Atlas data directory. Rebuild with `npm run runner` before restarting `npm start`. Open [Design](http://127.0.0.1:4317/#design/15/1), or select a region in the screen editor and choose **Design**. For a design-only worker use `CF_ONLY=1 PORT=4320 npm start`. Keep one server responsible for job recovery. The normal server recovers interrupted work on startup. The design-only worker skips global recovery and collection. In both modes, Design jobs continue while the pipeline is paused. Provider limits still apply to AI jobs.

1. Select a highlighted instance on the canvas or use the region menu for overlapping labels. **Review label** opens the existing human revision editor. Save corrections there before generating.
2. Choose one or more values. The inspector counts individual regions in current retained labels, including reviewed or assisted labels. Rater agreement is available on unmodified consensus. The active selection is a draft. A recorded negative such as “None” is a choice. An absent value has no lock.
3. Lock decisions, or explicitly allow suggested dependencies. Other known attributes are soft preferences. Structural interventions permit nested composition changes. Open a reference crop to see its screen or follow the repository label to inspect the annotation. Retrieval excludes the source repository and all repositories represented in holdouts.
4. **Automatic generation** uses an offline recipe when supported and no extra intent is supplied. Other changes use the model selected in the Atlas Lab header. Choose the model explicitly in **Generation method** to use it even when a recipe exists. Choose **Offline recipe only** to prevent model calls. The selected provider receives bounded public source excerpts, DOM, screenshots, design intent and selected examples. Keep sensitive material out of the workspace. A quota pause leaves model jobs queued.
5. Open an alternative to compare screenshots. Use **Fit region** to compare the affected area at the same scale on both sides, or **Fit screen** to see the full layout. **Open preview** launches a fresh isolated Chromium session for either side. Dependency installation can take a minute or longer. Click, scroll or type to request frames. Dialogs are dismissed and reported. Previews expire after two minutes of inactivity. They do not stream ongoing animation. No app scripts run on the dashboard origin.
6. Branch from a located generated instance to change another property. A branch inherits its parent's cumulative source edits and only the attributes actually recoded. Revisit any sibling from Exploration. Matrix mode takes a Cartesian product of selected values, up to 24 cells. An unchanged cell links to the baseline. The UI treats each checked choice as a singleton axis value. Use the CLI for multi-value sets within one cell. Reviewers can append a named judgment, fidelity rating, quality score and rationale without changing the generated annotation.

## Audit and empirical results

```sh
node counterfactual.mjs audit summary
node counterfactual.mjs audit > readiness.json
node counterfactual.mjs collect 10
node counterfactual.mjs replay 9 11 15 26 28 30 34 41 45 46 54 128
```

The audit is consensus-only. It groups by the frozen book, entry ID and key. Each permitted value has coverage, counts of available source pins and successful replays, exact-set vote support, unanimous count, co-occurring decisions and suggested dependencies. Vote support averages the number of matching raters divided by three. Abstentions and regions without a matching rater count against support. Missingness is null for an unobserved entry. The indicator is descriptive agreement among sessions of the same model. It has no human validity guarantee.

The ranked inventory pairs observed source values with all other permitted targets, including zero-example targets. Multi-select value counts overlap. Ranking multiplies nonmissing fraction, agreement, log-scaled source pin and replay counts and log-scaled target repository diversity. Structural and behavioral tasks get difficulty penalties. These hand-set heuristics do not establish independence or feasibility. Review prospective tasks for semantic contradictions before a study. The optional collection plan favors rare values in common entries, rotates across entries and discounts past queries. Add `--queue` to create ordinary discovery jobs. Search terms are hypotheses and may yield no matches. Normal quality and consensus gates still apply.

On 14 December the live audit found 254 captures, 219 eligible screens, 170 completed reports from 83 repositories, 2,695 consensus regions and 1,921 classified regions. The book had 119 entries, 680 dimensions and 3,166 values. Consensus covered 94 entries, 432 dimensions and 855 entry–key–value combinations. The inventory had 3,302 directed pairs. Cards had 224 regions and text fields 219. Of four plan pickers, three had side-by-side cards and one lacked a presentation. The comparison table had zero observed examples.

In a selected replay sample, 12 of 28 baseline JPEGs matched by SHA-256, seven more passed Atlas's 64 × 40 near-duplicate test and nine drifted. Generation stops on drift. The audit retains only the latest replay per screen and pin. The timing, assets, dynamic content and dependencies behind drift are unresolved. A similar thumbnail can miss local differences.

The local pilot produced 17 completed recipe runs across 11 screens in nine repositories, including repeated cells, a retry and a child branch. There were 14 distinct output JPEGs. Screen IDs 9, 11 and 30 exercised card style. Screens 26, 28, 34, 41, 45, 46 and 54 exercised field style. Screen 15 exercised plan presentation and recommendation. A failed selector check on screen 9 was corrected and retried. These are implementation smoke tests on selected examples. They are unsuitable for estimating general success rates.

## CLI and stored records

```sh
node counterfactual.mjs regions 15
node counterfactual.mjs spec '{"screen":15,"index":1,"changes":{"presentation":["Comparison table"]}}'
node counterfactual.mjs examples '{"screen":26,"index":2,"changes":{"style":["Filled"]}}'
node counterfactual.mjs generate '{"screen":15,"index":1,"changes":{"presentation":["Comparison table"]},"locks":["disclosure","recommendation","commitment"],"engine":"recipe"}'
node counterfactual.mjs generate '{"screen":26,"index":2,"axes":{"style":[["Outlined"],["Filled"],["Underline only"]]},"engine":"recipe"}'
node counterfactual.mjs export > counterfactuals.jsonl
node counterfactual.mjs metrics > metrics.jsonl
```

Commands take inline JSON or a file. Add `--queue` to submit without running in the CLI. `run ID...` claims queued jobs, `show ID` reads one record and `rescore ID...` reruns deterministic comparisons while retaining superseded reports. Use an explicit `instance` from `regions` instead of the zero-based convenience `index` to reject stale inputs. Source identities include the screen, annotation origin, revision digest, version and index. A child uses `parent` and `instance: "generated/<parent ID>/<result image hash>"`. Each target is a complete array. `allow`, `locks`, `exclude`, `references`, `intent` and `engine` are optional. Use `"engine":"ai"` to force the project model or `"engine":"recipe"` for offline edits. The legacy `"claude"` engine value maps to `"ai"`. References are instance IDs from the retrieval shortlist.

The server uses the existing jobs and job_failures tables. cf_runs stores immutable specifications and checkpointed progress, attempts, usage, patches, evidence and reports. cf_events stores exploration and review events. cf_replays is separate from observed labels. The export contains counterfactual, deduplicated JPEG and activity records. Resolve before and result image hashes against JPEG records. Join observed examples and books to the regular Atlas export. The original repositories, dependency caches, source archives and screenshots of unrelated observed screens stay local. Review rights and human notes before sharing. Back up SQLite, data/screens, data/preparations and data/counterfactuals together.

Source archives are pinned and cached. The runner locates files by region text and entry tokens in a bounded source inventory. It applies ordered exact substring replacements relative to the saved app root after setup patches. Empty find creates a file. Locked Vite edits precede compilation. New captures pin the setup, prefetched assets and npm tree for baseline, edited renders and preview. For older screens Atlas saves these inputs on the first matching baseline. If a legacy render differs and includes Google Fonts, Atlas tries browser fallback fonts once and accepts that render only if it passes the original visual check. Reproduction still depends on package availability, runtime versions, Python package resolution and dynamic content. The system supports a single target per branch, and keeps generated regions out of the catalog, calibration, exemplar pool and observation counts.

## Verification and evaluation

The pricing recipe changes the existing React component using its tier props, detail children, strike-through states and click handlers. Supported changes are cards ↔ comparison table and Basic highlight ↔ none at the pinned demo commit. Static style recipes require a unique DOM match and a patchable HTML head. They insert scoped rules into the application. Field dimensions are held at captured size and responsive behavior needs review. The selectors can break after source changes. Browser recoding is narrow and checks computed properties or tier structure. The model path uses a separate target-blind visual recoding call with Atlas schema validation. One repair is allowed. A completed render may still have issues.

Pricing content checks compare per-tier features, availability, prices and action labels. Other screens use bounded visible text equality. Locality compares outside text and control signatures while ignoring movement, and can miss styling changes or flag content crossing the viewport. Numeric fidelity and preservation exclude unknowns and expose assessed counts. Inspect coverage alongside these fractions. Click checks cover the demo alerts. Input checks cover typing, type, name and placeholder. Full task completion remains unknown. The human review is identified and unblinded. It does not provide independent ground truth by itself.

```sh
node counterfactual.mjs benchmark counterfactual/pilot.json --dry-run
ATLAS_TEST_COUNTERFACTUAL=data ATLAS_TEST_WEB_RUNNER=1 npm test
```

The pilot file covers ten entry-specific dimensions in three families. Check the dry run against your own revisions before commissioning a study. The dry run validates 13 tasks × four conditions, without scheduling or billing. Keep the project model fixed for the entire benchmark. Removing `--dry-run` uses the selected model with the same effort, source access, baseline image, DOM, patch format and attempt limit in all conditions. A uses a natural-language task with preservation instructions. B adds reference screenshots. C uses structured decisions and constraints. D includes annotated references. All task repositories, configured excludes and Atlas holdout repositories are excluded from retrieval across the batch. A zero-example task provides no visual treatment, so stratify by reference availability. Runs are ordered, with no automatic randomization. Repeats are configurable. Missing cost data stays null.

The live model path was quota-paused during implementation. Scripted responses exercised generation, recoding and repair in tests. Live model quality, full ablations, blinded review, richer interaction traces, cross-branch merges, undoing a decision across intervening changes and a controlled designer study remain open.
