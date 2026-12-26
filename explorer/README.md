# Explorer

`Design Patterns Dataset.mrbl` is a Marble app for reading the Atlas Lab dataset. It shows every screen with its regions and the three raters' votes, the codebook, agreement and proposals, and each screen read as a tree of patterns. It never writes to Atlas Lab. Labelling, batches and the pipeline stay in the dashboard.

The app reads its data from a folder beside it named `Design Patterns Dataset data`, which git ignores. Two scripts in `kit/` make that folder from a running dashboard, using only its read-only views.

## Views

**Overview** shows where the screens come from, how much the raters agree per screen, which entries are used and which have no regions, and which subtrees repeat most. Each figure opens the screens or entries behind it.

**Screens** is the gallery. Its filters show how many screens each choice would leave, for origin, export status, rating, contained entries, unclassified regions, agreement, topic and batch. With an entry filter on, each tile shades where that entry sits. Arrow keys move through the grid and Enter opens a screen.

**A screen** draws its regions over the screenshot. A switch shows the agreed labels, any one rater's own regions as dashed outlines, or the browser elements the raters saw. Beside it are the region tree, the votes (groups where raters differ first, then attributes they differ on), the source (repository and commit, quality check, setup plan, raters) and the proposals made on it. The left and right arrow keys step through the list the screen was opened from.

**Codebook** lists every entry with marks for thin or disputed ones. An entry's page shows its attribute values as bars you press to filter the examples. It also shows what the entry usually sits inside and holds, and how its screens split by origin against the whole dataset. Examples are crops of each region on its screen, with a tray that compares up to four side by side.

**Trees** reads interfaces as trees of patterns:

- **Repeats** lists the subtrees that recur, each with every occurrence lined up on its root.
- **Find** builds a small subtree (an entry and what it holds directly or anywhere inside) and lists every screen that contains it, matches shaded. Near misses are ranked by how much of the subtree they have.
- **Compare** puts two screens' trees side by side, numbering the regions that pair up and listing what is shared, relabelled or on one side only.
- **Map** places every screen by how alike its tree is to the others.

**Agreement** keeps α apart by codebook version. It shows how often the raters were unanimous, two to one or split at each level, agreement for each pair of raters, the entries and attributes they agree on least, and the pairs of entries they confuse. A confusion opens a queue of the regions where it happened.

**Proposals** lists the raters' suggestions for entries the codebook lacks, grouped as the dashboard groups them, with the regions each was made on.

**Marks** holds what you star (screens, regions, entries, subtrees, searches, comparisons) with a note. Marks, their notes and the comparison tray are saved in the `.mrbl` file itself. So are the view you are on, its filters and what is open, which each tab keeps for itself.

## Making the data

Copy from a dashboard, then build:

```sh
cd explorer/kit
ATLAS_URL=http://127.0.0.1:4317 python3 -I pull.py
uv run --with pillow --with numpy --with scikit-learn python -I build.py
```

`pull.py` uses only the dashboard's GET views and never starts or changes anything. It unlocks with `ATLAS_PASSCODE`, or for a local dashboard with `data/.atlas-passcode`. It remembers the address, so `python3 -I pull.py --refresh` later fetches every view and screen again and downloads only new screenshots. The raw copy and the session cookie stay outside the repo, in `ATLAS_EXPLORER_WORK` (default `~/.local/share/atlas-explorer`).

`build.py` reshapes the copy into JSON shards the app loads in stages. Screens and the codebook come first, then labels and trees in the background, then agreement and proposals when their views open, and each screen's detail when it opens. It also derives the screen trees (each region under the smallest region containing it, and a region with the same bounds as a broader one under that one). It computes whole-tree similarity between screens, a 2-D map from it, and rater agreement by level, rater pair and entry. The data folder for the full dataset is about 250 MB, almost all of it screenshots. It can be a link to a folder outside the repo.

In Marble, the About sheet has a "Copy the latest data" button that runs both steps.

## Opening a standalone copy

For a private static site with no Marble host, generate an HTML copy from `explorer/` after building the data.

```sh
site=$(mktemp -d)
python3 -I src/assemble.py --standalone "$site/index.html"
ln -s "$PWD/Design Patterns Dataset data" "$site/data"
python3 -m http.server --bind 127.0.0.1 --directory "$site" 8000
```

Open `http://127.0.0.1:8000/`. Keep this directory private. It exposes the entire export, including screenshots. The HTML starts with an empty tray and no saved marks. Changes live only in the tab, and the refresh button requires Marble.

The standalone copy requests `data/manifest.json` as soon as the page is parsed. Use the regular `.mrbl` for hosts that can connect later, even in a top-level window. A ready carrier or Marble's injected script or version marker takes priority. An unmarked regular page still waits up to four seconds before using `data/`. All later requests and retries use the source chosen at startup.

Run `node --test boot-test.mjs` from this directory with Playwright Chromium installed to exercise both startup paths using local fixtures.

## Changing the app

The app is written in the Marble 0.4 language. Each view is a part that declares its own values (`data-marble-part` in `src/body.html`): the gallery's filters, the screen and region that are open, the codebook entry, the subtree being searched for. A button or field that changes a value names it (`data-marble-do`, `data-marble-field`), and Marble's runtime saves it, undoes it and keeps its rules, such as four regions at most in the tray. The scripts only draw the dataset from those values, so an edit to a value from anywhere, including an agent's, moves the page.

The `.mrbl` is assembled from `src/`, which has one stylesheet or script per part, each with a fixed id. Edit those, then run:

```sh
python3 -I src/assemble.py
npx @bdhmin/marble parts check "Design Patterns Dataset.mrbl"
```

Assembling keeps the marks, the tray and the runtime that are in the file. Reload any tab that has the page open afterwards, since an open page keeps running its old scripts.

The interface follows the Marble drive's design system. Its ideas for review and tree work came from other scientists' interfaces found through AstaUI, and the About sheet credits each one.
