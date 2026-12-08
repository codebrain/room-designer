# Room Designer calculation reference

Use this reference to understand what a result describes before comparing designs. The app's **Help and settings → Methods & improvements** panel shows the methods currently applied to the open project. New designs start with **Engineering methods**.

## Dolby reference and its limits

**Use Dolby reference** selects a comparison profile that preserves particular propagation constants, angle rounding, RT60 statistics and equipment-rating conventions. It is separate from the choice of professional or home speaker-placement guidance.

This profile does not cover every Dolby design requirement or every calculation in an external design tool, and does not imply official Dolby approval or certification. Engineering and reference modes both use simplified room and equipment models. Reference automatic placement supports five .4/.6 layouts and a centred listener; other systems use circular or manual placement.

The reference RT60 method uses the first ten rows for sample standard deviation/count, all valid rows for the mean, a one-sided normal coefficient and bounds rounded to 0.01 s. Its legacy confidence-based reading highlights are retained for comparison. These differ from the all-reading, two-sided Student t method and separate reading-review fences used by Engineering methods. Reference sound-speed constants can also differ between analyses. Reports and exports identify the selected settings.

## Geometry and angles

Speaker positions use metres internally. X/Y use a fixed plan origin and Z is above the floor. Standard rectangles start with X = 0 at the centre line and Y = 0 at the front wall. Custom plans retain their entered coordinates. Displaying feet changes the units, not the physical geometry.

Distance is the straight-line distance from the listener to the speaker's acoustic centre. Signed azimuth is measured from the listener's forward direction: negative left, positive right. Elevation is the vertical angle above the listener's horizontal plane. Longitudinal and lateral overhead angles are projections onto different vertical planes and are not interchangeable with true 3D elevation.

The camera changes only the view. Linked pairs mirror about the configured design axis even when the listener is offset. Front rotation changes the angular reference, not the physical room shape. Cabinet shapes and coverage overlays are schematic.

## Sound speed and enclosure

Physical assumptions include the speed of sound, an optional dry-air temperature estimate and the option to use a separate commissioning speed. Reports record the selected settings. Use consistent propagation assumptions when comparing alternatives.

Acoustic analyses use the physical enclosure if its override is enabled; otherwise they use the working geometry. Applying a polygonal/sloped room disables the rectangular override. The front offset maps working-space coordinates into the enclosure. A different enclosure does not move the designed speakers.

## Equipment output and reserve

Output estimates combine equipment ratings, listening distance, mounting and the selected operating target. The target includes monitoring level and required headroom. Reserve is estimated available continuous output minus target output.

Manufacturer specifications may describe different signals, crest factors, distances, spaces and durations. Normalisation makes its assumptions explicit but does not replace a manufacturer's verified performance data. A small positive reserve is not a guarantee of real-world headroom.

Passive-system estimates also depend on sensitivity, load and amplifier rating information. Missing ratings remain unavailable. Bridging consumes two amplifier channels per load. Equipment quantities describe physical units, not just logical channel groups.

## Modes and pressure display

Standard rectangular rooms use analytical rigid-boundary modes. Axial modes vary along one axis; tangential modes along two; oblique modes along three.

Polygonal rooms and sloped/pitched ceilings use three-dimensional linear tetrahedral finite elements with a consistent mass matrix. A single plane has independent rises along X and Y. A pitched ceiling is the lower envelope of two side-pitch planes and zero, one or two hip planes, over the plan’s bounding rectangle and clipped to its actual polygon. The ridge can run along either plan axis and have a lateral offset. Eaves share one level; multiple intersecting ridges and valleys are not supported.

The initial floor triangulation is split on all roof-plane intersections before conforming refinement and extrusion. No element bridges a pitch or hip crease. Volume integrates each planar roof patch exactly; wall profiles include ridge and hip intersections, and ceiling area includes the true slopes.

The rigid-boundary eigenproblem is `K φ = λ M φ`; frequency is `c sqrt(λ) / (2π)`. The spatially constant zero-frequency mode is excluded from the mode list and retained for response synthesis. Mass-normalised fields are calculated with block shift-invert Krylov projection, a preconditioned conjugate-gradient linear solve, double reorthogonalisation and eigenpair residual checks. Numerical modes use an index, not rectangular axial/tangential/oblique classifications.

The entered spacing, requested mode count and frequency band control the calculation. There is no fixed mesh-node budget or wall-clock timeout. A Web Worker reports progress during floor refinement, 3D meshing, matrix assembly, preconditioning, basis/linear solves, eigenvalue sweeps and mode-shape residual checks. Cancellation terminates the worker, leaving earlier results available. Browser memory and array indexing capacity still apply; a numerical convergence failure is distinct from a time limit. The active result reports its actual coverage. A residual is an algebraic convergence measure; mesh convergence must be assessed separately. The finer-mesh comparison describes ordered frequency changes and can be affected by near-degenerate modes. Finite-element interpolation supplies source/receiver coupling and field displays; it is not an absorption or damping model.

