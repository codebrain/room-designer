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
