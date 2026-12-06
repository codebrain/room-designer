# A/B measurements, independent subs and listening-area analysis

Version 3.2.0. All state remains in the browser and the complete exported project JSON. No backend, remote measurement service or hardware control is required.

## A/B workflow

1. Arrange the room, enter RT60 measurements and optionally import the current spectrum under Commissioning.
2. Open A/B compare and Capture current as A. A contains the complete design and current measurements.
3. Make an alternative design and Capture current as B. Alternatively import a measurement directly into either slot; an empty slot first captures the current design.
4. Compare measured frequency/SPL overlays or B−A, measured RT60 means, speaker positions and idealised modelled bass at each saved main listener.
5. Restore A or B to resume work. Both saved slots remain available. Restore, capture, clearing and imports support Undo/Redo.

Capturing replaces that slot with the current project; use Undo to reverse an accidental overwrite. Slot names and timestamps identify the records. UTC capture times are explicitly labelled. Snapshots exclude the A/B container itself, preventing recursive project growth. JSON import validates both snapshots independently and rejects nested comparisons.

Response input supports REW-style numeric frequency/magnitude exports, optional ignored extra columns, comma/semicolon/tab/space delimiters and comment/header rows. Duplicate frequencies keep the last valid row. Up to 10,000 sorted points are retained with both endpoints preserved. Data are frequency in Hz and level in dB. Impulse responses, phase analysis and native .mdat parsing are not part of this release.

Measured comparison uses only the overlapping interval within 20 Hz–20 kHz. Values are linearly interpolated in log frequency onto 241 equally log-spaced samples. Optional level matching adds the mean A−B difference over those samples to B, in both the overlay and difference display. The displayed offset and CSV make this explicit. Mean, RMS and maximum absolute differences use those samples. No extrapolation, invented calibration or automatic quality judgement is performed. Measurements made at different levels, channels or microphone positions require informed interpretation.

## Independent subwoofer units

LFE and BM groups retain their equipment assignments and logical group identity. An `independentPositions` map keyed by unit ID stores physical coordinates. Converting to independent mode preserves the expanded shared/mirrored positions. Numbered sub IDs stay attached to their units when crossing the room centre; linked L/R speaker pairs retain the existing side-following behaviour.

Independent mode supports XYZ entry, top/side keyboard movement, plan dragging, 3D XY/height dragging, cancellation, Undo/Redo and JSON. Count changes preserve existing units by order, rename the one-unit LFE case consistently and remove orphan settings. Retained units keep independent positions and signal settings when the base layout is regenerated. Switching back to shared or mirrored positioning uses the first unit as the reference; Undo restores the previous independent positions.

Per-unit listening-analysis settings are gain −30…+12 dB, delay 0…100 ms, polarity ±1, second-order Butterworth low-pass 20…300 Hz, and inclusion. Hardware latency is also included in the model. These settings are separate from physical output/headroom estimates and commissioning measured arrivals; no DSP hardware is controlled. Equipment selection remains group-wide. Independent units have no N-unit cluster gain added to each unit, and paired commissioning leaves their arrivals individual.

## Listening-area model

The grid has 3, 5 or 7 points on each axis, centred on the main listener at their ear height. Coordinates use metres internally; UI dimensions follow the project units. Points outside working/acoustic bounds or less than 0.5 m from a source are reported and excluded. An invalid main point stops the model with an explanation. The acoustic enclosure front offset is applied once to both source and receiver coordinates.

For mode indices `(nL,nW,nH)`, the cosine eigenfunction is:

`phi = cos(nL*pi*Y/L) * cos(nW*pi*(X+W/2)/W) * cos(nH*pi*Z/H)`.

