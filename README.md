# Room Designer

Plan a listening room, recording studio or home cinema in your browser. Arrange speakers in 3D, explore how bass changes around the listening area, import measurements and compare two designs before choosing a layout.

**[Open Room Designer](https://codebrain.github.io/room-designer/)** · **[Read the user guide](docs/USER_GUIDE.md)** · **[Source code](https://github.com/codebrain/room-designer)**

The published app runs entirely in your browser. It needs no account, installation or API key. Projects autosave on the current device; **Export** downloads a complete JSON backup.

## Start with your room

1. Open **Project → Example Rooms** and choose a starting layout, from **2.0 stereo** to a surround or overhead system. **Hobart music studio** is an editable **7.1.2 example**, measuring **7.45 × 5.45 × 2.60 m**.
2. In **Design → Room layout → Room**, enter the room dimensions, units and listening position.
3. Select a speaker in the drawing. Use the **Speaker** tab to enter its position, choose equipment and review placement guidance.
4. Open **Analyse** to explore modes, reflections and bass variation across seats.
5. Use **Measure** for measured responses, RT60 readings and delay alignment. Use **Compare** to save and compare alternatives A and B.
6. Export your project, or open **Report** to print or save a PDF.

New rooms and examples replace the current design. Export first if you want to keep it. **Undo** can reverse a change during the current session.

## Find the right workspace

| Workspace | What you can do |
| --- | --- |
| **Design** | Set dimensions and listening position, move speakers in top/side/3D views, select equipment and review checks. |
| **Analyse** | Explore room modes and tones, a listening-area bass map, reflections, boundary responses and trial room ratios. |
| **Measure** | Follow a commissioning checklist, record RT60, enter arrivals for alignment and import frequency-response text files. |
| **Compare** | Capture complete designs as A/B, overlay measurements, view B − A, compare layouts, RT60 and modelled bass. |
| **Report** | Review the current design record and print or save it as PDF. |

The **Project** menu contains Example Rooms, details and imports. The **Help and settings** menu contains the user guide, calculation settings and keyboard controls. Secondary settings and detailed tables expand when needed.

Response graphs include a labelled zero reference, a larger expanded view and a cursor tooltip with frequency and curve values. Choose **Fit curves** when you want to inspect smaller variations.

## Useful things to know

- Left and right are from the listener's perspective, facing the front wall. Linked speaker pairs mirror about the room centre; a cabinet crossing the centre changes its left/right label.
- Subwoofers can share a position, form a mirrored pair or move independently. Their gain, delay, polarity and filter controls affect the analysis; they do not control audio hardware.
- **Ctrl+Z / Cmd+Z** undoes a completed change. Redo uses **Ctrl+Shift+Z / Cmd+Shift+Z**, or **Ctrl+Y**. History resets on reload; saved A/B snapshots remain.
- Autosave belongs to this browser and website address. Use JSON export/import to move between devices or hosts. A PDF or CSV is an output, not a complete project backup.
- Acoustic models describe an ideal rectangular room. Use them to explore options, then check the result with measurements. The app does not simulate treatment or irregular rooms, provide calibrated audio playback or certify a design.
- **Dolby reference** preserves selected calculation conventions for comparison. It is separate from placement guidance and does not provide official Dolby validation or certification; the guide explains its limits.

## Documentation

- [User guide](docs/USER_GUIDE.md): step-by-step workflows, controls, examples, shortcuts and troubleshooting.
- [Calculation reference](docs/CALCULATIONS.md): what each analysis means and its assumptions.
- [Running and hosting](docs/INSTALLATION.md): local use and GitHub Pages updates.
- [Development](docs/DEVELOPMENT.md): editing source, rebuilding the browser guide and running checks.

The app also includes a readable, printable guide at `guide.html`, accessible from **Help and settings → User guide**.
