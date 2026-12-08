# Version 4.1.0 release checks

8 December 2026.

## Changes

- A ceiling editor for flat/sloped planes, gable roofs, and pitched roofs with independent hip ends. Eaves/ridge height, either ridge direction, lateral offset and exact hip setbacks are editable. Ridge endpoints support dragging and keyboard movement. Plan shading, side/front elevations and 3D use the same roof geometry.
- Roof joins constrain the tetrahedral mesh before refinement. Volume and ceiling area integrate actual planar patches; wall profiles include ridge/hip intersections. First reflections, source/listener bounds, attachments, pressure display and listening-area analysis follow the true ceiling.
- Numerical calculations have no fixed node/element cap or wall-clock timeout. Positive mesh spacing, mode counts and frequency requests can exceed the old defaults. Work stages, percentage, mesh counts, basis/linear iterations, residuals and elapsed time remain visible across workspaces. Cancel terminates the worker and keeps earlier valid results.
- Changing a paired channel's mounting condition prompts for its partner. Applying, declining, reverse R-to-L changes, freestanding detachment and per-channel Undo are supported. Each partner retains its own mounting position/height; existing mounting surfaces are respected.
- Published `/dist/guide.html`, `/dist/calculations.html` and `/dist/` paths have compatibility redirects to the canonical Pages files. Queries and section anchors are preserved. Public help links and recursive static dependency checks cover both path depths.

## Validation

- All 185 automated tests pass, including the earlier regression suite, mounting prompts/data changes, long-running worker lifecycle, cancellation, geometry/roof integration, FE mesh continuity, pressure/response calculations and published help routes.
- Five independent NumPy/SciPy assemblies and ARPACK eigenvalue checks cover a rectangle, a two-axis slope, a concave sloped room, a gable roof and a hip roof. First twelve frequencies and retained pressure probes match on each mesh. These verify the implementation; mesh refinement and measurements still determine practical accuracy.
- Analytic gable/hip/pyramid volumes, roof surface area, watertight tetrahedral boundaries, roof-crease conformity, clipping to concave plans, physical reflection bounce points, wall attachments, JSON, A/B and Undo are tested.
- Syntax, JSON, generated help/anchors, portable assets/workers, recursive HTML dependencies and whitespace checks pass. The complete distribution is verified again after a clean extraction.

## Browser verification

- Accepted/declined paired mounting, reverse freestanding prompt and Undo.
- A complex run with 32,020 nodes, 175,104 elements, 200 requested modes and an 800 Hz request progressed past the former limits; switching to Design retained live progress and Cancel stopped it immediately.
- Restarted a smaller solve and retained all 24 mode fields after cancelling a recalculation.
- Gable preset, exact 2.5 m eaves / 3.8 m ridge entry, independent end shapes, numeric hip setback, ridge offset, keyboard and pointer ridge movement, both ridge directions, elevations and 3D.
- Completed a concave hipped-room solve: 1,600 nodes, 7,518 tetrahedra, 24 modes through 157.01 Hz. Pressure fields and source/listener readouts were available.
- The public canonical guide and calculation reference work. The old `/dist/guide.html` URL reproduced a 404 on the previous public version. New redirects were verified in the preview, including query/section preservation and navigation between help pages.

## Limits

The roof model has one straight ridge aligned to either plan axis, one eaves level, and optional hip ends, clipped to a simple floor polygon. Multiple intersecting ridges/valleys, holes, columns and connected spaces are not modelled. Ceiling dimensions describe the inner acoustic boundary.

The acoustic model uses rigid boundaries and an explicitly assumed uniform modal decay for response synthesis. Treatment, construction losses, resonators, diffraction, full loudspeaker directivity, calibrated audio and physical mobile-device operation are not validated. Browser memory and array indexing capacity still apply to large calculations. Numerical convergence errors are reported separately from cancellation. Exhausting the available discrete basis reports the last resolved frequency rather than claiming the entire requested band.

The complete archive can update the public GitHub Pages repository through its normal commit/push workflow. The hosted private preview is deployed separately; its publication does not update the external public repository.
