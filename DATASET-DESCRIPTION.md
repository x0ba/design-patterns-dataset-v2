# Atlas Lab dataset

**17 December 2026** · Primary database snapshot · [Complete design vocabulary and counts](./DATASET-CODEBOOK.md)

Atlas Lab is a collection of desktop web interface screenshots with spatial annotations. Each screen record pairs an image with its source, information about visible browser elements and a history of judgments about regions of the image. A region can describe a broad activity such as searching, an arrangement such as a list of search results, or an individual control such as a text field. Attributes describe how each instance appears or how the annotators interpreted its behavior.

The collection includes generated websites, locally rendered software projects and public web applications. It spans pages such as maps, music catalogs, code editors, analytical dashboards, shopping pages, calendars, forms, documentation and small interactive demos. Different records can show different parts of one page, different routes or states of the same product, or identical pixels from separate captures.

## Size and composition

The primary database contains **1,576 screen records** from 16 collection batches, backed by **1,522 distinct JPEG files**. All files are 1,280 × 800 pixels and match their recorded SHA-256 hashes. The standard export includes **1,536 records** representing **1,482 distinct JPEGs**. The annotation counts below refer to this exportable set. They count each record separately even when two records share an image.

| Origin | Stored screens | Exportable screens | With a three-rater report | With at least one consensus region | Consensus regions |
| --- | ---: | ---: | ---: | ---: | ---: |
| Generated sites imported from version 1 | 333 | 333 | 333 | 252 | 2,048 |
| Repository projects imported from version 1 | 861 | 861 | 780 | 513 | 2,939 |
| Later local captures of GitHub projects | 299 | 261 | 256 | 256 | 3,339 |
| Public web applications | 83 | 81 | 81 | 81 | 2,265 |
| **Total** | **1,576** | **1,536** | **1,450** | **1,102** | **10,591** |

**Version 1 imports.** The 1,194 imported records come from 367 named site or page captures. These include 104 generated sites, such as a community fridge restocking dashboard and a typeface review interface, and 263 captures grouped under 95 repository identifiers. One project can have several named pages. The original archive includes full-page screenshots. A page can span several numbered images in the database, with the batch, page identifier and position in the sequence appended to the route. Some sequences contain as many as 18 images. The stored image dimensions therefore do not always describe the original browser viewport.

**Later GitHub captures.** The collector located public repositories through topic and text searches, downloaded particular commits and rendered pages locally in Chromium. The 299 records have 178 repository identifiers, including a pair that differs only in capitalization. The search term describes discovery and can differ from the visible subject of a page. Some renders involved dependency installation, patches, sample content, local services or simulated responses. Among exportable records, 143 have a linked setup plan and 45 of those plans flag simulated content or behavior. A missing plan leaves the setup unspecified.

**Public web applications.** These captures cover 50 registered sources from 40 organizations, including Apple Music, Desmos, GitHub, Google Flights, Linear, OpenStreetMap and VS Code for the Web. The browser opened public pages in a fresh context. Of the 81 exportable records, 27 include a recorded interaction such as opening a control. Each image represents one resulting state. The primary database contains no images collected through the separate official-documentation image collector.

### Selection and quality records

Source selection varies by batch. It includes deliberately generated sites, selected project pages, searches influenced by existing catalog coverage and a fixed list of public products. The number of screens per source varies. The composition reflects these choices, renderability and filtering.

A model assessed 257 stored screens for visual polish, completeness and meaningful content. Each criterion has a score from 0 to 2 and the record includes a short explanation when assessed. The local project threshold is at least 4 of 6 with no zero. Public application captures require a recognizable product interface, full marks for polish and a total of at least 5.

Of the 257 assessed screens, 229 passed and 28 were held. Another 11 were pending. The other 1,308 screens have no quality row. The export omits held and pending screens and one additional screen from an excluded repository. It includes older records without quality scores and records with unfinished ratings.

## What a region describes

The **codebook** is the versioned catalog of categories and allowed attributes. It began with 119 entries from Pattern Atlas. Accepted proposals added 27 entries. The current 146 entries fall into three levels.

| Level | Meaning | Examples | Defined entries | Entries in current labels |
| --- | --- | --- | ---: | ---: |
| Archetype | An activity represented by an area of the interface | Browse collections, analyze data, navigate, schedule, transact | 16 | 15 |
| Pattern | An arrangement of interface elements for a recurring task | App shell, calendar, comparison table, plan picker, chart, checkout | 62 | 60 |
| Component | A widget, control, display element or defined group of elements | Card, badge, text field, menu, slider, set of tabs | 68 | 67 |

