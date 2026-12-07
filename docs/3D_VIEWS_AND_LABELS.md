# 3D views, coordinates and speaker labels

Use [Place and inspect speakers](USER_GUIDE.md#place-and-inspect-speakers) for the controls.

## Orientation

X is measured from the room centre line, negative on the listener's left. Y starts at the front wall and increases towards the rear. Z is height above the floor. Left/right labels are always listener-relative, facing the front wall.

| Camera | Looking direction | Apparent left/right |
| --- | --- | --- |
| Rear, the default | Towards the front wall | Listener-left appears screen-left. |
| Front | Towards the rear wall | Listener-left appears screen-right. |
| Side | Across the room from the left wall | Front appears screen-left. |
| Top | Down onto the plan | Front is at the top; listener-left is at the left. |
| Corner | Oblique overview | Read the front/rear wall cues. |

Orbiting changes the camera only. Fit frames the current room without resetting the viewing direction.

## Selection and movement

Leader lines connect displaced labels to their own acoustic centres. Clicking or dragging a label acts on that cabinet. Linked pairs mirror about the room centre; crossing the centre changes left/right identity and selection follows the moved cabinet. Independent numbered subs keep their unit IDs.

Use Move speakers for X/Y dragging, with Shift-drag for height. Top and side plans provide direct position editing. Coordinate and angle fields provide precise placement. Measurement records remain attached to logical channel names, so check them after physical changes.

## Hobart example

Hobart music studio is a 7.1.2 example at 7.45 × 5.45 × 2.60 m: seven ear-level channels, one subwoofer and two top-middle channels. Load it using Project → Example Rooms. Existing saved projects retain their geometry until explicitly replaced or edited.

Cabinet meshes and optional coverage overlays are schematic. They do not predict diffraction, directivity or measured response.
