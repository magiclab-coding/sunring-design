[Español](README.md) · **English**

# SunRing Design · 0.21.0

Drag to rotate, use Ctrl + wheel (⌘ + wheel on Mac) to zoom, and the middle button or the hand to pan. The wheel alone scrolls the page. On touch screens, swipe vertically to scroll the page, start horizontally or press and hold to rotate, and use two fingers to pan and zoom. A double tap restores the initial view.

The static distribution includes a copy of camera.js from SunEngine 0.6.0 (94fa99e). When you update the controller, sync dist/camera.js and check both renderers. The front control and the rotation of the joints remain specific to the ring.

Parametric workshop for ring sundials. Open `dist/index.html` and select the month and day of a common year. In the moving model, the collar turns to the date on the outer calendar. In the fixed one, an orange guide marks the reading on the inner wall. The 2D pattern also shows the selection. The laser SVG files contain only the permanent engraving.

## Models and assembly

| Preset | Outer × inner × width | Construction |
| --- | --- | --- |
| Fixed | 23 × 20 × 14 mm | One-piece body with two suspension notches, a countersunk aperture and an engraved sun |
| Single moving | 24 × 20 × 14 mm | Body with an integral lip, rotating collar and retainer |
| Double moving | 24 × 20 × 14 mm | Two independent collars, a removable ring at each end and, from a width of about 17.3 mm, a central ring |