A screen can have several regions at any level. Regions can lie inside one another, overlap, or cover exactly the same pixels. There are no explicit parent links between annotations. The definition and counting unit of each entry determine whether a repeated group is one region or several. The labels describe selected functional areas and can leave parts of the image unmarked.

Each region contains the following information.

- **Category** (`id`). A catalog identifier shared by instances of the same class. The special value `?` means the annotators identified a region without assigning a catalog class.
- **Boundary** (`p`). An ordered list of pixel coordinates forming a closed polygon. The origin is the upper-left corner. The horizontal coordinate increases to the right and the vertical coordinate increases downward. Of 10,591 consensus regions, 10,588 have four vertices. The other three have five, seven and ten vertices.
- **Attributes** (`attrs`). Each key names a dimension specific to the entry. Its value is an array of permitted choices, even for a single selection. An absent dimension can reflect missing evidence, inapplicability, omission or disagreement. An explicit choice such as “None” is a recorded judgment.
- **Optional proposal** (`gap`). A suggested name and reason for a concept missing from the vocabulary. A proposal can accompany a known class if the rater judged the match incomplete.

The current codebook defines **909 entry-specific dimensions** with **3,829 allowed choices** across them. Of the dimensions, 644 allow one choice and 265 allow multiple choices. For example, a text field has dimensions for supporting content, validation, style, assistance and input type. It can have both a label and a placeholder, while its style takes a single value such as “Outlined”.

The current labels contain 41,993 populated attribute fields across 9,491 regions. They cover 852 dimensions and 2,427 distinct combinations of entry, dimension and value. The [companion catalog](./DATASET-CODEBOOK.md) lists every entry, definition, supplied counting unit, dimension and allowed choice, including those with zero observations.

## One screen in detail

Screen 15 shows four subscription tiers from `gergely-nagy/react-pricing-table`. Each tier has a name, monthly price, feature list and button. The Basic tier has a blue header. The image has ten consensus regions.

| Area | Label | Count |
| --- | --- | ---: |
| Entire offer | `transact` archetype | 1 |
| Same four tiers considered together | `plan-picker` pattern | 1 |
| Individual tier panels | `card` component | 4 |
| Buttons inside the panels | `?` | 4 |

The stored plan-picker annotation is reproduced below.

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

The browser identifies the first button as “TRY IT FREE”. Its role is present in the browser evidence even though the matching design region has the label `?`. Two raters chose “Upgrade now” for the overall offer and one chose “Free trial”. The stored majority choice is an interpretation of the visible page. The image establishes neither the outcome of pressing the button nor the intent of a particular visitor.

## How annotations are recorded

The database retains individual ratings, their spatial matches, the original consensus and later revisions. **Consensus and current labels are overlapping versions of the same annotations.** Their counts are separate.

| Region type | Original consensus | Current labels |
| --- | ---: | ---: |
| Archetype | 413 | 415 |
| Pattern | 2,723 | 2,737 |
| Component | 5,903 | 6,414 |
| Unclassified (`?`) | 1,552 | 1,192 |
| **Total regions** | **10,591** | **10,758** |
| **Screens with at least one region** | **1,102** | **1,105** |

The most frequent named current labels are card (1,019 regions), badge (841), app shell (711), choice control (633) and text field (603). The entries for collaboration at the archetype level, stories, inline suggestions and bottom sheets have no current regions.

### Individual ratings and consensus

All recorded first-round raters are separate runs of the same model, `claude-opus-5-5`, with high or medium effort depending on the batch. Some imported ratings cover multiple images from one original page. The newer procedure supplies the image, a fixed version of the codebook and available browser evidence. It records initial detections and a second pass assigning permitted attribute values. The individual records retain normalized regions, suggested additions and available model and usage metadata.

The 1,450 exportable screens with reports have 4,350 completed rating sets containing 34,088 individual region annotations. The aggregation groups regions by spatial overlap before comparing their categories. Each group contains at most one detection per rater. Every pair in a group must have an intersection area of at least half its union area. The strongest overlaps are matched first.

