> Version 3 engineering update: see [ENGINEERING_METHODS.md](ENGINEERING_METHODS.md) and the in-app Methods & improvements ledger for current choices, conversion fixes and remaining limits. This inventory does not imply identical results or executed native VBA.

# Workbook feature coverage and acceptance gate

Reference: supplied DolbyAudioRoomDesignTool_v6.9.0_HE+Music.xlsb. The audit inspected all 22 worksheets, 33 recovered VBA modules, 225 procedures and 131 bound drawing controls. The app reproduces functional workflows in browser controls; it is not an Excel/VBA runtime.

| Source workflow | Browser implementation | Status |
| --- | --- | --- |
| Room Information E5:E22 | Application, target, ID, structured address, contact and date | Ported |
| Default / Advanced / Music | HE and Music presets; all advanced tools accessible | Browser equivalent |
| Design Creation geometry | Five original layouts, optional arrays/heights/BM, listener, units, original automatic formula dependencies, circular layout, XYZ/angle/plane entry and linked lateral angles | Ported |
| Speaker and amplifier selection | Original catalogue, custom entries, mounting, active/passive checks and bulk assignment | Ported |
| Alternate equipment entry | Distance/pair/space/SPL/crest conversion, voltage sensitivity, entered or derived continuous power, amplifier bandwidth and burst references | Ported |
| Targets and capacity | Continuous SPL, monitoring/headroom/surround/LFE targets, EXP/BM offset, passive basic/advanced feedback, bridging/interpolation and channel/unit quantities | Ported |
| Design Feedback Table B4:N193 | 190 rules, dynamic thresholds/messages, filtering and source references | Ported; cached decisions agree |
| VisualizationCalc / charts | Top/side editing and perspective 3D with browser controls, expanded viewport and PNG | Browser equivalent |
| Theoretical and axial modes | Mode classes/relative strengths, modal schedule, axial pressure patterns and speaker/listener overlays | Ported |
| Physical room and offset | Acoustic enclosure may differ from the working layout | Ported |
| Twin boundary investigation | Source LF/cabinet transfer and reflectivity with selectable speaker/boundary, cutoff and width | Adapted: each curve uses its physical distance |
| Floor/ceiling bounce and custom delay | Six image-source paths/nulls, selected reflection or custom-delay comb response | Ported |
| Salford/Bolt room ratios | Original 28,854 samples, 90 Bolt vertices, two normalisations and independent trial room | Ported |
| Commissioning checklist | Original 18 items, saved state, report and undoable reset | Ported |
| RT60 and comparison | Twelve rows; per-band means; source/ITU references and source confidence/highlights | Ported |
| Propagation delays | Measured milliseconds/distance, hardware latency, individual and paired/normalised schedules | Ported |
| Design printout | Printable report/PDF, schedule CSV, JSON backup and PNG | Browser equivalent |
| Saved HE/Music 6.x input | XLSB/XLSX cached values, custom models, layout, metadata, sparse RT60 rows, room overrides, checklist and arrivals | Adapted; real populated round trips pending |
| Sheet protection, visibility and refresh | Browser navigation, dialogs, live recalculation, search and undo | Browser equivalent |
| Legacy 5.3 / cinema / multiway routines | Required source workbooks and equipment sheets are absent | Not claimed as supported |
| Old Office/XML/email integrations | Browser JSON/CSV/print replace workbook-dependent external operations | Different output |

## Completed checks

All 380 source cached rule applicability/condition results agree. All 21 active cached position coordinates agree; five-layout metric/imperial consistency is checked. Inactive H22/H24 caches differ from their formulas and are not treated as design references. Seven boundary transfer values, including smoothed high-frequency reflectivity, agree. Fifty tests also cover dynamic rules, inverse normal reference values, source statistical conventions, paired delays, acoustic overrides, equipment conversions, safe saved-value imports and perspective 3D picking/dragging.

The original source XLSB parser was exercised directly. The supplied template has blank dimensions/equipment and is correctly rejected as a populated project until valid dimensions are entered, calculated and saved.

## Native Excel acceptance gate

A zero-loss equivalence claim requires populated reference workbooks recalculated in Microsoft Excel. Native Excel is not available in this environment. Test all five layouts, metric/imperial units, HE/Music, EXP, active/passive/mixed custom models, individual/bridged/burst amplifiers, clustered/distributed LFE, extra arrays/heights/BM, automatic and manual coordinates, source statistical settings and measured time/distance delays. Include threshold-edge cases and missing amplifier endpoints.

Compare positions, spatial/plane angles, source feedback IDs/messages, target/capacity/power results, RT60 means/bounds and each delay schedule. Exercise actual 6.x imports and complete JSON backups; review CSV and print/PDF outputs. Keep intentional differences separate from regressions. Do not silently declare legacy 5.3 or cinema-only features equivalent without their actual source workbooks.

## Source conventions and explicit differences

- Design acoustics default to 343 m/s, commissioning 340 m/s; the specialist boundary transfer uses 344 m/s.
- Source RT60 mode uses the first 10 rows for sample SD/n, all entered rows for mean, z = NORM.S.INV(level), and bounds rounded to 0.01 seconds. It is not a conventional two-sided interval; the alternative is labelled.
- Source _12b has separate 1 and 7142 arguments in AND; this quirk is retained.
- Source position X is left-positive; imported coordinates are flipped to the app’s right-positive convention. Internal geometry always uses metres.
- The second source boundary curve uses a fixed path term. The browser uses both chosen physical distances consistently.
- Missing amplifier endpoints remain unavailable, rather than being treated as zero in fallback estimates. Exact endpoints and the source interpolation cap are preserved.
- Passive power derived from maximum SPL keeps the source raw-SPL path by default; corrected normalised-SPL derivation is an explicit option.
- Import reads last-saved values, never VBA/formulas. Unknown models are reported. It does not preserve arbitrary workbook edits, chart formatting or legacy Office automation. JSON is the complete browser backup.
- Ratio classification uses nearby original samples, not an invented continuous optimisation score. Cabinet sizes are schematic; coverage appears only where data exists.
