# Engineering methods

For user instructions, see the [user guide](USER_GUIDE.md). The [calculation reference](CALCULATIONS.md) explains the meaning and limits of each result.

## Profiles and precision

New projects use Engineering methods. Dolby reference is available for selected comparison conventions. The internal setting values are retained for saved-project compatibility; the interface, reports and exports identify the user-selected profile.

| Area | Engineering methods | Dolby reference |
| --- | --- | --- |
| Propagation | Entered sound speed, with optional separate commissioning speed. | Analysis-specific constants: 345 / 343 / 344 / 340 m/s for modes / reflections / boundary response / commissioning. |
| RT60 mean uncertainty | All valid readings; sample SD; two-sided Student t coefficient with n−1 degrees of freedom. | First ten rows for SD/count, all-row mean, one-sided normal coefficient and bounds rounded to 0.01 s. |
| Reading review | Separate 1.5 × IQR fences; no automatic exclusion. | Legacy confidence-based review highlights, labelled as a comparison convention. |
| Geometry guidance | Full-precision angles. | Whole-degree angle inputs to the reference checks. |
| Amplifier margin | Available power compared with the exact requirement; rounded watts separately as purchasing guidance. | Comparison against the rounded-up requirement. |
| Boundary response | Complex magnitude of direct and reflected components at the selected physical distance. | Real-component transfer convention at the selected physical distance. |
| Intermediate amplifier ratings | Explicit interpolation estimates; unrated endpoints remain unknown. | Exact reference load choices where applicable. |

## Consistent physical state

The selected physical enclosure drives modes, ratios, reflection paths and RT60 references. Speaker layout coordinates remain in the working space. The front offset is applied once when mapping source and receiver positions into the enclosure.

Reflection delay, amplitude, null and spacing readouts use the same effective state. Reports and CSV use the selected alignment mode. A measured arrival replaces a channel's propagation/latency estimate.

## Interpretation limits

Dolby reference is a selected comparison profile, not complete Dolby standards coverage or official approval. Ideal rigid-boundary analytical/numerical models, generic rating conversions and first-order reflections do not establish measured-room accuracy. Manufacturer test conditions remain material assumptions. Main-source roll-off, mains crossovers, treatment, full directivity and room correction are not included in listening-area analysis.

## Response plotting

Graphs retain the underlying numeric data and units. Include zero shows a true zero reference; Fit curves changes only the vertical display range. Cursor values interpolate along log-frequency plot segments, do not extrapolate and do not bridge missing readings. Expanded views use the same data and frequency domain. Printed reports omit interactive controls.