The dimensions of the fixed and single moving models come from the [Helios II](https://www.helios-sonnenuhren.de/en/helios-solar-ring-ii) and [Helios I](https://www.helios-sonnenuhren.de/en/helios-solar-ring-i?sku=BR006) data sheets. The double model is our own variant. The dimensions exclude the hanger.

There are five pendant options: U notches for a chain, a removable handle that hooks into them, a swivel knob, an openwork pediment with a loop, and no pendant, just two marks at the highest point. The hanging point is moved off center so that it sits above the center of gravity. The single moving model reserves 32 % of the width for the track. The months from January to June and from July to December are engraved on opposite shoulders. The AM/PM curves are read on the inside. AM and PM are never wider than a two-digit hour. The place and the latitude are engraved in degrees and minutes. The fixed model keeps the yearly scale by months.

The mouth of the countersink is round on the curved surface. A conical drill would leave it oval, so it needs CNC milling or printing. In very thick walls it gradually turns into the straight cone.

### Pedestal

A large ring on a stand, from 80 mm to 1 m in diameter, 300 mm by default. The width is always 0.95 diameters, because a narrower ring loses hours around the solstices.

- **Fixed base**, the default: the ring's axis is parallel to the Earth's. The base must be levelled and pointed north.
- **Rotating base:** the ring lies horizontal. Turn it until the light falls on the date line and read the time, on one scale for AM and another for PM. It only needs levelling. Near solar noon it is much less precise than the fixed base. The engraving is different: choose the base before making it.
- **Pedestal:** Armillary, Blade, Stone, Tripod or Fork. With the fixed base, Stone works up to 55° of latitude and Blade up to 66°. The tripod suits rings up to about 400 mm.
- **Reading with the fixed base:** with "Ring" you set the date and read standard winter time. With "Point" there is nothing to set and you read solar time. The rotating base has no sliding ring: standard or solar time is already in the curves.
- **Cities:** up to six more, under "Place of use". Each has its own row of figures. With cities the dial always shows standard time.
- **Standard time:** comes from the atlas and can be changed by hand. `tools/zonas.py` builds `dist/zonas.js` from the IANA database; it needs `pip install timezonefinder`.
- **Parts:** body, two half rings, two nozzles and those of the chosen stand. Each comes out in OpenSCAD, in its assembled position.
- **Laser:** inside, outside, ring and base compass rose.
- **Not tested** with real parts. The strength of the stand and its fixing to the ground have not been calculated.

The code is in `dist/pedestal*.js` and `dist/soportes.js`. Each stand is described once, and that yields the 3D view, OpenSCAD and the shadow and collision check.

### Base angle

“Automatic” calculates the height of the hole for the latitude of the place: half of the greatest altitude of the Sun on the fixed model and 21 % on the moving ones. Within 14° of the equator the moving models use 45°, because the Sun passes almost overhead. The double model uses city A. Typing an angle by hand unticks it. Earlier designs keep theirs.

### Inner scale

- **Month order:** “January to December” gives each day its own row. “Back and forth” runs from one solstice to the other and returns, with two dates per row. “Automatic” uses the first one when the twelve names fit, from about 17 mm wide on the fixed and single moving models.
- **Month lines:** they mark the 15th. They can carry every name that fits, only some or none, and they can also be removed.
- **Width:** the chart takes all the space left by the hour figures, without losing readings or entering the notches.
- **Pieces already made:** since 0.21.0 the scale sits in a different place. Keep the files each ring was made with.

The outer calendar always runs back and forth, because the collar turns until June and returns until December.

### Double moving model

- **Collars:** from a width of about 17.3 mm, each collar is as wide as the countersink of its hole requires, 2.76 mm with the 0.4 mm aperture. A larger aperture widens them.
- **Two positions:** in “Solar simulation” you choose calendar A or B, each with its own city. The camera, the ray and the reading become those of that collar.
- **Steel rings:** the rest of the width is shared by three equal rings, at least 3.8 mm each. They also have the same thickness and all three can be removed.
- **Custom central ring:** in “Dimensions and finish”, “Central ring thickness” sets its width, from 2 mm. The two end rings share the rest and keep at least 3 mm. It then fits from a width of about 13.6 mm. With months on both sides of the collar, the lettering is the same size on both and the narrowest ring sets it: with 2 mm it is about 0.5 mm high.
- **Calendar:** the “Months” option places them on both sides of each collar or on one side only. On both sides, July to December goes on one and January to June on the other, with an index notch on each edge. On one side, all twelve go on the end ring. “On the end rings” moves the months to the two outer rings, with letters up to 1.2 mm high, and engraves one line per month across the central ring. The lines of A and B are solid if they do not cross; if they cross, those of B are dashed.
- **City on the outside:** each end ring carries the name of its city and, if they fit with letters of at least 0.55 mm, the coordinates. Both sides share the letter size and the position. “City on the outside”, in “Dimensions and finish”, puts them at the top by the hanger or at the bottom, or removes them. “Automatic” prefers the bottom, where there is more room. The fixed model has the same option and engraves the city horizontally, above or below the Sun.
- **Collars together:** the “Collars” option removes the central ring. With the months on both sides, the second half of the year goes on the opposite ring and is read over the other collar.
- **Key:** a single one, from one circular face to the other, at the bottom and opposite the pendant. It fits into the body and the three steel rings, and is only visible from outside on the two faces. It is recessed under the collars so that they can turn.
- **Assembly:** slide the central ring, collar A and its retainer on from +Z. Collar B and its retainer go in from −Z. Turn the inner slot of the collars to the bottom, insert the key from one face and turn the collars to their date.
- **Disassembly:** with the collars at their date, the key cannot come out. The two retainers are fixed by press fit or with a reversible adhesive.
- **Narrow rings:** if the countersink does not fit in the collar, it is flattened across the width and leaves a 0.12 mm edge. Lengthwise it keeps its 60°.

The minimum width is 10 mm and the minimum **total** radial wall is 1 mm, including the collar. In the single moving model, insert the collar from the open end. Line up the notches and fix the retainer on its seat. The design proposes 0.10 mm of radial clearance per side and 0.06 mm of radial clearance at the seat for adhesive. At a width of 10 mm, the nominal axial clearance at each end of the collar is 0.06 mm. Check tolerances, coating, fit and strength on a sample of the chosen material.

The compass rose in the corner of the viewer shows which way the ring faces when it tells the time. The golden dot is the Sun and the notch is the hole. The golden wedge and “Turn” show how far the hole sits from the Sun so that the ray lands on its date. At night the Sun is hollow. It turns with the camera, the date and the time, and in the double model it uses the city of the chosen face.

Choose the date in “Solar simulation” with Month, Day or the “Date” slider. The ring and the collars place themselves on that date. Turn on “Exploded view” to identify the components. In OpenSCAD select `pieza`, render with F6 and export each solid separately.

In the pattern, the X axis measures the arc from +Y, clockwise on the inside and counterclockwise on the outside, seen from +Z. The Y axis is measured from the +Z edge. The reference plan includes rulers outside the useful area.

The **Perspective** button, on the right of the viewer, switches between perspective and parallel view, where dimensions are not distorted. The choice is remembered and applies to all five workshops.

## Sizes

| Dimension | Minimum | Maximum |
| --- | --- | --- |
| Outer diameter | 20 mm | 1000 mm |
| Width | 10 mm | 2000 mm, and no more than two diameters |
| Total wall | 1 mm | 300 mm, and no more than 35 % of the diameter |

- **Scale.** Nothing changes up to 120 × 40 × 5 mm. Above that, the ring is calculated at a reduced size and enlarged on export. Letters, strokes, notches, key and clearances grow together.
- **Aperture, optical thickness and radial clearance.** They follow the scale. You can then adjust them by hand.
- **Files.** SVG and DXF files are exported at full size. In OpenSCAD, `escala` multiplies every dimension in the file.
- **Warnings.** The workshop warns you if the wall or the width blocks too many hours of sunlight, or if the spot of sunlight is too large for the chosen width.
- **Not tested** with real pieces. For a 1 m ring, check the weight, the suspension and the tolerances with whoever will make it.

## Editable engraving

In **Engraving**, download each surface separately. Keep the page size in millimeters and the viewBox. Import a plain SVG of up to 1.5 MB back onto the same surface. Groups, text and basic vector geometry with the style on each element are accepted. Convert fonts to paths for the laser. The solar spot and the reading aids are left out of the file. Each edit is kept locally by model and surface, and is paused if the geometric or geographic configuration changes. Check external drawings by hand and save a copy before restoring the original.

**Engraving language**, in “Dimensions and finish”, sets the language of the engraved months and cardinal letters. It starts in the language of the page and is saved with the project.

## Laser files

**Export**, then **Everything for laser · ZIP**, downloads the inside, the outside and the collars in SVG and DXF. The files are in millimeters, by layers and with the letters as outlines.

- **Layers.** `grabado` (black) holds lines and `cifras` (green) is filled. `referencia` (blue) marks edges, holes and windows, and is not engraved.
- **Outside and collars.** A rotary axis works. `leeme.txt` gives the diameter of each one.
- **Inside.** It is seen from within and needs a laser that can reach that face.
- **Not tested** on a real laser. Test the power first on a scrap.

`dist/laser.js` is the SunEngine converter, already bundled. If it changes, generate it again with Node 22 or later:

```bash
sh tools/laser.sh ../sunengine
```

## Texts in two languages

The page texts are in `dist/i18n/es` and `dist/i18n/en`, one file per area. `python3 tests/idiomas.py` fails if one is missing in either language.

## Machining register

In **Engraving**, select the collar or the outside of the fixed model to edit the sun motif. The register of each surface is measured from the hanger, from 0° to 360°. The rotation applies only to the drawing. “Layered SVG” keeps the mounting angle, the six Inkscape layers and the ruler margins. For laser use “Laser SVG” and check how strokes are clipped where they cross the seam.

The interference analysis uses a rasterized mask of up to 36 pixels/mm. The guide describes the limitations and the Inkscape workflow. Browser tests are in tests/taller.py, tests/registro.py, tests/doble.py, tests/laser.py, tests/rosa.py and tests/tamano.py, with Playwright and Chromium.

The WebGL viewer lowers its resolution and skips the secondary bounce during gestures. If WebGL is not available it uses Canvas 2D. The guide covers the assembly and the calibration limits.

The GitHub Actions workflow runs `tests/solar.py`, `tests/taller.py`, `tests/registro.py`, `tests/doble.py`, `tests/laser.py`, `tests/rosa.py` and `tests/tamano.py` on `develop`, on `main` and on every pull request. It only publishes the contents of `dist` when merging into `main`, and only if all the tests pass.

Since SunMagic 0.8.0 the bar includes [SunShadow](https://magiclab-coding.github.io/sunmagic/shadow/). The link opens the workshop in the main window even from the embedded ring.
