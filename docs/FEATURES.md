# Room Designer features and limits

| Workflow | Features |
| --- | --- |
| Room design | Metric/imperial dimensions, listener position, 18 examples including 2.2 stereo, polygon/grid editing, two-axis ceiling slopes, pitched roofs with offset ridges and independent hip ends, XYZ/angle placement, wall/flush attachment and independent channels. |
| Visualisation | Top, side and interactive 3D views; elevated Rear default; labels, paths, optional coverage, camera choices, expansion and PNG export. |
| Equipment | Included catalogue, custom ratings, specification conversion, speaker/amplifier assignment, power/headroom estimates and quantities. |
| Acoustics | Analytical rectangular modes; 3D FEM irregular/sloped modes, pressure volumes, tones and source/seat coupling; finite-surface reflections. Rectangular ratio and boundary heuristics remain available. |
| Measurements | Commissioning checklist, RT60 readings and statistics, frequency/level text import, measured arrivals and individual/paired added delay. |
| Comparison | Complete A/B snapshots, measured overlays and differences, optional level matching, layout, RT60 and modelled bass views. |
| Response graphs | Zero reference, detail scale, expanded view, pointer/touch readout and keyboard inspection. |
| Projects | Browser autosave, Undo/Redo, complete JSON backup, CSV output and printable report/PDF. |

## Limits

The geometry model supports a simple concave or convex floor polygon, vertical walls, a flat floor and a ceiling tilted in both directions or a pitched roof with one straight ridge and optional hip ends. Numerical results require mesh refinement. Multiple intersecting ridges/valleys, interior obstacles and connected spaces are not supported. It does not simulate treatment, construction, full loudspeaker directivity, room correction or all interacting reflections. Model levels are relative and tones are not SPL-calibrated. Equipment estimates depend on rating conditions. Frequency-response text import is not phase analysis or native measurement-session import. No DSP or playback hardware is configured.

Dolby reference retains selected calculation conventions for comparison. It is not complete standards coverage, official Dolby validation or certification. See the [calculation reference](CALCULATIONS.md) for profile-specific limitations, and the [user guide](USER_GUIDE.md) for operating instructions.
