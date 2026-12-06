# Room — Audio Design Workspace

A complete static audio-room design app, with **Hobart music studio** as its default/example title. Version 3.0.0 includes documented engineering improvements over the supplied HE/Music workbook, a workbook-reference profile, interactive 3D, equipment selection, acoustic analyses and commissioning tools.

All runtime files and catalogue data are included. There is no backend, account login, API key, npm dependency installation or build step. GitHub Pages serves the app directly from `dist/`.

## Publish on GitHub Pages

1. Unzip the download. Put the **contents** of the extracted `room-designer/` folder at your repository root, including `.github/`, `dist/`, `package.json` and this README.
2. Push to the `main` branch.
3. In the GitHub repository, open **Settings → Pages → Build and deployment → Source → GitHub Actions**.
4. Open **Actions → Test and deploy Room Designer**. If the first run happened before Pages was enabled, rerun it or choose **Run workflow**.

The workflow runs the checks and tests, then deploys `dist/`. No custom repository secrets are required. The deployed URL appears in the workflow's `github-pages` deployment and the Pages settings. Repository URLs such as `https://YOUR-NAME.github.io/YOUR-REPOSITORY/` work without changing a base path.

For a new empty repository:

```bash
git init
git add .
git commit -m "Add Room Designer"
git branch -M main
git remote add origin https://github.com/YOUR-NAME/YOUR-REPOSITORY.git
git push -u origin main
```

The included workflow targets `main`; change its branch filters if needed. GitHub must allow Actions and Pages for the repository. This archive is checked locally, including from a simulated repository subpath; deployment to your own GitHub account has not been executed.

An alternative is **Deploy from a branch → main → /(root)**. The root `index.html` redirects to `dist/`, and `.nojekyll` disables Jekyll processing. Disable the included deployment workflow if choosing branch publishing, so only one method deploys. Actions publishes at the cleaner repository-root URL and tests before publication.

Official setup: <https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages>.

## Run locally

Serve over HTTP; double-clicking HTML with `file://` does not reliably load ES modules, catalogue fetches or the workbook worker.

```bash
python -m http.server 8080 --directory dist
```

Open <http://localhost:8080/>. On Windows, `py -m http.server 8080 --directory dist` is also suitable. Use a modern browser with ES modules, Web Workers, Canvas and `DecompressionStream`. GitHub Pages supplies HTTPS.

## Validate and edit

Node.js 22 or later runs the development checks. No `npm install` is needed.

```bash
npm run check
npm test
```

`dist/` contains the editable HTML, CSS and JavaScript source, with no minified bundle or separate compilation output. Edit it, run the checks and push. The workflow publishes those same files.

## Features

- Working room and separate physical enclosure, metric/imperial input, original five .4/.6 layouts, optional groups, automatic/circular placement, XYZ and angle editing.
- Interactive 3D orbit, pan, zoom, views, linked position/height dragging, paths, available coverage data and PNG output.
- 1,733 speaker records and 441 amplifier records, custom specification conversion, assignment, separate resets, amplifier bridging and headroom estimates.
- Source-derived layout feedback, full-precision engineering guidance and a labelled source-rounded comparison.
- Room modes, axial patterns, six-boundary reflection paths, geometric attenuation/manual override, comb responses through 1/2/20 kHz, boundary transfer comparison, original Salford/Bolt data and trial ratios.
- Commissioning checklist, RT60 readings and comparison, restored source reference bounds, ITU references, Student t/source/normal statistics, measured arrivals/distances and individual/paired delays.
- Autosave and Undo, JSON backup, cached-value XLSB/XLSX import, CSV schedule, printable report/PDF and 3D PNG.

## Methods and improvements

Open **Methods & improvements** inside the app. Entries describe the original behavior, current method, rationale and retained limitations. Reports and CSV exports record the selected methods.

New projects default to engineering methods. Existing saved projects retain explicit statistics/speed choices until changed; imported workbooks begin in reference mode. Source-reference calculations remain available for comparison. Reference mode is not a full Excel/VBA emulator.

See [ENGINEERING_METHODS.md](docs/ENGINEERING_METHODS.md) and [WORKBOOK_FEATURE_COVERAGE.md](docs/WORKBOOK_FEATURE_COVERAGE.md).

## Data and scope

Projects and imported workbooks stay in the browser. Autosave belongs to the current browser and origin. Moving to GitHub Pages requires **Export project → JSON** on the old host and import on the new host. JSON preserves complete browser-project state. Clearing browser data removes autosaved projects; keep JSON backups.

The catalogue is a snapshot derived from `DolbyAudioRoomDesignTool_v6.9.0_HE+Music.xlsb`; there are no live manufacturer updates. The original workbook and VBA are not required to run the app and are not included. XLSB/XLSX import reads saved values, not formulas or macros. The original empty template needs populated, saved dimensions before import.

This is an independent planning tool, not an official Dolby product or certification assessment. Rectangular/first-order models do not fully simulate treatment, construction, speaker directivity or interacting reflections. Generic equipment normalization is an estimate tied to test assumptions. Cabinet sizes in 3D are schematic. Legacy Office/XML/email automation and arbitrary workbook edits are not reproduced. Native Excel/VBA runtime equivalence remains unverified.

## Project layout

| Path | Purpose |
| --- | --- |
| `dist/` | Complete deployable app and editable runtime source |
| `dist/data/` | Included catalogue, source rules, geometry and room-ratio samples |
| `.github/workflows/pages.yml` | Checks, tests and GitHub Pages deployment |
| `tests/` | Numerical, import, rendering and 3D tests; independent reference fixtures |
| `scripts/check.mjs` | Syntax, JSON and static-file checks |
| `scripts/*.py` | Optional provenance/extraction tools; not needed to run or deploy |
| `docs/` | Calculation changes and source feature/control inventories |
| `index.html` | Branch-deployment fallback pointing to `dist/` |

No Sites account, hosting identity or authentication credential is needed in the portable distribution.
