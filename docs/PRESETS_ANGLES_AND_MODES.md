# Presets, speaker angles and modal exploration

Room Designer 3.1.0 · references checked 6 December 2026.

## Preset scope

17 presets include dedicated 2.0/2.1 stereo rooms, 5.1/7.1 surround, common overhead Atmos configurations, a physical dual-sub 7.2.4 variant, the 7.2.2 Hobart demo, compact example, source HE/Music defaults and blank room. Generic presets have no selected equipment or inherited measurement records. The original source-automatic-placement configurations and reference presets remain available.

Two physical subwoofers can reproduce one LFE programme channel. The app's two-sub layouts provide two mirrored physical cabinet positions, not a second independent LFE signal path or a full bass-management routing simulation.

## Position identity

All linked-pair moves use one shared position helper. The first member occupies negative room X and the second positive room X. Crossing X=0 changes the dragged cabinet's channel identity; X=0 retains its last side. Shared-position LFE clusters and individual channels do not relabel. Cancellation restores selection/preview; a completed move remains one Undo step. Stored/imported crossed pairs are not silently migrated. Saved measured arrivals remain attached to logical channel names and should be rechecked after physical moves.

## Azimuth audit and references

Horizontal azimuth is calculated with `atan2(speaker.x − listener.x, listener.y − speaker.y)`, relative to the listener. The display uses − left / + right, 0° front and ±180° rear. Some source diagrams use opposite signs, so comparisons use magnitudes plus physical sides. Directly overhead/coincident positions have undefined horizontal azimuth, displayed as unavailable. Historical source rules retain their unsigned magnitude input.

| Position | Professional mix-room reference | Home overhead-layout reference |
| --- | --- | --- |
| Centre | 0° | 0° |
| Main L/R | 30° ideal; 20–45° | 22–30° |
| Single surround pair | 110° ideal; 90–120° (5.1.4 appendix) | 110–120° |
| Side pair with rears | 100° ideal; 90–110° | 90–110° |
| Rear pair | 135° ideal; 120–160° | 135–150° |
| Wide pair | Prose: 15–20° beyond main; Figure 4: 15–25° | 50–70° in 9.x overhead guide |

The professional wide references disagree within the same current article. The app identifies the 20–25° difference as a source-review region; it does not invent a single hard rejection threshold. Professional sides and rears also need ≥30° separation.

Professional optional arrays use LS1 70–95°, LS2 105–130°. A two-speaker rear array uses LRS + LRS2, with LRS2 135–160°. A three-speaker rear array uses LRS1 135–145° and LRS2 150–160°. Adjacent spacing/clearance recommendations are stated in the notes. Extra front/rear height arrays use vertical separation and alignment, not an invented azimuth range.

Overhead recommendations are projected plane angles. For a professional four/six-overhead arrangement: side-view longitudinal 45° ideal, 30–55°; rear-view lateral 45° ideal, 45–55°. Top middle aligns between the front/rear overheads. Home top front/rear diagrams use side-view 30–55° / 125–150° from forward horizontal; two-overhead top middle uses 65–100°, while six-overhead top middle uses 70–110°. These are not horizontal azimuth or the true three-dimensional elevation angle.

Sources:

- [Current professional mix-room design guide, including Figure 4](https://dolby.my.site.com/professionalsupport/s/article/How-to-Design-a-Dolby-Atmos-Mix-Room)
- [Professional 5.1.4 appendix](https://dolby.my.site.com/professionalsupport/s/article/5-1-4-Speaker-Placement-for-Dolby-Atmos-Mix-Rooms)
- [Professional speaker arrays](https://dolby.my.site.com/professionalsupport/s/article/Designing-a-Dolby-Atmos-Mix-Room-With-Speaker-Arrays?language=en_US)
- [Home setup guide index](https://www.dolby.com/about/support/guide/speaker-setup-guides/)
- [7.1.2 direct-overhead diagram](https://www.dolby.com/siteassets/about/support/guide/setup-guides/7.1.2-overhead-speaker-placement/7_1_2_overhead_speaker_setup.pdf)
- [9.1.6 direct-overhead diagram](https://www.dolby.com/siteassets/about/support/guide/setup-guides/9.1.6-overhead-speaker-placement/9_1_6_overhead_speaker_setup.pdf)

Preset room dimensions are illustrative. Selecting a layout or meeting an angle range does not certify a room. Stereo 30° is an app starting point; the home front-speaker range is not presented as a separate Dolby 2.0 certification rule.

## Modal field and tones

The frequency solver and pressure field use the physical acoustic enclosure. Modal indices `(nL,nW,nH)` correspond to length, width and height; the app's spatial X axis is across width, Y along length and Z height. This distinction is explicitly tested.

The normalised rigid-boundary eigenfunction is:

`p(X,Y,Z) = cos(nL π Y/L) × cos(nW π (X+W/2)/W) × cos(nH π Z/H)`.

Amber and cyan show opposite signs/phase of this spatial pattern. The field is a single eigenmode; its normalised magnitude at the listener is not measured SPL or a complete frequency response. It has no damping, source excitation, treatment or irregular-boundary solver. Volume rendering and three movable orthogonal slices sample the same analytic field.

Tones are sine waves at the selected modal frequency, with soft onset/stop and a quiet default. Digital output is uncalibrated. The generator is created only after Play, rejects values outside 20–300 Hz and −60 to −18 dBFS, cancels pending starts on Stop, and closes when the explorer is removed. No audio or room data is transmitted.

Interaction ideas were researched from [AMROC](https://amcoustics.com/tools/amroc) and its [documentation](https://amcoustics.com/tools/amroc-pro/doc). This app independently implements rectangular-room mathematics and rendering; it does not include AMROC source code or its non-rectangular FEM engine.
