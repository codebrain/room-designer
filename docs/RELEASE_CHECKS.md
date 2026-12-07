# Version 4.0.0 release checks

8 December 2026.

## Scope

- A grid editor for connected wall vertices and wall dragging, exact coordinates, wall length/bearing, midpoint insertion, vertex deletion, wall names, a configurable front direction and a symmetry axis.
- Convex and concave floor plans with a level floor, vertical walls and a single planar ceiling tilted independently along both plan axes. Area, volume, bounds, local height, elevations and 3D geometry share one model.
- Freestanding, wall-attached and ideal rigid-baffle flush mounting per channel. Attached channels follow stable surfaces; wall splitting preserves their physical position. Removing an attached wall requires detaching its channel first.
- A background-worker 3D tetrahedral consistent-mass finite-element mode solver. It reports actual frequency coverage, mesh statistics and residuals; has cancellation and a finer-mesh comparison; and keeps large field caches out of saved projects and Undo states.
- Numerical pressure volumes/slices, source and receiver coupling, tones, listening-area response, cached A/B bass response, polygonal layout comparisons and geometry-aware reports. Rectangular analytical modes and existing workflows remain available.
- Finite-surface first reflections with concave-path visibility checks and the true sloped ceiling. A flush source omits only its own wall reflection. Rectangular ratio and boundary-comparison heuristics are not substituted for irregular-room calculations.
- Updated public README, user guide and calculation reference, including static in-app help. GitHub Pages remains a buildless static deployment with local assets and workers.

## Automated and independent checks

- 167 automated tests cover existing functionality and the new geometry, attachments, project round-trip, A/B capture and Undo, mesh generation, numerical modes, interpolation, clipping and source/receiver response.
- A rectangular case, a ceiling sloped in both axes, and a concave L-shaped room with a sloped ceiling agree with an independently assembled NumPy/SciPy consistent-mass finite-element system and ARPACK eigenpairs. The retained fixture includes the first twelve frequencies and pressure probes for each case.
- Rectangular low-mode comparisons and mesh refinement check the physical discretisation separately from eigenpair residuals. Translation/rotation and expected stiffness/mass scaling are tested, as are the constant zero mode, modal orthogonality and source/receiver reciprocity.
- Syntax, JSON, generated help, documentation links/anchors, portable static dependencies and whitespace checks pass. The distribution is checked again after a clean extraction.

## Browser checks

- Six-vertex grid drawing and closure; exact wall-length entry; connected vertex dragging; Ctrl+Z and redo; independent two-axis ceiling entry; 3D rendering and constrained automatic placement.
- Per-channel flush mounting and valid reflection-path menus/tables, with the mounting wall omitted and other paths retained.
- Completed numerical worker calculations, pressure-field selection, source/listener readouts, a finer-mesh comparison, and numerical listening-area maps and response charts.
- Capturing A/B designs, changing a source position, numerical bass comparison, polygon layout overlay and a report that identifies numerical geometry instead of inventing rectangular axial frequencies.

## Interpretation limits

Same-mesh numerical agreement is an implementation check, not measured-room validation. Mesh convergence and measurements remain necessary. The current model uses rigid boundaries and an explicitly assumed uniform modal decay for response synthesis; it does not calculate treatment losses, construction, resonator effects, diffraction or full speaker directivity. Ridges, multiple ceiling planes, internal obstacles and coupled rooms are outside this geometry scope. Physical mobile-device operation and calibrated audio playback are not validated.

The archive can update an existing GitHub Pages repository. Updating the external public repository uses its normal commit/push workflow.
