# Room Designer

A complete static audio-room design app. **Room Designer** is the application name; **Hobart music studio** is the included **7.2.2 demo room** (seven ear-level channels, two mirrored subwoofers and two overheads). Version 3.2.0 includes documented engineering improvements over the supplied HE/Music workbook, a workbook-reference profile, interactive 3D, equipment selection, acoustic analyses and commissioning tools.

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

## Appearance and 3D views

The black, white and amber interface and bundled Poppins typography take inspiration from the Future State Studios website. Fonts are served locally; the app makes no font-service requests. Poppins is included under the SIL Open Font License in `dist/fonts/OFL.txt`. No studio photographs or logo are required.

The room workspace opens in the elevated **Rear** 3D view, looking toward the front wall. Front and Side views use a higher elevation; Top agrees with the 2D plan. Left/right labels are listener-relative, facing the front wall. Leader lines connect labels to their own acoustic centres; clicking or dragging a label acts on that speaker.

Use **Presets → Hobart music studio** to load the updated demo if an older project is already autosaved. Existing projects keep their coordinates, equipment and measurements. **New room** creates an untitled starting point. The demo has two distinct mirrored LFE positions; older multi-unit shared-position projects retain their original arrangement.

See [3D_VIEWS_AND_LABELS.md](docs/3D_VIEWS_AND_LABELS.md).

## Presets, angles and room modes

**Presets** offers 17 starting points with Stereo, Surround, Atmos and Examples filters. This includes 2.0, 2.1, 5.1, 7.1, 5.1.2, 5.1.4, 7.1.2, 7.1.4, 7.2.4, 7.1.6, 9.1.4 and 9.1.6, plus the retained demos, workbook defaults and blank room. Generic presets leave equipment unassigned. Dimensions are editable examples, not mandatory minimum room sizes. Two-sub variants represent physical cabinets, not two independent LFE programme channels.

Linked-pair labels follow physical room side. Dragging R across X=0 changes it to L and the other cabinet to R. Selection follows the moved cabinet; Undo and cancellation restore geometry. The same convention applies to coordinate edits and keyboard movement. Imported/saved crossed coordinates are preserved until edited, with a review warning. Channel measurements remain keyed to logical channel names; moving cabinets does not automatically swap measurement records.

The speaker inspector shows signed azimuth (negative left, positive right) and **Dolby placement notes** for the selected position. Choose **Professional mix room** or **Home playback** independently of calculation/reference mode. Guidance distinguishes single surrounds, sides/rears, wide positions, extra arrays and overhead plane elevations. The Loudspeakers page and report include a full angle-review table. Source links are attached to the notes; the current professional wide-speaker prose/diagram difference is disclosed.

Open **Acoustics → Room modes** for the 3D pressure volume and movable slices. Select a mode from the list, chart or frequency schedule; orbit, pan and zoom the field, see the nearest musical note and the normalised pressure magnitude at the listener, and play/stop its sine frequency. Amber and cyan represent opposite pressure phases of the same single-mode standing wave. Both indicate pressure maxima; nodal regions are faint. The display uses the acoustic enclosure and its front offset.

Tone playback is user-initiated at −48 dBFS with soft fades, a −60 to −18 dBFS range and 20–300 Hz frequency limits. Start with monitor volume low. Browser audio follows the system output and does not calibrate room SPL. Playback stops when changing mode or view, hiding/leaving the page, or closing the explorer.

The modal field is an independent analytic implementation for an ideal rigid rectangular room; it does not predict actual SPL, damping/treatment or irregular geometry. Interaction ideas are credited to AMROC. See [PRESETS_ANGLES_AND_MODES.md](docs/PRESETS_ANGLES_AND_MODES.md).

## A/B comparison, independent subs and listening area

Open **A/B compare** to capture the current complete design into A or B. Rename slots, restore either design, import a frequency/SPL text measurement directly into a slot, overlay curves, or display **B minus A**. Optional average-level matching applies a constant offset to B over the common 20 Hz–20 kHz interval; interpolation is logarithmic in frequency and never extrapolates. RMS/mean/maximum differences describe changes, not sound quality. Measured RT60 averages, top-plan layouts and modelled bass at the main listener can also be compared. A/B slots are autosaved and included in project JSON; snapshots do not nest recursively. Export the comparison as CSV.

Select any LFE or BM unit in **Room design**, then set **Subwoofer positions → Independent positions**. Each unit can be dragged or edited separately in top/side/3D views, with stable numbered identities. Shared and mirrored arrangements remain available. Gain, delay, polarity, low-pass and enable controls belong to the listening-area model; they do not control hardware. Independent units receive individual output estimates and are not pair-averaged in the commissioning delay schedule. Equipment selection remains shared by the LFE/BM group.

Open **Acoustics → Listening area** for a 3×3, 5×5 or 7×7 grid around the main listener. Set area width/depth, map frequency and an explicit assumed decay. The 20–200 Hz response model coherently sums ideal sources through a damped rectangular modal expansion. The map shows level relative to the area energy mean; the response shows the main point, energy average, selected point and min/max span. Points outside the enclosure or within 0.5 m of a source are excluded and reported. Point coordinates and responses export as CSV. Mains are ideal reference sources without manufacturer LF roll-off or crossover modelling. Use measured A/B curves to verify the result.

Use the visible **Undo / Redo** buttons, **Ctrl+Z / Cmd+Z**, **Ctrl+Shift+Z / Cmd+Shift+Z**, or **Ctrl+Y**. History covers completed project edits, drags, A/B capture/restore, imports, signal settings and listening-area controls. Text fields keep native editing undo while focused; dialogs leave draft editing alone. Up to 50 project states are retained within a memory budget, with at least the latest undo preserved. History is session-local and resets on page reload; A/B snapshots persist. A new edit clears Redo. Export JSON for durable backups.

See [COMPARISON_AND_LISTENING_AREA.md](docs/COMPARISON_AND_LISTENING_AREA.md) for calculation assumptions and validation.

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
