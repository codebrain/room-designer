# Room Designer user guide

Room Designer helps you plan a speaker layout, explore room modes in rectangular or irregular rooms and keep measurements alongside the design. You can start with stereo, build a surround or overhead system, and compare alternatives before settling on a layout.

Start with [Quick start](#quick-start), use [Find a control](#find-a-control) to locate a tool, or jump to [A/B comparison](#ab-comparison) and [Troubleshooting](#troubleshooting).

## Quick start

1. Open **Project → Example Rooms**. Choose **Stereo listening room**, **Stereo with subwoofer**, **Stereo with two subwoofers (2.2)**, a surround/overhead example, or the **Hobart music studio** demo: **7.1.2**, **7.45 × 5.45 × 2.60 m**. Preset dimensions are editable examples, not required room sizes.
2. Open **Project → Project details** and give your room a name.
3. In **Design → Room layout → Room**, choose **m** or **ft**, enter **Length**, **Width** and **Height**, then set **Listener X**, **Listener Y** and **Ear height**. Use **Floor plan & ceiling** for irregular geometry.
4. Select **Top** to check the plan and **3D** to inspect the space. Click a cabinet or its label to open its **Speaker** tools.
5. Move speakers with the drawing or enter exact **X / Y / Z** coordinates. Open **Equipment & output gain** to choose a model, or use **Design → Equipment** for the schedule.
6. Open **Review**, or click the check count near the project name, and work through the flagged items.
7. Open **Compare** and choose **Capture current** in slot A. Make a change, capture B, then compare the results.
8. Click **Export** to save your complete project. Open **Report → Print / Save PDF** when you need a readable design record.

Example Rooms and **New room** replace the current design, including its measurements and A/B slots. Export an existing project before starting another. Undo is available during the current session.

## Find a control

The five main workspaces follow the design process. Smaller tabs select a task within each workspace; disclosure headings reveal secondary settings and tables.

| I want to… | Open… |
| --- | --- |
| Start from a preset or import a saved project | **Project** menu |
| Draw angled walls or slope the ceiling | **Design → Floor plan & ceiling** |
| Change dimensions, units or listening position | **Design → Room layout → Room** |
| Move a speaker, edit angles or choose a model | Select it, then use **Speaker** |
| Read placement or equipment warnings | **Review**, or the header check count |
| Choose speakers and amplifiers for the whole system | **Design → Equipment → Schedule** |
| Review signed angles or count equipment | **Design → Equipment → Speaker angles / Quantities** |
| Explore modal pressure or play a tone | **Analyse → Room modes** |
| Check bass variation across nearby seats | **Analyse → Listening area** |
| Explore a reflection or compare two boundaries | **Analyse → Reflections / Boundary comparison** |
| Try different room proportions | **Analyse → Room ratios** |
| Enter RT60 readings or calibration notes | **Measure → RT60 & notes** |
| Calculate added alignment delays | **Measure → Delay alignment** |
| Import a measured frequency response | **Measure → Spectrum trace**, or **Compare → Import measurement** |
| Save alternatives and compare their results | **Compare** |
| Download a complete backup | Header **Export**, or **Project → Export project JSON** |
| Save a 3D image | 3D **Display options → Save view PNG** |
| Print a design record | **Report → Print / Save PDF** |
| Change physical assumptions or sound speed | **Analyse → Analysis settings → Physical calculation assumptions** |
| Find keyboard help or the active calculation methods | **Help and settings** menu |
| Enlarge a response graph or read a curve value | Graph **Expand** icon; hover/touch the plot or focus it and use arrow keys. |

On smaller screens, the room tools move below the drawing. Tab rows can scroll horizontally. Header icons have descriptive labels and tooltips.

## Set up the room

### Dimensions and listener

Use **Design → Room layout → Room** for the working room dimensions and listening position. Switching between metres and feet converts the displayed values without changing the physical size.

**Listener X / Y** are the listener's plan coordinates and **Ear height** is measured above the floor. The percentage slider moves the listener along the bounding length and constrains it to the actual room. For a standard rectangle, X = 0 is the centre line and Y = 0 is the front wall.

| Coordinate | Origin and direction |
| --- | --- |
| **X** | Zero at the room centre line; negative is listener-left, positive is listener-right. |
| **Y** | Zero at the front wall; increases towards the rear wall. |
| **Z** | Zero at the floor; increases towards the ceiling. |

Left and right always mean the listener's perspective when facing the front wall. The **Front** camera looks back into the room, so the left speaker appears on the right of that image. **Rear** looks towards the front wall and is the default camera.

### Floor plans and sloping ceilings

Open **Design → Floor plan & ceiling**. The grid editor works with a single closed polygon; concave plans such as an L-shaped room are supported.

- **Enter wall lengths:** the first wall is the front, left to right. Each later wall takes a length and an interior angle, default 90°. An inside corner of an L is 270°. Enter or **Add wall** adds it. Select an earlier wall to correct it; later walls keep their lengths and angles. The gap to the start is drawn. **Snap closed** joins the last wall to the start, reports the length and angles that changed, locks every corner, and places the front wall on Y = 0 with the plan centred on X = 0. **Remove last wall**, Ctrl+Z/Cmd+Z and Escape revise or cancel the unfinished chain. The previous room stays until the chain commits.
- **Draw new outline:** click each wall corner, then choose **Close outline**. **Remove last point**, Ctrl+Z/Cmd+Z and Escape revise or cancel the sketch. A clicked outline stays where you clicked.
- **Angles:** every corner shows its interior angle on the plan. A whole number is shown when the angle is within 0.05° of one.
- **Move a locked wall:** drag it, or focus it and use the arrow keys. It slides square to itself and the neighbouring walls change length. That drag does not recenter the plan. The next typed length puts the front back on Y = 0 and the centre back on X = 0.
- **Move a vertex:** drag its handle, or focus it and use the arrow keys. X and Y in the selection panel do the same.
- **Exact entry:** select a wall for its length and bearing. On a locked plan the parallel wall with the greatest overlap takes a length change. Extra width is split left and right. Extra depth is added at the rear. Select a vertex to type its interior angle, or its X and Y.
- **Add a corner:** select a wall and choose **Insert midpoint vertex**. The new corner starts at the middle of the wall. Select a vertex to delete it. At least three vertices remain.
- **Listener rays:** turn on **Listener rays** to show each speaker’s line to the listener, the signed angle from straight ahead, and the plan distance. Select a speaker to type that azimuth and distance. Negative azimuth is the listener’s left. Height stays put, and a linked partner mirrors the move. Dragging the speaker on the plan does the same. **Speaker markers** shows the positions without the rays.
- **Navigate:** scroll to zoom, middle/right-drag to pan and **Fit floor plan** to frame the outline. Focus a vertex/wall and use arrow keys; Shift uses a larger step.

Invalid crossings or ceiling clearances are highlighted and rejected, so calculations keep using a valid saved room. Wall names and IDs persist as the outline is edited. Splitting a wall transfers attached channels to the matching segment without moving them. Detach a mounted channel before removing its wall.

Open the **Ceiling** tab and choose a flat/sloped plane or a pitched roof. For a plane tilted along two independent axes:

| Control | Meaning |
| --- | --- |
| **Front centre height** | Height at the front of the plan's bounding extent, halfway between its left and right limits. |
| **Rise front → rear** | Height change across the full bounding length; positive raises the rear. |
| **Rise left → right** | Height change across the full bounding width; positive raises the right. |

Use both rises together for a ceiling tilted in both planes. The height range, volume and side/front elevations update from the actual polygon. **View in 3D** checks the result. **Make ceiling level** sets both rises to zero. At every corner, clearance must remain at least 0.5 m.

In **Plan → Front direction & symmetry**, set the front rotation and symmetry origin when the monitoring direction differs from the drawing axes. Signed azimuth and linked pairs follow that reference. Coordinate axes remain fixed. Existing independent and mounted channels retain their positions.

For a pitched ceiling, choose **Gable roof** or **Hip roof**, then set **Ridge direction**, **Eaves height**, **Ridge height** and **Ridge offset from centre**. Each end can independently be a gable wall or a hip slope. A hip setback is the horizontal distance from that end to its ridge endpoint. Drag the ridge line sideways to set its offset. Drag an amber end along the ridge to set that hip; dragging a gable end turns it into a hip. Focus an end or the ridge and use arrow keys; Shift moves a larger step. Both ends share one straight ridge. The side and front elevations label every slope that view shows, in degrees from horizontal, plus the eaves and ridge heights. A sloped plane gets the same elevation labels. **View in 3D** shows the actual inner ceiling.

The roof is defined over the floor plan’s bounding rectangle and clipped to the actual polygon. This supports concave outlines beneath one ridge; it does not generate additional valleys for an L-shaped extension. Heights describe the inside ceiling, not the outside roof covering. The solver mesh conforms to the ridge and hip joins.

The supported shape has vertical walls and a level floor. Multiple intersecting ridges/valleys, holes, columns and connected rooms require a later geometry model. The acoustic enclosure override is disabled when applying a custom plan, so its analyses use this physical geometry.

### Layouts and automatic placement

Choose a suitable preset before making detailed edits. A label such as **7.1.2** means seven ear-level speakers, one physical subwoofer and two overhead speakers. Multiple subwoofers do not imply multiple independent LFE programme channels.

The **Channel layout** selector changes the core system. **Auto-place speakers** regenerates its placement around the listener. For general layouts, choose **Circular listening layout**, then set the radius and overhead inset. Automatic placement replaces core coordinates; Undo restores the previous arrangement.

For additional channel groups, open **Design → Equipment → Schedule → Add channels**. Review the resulting positions before using them.

### A different acoustic enclosure

Most users can leave the acoustic enclosure equal to the working room. If your working-space dimensions differ from the physical rectangular enclosure, open **Analyse → Analysis settings → Acoustic enclosure dimensions** and enable the override.

Enter the enclosure dimensions and working front offset. The enclosure is used by acoustic analyses; the speaker layout stays in working-space coordinates. Check that the listener and sources remain inside the enclosure.

### Calculation profiles

Open **Help and settings → Methods & improvements** to choose **Use engineering methods** or **Use Dolby reference**. New designs start with Engineering methods. Changing the profile keeps geometry and entered measurements; calculated results can change, and Undo restores the previous settings.

**Dolby reference** retains selected constants, rounding, statistics and equipment-rating conventions for comparison. It does not cover every Dolby design requirement, guarantee every result from an external tool, or provide official Dolby validation or certification. Its RT60 statistics use a legacy normal method with different sample-count and confidence conventions; review those limits before interpreting uncertainty.

The reference automatic-placement option supports 5.1.4, 7.1.4, 7.1.6, 9.1.4 and 9.1.6 with a centred listener. Choose **Circular listening layout** for other systems, including 2.2 and the Hobart example. The selected profile is separate from the professional/home placement-guidance choice.

## Place and inspect speakers

Click a speaker cabinet or its label in **Top**, **Side** or **3D**, or choose it from **Selected speaker**. The **Speaker** tab shows its coordinates, listening distance, signed azimuth, elevation and added design delay.

### Move with the drawing

| View or mode | Action |
| --- | --- |
| **Top** | Drag a speaker to change X and Y. |
| **Side** | Drag a speaker to change Y and Z. Linked left/right channels overlap in this view. |
| **3D → Orbit** | Drag to rotate the camera; Shift-drag to pan; scroll or pinch to zoom. |
| **3D → Move speakers** | Drag a cabinet or label across X/Y; Shift-drag changes its height. |

Linked pairs stay symmetrical about the design axis (X = 0 by default). If a right cabinet crosses that axis, it becomes the left speaker and its partner becomes right. Selection follows the cabinet you moved. Independent channels and numbered subs keep their unit IDs when crossing.

Existing measurements belong to logical channel names. After physically moving or swapping cabinets, check that each measurement still describes the correct channel and remeasure where needed.

### Enter a precise position or angle

Enter **X**, **Y** and **Z** for an exact position. Use **Edit angles** to place a group by azimuth, elevation and listening distance. Overhead groups also offer longitudinal/lateral plane-angle entry.

The signed azimuth readout uses negative angles for left and positive angles for right. The angle-entry dialog uses a **0–180° azimuth magnitude** for placement; linked pairs receive the corresponding mirrored positions. Check the signed readouts afterwards. Overhead plane angles and true 3D elevation are different quantities.

Open **Dolby guidance** and choose **Professional mix room** or **Home playback** for the relevant placement notes. This choice is separate from the calculation settings. **Design → Equipment → Speaker angles** shows the full review table. Notes are guidance, not a certification result.

### Wall attachment and flush mounting

Select a channel and expand **Mounting & wall attachment**. Choose **Freestanding**, **Wall attached** or **Flush mounted in rigid baffle**. Set its wall, distance along that wall and acoustic-centre height; wall-attached speakers also have a stand-off.

Changing the mounting type of an L/R, surround or height pair prompts you to apply the same type to its partner. Choose **Only L** (or the selected channel name) to keep the change to one speaker, or **Apply to R** to match its partner. The partner uses its own height and along-wall position; its current wall is retained if already attached, otherwise the nearest wall is used. Making it freestanding detaches it without moving it. Each channel change can be undone. Numbered subwoofer units and unpaired channels do not trigger this prompt.

Each attached channel moves independently and follows its surface when the wall moves. If a wall shortens or its ceiling lowers, its mounting coordinate is constrained to the available surface. A flush source lies in the wall plane and faces into the room. The model omits that source's own baffle-wall first reflection, while retaining other valid reflections and room modes.

Mounting does not automatically change the entered output gain, manufacturer calibration or equalisation. Moving the channel by coordinates, angles or dragging detaches it. **Move these channels independently** also separates an ordinary linked pair for asymmetric layouts. Once both channels are freestanding, **Link pair about symmetry axis** restores paired movement.

### Camera and display options

Use **Camera view** for Rear, Front, Side, Top or Corner. Orbiting switches the menu to **Custom orbit**. **Fit** frames the room without changing speaker positions. The badge on the view shows the selected speaker’s listening distance and signed azimuth. **Expand 3D** gives the drawing more screen space. Escape exits the expanded view.

**Display options** contains Grid, All paths, Labels, Coverage and Save view PNG. Coverage is available only when the selected model has suitable data. It is a schematic overlay, not a measured room response. Leader lines connect displaced labels to their own cabinets.

## Choose equipment and check headroom

For one selected group, open **Speaker → Equipment & mounting**. For the complete system, open **Design → Equipment → Schedule**.

1. Click the speaker-model field, search by make/model and choose a result.
2. Use **Apply selection to** if the same model should serve several groups. Leave **This linked group** selected for a single assignment.
3. For passive speakers, select a suitable amplifier and review bridging, power and channel requirements.
4. Set the mounting assumption to match the intended location.
5. Review **Headroom & checks**, **Speaker angles** and **Quantities**.

**SPL settings** controls the monitoring level, desired headroom and related output assumptions. A positive reserve means the estimate exceeds the entered target; a negative reserve calls for review. A missing result usually means that equipment or a required rating has not been supplied.

Manufacturer ratings use different test conditions. Treat the results as estimates, and check the actual equipment specifications before making a purchase or setting operating levels.

### Custom equipment

Use **Design → Equipment → Custom catalogue** to add a speaker or amplifier. **Convert manufacturer measurements** accepts rating conditions such as distance, environment and peak/continuous basis. Enter the conditions from the datasheet rather than assuming that every published SPL value is comparable.

Custom entries are saved in project JSON. Equipment selection for an LFE or bass-management group applies to that group's units; independent placement does not create separate model assignments.

The **Equipment actions** menu can reset speaker selections, amplifier selections or all selections. Undo can reverse these actions.

## Position subwoofers independently

1. Select an LFE or bass-management subwoofer in the drawing or **Selected speaker** list.
2. Set **LFE subwoofer units** if you need to change the LFE cabinet count.
3. Under **Subwoofer positions**, choose **Independent positions**.
4. Select each numbered unit and drag it, or enter its X/Y/Z coordinates. The other units stay in place.
5. Open **Analysis signal** for that selected unit to set gain, delay, polarity, low-pass frequency and whether it is included in listening-area analysis.
6. Open **Analyse → Listening area** and compare the combined response across the grid.

**Shared group position** puts the units at one reference location. A **Mirrored pair about room centre** moves a pair symmetrically. Switching back from independent placement uses the first unit as the reference; use Undo to restore the previous separate positions.

Signal controls change the model only. They do not send audio, configure DSP or change the output of real subwoofers. Hardware latency is entered separately under delay alignment. Keep drive settings consistent when comparing positions.

## Read response graphs

Frequency-response graphs share the same controls in measurement, A/B, listening-area, reflection and boundary views. RT60 plots use the same inspection tools with values in seconds.

- **Zero reference:** the default **Include zero** scale shows a labelled 0 dB line, or 0 s for RT60. This does not shift or normalise your data. A measured 75 dB value still reads 75 dB.
- **Fit curves:** use the scale selector to inspect small variations more closely. Zero can be outside this detailed view; return to **Include zero** to show the reference again.
- **Expand graph:** click the corner icon for a larger view. The plot, legend, tooltip and scale controls remain available. **Close graph** or **Escape** returns to the workspace.
- **Cursor readout:** move across the plot, or touch it, to see frequency and each curve's value. A vertical cursor and curve markers show the inspected position. Shaded min/max or reference bounds appear in the readout where available.
- **Keyboard:** focus the graph and use **Left / Right** to sweep, **Shift** for larger steps and **Home / End** for the frequency limits.

Readouts between samples follow the plotted interpolation in log frequency. Values outside a curve's range, or across missing readings, show **No data**. The graph's unit and legend distinguish measured level, relative model level, response difference and RT60.

## Explore room acoustics

### Room modes and tones

Open **Analyse → Room modes** to inspect a single standing-wave pattern in 3D.

For an irregular floor plan or a sloped ceiling, first choose **Calculate modes**. The browser builds a 3D tetrahedral mesh and solves the rigid-room modes in a background worker. The progress bar shows the current stage, completed work, mesh node/element counts, basis or linear iterations, residuals and elapsed time. It remains visible when you change workspaces. **Cancel calculation** stops the worker immediately; previous valid results stay available. The percentage tracks completed solver work, not an estimate of time remaining. Rectangular rooms retain their analytical calculation; the numerical solver is available as an optional cross-check.

Expand **Solver settings & accuracy** to set mesh spacing, maximum mode count and upper frequency. There is no fixed mesh-size cap or time limit, and finer spacing, higher mode counts and higher frequency requests are allowed. Large jobs can require substantial time and memory; the available browser memory still applies. You choose when to cancel. The displayed result retains up to the requested mode count and reports convergence and frequency coverage. Always read the calculated coverage; requesting 200 Hz does not guarantee that the chosen mode count reaches it.

Use **Compare a finer mesh** before relying on frequencies or pressure patterns. Smaller elements improve spatial resolution but require more memory and time. The comparison reports changes in the lowest ordered frequencies; closely spaced modes can mix. A small eigenpair residual proves convergence of the discretised equations, not accuracy of the real-room prediction. The longest-element wavelength ratio is a resolution clue, not an accuracy certificate.

Numerical fields are clipped by the actual walls and local ceiling. **Source coupling reference** reports the selected source's normalised pressure magnitude. Changing sources/listeners reuses the room solution. Editing the room or sound speed requires recalculation; Undo can recover a cached matching result. Exported JSON keeps definitions and settings, with fields regenerated after reopening.

1. Choose a mode from the list, use previous/next, or select a frequency in the distribution or schedule.
2. Choose the pressure volume or a slice. For a slice, move the position slider through the room.
3. Orbit, pan and zoom the field to see where pressure maxima and nodes occur. The readout shows frequency, nearest musical note and listener pressure magnitude.
4. Expand **Mode distribution**, **Axial pressure patterns** or **Mode frequency schedule** for supporting detail.
5. To hear the frequency, lower your monitor volume, then choose **Play tone**. Use **Stop tone** to end it. **Tone level** changes the digital playback level.

Amber and cyan show opposite pressure phases of the same mode. Both can represent pressure maxima; faint regions are near nodes. The colours are not good/bad zones or calibrated loudness.

Tones start at a low digital level and use the browser's current audio output. They are not calibrated SPL measurements. Playback stops when changing the mode, leaving the view or hiding the page. A loudspeaker may not reproduce the lowest frequencies audibly; do not turn it up to compensate.

### Listening-area analysis

Open **Analyse → Listening area** to estimate how bass changes around the main listener.

1. Expand **Analysis setup**. Set **Area width**, **Area depth** and a **3 × 3**, **5 × 5** or **7 × 7** grid.
2. Choose **Analysis sources**: subs, L/R mains or both. The combined option assumes correlated signals.
3. Enter an explicit **Assumed modal decay**. Keep it the same when comparing placement changes.
4. Set **Map frequency** to inspect one frequency within the displayed response band. Rectangular analysis reaches 200 Hz; numerical response is limited to two-thirds of its calculated modal coverage, up to 200 Hz.
5. Click a grid point to add that point's response to the chart. The coordinates table also has an **Inspect** button for each point.
6. Review the response range and spread values across frequency, then use **Export CSV** for the underlying results.

At the map frequency, amber is above the area energy mean and cyan is below it. The response chart shows the main position, area energy average, selected point and min/max span. The shaded span describes variation between points, not uncertainty.

Points outside the enclosure or within 0.5 m of a source are excluded and reported. Reduce or move the area if necessary. A smaller seat spread alone does not establish a better room: check the response shape, level and measured results as well.

This uses analytical rectangular modes or calculated finite-element modes, with ideal sources and one decay assumption. For numerical geometry, calculate each saved design before comparing its modelled response. Model levels are relative, not calibrated SPL. Main-speaker roll-off, mains crossovers, treatment and room correction are not included.

### Reflections and boundary responses

Use **Analyse → Reflections** to choose a speaker and inspect first-order wall, floor and ceiling paths. Select a boundary-driven or custom delay, review the reflected amplitude assumptions and choose the comb plot's upper frequency.

For rectangular rooms, use **Analyse → Boundary comparison** to compare two speaker/boundary combinations, cabinet widths and low-frequency cutoffs. The A/B labels here identify two boundary curves; they are separate from the complete saved designs in **Compare**.

For polygonal rooms, bounce points must lie on finite wall/floor/ceiling surfaces and both path segments must stay inside the room. These are simplified path and interference models. Surface coefficients and cabinet terms are assumptions; they do not model interacting reflections or predict a complete measured response.

### Trial room ratios

For rectangular rooms, open **Analyse → Room ratios** and enter trial length, width and height to explore a different set of proportions. Trial entries leave the actual design unchanged. **Use actual dimensions** resets the trial to the current acoustic enclosure.

Ratio-map classifications are a screening aid, not a room-quality score. They do not account for speaker placement, listening position, construction or treatment.

## Record measurements and align the system

### Checklist, RT60 and notes

**Measure → Checklist** provides a commissioning checklist saved with the project.

In **Measure → RT60 & notes**, choose **Add measurement** and enter octave-band RT60 readings in seconds. You can retain up to 12 reading rows. Leave an unavailable band empty instead of entering zero. The chart and averages update from valid entries.

The **Comparison** row is an optional RT60 curve, separate from the saved designs in Compare. Choose **RT60 reference curves** to control which reference envelopes appear. Expand **RT60 confidence & review** for the statistics method, confidence level and reading-review flags.

A confidence interval describes uncertainty in the estimated mean; it is not an acceptable range for every individual reading. Review flags prompt investigation and never remove readings automatically.

Expand **Calibration & handover notes** for calibration level, target-curve notes and observations. These appear in the report. **Reset RT60** clears readings and the comparison row; Undo can restore them.

### Delay alignment

Open **Measure → Delay alignment** after checking the design geometry.

1. Enter known **Hardware latency** for the relevant speaker group, if available.
2. Select **Measured arrival entry units**: time in milliseconds or distance in the current room units.
3. Enter **absolute arrival times**, not the delay you already applied in a processor. Use a consistent measurement reference for every channel.
4. Choose **Apply individual delays** or **Apply normalised pairs**. Read the resulting **Apply** column.
5. Enable **Show calculation columns** to inspect arrival, individual and paired intermediate values.

A measured arrival replaces the distance/latency estimate for that channel. Distance entry represents total equivalent propagation distance. Leave the field empty to use the estimate. Independent subs retain individual arrivals in paired mode.

The app calculates added delay relative to the reference arrival; it does not write settings to your processor. Apply settings in your hardware and verify the arrivals again. This schedule does not measure phase, optimise a crossover or automatically align a subwoofer's phase response.

### Import a frequency response

Use **Measure → Spectrum trace → Import trace**, or **Import measurement** in an A/B slot. Export frequency-response text from your measurement software with numeric **frequency in Hz** followed by **level in dB**.

For example, a small illustrative file could contain:

```text
Frequency_Hz SPL_dB
20 70.0
40 74.0
80 72.5
160 71.0
1000 73.0
20000 69.0
```

This example explains the format; it is not a real room measurement. Comma, semicolon, tab and whitespace delimiters are accepted. Header/comment lines are ignored, as are extra columns. Use decimal points and avoid thousands separators.

At least two distinct valid frequency points are required, with data in the 20 Hz–20 kHz range. Duplicate frequencies keep the last valid row. Files must contain frequency/level data; native measurement-session files such as `.mdat`, impulse responses and phase analysis are not supported.

Importing a trace under Measure updates the current project's measurement. Importing directly into A or B updates that slot's trace without replacing the current project.

## A/B comparison

Use **Compare** to save two complete alternatives, including their layouts, equipment, settings and measurements. Capturing a slot stores a snapshot; later edits to the current design do not update it automatically.

### Compare a placement change

1. Finish your baseline layout and import its measured trace if available.
2. In slot A, choose **Capture current** and give it a useful name, such as **Current positions**.
3. Change one aspect of the design, such as the sub positions. Import the corresponding new measurement under Measure if you have one.
4. In slot B, choose **Capture current** and name it, for example **Subs at quarter width**.
5. Select **Measurements**, **Layout**, **RT60** or **Bass model** to examine that result.
6. To resume editing a saved alternative, open that slot's actions menu and choose **Restore A** or **Restore B**. Both slots remain available.

**Capture current** replaces the selected slot. Use Undo for an accidental overwrite. Restoring replaces the current editable design with that snapshot. Export JSON to keep both snapshots and the current design.

If you only want to compare two measured files, import them directly into A and B. An empty slot first captures the current design as context. Importing a response does not reconstruct the physical layout that produced it; label the slots clearly.

### Read the result

| Result | How to use it |
| --- | --- |
| **Measurements → Overlay** | Compare the imported frequency-response curves over their available ranges. |
| **Measurements → B − A** | Positive values mean B is higher than A; negative values mean B is lower. The calculation uses only their shared range within 20 Hz–20 kHz. |
| **Measurement options → Match average level** | Apply a constant offset to B to compare response shape. The offset is shown and exported. Leave it off when absolute level changes matter. |
| **Layout** | Compare saved plans; expand the coordinate table to see moved distances and angle changes. |
| **RT60** | Compare the measured octave-band averages captured in each design. |
| **Bass model** | Compare the idealised bass result at each design's saved main listener. These curves are separate from measured responses. |

For example, if B is exactly 3 dB higher at every shared frequency, B − A is +3 dB with level matching off. Matching the average applies −3 dB to B, making the displayed difference zero. This removes a level offset; it does not improve the measurement.

Use consistent microphone positions, measurement settings and source levels for a meaningful comparison. The app interpolates between measured frequencies without extrapolating beyond them. RMS, mean and maximum differences describe change, not sound quality. **Export CSV** saves the numeric measured comparison, including the applied offset.

## Save, share and export

Autosave keeps the current project in this browser at this website address. It is convenient for returning to work on the same device, but it is not a portable backup or cloud sync.

| Output | Use it for | Reopens as a complete project? |
| --- | --- | --- |
| **Export / Export project JSON** | Backup or transfer of the current design, measurements, custom equipment and A/B snapshots. | Yes, using the Project menu's import command. |
| **Report → Print / Save PDF** | A readable design record for review or handover. Choose your browser's PDF destination. | No. |
| **Equipment → Quantities → Export schedule CSV** | Equipment, power and delay data for external reporting or schedules. | No. |
| **Compare → Measurements → Export CSV** | Numeric A/B measurement differences and level offset. | No. |
| **Listening area → Export CSV** | Listening-point coordinates and modelled response data. | No. |
| **3D → Display options → Save view PNG** | An image of the current room view. | No. |

To move devices or change website address, export JSON on the old site and import it on the new one. Export before clearing browser data or switching from a temporary/private browsing session. Use different JSON filenames for separate rooms or dated milestones.

Projects and imported measurements are processed in the browser. The public source repository does not receive your project automatically. Review contact details and room information before sharing an exported JSON or report.

## Undo and keyboard controls

| Action | Control |
| --- | --- |
| Undo a completed project edit | Header Undo icon; **Ctrl+Z** on Windows/Linux or **Cmd+Z** on macOS. |
| Redo | Header Redo icon; **Ctrl+Shift+Z / Cmd+Shift+Z**, or **Ctrl+Y**. |
| Move through controls | **Tab / Shift+Tab**. |
| Change a local tab | **Left / Right**, or **Home / End**, while that tab bar is focused. |
| Move a focused speaker in a top/side plan | **Arrow keys**; hold **Shift** for a larger step. |
| Orbit a focused 3D canvas | **Arrow keys**. |
| Fit the 3D view | **F**, while the 3D canvas is focused. |
| Close an open menu or exit expanded 3D | **Escape**. |
| Find a topic in this guide | Browser **Ctrl+F / Cmd+F**. |

Undo includes completed drags, coordinate changes, equipment choices, measurements, sub settings, A/B capture/restore and imports. Editing a focused text field uses that field's native undo first. Opening tabs, menus and guidance panels does not create project history.

History is held for the current page session and resets on reload. A new edit clears Redo. A/B snapshots persist with the project. Export JSON for longer-term versions.

## Troubleshooting

| What you see | What to check |
| --- | --- |
| An older room appears when opening the app | Autosave restores the current browser's previous project. Export it if needed, then select a preset or New room. |
| A right speaker appears on the left of the screen | Check the camera direction. Front faces towards the rear wall; use Rear or Top to check listener-relative sides. |
| Dragging rotates the room instead of moving a cabinet | Choose **Move speakers**, then drag a cabinet or its label. |
| A speaker's partner moves too | It is a linked pair. For separately placed subs, select **Independent positions**. |
| The whole room is difficult to see | Choose a named camera and **Fit**, or use **Expand 3D**. |
| A control seems missing | Check the local tab and expand its disclosure. Selected-speaker settings appear in the **Speaker** tab. |
| No headroom value or missing catalogue results | Assign a speaker model. Search with fewer terms and check the active/passive or monitor/subwoofer filter. Add a custom model if needed. |
| Listening-area analysis has no usable sources | Select the intended source set, include the required subs and check that sources/listener are inside the acoustic enclosure. |
| Some listening points are excluded | Reduce/move the grid so it stays inside the enclosure and at least 0.5 m from each source. |
| A/B has no difference curve | Import a frequency/level trace into both slots and check that their ranges overlap between 20 Hz and 20 kHz. |
| A measurement import fails | Use numeric text with Hz first and dB second, decimal points and at least two distinct frequencies. Export a response, not an impulse or native session file. |
| A tone is silent | Check the selected audio output and system mute. Start playback with the Play button. Low frequencies may be inaudible on your speakers; keep output levels conservative. |
| Undo is disabled after reopening | Page reload clears session history. Restore a saved A/B snapshot or import a JSON backup. |
| Work is missing on another device or host | Autosave is local to the browser and site address. Import your exported JSON. |
| A published help link with `/dist/` returns a missing page | The Pages workflow publishes help beside the app: use `guide.html` or `calculations.html` at the site root. The current distribution also includes compatibility redirects for the older `/dist/` paths. |
| A local copy is blank or cannot load data | Serve the app over HTTP. Opening the HTML directly with `file://` is not supported reliably. |

For the assumptions currently applied to your project, open **Help and settings → Methods & improvements**, or read the [calculation reference](CALCULATIONS.md). Use **Engineering methods** as the starting profile for a new design. The selected calculation settings are recorded in the report and exports.
