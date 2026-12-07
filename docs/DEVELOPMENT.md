# Developing Room Designer

For normal use, start with the [user guide](USER_GUIDE.md). For serving the app or updating Pages, see [Running and hosting](INSTALLATION.md).

## Edit and check

`dist/` contains the editable runtime HTML, CSS and JavaScript. There is no minified bundle or application compilation step. Use Node.js 22 or later for the checks; no `npm install` is required.

```bash
npm run check
npm run check:pages
npm test
```

Serve `dist/` over HTTP to review an edit. Checks cover JavaScript syntax, JSON data, the generated guide, portable static dependencies and numerical/interaction regressions. Use browser checks when changing UI behaviour.

## Edit the documentation

- `README.md` is the short public introduction and quick start.
- `docs/USER_GUIDE.md` is the canonical user guide. Match visible control labels and explain the expected outcome of each task.
- `docs/CALCULATIONS.md` explains analysis assumptions in user terms.
- `docs/INSTALLATION.md` covers local serving and Pages publishing.
- Other technical notes retain detailed method and validation records for maintainers.

The browser guide is generated from the user guide and calculation reference. To update it after editing either source:

```bash
npm run docs:build
npm run docs:check
```

Commit the generated `dist/guide.html` and `dist/calculations.html` with their Markdown sources. Readers need no Markdown renderer or build step. The dependency-free generator supports headings, paragraphs, lists, tables, links, blockquotes and fenced code; it checks local links and section anchors. `npm run check` also rejects stale generated pages.

Keep user-facing instructions focused on operating Room Designer. Explain model limits where they affect interpretation. Retain the bundled font licence and do not add personal project exports to the public distribution.

## Create a portable release

```bash
python3 scripts/package-download.py
```

The archive includes app code, documentation, tests, the Pages workflow and a hash manifest. It excludes repository metadata, hosting identity and credentials. Set `--output` to choose a different archive path.

Run checks again from a clean extraction before distributing a release. The archive's manifest records the source commit and whether the source working tree was clean at packaging time.

## Numerical room solver

`room-geometry.js` supplies shared polygon, roof, bounds and finite-surface geometry. `fem-mesh.js` generates a conforming tetrahedral mesh and consistent-mass matrices; `fem-solver.js` solves the rigid-boundary eigenproblem. `mode-solver-worker.js` keeps the solve off the UI thread. Cached fields live outside project/Undo snapshots and are keyed by physical geometry and sound speed.

`tests/fixtures/fem-reference.json` contains independent SciPy regression values. Optional validation requires Python with NumPy and SciPy:

```bash
python scripts/validate-fem.py
```

The script independently assembles affine-tetrahedron matrices on the exported mesh and compares ARPACK eigenpairs. `--write` regenerates the fixture. The app and ordinary Node test suite need neither Python nor these packages. Preserve the analytical rectangular regressions alongside mesh-convergence, interpolation, geometry and source/receiver tests.
