# Version 3.4.0 release checks

7 December 2026.

## Scope

- User-focused README, task-based user guide, calculation reference, installation and development instructions. Static HTML help is included in the app, with matching Markdown sources and generated-page/link checks.
- GitHub source icon and README link to the public Pages site. Example Rooms naming, an added 2.2 stereo example, and the updated 7.1.2 Hobart demo at 7.45 × 5.45 × 2.60 m.
- Shared response graphs for measured traces, A/B, listening-area results, comb filtering, boundary response and RT60. Include-zero and detail scales, expanded view, pointer/touch tooltips and keyboard inspection retain original data and units.
- Plain-language design feedback and Dolby reference naming with explicit model/profile limits. Existing saved-project settings and identifiers remain compatible.

## Checks

- 145 automated tests cover existing models and interactions plus zero-preserving plotting, log-frequency cursor interpolation, no extrapolation or gap bridging, min/max and seconds readouts, expanded-data integrity, RT60 envelopes and boundary graphs.
- Syntax, JSON, generated help, documentation links/anchors, portable static dependencies and whitespace checks pass.
- Browser checks cover guide navigation, Example Rooms and 2.2 loading, the updated Hobart demo, workspace navigation, graph expansion, explicit close and Escape, pointer/keyboard values, listening-area bounds and detail scale, boundary and RT60 controls, A/B capture/bass graphs, profile switching with Undo, and plain-language feedback/report text.

## Practical limits

Automated equation and interaction checks do not establish measured-room accuracy. Physical mobile-device operation and calibrated audio playback are not validated. The supplied archive can update an existing GitHub Pages repository; publication to that external repository must be completed through its normal workflow.
