# Room Designer

Plan a listening room, recording studio or home cinema in your browser. Draw rectangular or irregular rooms with a ceiling sloped in either or both directions, arrange speakers in 3D, explore how bass changes around the listening area, import measurements and compare two designs before choosing a layout.

**[Open Room Designer](https://codebrain.github.io/room-designer/)** · **[Read the user guide](https://codebrain.github.io/room-designer/guide.html)** · **[Source code](https://github.com/codebrain/room-designer)**

The published app runs entirely in your browser. It needs no account, installation or API key. Projects autosave on the current device; **Export** downloads a complete JSON backup.

## Start with your room

1. Open **Project → Example Rooms** and choose a starting layout, from **2.0 stereo** to a surround or overhead system. **Hobart music studio** is an editable **7.1.2 example**, measuring **7.45 × 5.45 × 2.60 m**.
2. In **Design → Room layout → Room**, enter basic dimensions, units and the listening position. For angled walls or a sloping ceiling, open **Design → Floor plan & ceiling**.
3. Select a speaker in the drawing. Use the **Speaker** tab to enter its position, choose equipment and review placement guidance.
4. Open **Analyse** to explore modes, reflections and bass variation across seats.
5. Use **Measure** for measured responses, RT60 readings and delay alignment. Use **Compare** to save and compare alternatives A and B.
6. Export your project, or open **Report** to print or save a PDF.

New rooms and examples replace the current design. Export first if you want to keep it. **Undo** can reverse a change during the current session.

## Find the right workspace

| Workspace | What you can do |
| --- | --- |
| **Design** | Draw and dimension wall vertices on a grid, set ceiling slopes or a pitched/hipped roof, place freestanding or flush-mounted speakers, select equipment and review checks. |
| **Analyse** | Calculate irregular-room modes, inspect pressure volumes and tones, compare bass across seats and inspect valid reflections. Rectangular rooms also have ratio and boundary tools. |
| **Measure** | Follow a commissioning checklist, record RT60, enter arrivals for alignment and import frequency-response text files. |
| **Compare** | Capture complete designs as A/B, overlay measurements, view B − A, compare layouts, RT60 and modelled bass. |
| **Report** | Review the current design record and print or save it as PDF. |

The **Project** menu contains Example Rooms, details and imports. The **Help and settings** menu contains the user guide, calculation settings and keyboard controls. Secondary settings and detailed tables expand when needed.

Response graphs include a labelled zero reference, a larger expanded view and a cursor tooltip with frequency and curve values. Choose **Fit curves** when you want to inspect smaller variations.

## Draw an irregular room

1. Open **Design → Floor plan & ceiling**. Choose a starting shape, or **Draw new outline**, click each corner on the grid and choose **Close outline**.
2. Drag a wall or corner. Select it to enter exact coordinates, wall length or bearing. Use **Apply dimensions** for a group of edits.
3. In **Ceiling**, use both rises for a sloped plane, or choose **Gable roof** / **Hip roof** and set eaves, ridge height, direction and end setbacks. Drag the ridge endpoints to reshape it. **View in 3D** checks the result.
4. Open **Analyse → Room modes → Calculate modes**. Watch the progress bar and cancel whenever needed. There is no fixed mesh cap or time limit. Review coverage and **Solver settings & accuracy**; **Compare a finer mesh** checks sensitivity to resolution.
5. Inspect a mode's pressure field and source/listener coupling, then use **Listening area**. Its response range is limited by the calculated modal coverage.

The geometry supports one simple floor polygon, vertical walls, a flat floor, tilted ceilings, and pitched roofs with an offset ridge and optional hip ends. Multiple intersecting ridges/valleys, internal columns and connected spaces are not included. Projects store geometry and solver settings; numerical fields are recalculated after reopening. Everything still runs as a static GitHub Pages app.

## Useful things to know

- Left and right are from the listener's perspective, facing the front wall. Linked speaker pairs mirror about the design symmetry axis; a cabinet crossing that axis changes its left/right label. Wall-attached channels can be positioned independently.
- Subwoofers can share a position, form a mirrored pair or move independently. Their gain, delay, polarity and filter controls affect the analysis; they do not control audio hardware.
- **Ctrl+Z / Cmd+Z** undoes a completed change. Redo uses **Ctrl+Shift+Z / Cmd+Shift+Z**, or **Ctrl+Y**. History resets on reload; saved A/B snapshots remain.
- Autosave belongs to this browser and website address. Use JSON export/import to move between devices or hosts. A PDF or CSV is an output, not a complete project backup.
- Rectangular rooms use analytical modes. Irregular plans and ceilings tilted in both directions use a 3D finite-element solver in a background worker. Refine the mesh to check accuracy. The app does not yet predict treatment or construction losses, provide calibrated playback or certify a design.
- **Dolby reference** preserves selected calculation conventions for comparison. It is separate from placement guidance and does not provide official Dolby validation or certification; the guide explains its limits.

## Documentation

- [User guide](docs/USER_GUIDE.md): step-by-step workflows, controls, examples, shortcuts and troubleshooting.
- [Calculation reference](docs/CALCULATIONS.md): what each analysis means and its assumptions.
- [Running and hosting](docs/INSTALLATION.md): local use and GitHub Pages updates.
- [Development](docs/DEVELOPMENT.md): editing source, rebuilding the browser guide and running checks.

The app also includes a readable, printable guide at `guide.html`, accessible from **Help and settings → User guide**.