The resulting 14,792 groups include 8,273 with three detections, 2,750 with two and 3,769 with one. A missing detection is recorded as `∅`. Two matching category votes establish consensus, including two votes for `?`. Missing detections cannot win. The boundary comes from the agreeing region with the greatest total overlap with the other winners. An attribute is retained when at least two agreeing raters selected the same nonempty set of values. Proposal wording is copied from the selected region.

A total of 4,201 groups have no winning category. The reports retain these groups, vote positions, individual annotation indices and agreement statistics. Across all groups, observed pairwise category agreement is 64.0% and Krippendorff’s alpha is 0.607. This calculation counts pairs of missing detections as agreements and treats every `?` as one category. It measures consistency between model runs. Regions missed by all three are absent from the calculation.

There are three distinct reasons a screen can lack an original consensus label.

- **86 screens** have no completed report. Of these, 26 have some saved rating data.
- **260 screens** have a completed report with no recorded detections.
- **88 screens** have detections but no winning category in any group.

All 348 completed reports with empty consensus come from the version 1 imports.

### Revisions and vocabulary changes

The current label set starts with the most recent human review when present, followed in priority by the latest model-assisted review, then the original consensus, then an empty set. The exportable records have one active human review, 46 assisted reviews, 1,403 records based directly on consensus and 86 without a base report. Four imported edits remain separate historical records. The database has no reserved evaluation screens or saved guidance rules.

The exportable screens include 5,418 individual vocabulary proposals. Of these, 4,395 remain open, 27 were accepted and 996 were merged into accepted concepts. Several proposals can refer to the same visual instance or the same concept. Accepted additions include a theme toggle, a copy-to-clipboard control and a legal footer.

The system applies 1,023 coded proposal reports across 216 screens to the current labels. The recorded models for this step are `claude-opus-5-5` and `gpt-6.2-sol`. Reports for the same accepted concept and overlapping instance are combined. They can replace an unclassified region or add an instance that lacked a majority. Three screens without a completed report have current labels through this process. Original ratings and consensus remain unchanged.

## Screen records and accompanying files

The local collection consists of `data/atlas.sqlite` and JPEG files under `data/screens/`. The standard `atlas.jsonl` export contains one JSON object per line. In this snapshot it would contain 73 codebook versions followed by 1,536 screen objects. Fifteen versions occur on screens with completed reports. Each version is identified by the SHA-256 hash of its serialized entries.

| Part of a screen record | Contents |
| --- | --- |
| Identity and source | Local screen ID, collection batch, source identifier, topic or domain, route and page title. Repository records can include the source commit and license identifier. Generated sites also occupy the repository field. |
| Public application metadata | Source ID, organization, product, URL, capture time, recorded interaction, availability of browser evidence and a reuse status of `unreviewed`. Repository commit and license fields are null for these sources. |
| Image | Width, height, image hash and base64-encoded JPEG bytes. |
| Browser elements | The `nodes` array holds a tag or role, text and left, top, right and bottom pixel coordinates. The exportable screens contain 58,959 such element records. Eight screens have empty arrays. |
| Capture and quality | Optional setup plan, targeted category and interaction, visual quality scores, explanation and review state. |
| Annotation evidence | Codebook version, example context, model provenance, rater detections, individual labels, usage information, spatial groups, votes, consensus and agreement by category and dimension. |
| Revisions | Vocabulary proposals and their links, accepted classifications, imported edits, review history, before-and-after changes, assisted reviews, base label source and current labels. |

The local database also holds **268 detailed browser snapshots**, of which 229 correspond to exportable screens. These contain sampled document elements with local IDs, parent references, tags, bounds, direct text and selected attributes such as roles, accessible labels, input types and control states. The detailed snapshots are separate from the shorter element lists in the standard export. Additional local tables record discovery, setup attempts, job failures, quality decisions and exclusions.

A separate set of records documents **30 attempts to reproduce source screens** and **25 runs involving modified interfaces**. Of the latter, 23 completed across 13 source screens, one failed and one was cancelled. The records include specifications, source changes, rendered results and verification evidence where available. These variants, the original version 1 archive, pilot databases, backups and earlier exports are outside the primary screen counts.

## Scope of the observations

The images depict desktop interface states. Some have a recorded action immediately before capture. The standard records contain no continuous interaction histories, mobile viewport series, participant demographics, measured task outcomes or verified mapping from each region to source code. Browser evidence is partial, and inferred activities or behavior can extend beyond what is directly visible. Most labels are model judgments. The data preserves their disagreements, missing observations and subsequent changes.
