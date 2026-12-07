# Room Designer calculation reference

Use this reference to understand what a result describes before comparing designs. The app's **Help and settings → Methods & improvements** panel shows the methods currently applied to the open project. New designs start with **Engineering methods**.

## Dolby reference and its limits

**Use Dolby reference** selects a comparison profile that preserves particular propagation constants, angle rounding, RT60 statistics and equipment-rating conventions. It is separate from the choice of professional or home speaker-placement guidance.

This profile does not cover every Dolby design requirement or every calculation in an external design tool, and does not imply official Dolby approval or certification. Engineering and reference modes both use simplified room and equipment models. Reference automatic placement supports five .4/.6 layouts and a centred listener; other systems use circular or manual placement.

The reference RT60 method uses the first ten rows for sample standard deviation/count, all valid rows for the mean, a one-sided normal coefficient and bounds rounded to 0.01 s. Its legacy confidence-based reading highlights are retained for comparison. These differ from the all-reading, two-sided Student t method and separate reading-review fences used by Engineering methods. Reference sound-speed constants can also differ between analyses. Reports and exports identify the selected settings.

## Geometry and angles

Speaker positions use metres internally. X is measured from the room centre line, Y from the working front wall and Z above the floor. Displaying feet changes the units, not the physical geometry.

Distance is the straight-line distance from the listener to the speaker's acoustic centre. Signed azimuth is measured from the listener's forward direction: negative left, positive right. Elevation is the vertical angle above the listener's horizontal plane. Longitudinal and lateral overhead angles are projections onto different vertical planes and are not interchangeable with true 3D elevation.

The camera changes only the view. Linked pairs mirror about the room centre even when the listener is offset. Cabinet shapes and coverage overlays are schematic.

## Sound speed and enclosure

Physical assumptions include the speed of sound, an optional dry-air temperature estimate and the option to use a separate commissioning speed. Reports record the selected settings. Use consistent propagation assumptions when comparing alternatives.

Acoustic analyses use the physical enclosure if its override is enabled; otherwise they use the working dimensions. The front offset maps working-space coordinates into the enclosure. A different enclosure does not move the designed speakers.

## Equipment output and reserve

Output estimates combine equipment ratings, listening distance, mounting and the selected operating target. The target includes monitoring level and required headroom. Reserve is estimated available continuous output minus target output.

Manufacturer specifications may describe different signals, crest factors, distances, spaces and durations. Normalisation makes its assumptions explicit but does not replace a manufacturer's verified performance data. A small positive reserve is not a guarantee of real-world headroom.

Passive-system estimates also depend on sensitivity, load and amplifier rating information. Missing ratings remain unavailable. Bridging consumes two amplifier channels per load. Equipment quantities describe physical units, not just logical channel groups.

## Modes and pressure display

Mode frequencies and pressure patterns describe an ideal rigid rectangular room. Axial modes vary along one axis; tangential modes along two; oblique modes along three.

The volume and slices display a normalised single-mode pressure field. Amber and cyan represent opposite pressure phase, not positive and negative quality. The listener magnitude is not calibrated SPL, and the plot does not model actual damping or construction.

Tone playback reproduces the selected frequency through the browser's audio output. Digital dBFS level is not room SPL. Playback is not a calibrated measurement or a hardware test.

## Listening-area response

The analysis sums complex source pressures using a damped rectangular modal model. Sources include the selected subs, idealised L/R mains or both. Gain, delay, polarity, low-pass and entered hardware latency affect the model. The combined source option assumes correlated drive signals.

One entered modal decay applies across the model. The displayed analysis covers 20–200 Hz. Mains are ideal reference sources without manufacturer low-frequency roll-off or mains crossover modelling. Treatment, directivity, room correction and irregular geometry are not included.

Each grid point is evaluated before an energy average is calculated across seats. The map shows level relative to that average at the selected frequency. The response envelope and spread metrics describe seat variation, not confidence or absolute quality. Levels are relative model values, not calibrated SPL or a speaker-output prediction.

Points outside the enclosure or within 0.5 m of a source are excluded and counted. Keep room, source drive and decay assumptions consistent when comparing placement changes. Verify promising layouts with measurements.

## Reflections and boundary comparison

First-order paths use the selected source, receiver and a single rectangular boundary. The comb response combines direct and reflected components using the chosen delay and amplitude assumptions. Geometric amplitude includes path attenuation and a surface amplitude coefficient; manual amplitude is also available.

Boundary comparisons use each selected speaker-to-boundary distance, with empirical low-frequency and cabinet terms. These estimates do not account for all simultaneous boundaries, full directivity, treatment or construction. A calculated cancellation frequency is a planning clue, not a prediction of its measured depth.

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

Ratio maps compare actual and trial dimensions with sampled proportion regions and a geometric boundary. Trial dimensions leave the current room unchanged. Classification is a screening aid and does not include speaker/listener placement, construction or treatment.
