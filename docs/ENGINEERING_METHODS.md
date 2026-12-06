# Engineering methods — revision 2026.12

Preserve useful design workflows and improve documented methods, rather than reproduce every workbook quirk. A conversion defect is distinguished from an intentional method change. Numerical differences alone do not prove that either implementation is better.

New projects use the engineering profile. Existing projects retain saved statistics and propagation choices until explicitly changed. Imported workbooks and workbook presets start in reference mode. Changes can be undone. JSON, reports and CSV record the selected settings.

| Area | Engineering behavior | Reference or retained behavior |
| --- | --- | --- |
| Sound speed | One entered speed for modes, reflections, boundary transfer and, by default, commissioning; explicit commissioning override and optional dry-air temperature estimate. | Source constants: 345 / 343 / 344 / 340 m/s respectively. These are conventions, not inherently errors. |
| RT60 mean uncertainty | All valid readings, sample SD and two-sided Student t coefficient with n−1 degrees of freedom; unrounded interval. | First ten rows for SD/count, all rows for mean, one-sided normal coefficient and bounds rounded to 0.01 s. The previous all-reading normal-z method is also selectable. |
| Reading review | Separate range and 1.5 × IQR review fences. No automatic exclusion. | Original CI-based highlights retained as a labelled legacy convention. |
| Amplifier margin | `10 log10(P_available / P_required_exact)`; rounded watts separately as purchasing guidance. Interpolation is labelled an estimate. | Compare against the source rounded-up requirement. |
| Intermediate-load burst reserve | Conservative maximum of neighboring endpoint assumptions. Unrated power endpoints remain unknown. | Exact 2/4/8 Ω lookup; other loads use the source 16 Ω column. |
| Geometry guidance | Precise angles reach source-derived rules. | Whole-degree inputs for comparison. |
| Reflection strength | Point-source direct/reflected distance ratio × surface amplitude coefficient; manual override and custom delay available. | Reference defaults use surface coefficient 1. Chart/readouts share the selected physical path in both modes. |
| Boundary response | Complex magnitude of direct/reflected components, with selected distance for each curve. | Original real-component transfer remains selectable. Source empirical LF/cabinet terms remain heuristics. The fixed second path is not emulated. |
| SPL-derived passive power | Normalized peak SPL minus the explicit source 6 dB peak/continuous convention, converted against normalized sensitivity; keep precision. | Raw-SPL calculation remains selectable. |
| Equipment assumptions | Retain raw test inputs and expose assumptions; generic corrections remain estimates. | Screen1-Way source +2 dB applies only to original reference models. Engineering uses the stored rating and declares the convention difference; this is not a verified manufacturer-rating correction. |

## Conversion defects repaired

- The RT60 shaded band uses separate source lower/upper equations, rather than one reference RT as both 500 Hz bounds.
- Guidance uses the effective enabled speaker configuration and entered setback.
- Reports use the physical enclosure for acoustic ratios and modal summaries; working dimensions are separately labelled.
- Report and CSV applied-delay columns follow individual or normalized-pair selection.
- Reflection chart, delay, first cancellation and comb spacing derive from one effective state; custom inputs are retained separately.
- Empty self-closing XLSX cells no longer consume the following populated cell. Saved Basic/Advanced and setback settings are imported.
- Speaker and amplifier bulk resets are separate; amplifier reset also clears bridging.

## Numerical examples

- Readings 0.20, 0.21, …, 0.31 s: n = 12, mean = 0.255, SD = 0.0360555128. The 99% two-sided t coefficient is 3.1058065155; mean interval **0.2226737409–0.2873262591 s**. Several observations fall outside this interval without being outside the IQR review fences. Mean uncertainty is separate from individual-reading acceptability.
- At 8 × 5.625 × 2.7 m (121.5 m³), source 500 Hz reference limits are **0.1645915004–0.3518595243 s**. The single volume-derived reference is **0.2667669978 s**. All 14 source envelope bounds and all 135 shared modal frequencies within 20–300 Hz have retained recalculation fixtures.
- Exact requirement **20.0474893451 W**, available **20.5 W**: engineering reserve **+0.0969386973 dB**, purchasing recommendation **21 W**. Source rounded-watt reserve is **−0.1046543368 dB**. A tiny computed positive margin does not guarantee real equipment performance.
- At 8 m length: engineering c = 343 m/s gives **21.4375 Hz**; source c = 345 m/s gives **21.5625 Hz**. The selected convention is recorded.
- Dry-air estimate: `c = sqrt(1.4 × 287.05 × (temperature_C + 273.15))`. At 20°C: **343.2319777 m/s**. Humidity is not included.

## Validation and limits

Tests include 35 independent SciPy t-quantile fixtures, recalculated source RT/mode values, exact-power examples, complex-transfer comparisons, import regressions, rendering contracts, original rule/geometry caches and 3D interactions. Native Excel/VBA is not executed. The real Calc-saved XLSX import witness was rerun successfully and preserves Basic mode and 0.5 m setback.

Browser QA covers the methods dialog, profile selection and Undo, selected reflection/readout agreement and further release checks. Deployment to the user's GitHub repository must still be executed there; local checks cannot certify account settings or an Actions run that has not happened.

Mean confidence assumes suitably independent, representative, approximately normal observations. Related positions/excitation sources may be correlated. IQR fences are descriptive prompts; unusual observations are not automatically bad measurements.

RT60 bands and guidance are planning benchmarks, not certificates. Rectangular/first-order models do not fully simulate treatment, construction, directivity, diffraction or interacting reflections. Boundary and equipment corrections are not manufacturer-specific simulations. Available power depends on test duration, bandwidth, channel count, distortion, impedance behavior and thermal limits.

Legacy 5.3/cinema/multiway sheets, arbitrary formulas/macros, original Excel exports and old Office/XML/email integrations remain unsupported or unverified. Reference mode covers documented conventions, not full workbook equivalence.

## Primary references

- NIST, confidence limits: <https://www.itl.nist.gov/div898/handbook/eda/section3/eda352.htm>
- NIST, box plots and IQR fences: <https://www.itl.nist.gov/div898/handbook/eda/section3/boxplot.htm>
- NASA, sound speed and absolute temperature: <https://www.grc.nasa.gov/www/BGH/sound.html>
- Neumann, monitor measurement definitions: <https://www.neumann.com/en-us/knowledge-base/glossary/glossary-monitors>

Original formulas and saved-value evidence supply workbook-specific conventions and remain distinct from native Excel runtime validation.
