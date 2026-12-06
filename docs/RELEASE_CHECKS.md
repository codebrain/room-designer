# Version 3.2.0 release checks

6 December 2026. A/B comparisons, independent subwoofers, listening-area analysis and Undo/Redo.

- 137 automated tests pass, including the previous 111 and 26 new cases for snapshot integrity/import validation, parser/interpolation/level matching, independent subs, 3D cancellation, sub count/layout migration, individual output/delay treatment, spatial bounds, independent response equations/invariants and complete-state history.
- Syntax/JSON, whitespace and GitHub Pages checks pass. The portable app includes 27 ES modules using relative assets and no runtime dependencies.
- Live browser checks verify A/B capture, restore and persistence after reload; synthetic measurements 3 dB apart, B−A and explicit −3 dB level matching; CSV and JSON download contents; separate sub XYZ edits and 3D dragging without moving the partner; Ctrl+Z, Ctrl+Shift+Z and native text undo; per-unit gain; 3×3/7×7 grids, point selection, listening CSV and the A/B report record.
- JSON exported through the browser was independently validated and contains both saved designs, both measurement traces and independent unit positions. CSV contents were checked for row counts, numeric values and level offsets. Synthetic QA measurements are not shipped as room measurements.
- Listening-area results use an independent truncated, uniformly damped rectangular modal model. Equation checks, reciprocity, coherent cancellation and energy-average tests do not constitute measured-room or REW numerical validation. Levels are relative model values; assumptions, source/filter conventions and computation limits are documented in COMPARISON_AND_LISTENING_AREA.md and the UI.
- Visible Undo/Redo controls cover up to 50 completed project states within a memory budget. Ctrl/Cmd shortcuts are handled by the app outside editable drafts/dialogs. Ctrl shortcuts were checked in Chrome; Cmd mapping is covered by automated event tests. In-memory history resets on reload; saved A/B slots persist.
- No irregular-room or treatment editor is added. Existing source features, presets and source audits remain included. Native Excel/VBA equivalence, real mobile-device operation and deployment in the user's own GitHub repository remain unverified.
- The complete archive is checked after clean extraction and includes a per-file SHA-256 manifest, source commit and no Sites metadata.

## Previous releases

# Version 3.1.0 release checks

6 December 2026. Application name: **Room Designer**. Included demo: **Hobart music studio · 7.2.2**.

- 111 automated tests pass. Existing numerical, import, feedback and 3D checks remain; new cases cover all 17 presets, linked-pair centre crossings and cancellation, listener-relative signed azimuth, separate home/professional Dolby guidance, overhead plane angles, rear arrays, analytic modal fields and audio lifecycle.
- Syntax/JSON, whitespace and GitHub Pages dependency/workflow checks pass. The portable app includes 21 ES modules and bundled fonts with relative asset paths.
- Live browser checks cover 2.0, 2.1 and Atmos preset selection/filtering; R-to-L dragging in both 3D and top plan with Undo; home/professional placement notes and the report table; chart-to-mode selection, volume/slice rendering, slice position, next-mode selection and Play/Stop state. Actual calibrated acoustic output and a physical mobile device were not tested.
- The mode explorer uses a normalized single-mode rigid rectangular-room eigenfunction. Pressure phase colours, listener magnitude and tones do not predict measured SPL, damping, treatment performance or nonrectangular-room behaviour. AMROC is credited for interaction inspiration; its code is not incorporated.
- Dolby guidance cites current primary home and professional references independently of the workbook calculation profile. A discrepancy between professional wide-angle prose and its diagram is disclosed. The app does not claim Dolby certification.
- The complete download is verified after clean extraction, with per-file SHA-256 hashes and no Sites metadata. Actual deployment in the user's GitHub repository has not been executed.

Native Excel/VBA runtime equivalence and exhaustive end-to-end migration remain unverified. These additions do not change that limitation. Previous source audits and engineering-method documentation remain included.

## Previous releases

# Version 3.0.1 release checks

6 December 2026. Application name: **Room Designer**. Included demo: **Hobart music studio · 7.2.2**.

- 87 automated tests cover the existing numerical/import/reference cases plus camera handedness, all named views and arbitrary orbits, all supported layouts and optional groups, both source coordinate unit conventions, coincident LFE labels, label-aware selection and mirrored dragging, label grab offsets, crossed-pair warnings, and the 7.2.2 demo with two distinct subwoofer positions.
- Label selection tests include 300 × 490 and 900 × 550 canvases and every preset. They verify every label selects its own speaker and its anchor projects that speaker's actual coordinates.
- Syntax/JSON checks, whitespace checks and GitHub Pages dependency/workflow checks include the bundled CSS/font assets.
- Live desktop preview checks cover Rear, Front, Side and Top orientation, expanded view, clicking the Rtf label and the matching inspector, equipment, acoustics, commissioning, the design report and the methods dialog. The demo preset, mirrored subwoofer coordinate edits, shared-position selector and Undo were also checked in the browser; the prior saved project was restored. Responsive canvas tests are automated; a real mobile device has not been tested.
- The new 7.2.2 demo uses circular placement and uncoupled group output estimation. New JSON retains its mirrored subwoofer arrangement. Existing multi-unit source imports keep their shared reference-position behavior.
- The portable download is verified after clean extraction without Sites metadata and includes a per-file SHA-256 manifest.

The styling and camera changes do not constitute native Excel validation. The original source workbook's five automatic .4/.6 layouts remain distinct from added browser layouts, including 7.2.2. Native Excel/VBA runtime equivalence and exhaustive end-to-end migration remain unverified. Actual deployment in the user's GitHub repository has not been executed.

## Previous release

# Version 3.0.0 release checks

6 December 2026. Default/example title: **Hobart music studio**.

- 71 automated tests passed, including original rule/geometry cache cases, independent Student t fixtures, restored RT60 limits, reference modes, exact-power comparisons, parser/settings migration, report contracts, normalization and 3D interaction mathematics.
- Syntax/JSON checks and the GitHub Pages static dependency/workflow check passed.
- The real Calc-saved populated XLSX witness imports through the repaired parser and preserves Basic mode and 0.5 m setback. This is not a native Excel execution.
- The live preview loaded its modules and catalogue under `/pages-smoke/`, simulating a GitHub repository subpath. The 3D view rendered there.
- Browser checks verified the methods dialog, engineering-profile switch and Undo, selected-reflection/readout agreement, the temperature-based speed form and Undo, and the report methods section.
- Existing project data was restored after reversible browser tests.
- The download is checked again after clean extraction without Sites metadata. Per-file hashes are included in `MANIFEST.json`.

The workflow is supplied for the user's own GitHub repository. An actual GitHub Actions/Pages deployment in that repository has not been executed. Native Excel/VBA runtime equivalence, every end-to-end migration variant and every output/interaction combination are not certified by these checks. Method changes and remaining assumptions are documented in `ENGINEERING_METHODS.md` and inside the app.
