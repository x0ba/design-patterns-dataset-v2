# Atlas Lab dataset brief

Atlas Lab pairs **desktop web screenshots with annotations of what people can do on the screen, how the interface organizes that task, and which controls it uses**. Each annotation locates a region in the image and describes its design choices. The dataset keeps the original model judgments, including misses and proposed additions to the vocabulary. This makes it possible to study both interface design and how reliably a model recognizes it.

**Best starting point.** The 135 fully rated screens from 65 repositories contain 1,747 consensus regions. Of these, 1,189 match a catalog entry and 558 remain unclassified. Use the known regions for visual search or design analysis and the unknowns to find gaps in the vocabulary. All active labels in this snapshot come from three sessions of the same model. No screen has a human review yet.

The [catalog and coverage index](./DATASET-CATALOG.md) lists every entry, definition, unit, dimension, permitted value and observed count. The first three sections below give an overview. The remaining sections describe the collection process and how to work with the data.

[Example](#one-screen-read-three-ways) · [Inventory](#what-is-in-this-snapshot) · [Applications](#what-you-can-build-or-investigate) · [Collection](#how-a-screen-gets-in) · [Labels](#how-to-read-the-annotations) · [Data dictionary](#data-dictionary) · [Using an export](#using-an-export)

## One screen read three ways

Screen `15` is a pricing demo from `gergely-nagy/react-pricing-table`, route `/`, commit `107076841d6b2652b672f2b1dbfe18338601d4f1`. The page shows four subscription tiers. Its ten consensus regions illustrate why a single class per screenshot would lose information.

| Question | Level | What the raters found |
| --- | --- | --- |
| What is the user trying to do? | Archetype, the broad activity | One `transact` region covering the subscription offer |
| How does the page support that activity? | Pattern, a reusable arrangement | One [`plan-picker`](./DATASET-CATALOG.md#plan-picker) covering the same area |
| Which pieces make it work? | Component, an individual widget or group | Four `card` regions, one per tier |
| What does the vocabulary miss? | Unclassified region, `?` | Four buttons inside the cards. A rater proposed “Call-to-action button” |

Here is the actual consensus label for the plan picker.

```json
{
  "id": "plan-picker",
  "p": [[28, 28], [1252, 28], [1252, 310], [28, 310]],
  "attrs": {
    "presentation": ["Tier cards side by side"],
    "disclosure": ["Highlights per tier"],
    "recommendation": ["Most popular highlight"],
    "commitment": ["Upgrade now"]
  }
}
```

All three raters agreed on the region and entry. Two chose “Upgrade now” and one chose “Free trial”. The majority appears in `attrs`. The disagreement survives in the ratings. The first button also appears in the browser’s element hints as `["button","TRY IT FREE",127,259,205,294]`. A browser tag can be clear even when the design vocabulary lacks a matching entry. The screenshot cannot establish what happens after a click.

## What is in this snapshot

Read-only snapshot of the primary `data/atlas.sqlite` on **13 December 2026 at 20:58 UTC**, with project code at `2ed0bc0`. Collection was unfinished. Counts describe this database at that time. A fresh export can differ.

| Stage | Count | What it includes |
| --- | ---: | --- |
| Discovery | 200 requests → 200 selected repositories | One batch, 112 search terms, up to five screens per repository. 125 repositories still queued for setup |
| Captured | 161 screens from 75 repositories | 161 JPEGs with matching hashes and dimensions, each with a detailed browser snapshot |
| Quality | 138 passed, 22 held, 1 pending | No manual overrides or excluded repositories. Passed scores were 4/6 on 24 screens, 5/6 on 44 and 6/6 on 70 |
| Exportable | 138 screens from 67 repositories | 61 search terms. 29 screens flagged for synthetic data, 79 with an unflagged setup plan, 30 without a plan |
| Ratings saved | 409 complete sets and 1 detection-only set | 5,630 regions in completed sets. Three exportable screens still lacked a report |
| Fully rated | **135 screens from 65 repositories** | 405 completed sets, 5,582 individual regions and 2,347 spatial units. 28 of the 135 screens flagged for synthetic data |
| Consensus | **1,747 regions** | 1,189 catalog matches and 558 unknowns. Median 12 regions per screen, range 1–31. Another 600 units had no winning label |
| Proposals | 1,419 open reports | 1,402 from completed screens across 778 spatial units, plus 17 from unfinished screens. Several reports can describe one idea |
| Human and assisted work | 0 | No review revisions, imports, corrections, assisted reviews, evaluation holdouts or saved guidance rules |

The 135 reports were recomputed from the stored votes and matched exactly. This verifies the aggregation. It does not establish that the labels are correct. The [README’s initial validation](./README.md#initial-validation) describes an earlier 25-screen export. Backups, replays, legacy imports and dashboard fixtures are outside these totals.

### Coverage of the design vocabulary

| Level | Entries defined | Entries in consensus | Consensus regions | Screens with this level |
| --- | ---: | ---: | ---: | ---: |
| Archetype | 16 | 15 | 147 | 110 |
| Pattern | 60 | 33 | 258 | 122 |
| Component | 43 | 34 | 784 | 122 |
| Unknown | — | — | 558 | 131 |

**82 of 119 entries** appear in consensus. Ten more occur only in individual ratings on completed screens. Of the 82, 18 appear on just one screen. Three screens have only unknown labels. For perspective, `card` has 156 regions on 45 screens from 24 repositories, while `text-field` has 155 on 62 screens from 37 repositories. Count regions for instances, screens for layouts and repositories for breadth.

The original [Pattern Atlas](./Pattern%20Atlas.html) organizes 609 dimensions into 12 families covering content, composition, layout, invocation, flow, lifecycle, initiative, feedback, scope, encoding, collaboration and adaptation. Atlas Lab flattens these into **680 entry-specific keys** with 3,166 allowed value choices. Of the keys, 447 allow one choice and 233 allow several. Consensus uses 376 keys and 678 distinct entry–key–value combinations. It supplies 4,473 attribute sets on 1,181 regions. A long list of permitted options can have little observational support.

For example, of 155 [text fields](./DATASET-CATALOG.md#text-field), 132 have a consensus style and 117 of those are outlined. Only 40 have a consensus value for validation. Of these, 39 explicitly say “None”. The other 115 fields with no validation key must be treated as missing evidence.

## What you can build or investigate

| Application | How to use the data | What to check |
| --- | --- | --- |
| Searchable design reference | Filter by entry and attributes, crop the polygon, then show the full screen and source beside the crop. For example, retrieve pricing cards with a highlighted tier | All three plan pickers use side-by-side cards. Other layouts are defined but have no consensus examples |
| Interface composition study | Join labels by screen, then measure overlap or containment. For example, 37 of 38 screens labeled `form` also have a `text-field` | Co-occurrence alone cannot tell you whether the field belongs to the form. Inspect the geometry and group by repository |
| UI recognition and grounding | Predict types, boundaries and attributes from pixels. Compare against a version that also sees browser hints | Use repository-level splits, inspect near duplicates and independently review a test sample. The original raters saw browser hints |
| Catalog expansion | Group proposed names and reasons by spatial unit, inspect crops, then count distinct repositories per concept | “Button”, “Action button” and “Primary action button” may overlap. A vote for `?` endorses no specific name |
| Annotation research | Compare individual judgments with consensus, prioritize disputes for review and measure later corrections | Human and assisted comparisons require new reviews. The current snapshot supports agreement analysis |
| Design generation or customization | Use allowed values as structured choices and retrieve examples of observed combinations to guide a prototype | Unseen combinations may be plausible. Validate behavior, usability and accessibility separately |
| Collection and rendering research | Join local jobs, attempts, setup plans and quality decisions to study failures and synthetic content | Include failed, queued and held cases in the appropriate denominators. An export alone omits them |

## How a screen gets in

1. **Choose a search term.** A batch requests 1–2,000 repositories and 1–5 screens each. The planner samples from [144 default terms](./github-topics.txt) or a custom list. It favors terms associated with underrepresented entries and discounts frequently attempted terms. It counts an entry once per labeled screen and recomputes weights at batch creation. Selection is adaptive.
2. **Select a GitHub repository.** Search alternates which mode goes first, exact topic or phrase in name/description. It shuffles HTML, JavaScript, TypeScript, Vue, Svelte and unrestricted searches, checking up to three pages of 50 results per mode and language. The first eligible new repository wins. Filters require public, unarchived projects with at least two stars, size 8–25,000 KB, an allowed license identifier and plausible web entry files. The collector pins the HEAD commit and limits archive downloads to 40 MB. Rejected search hits are outside the selected count.
3. **Render locally.** Simple sites start at `/`. More complex projects use a model-generated setup plan for static files, Vite, Node, Python or PHP. The runner can install dependencies, apply patches, supply local services or a database, seed content and mock requests. It runs offline in Docker with selected assets prefetched. It tries up to six routes from the plan and visible same-origin links. The recorded route is the requested local path, which can include a fragment.
4. **Capture one viewport per accepted state.** Chromium uses 1280 × 800 pixels, en-US, UTC, light color preference and reduced motion with a fallback for invisible pages. Static pages wait about 1.6 seconds. Setup pages get readiness checks. The runner skips unusable pages, samples visible elements and captures a JPEG at quality 91 with animations disabled. It does not systematically click controls, scroll through pages or record sessions.
5. **Remove duplicates.** Within a run, identical sampled text and node lists can suppress a page. Before storage the collector checks the JPEG hash, then compares 64 × 40 RGB thumbnails when the ordered node roles match. A near duplicate has mean absolute channel difference at most 1.5 and at most 0.5% of channel values differing by more than 20. Comparisons include earlier captures and non-excluded stored screens. Similar templates can survive.
6. **Check quality.** A screenshot-only model call scores polish, completeness and meaningful content from 0 to 2 each and records a reason. A total of at least 4 with no zero passes. Held screens can be manually approved while retaining their original score. Pending and held screens stay out of the export. Legacy screens can lack a quality row. A reversible repository exclusion removes every screen from export, coverage and future example selection.

**Sampling limits.** The corpus favors discoverable, licensed, runnable projects and interfaces visible without a live backend. Documentation, demos, templates and partially rendered sites can qualify. For example, the `realtime-chat` search found Java API documentation. Treat `topic` as discovery provenance. Neither frequencies nor quality scores estimate popularity, user success, conversion, accessibility or design effectiveness. There are no mobile comparisons, interaction traces, user outcomes, full source archives or verified mappings from regions to source code in the export.

**Source mix.** The [collector](./collect.mjs) accepts MIT, Apache-2.0, BSD 2- and 3-Clause, GPL/LGPL/AGPL variants, ISC, MPL-2.0, Unlicense and CC0-1.0 identifiers. Among the 138 exportable screens, the recorded identifiers were MIT (103), AGPL-3.0 (10), Apache-2.0 (9), GPL-3.0 (8), CC0-1.0 (5), BSD-3-Clause (2) and LGPL-3.0 (1).

## How to read the annotations

### From pixels to votes

The project calls `claude-opus-5-5` at medium effort through Claude Code. Three separate sessions see the same image, frozen catalog and browser evidence. Current independent ratings receive no correction examples. The sessions can share systematic errors. Setup planning, quality assessment and optional assistance also use this model.

- **Detection.** Each rater locates 1–500 visible functional regions across all applicable levels. Repeated contiguous controls may be grouped. The model can provide a box, polygon or matching DOM node ID. The collector converts these to polygons before saving `raw`. For an unknown role it requests a proposed reusable solution or an `uncertain` note describing missing evidence.
- **Attribute coding.** When detected entries have dimensions, a second pass selects observable values from their dictionaries. The collector validates and stores value names. A missing key can mean inapplicability, insufficient evidence, omission or disagreement. Even a present value can be a mistaken inference.
- **Spatial matching.** The collector computes intersection over union (IoU) of polygons by horizontal scanlines. It greedily joins the strongest overlaps first, ignoring class. Each pair in a group needs IoU ≥ 0.50 and each rater contributes at most once. A group, called a *unit*, can be a singleton. Coincident regions at different levels can be paired incorrectly.
- **Consensus.** Two or three matching IDs win, including `?`. A missing detection votes `∅` and cannot win. The winning polygon comes from the agreeing member with the highest summed overlap with the other winners, first on ties. Each attribute requires two identical nonempty sets. A copied `gap` comes from the chosen region. Proposal wording receives no majority vote.

**Agreement in this snapshot.** Of 2,347 units, 1,400 had three detections, 435 had two and 512 had one. The 512 singletons and 88 units with three distinct votes produced no consensus label. Pooling the original vote rows gives **63.5% observed pairwise agreement and Krippendorff’s α of 0.582**. Misses count in agreement, including pairs of misses. All unknowns share one category. This statistic measures consistency on the union of detections. It cannot measure what all three missed or serve as accuracy against people.

Dimension agreement uses MASI set distance, which gives partial credit for overlapping selections and reduces to nominal disagreement for single choices. It includes only raters agreeing on the winning entry, only when at least one supplied that key. An uncoded set is empty here. Alpha can be null when chance disagreement is zero or evidence is insufficient. Pool rows to recompute overall agreement instead of averaging screen scores.

### Which label set to use

| Intended use | Source | Interpretation |
| --- | --- | --- |
| Browse the latest annotation | `labels` | Newest human revision → newest assisted review → original consensus → empty array. A saved empty set wins over older labels |
| Compare machine predictions consistently | `report.consensus` | Frozen three-rater result. Require a non-null report |
| Analyze uncertainty or recall disagreements | `ratings[].raw`, `ratings[].labels`, `report.units` | Detection, completed annotation and matching evidence. Retain singleton regions |
| Study corrections or evaluate assistance | `history`, `changes`, `assisted`, `holdout` | Optional. A human may have seen model predictions. Imported annotations stay separate |

A review saves a complete replacement set. Explicit saves can also create before/after corrections. Alternate starting sets use greedy one-to-one IoU matching at 0.50, so large moves may look like deletion plus addition. Similar corrections across three distinct screens can suggest a rule for approval. Assisted reviews revisit consensus with applicable rules and up to four other screens selected by pattern, size, visual similarity, DOM roles and topic. Assistance uses examples at inference time. The project does no model training.

A reviewer can permanently reserve an independently rated screen on its first human save. Reserved screens cannot supply examples. The evaluation compares consensus and assistance against the latest human revision using matched class agreement, mean IoU, precision, recall, attribute agreement and the fraction needing changes. A holdout is per screen. Other routes from its repository may still supply examples.

## Data dictionary

The dashboard’s **Export** action or `GET /export` on the local service streams UTF-8 JSON Lines as `atlas.jsonl`. It ignores gallery filters. Each line is one object. Codebooks come first, followed by eligible screens from non-excluded repositories, including work in progress. There is no record-type field. Detect a book by `entries` and a screen by `jpeg`. This snapshot produces 139 lines, one book and 138 screens.

For a flat analysis table, keep one row per region with the screen ID, label source, revision or rater if applicable, and zero-based position within that set. Join the screen to its repository by `repo` and resolve the entry against the source’s book version. Keep multi-value attributes in a separate table to avoid multiplying region counts.

### Codebooks and regions

- **Book** — `version` is the SHA-256 of the compact serialized entries array. `entries[]` contains `id`, `name`, `level`, `def`, optional counting `unit` and `dims[]`. Each dimension has `key`, `name`, `sel` (`one` or `many`) and allowed string `values`. Resolve attributes by **(version, entry ID, key)**. Keys repeat across entries. Reference artwork, research notes, aliases, scores and design relationships in the original HTML are separate from observed screen data.
- **Versioning** — the first rater freezes the screen’s book. Human and assisted records carry their own versions. Accepting a proposal creates `addition-<proposal ID>` with a name, definition, level and empty dimensions. It creates a new book and leaves previous labels intact.
- **Region** — `id` is an entry ID or `?`, shared by all instances of that class. `p` holds 3–2,500 ordered `[x,y]` vertices, implicitly closed with positive area. The top-left is (0,0), x increases rightward to 1280 and y downward to 800. Rectangles use four corners. All 1,747 consensus regions here are rectangles. The format also supports irregular polygons. Regions can nest, overlap or coincide. There are no explicit parent links between annotations.
- **Region attributes** — `attrs` maps dimension keys to arrays of allowed strings, including for single choices. `{}` is valid. Optional `gap` is `[proposed name, reason]`. It may also accompany a known ID when coverage is partial. Do not equate unknown counts with proposal counts.

### Screen fields

| Field | Type and meaning |
| --- | --- |
| `id`, `repo`, `sha`, `license`, `topic` | Local integer screen ID, GitHub owner/name, source commit, repository license identifier and search term. IDs are local to a database |
| `route`, `title`, `excluded` | Local route, document title up to 120 characters and exclusion reason. Exported screens normally have `excluded: null` |
| `width`, `height`, `image`, `jpeg` | Pixel dimensions, SHA-256 hex digest of JPEG bytes and base64 JPEG without a data URL prefix. The digest identifies content, not the source commit |
| `nodes` | Up to 100 visible element hints as `[roleOrTag,text,left,top,right,bottom]`, with text up to 35 characters. Bounds are rounded and clipped to the viewport. These are a partial sample |
| `setup` | Latest stored repository plan or null. Can include root, routes, dependencies, commands, services, environment, patches, database, browser and server mocks, local storage, editor text, reason and `mocked`. A false or absent flag cannot prove a faithful live render |
| `quality` | Null or `{state, score, details, stage}`. Details contain `polish`, `completeness`, `content` and `reason`. `stage` is the job state. `passed` means automatic pass and `approved` means manual override |
| `version`, `examples` | Rating book hash and historical calibration context. Can be null before rating. All 138 eligible screens here have an empty examples array |
| `labelModels[]`, `labelSource` | Current exports list the distinct provider, model ID and effort recorded for each screen, with separate lists for each rating, assisted review and coded proposal. The base label source is `human`, `assisted`, `consensus` or null. Historical exports may only contain usage logs |
| `ratings[]` | Each has `screen`, `rater` (1–3), normalized first-pass `raw`, final `labels` or null and `usage` per saved call. Only `raw` preserves `uncertain`. Usage can include model, effort, tokens, cache and cost metadata. Failed calls can be absent |
| `report` | Null until all three finish. Contains `units`, `consensus`, `n` (unit count), `observed`, `alpha` and `dimensions` |
| `report.units[]` | `votes` and `indices` are parallel arrays in rater order 1, 2, 3. Each index is zero-based into that rater’s final labels, or null for `∅`. Units without winners make consensus indices differ from unit indices |
| `report.dimensions` | Keyed by `entryID/dimensionKey`. Values contain `n`, `observed`, `alpha` and `rows`. Each row contains JSON **strings** representing sorted value arrays for agreeing members. Parse each string again |
| `proposals[]` | `id`, `screen`, `rater` (0 for human), polygon `region`, `name`, `reason`, `state` and `entry`. States are open, accepted, dismissed or merged. Entry holds the addition, a `mergedInto` reference or null. The dashboard groups open rater reports by unit |
| `history[]`, `imports[]` | Full revisions with `id`, `screen`, `labels`, `note`, `created` (Unix milliseconds) and `version`, newest first. Imports additionally carry `source` and never become active through import alone |
| `changes[]` | Each `edit` links to a revision. Its `changes[]` stores before/after indices `i`, `j`, full `before` and `after` labels and `types` such as add, remove, move, resize, reshape, relabel, attributes or proposal. Missing sides are null |
| `assisted[]`, `holdout`, `labels` | Newest-first assisted records with ID, screen, labels, version, creation time, usage and `context` containing example corrections and guidance. Boolean evaluation reservation and active region array |

### Additional local data

The default store is `data/atlas.sqlite` plus `data/screens/<image>.jpg`. The data directories are Git-ignored. A clone alone provides the code and seed reference. The [database schema](./db.mjs) defines these joins and additional records.

| SQLite source | Information beyond the portable screen record |
| --- | --- |
| `screen_dom.screen = screens.id` | Richer DOM (Document Object Model) snapshot used by both rating passes when present. Up to 400 elements and 32,000 serialized characters, each `[nodeID,nearestIncludedParentOrNull,tag,[left,top,right,bottom],directText,attributes]`. Text and selected attribute strings are capped at 80 characters. Includes roles, input types, ARIA states, labels, placeholder, alt, title, checked and disabled. Visibility checks cannot resolve all occlusion. Node IDs are local and do not survive polygon conversion |
| `repos.name = screens.repo`, `excluded`, `quality` | Batch, requested limit, repository status, exclusions and timestamps, held/pending screens, quality job IDs and usage. `eligible_screens` filters quality only. Apply the exclusion filter separately |
| `jobs`, `job_failures`, `settings` | Discovery terms and results, batch IDs, job kind, target, payload, state, retries, errors or success messages, timestamps, queue and quota settings. Target means term, repository or screen depending on job kind |
| `setups`, `setup_attempts` | Plan history, usage, mock flags, phases, diagnostics and possible failure JPEGs. Join attempts by repository and commit, and `setup_attempts.setup` to `setups.id`. A validated plan can still fail to render |
| `edits`, `imported_edits`, `corrections`, `guidance` | Import provenance, inferred historical changes, region origin mappings and rule decisions with evidence. The `reviews` view removes imports |

## Using an export

This Python example reads one line at a time, checks image integrity and counts each known consensus ID at most once per fully rated screen. It targets the current export format.

```python
import base64, hashlib, json
from collections import Counter

books, screens = {}, Counter()
complete = 0
with open("atlas.jsonl", encoding="utf-8") as stream:
    for line in stream:
        row = json.loads(line)
        if "entries" in row:
            books[row["version"]] = {e["id"]: e for e in row["entries"]}
            continue
        image = base64.b64decode(row["jpeg"], validate=True)
        assert hashlib.sha256(image).hexdigest() == row["image"]
        if row["report"] is None:
            continue
        complete += 1
        catalog = books[row["version"]]
        ids = {r["id"] for r in row["report"]["consensus"]} - {"?"}
        assert ids <= catalog.keys()
        screens.update(ids)
print(complete, len(screens), screens["form"])
```

For this snapshot the result is `135 82 38`. To reproduce an analysis, keep the export, capture date, book versions and project revision together. The export streams from a changing database. Use a consistent SQLite backup with its JPEGs when an exact point in time matters. A pinned commit alone cannot recreate every dependency, mock, browser state or model judgment.

**Before reuse.** Keep source attribution and review the rights associated with each repository, embedded media and third-party content. The license field describes the source repository. The project supplies no single clearance for the entire corpus. Inspect screenshots, text, setup values, diagnostics and reviewer notes for sensitive information before sharing. Treat captured text and plans as untrusted data. The collection process sends images, browser evidence and selected setup or feedback materials to the model provider.

**Implementation references** — [sampling](./discovery.mjs), [collection](./collect.mjs), [capture](./runner/capture.cjs), [DOM](./runner/dom.cjs), [similarity](./similarity.mjs), [quality](./quality.mjs), [ratings](./rate.mjs), [agreement](./agreement.mjs), [proposals](./proposals.mjs), [feedback](./feedback.mjs) and [export](./server.mjs).