Validation compares rectangular low modes against their analytical frequencies and checks five numerical cases, including gable and hip roofs, against independently assembled NumPy/SciPy matrices and ARPACK eigenpairs. Agreement on the same mesh does not establish real-room accuracy or replace mesh refinement and measurements.

The volume and slices display a normalised single-mode pressure field. Amber and cyan represent opposite pressure phase, not positive and negative quality. The listener magnitude is not calibrated SPL, and the plot does not model actual damping or construction.

Tone playback reproduces the selected frequency through the browser's audio output. Digital dBFS level is not room SPL. Playback is not a calibrated measurement or a hardware test.

## Listening-area response

The analysis sums complex source pressures using analytical rectangular modes or cached mass-normalised finite-element modes, with an explicit uniform decay assumption. Sources include the selected subs, idealised L/R mains or both. Gain, delay, polarity, low-pass and entered hardware latency affect the model. The combined source option assumes correlated drive signals.

One entered modal decay applies across the model. Rectangular analysis covers 20–200 Hz. Numerical response uses frequencies up to two-thirds of the computed modal coverage, capped at 200 Hz; the displayed band and map frequency must fit that basis. Mains are ideal reference sources without manufacturer low-frequency roll-off or mains crossover modelling. Treatment losses, detailed directivity and room correction are not included.

Each grid point is evaluated before an energy average is calculated across seats. The map shows level relative to that average at the selected frequency. The response envelope and spread metrics describe seat variation, not confidence or absolute quality. Levels are relative model values, not calibrated SPL or a speaker-output prediction.

Points outside the enclosure or within 0.5 m of a source are excluded and counted. Keep room, source drive and decay assumptions consistent when comparing placement changes. Verify promising layouts with measurements.

## Reflections and boundary comparison

First-order paths use the selected source, receiver and one finite planar surface. For custom plans, the bounce point must be on the actual polygonal room boundary and both legs must stay inside it. Ceiling reflections use each actual pitch/hip plane or the selected two-axis plane. A bounce must lie on the active portion of that finite roof surface. Concave geometry can obstruct a path. The comb response combines direct and reflected components using the chosen delay and amplitude assumptions. Geometric amplitude includes path attenuation and a surface amplitude coefficient; manual amplitude is also available.

The separate boundary-comparison heuristic is restricted to rectangular rooms. It uses each selected speaker-to-boundary distance, with empirical low-frequency and cabinet terms. These estimates do not account for all simultaneous boundaries, full directivity, treatment or construction. A calculated cancellation frequency is a planning clue, not a prediction of its measured depth.

## Flush mounting

A flush-mounted channel is a boundary source at its acoustic centre on a selected wall, with schematic cabinet orientation along the inward wall normal. Its own wall's image reflection is omitted in the first-order path model. Numerical modal coupling evaluates the source at the boundary, retaining its boundary-coupling effect. No additional mounting gain is automatically applied to the modal response. Catalogue output/headroom retains its separately entered gain convention.

This ideal rigid-baffle model does not resolve a finite cabinet aperture, baffle diffraction, manufacturer equalisation or loudspeaker loading. Other walls, floor, ceiling and room modes remain. Wall-mounted sources with a stand-off remain inside the enclosure and retain applicable reflections.

## RT60 readings and statistics

Valid octave-band readings are averaged band by band. The engineering statistics option uses all valid readings, sample standard deviation and a two-sided Student t confidence interval for the mean. It needs enough readings to calculate uncertainty.

A mean confidence interval is separate from the spread of individual readings. Reading-review flags use interquartile-range fences and do not discard data. Confidence interpretation assumes representative, independent, approximately normal observations; spatial readings can be correlated.

Reference envelopes and a volume-derived estimate are design references. They are separate from measured decay and are not evidence that a room meets a certification target.

## Arrival and added delay

Calculated arrival includes distance propagation plus entered hardware latency. A measured absolute arrival replaces that estimate for its channel. Distance entry represents equivalent total propagation distance.

Individual alignment adds delay relative to the latest arrival. The paired option uses group arrival means and normalises the paired result; independently positioned subs retain individual treatment. These outputs do not measure crossover phase or configure hardware.

## Measured A/B comparison

Comparisons use the shared interval within 20 Hz–20 kHz. Levels are interpolated linearly in log frequency onto 241 shared samples, without extrapolation.

B − A is positive where B has a higher level. Average-level matching adds one constant offset to B; that offset is displayed and exported. Mean, RMS and largest absolute differences are descriptive metrics, not preference or quality scores.

Measured response, measured RT60 and modelled bass remain separate results. Capturing a design saves its current data; importing a measurement does not infer a layout. Keep microphone position, signal level and measurement conditions consistent.

## Room ratios

Ratio maps apply to rectangular rooms only. They compare actual and trial dimensions with sampled proportion regions and a geometric boundary. Trial dimensions leave the current room unchanged. Classification is a screening aid and does not include speaker/listener placement, construction or treatment.
