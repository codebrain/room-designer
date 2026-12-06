# 3D views and channel labels

Room Designer 3.0.1 · 6 December 2026.

## Coordinates and viewing direction

Channel left/right is defined at the listener, facing the front wall. X is negative toward the left wall and positive toward the right wall. Y runs from the front wall (0) toward the rear; Z runs upward from the floor. Stored coordinates are in metres, including in imperial projects.

The model's X/Y/Z axes form a left-handed spatial frame. The former projection used a right-handed camera basis, so rotating the camera could not reproduce both axes of the 2D plan. The projection and inverse picking now use the same basis as the model. Channel names and saved coordinates are not swapped to compensate for the camera.

| View | Camera position and direction | Elevation | Interpretation |
| --- | --- | --- | --- |
| Rear (default) | Rear wall, looking toward front wall | 34° | Listener-left appears screen-left |
| Front | Front wall, looking toward rear wall | 32° | Listener-left appears screen-right, as expected from this direction |
| Side | Left wall, looking toward right wall | 32° | Front is screen-left; rear is screen-right |
| Top | Above room, facing toward front | 89.5° | Front at top, listener-left at left, matching 2D plan |
| Iso | Rear corner, looking into room | 34° | Oblique overview |
| Fit | Current viewing direction | Preserved | Frames room without resetting orientation |

Arbitrary orbit can reverse the apparent screen order. Front and rear wall cues and the listener-relative explanation remain visible. Preset buttons show the selected view; orbit clears that indication.

## Label association and selection

Previously, collision offsets moved text without leader lines or corresponding hit boxes. Clicking a displaced height label could select its opposite-side cabinet. Each label now retains its channel identity, projected acoustic centre, text bounds and hit box. Leaders and anchor dots make the association visible. Layout avoids other labels and cabinet centres, prioritising the selected channel.

Clicking a label selects that channel. Dragging it preserves the original grab offset so a cabinet does not jump to the displaced text. Linked pairs continue to mirror about room centre. Shift-drag changes height; pan, zoom, coverage, paths, expansion and PNG output remain available.

| Group | Channel IDs |
| --- | --- |
| Mains / centre | L, R / C |
| Front wides | Lw, Rw |
| Side surrounds | Ls, Rs; Ls1, Rs1; Ls2, Rs2 |
| Rear surrounds | Lrs, Rrs; Lrs1, Rrs1; Lrs2, Rrs2 |
| Top front / middle / rear | Ltf, Rtf / Ltm, Rtm / Ltr, Rtr |
| Front / rear heights | Lfh, Rfh / Lrh, Rrh |
| Bass management | BM1, BM2 (numbered mirrored pair) |
| LFE | LFE or LFE1…LFE6; original shared-position groups retain that arrangement |

The Hobart music studio **7.2.2 demo** has seven ear-level channels, LFE1/LFE2 at two mirrored positions and Ltm/Rtm overheads. Its subwoofer arrangement is explicitly stored as `mirrorPair: true`; legacy projects without that flag retain shared reference coordinates. The inspector lets a two-unit LFE group choose either arrangement. Mirrored separated units use the uncoupled group estimate by default; this remains a simplified output estimate, not a phase/interference simulation.

Version 3.1.0 makes channel identity follow room side during dragging, coordinate editing and keyboard movement: a dragged right cabinet becomes the left channel after crossing X=0, and its partner becomes right. Selection follows the dragged cabinet. Existing crossed imports are retained and flagged until moved/edited. Pairs remain symmetric about **room centre**, including when the listener is laterally offset.

## Verification

Regression tests cover generated, source-placed and imported groups, metric/imperial conversion, camera directions, inverse picking, all optional label identities, overlapping LFE centres and mirrored main/subwoofer dragging. Label tests exercise every preset at narrow and wide canvas sizes. Native Excel execution is not required for these browser projection and selection checks and was not performed.