The response sums `epsilon * phi(source) * phi(receiver) / (fn² − f² + j*f*3*ln(10)/(pi*T))`, where epsilon is 2 for each nonzero modal axis and 1 for each zero axis. The uniform `(0,0,0)` chamber term is included. The common scale `c²/(pi*V)` refers the Green-function magnitude to one nominal monopole at 1 m in free field. `T` is one explicitly entered modal decay assumption; it is not inferred as frequency-specific damping from the RT60 table.

Each source is multiplied by its complex gain/polarity/delay/filter response before source summation. The sub low-pass is `1 / (1 − (f/fc)² + j*sqrt(2)*f/fc)`. Delay uses `exp(−j*2*pi*f*delay)`. Mains, when selected, are ideal unity reference sources with entered hardware latency: no catalogue LF roll-off, mains crossover, directivity or EQ is modelled. “Both” assumes correlated equal reference input to the selected mains and subs; it is not a representation of LFE programme routing or a bass-management processor.

Modes are retained to a spherical frequency cutoff `min(400 Hz, c*20/(2*largest_dimension))`, with at most order 20 per axis and 5,000 modes. The model requires a cutoff of at least 250 Hz to display its 20–200 Hz band. Exceeding these bounds produces an explicit unavailable result. The response grid has 97 log-spaced samples plus the selected map frequency. Whole-band mean/largest spread use only the fixed 97 samples so that changing the map frequency does not change those statistics; narrow extrema between samples may be missed. Reported “largest spread” means the largest sampled point-to-point spread, not a continuous-band bound.

The model is a truncated rectangular expansion with uniform damping, not a calibrated SPL, headroom, treatment or construction prediction. Real rooms have frequency- and mode-dependent losses. Near-source convergence, boundary assumptions and omitted modes limit accuracy; confirm decisions using real measurements. This implementation has independent invariants and reference equations, but has not been numerically certified against REW or measured rooms.

At each listening point, source pressures add coherently. Across listening points, the area average is an **energy average**, `10*log10(mean(10^(level/10)))`. The shaded band is the minimum–maximum response across points. The heat map shows each point relative to the area energy mean at the selected frequency; colours saturate at ±12 dB. Neither a small seat spread nor a lower response level alone establishes a better design.

## Undo and Redo

Completed project changes are recorded as full state transitions, including A/B slots and selected speaker. A new edit clears Redo; identical transitions do not. Undo and Redo restore full project state, save it and redraw the workspace. A drag is one transition on release; cancelling it records nothing. Failed mutations restore the pre-edit project.

Shortcuts: Ctrl/Cmd+Z; Ctrl/Cmd+Shift+Z; Ctrl+Y. Focused inputs/textareas/contenteditable regions retain native draft undo, and open dialogs keep draft editing isolated. Up to 50 previous states are kept within a 16-million-character budget, retaining at least the latest Undo. History is in-memory and resets on reload. Saved A/B snapshots and exported JSON survive independently of that history.

## References and checks

- [REW room simulator](https://www.roomeqwizard.com/help/help_en-GB/html/modalsim.html): multi-source and multi-position rectangular-room workflow; this is an independent implementation.
- [Rindel, 2015: Modal Energy Analysis of Nearly Rectangular Rooms at Low Frequencies](https://odeon.dk/pdf/A25-ActaAcustica_101_2015_Rindel.pdf): modal response framework and cosine normalization; this release uses a simpler explicitly assumed uniform damping model.
- [REW measurement import](https://www.roomeqwizard.com/help/help_en-GB/html/dataimport.html): frequency-response text and impulse-response data are distinct.

Automated checks cover independent snapshots/JSON validation, logarithmic interpolation and offsets, parser bounds, independent sub movement and 3D cancellation, count/layout migration, no per-unit cluster boost, individual commissioning, grid bounds, modal normalization, a closed-form uniform-mode response, source/receiver reciprocity, +6.0206 dB for two identical colocated sources, opposite-polarity and odd-mode cancellation, Butterworth cutoff/phase, delay, energy averaging, enclosure offsets and complete-state Undo/Redo.
