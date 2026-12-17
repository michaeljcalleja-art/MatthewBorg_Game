# The president’s office

Take a straight red via **Mischief → Trip** or earn two cautions. After the referee, Liam and the tunnel, the camera moves around the table to Justin’s shoulder-height view. Interrupt the move at any time. The match clock stays stopped until the result screen.

![Both seated across the table](after/office/wide.jpg)

| Moment | Previous illustration | Real-time office |
|---|---|---|
| Charge | ![Earlier charge](after/phase-7/office.jpg) | ![Justin speaking](after/office/office.jpg) |
| Excuse | ![Earlier excuse](after/phase-7/reply.jpg) | ![Matthew answering](after/office/reply.jpg) |
| Verdict | ![Earlier verdict](after/phase-7/verdict.jpg) | ![Justin’s warning](after/office/verdict.jpg) |

## Try it

* Drag to orbit and tilt around the table. Scroll or pinch to zoom. The camera rises behind the chairs. Arrow keys and Q or R work too.
* Select either character to frame him. **Wide** or V toggles between the room and the speaker. Esc restores the speaker.
* Select the papers, **Report** or F to inspect the actual minute, score, venue, card and offence. Before replying, tap the red card, select **Hide card** or press H. Matthew slides the card under the file. Justin spots the corner.
* Choose 1 or 2 to apologise or defend yourself. Continue through the warning with Enter. Justin’s verdict and the assignment in the match summary depend on the answer.

![Report](after/office/report.jpg)

[Portrait at 390 × 844](after/office/phone.jpg) · [Landscape at 844 × 390](after/office/landscape.jpg)

## Implementation and limits

* The office is a perspective scene with a separate animation clock. The table, two swivel chairs, window and blinds, trophy cabinets, room fixtures and props have geometry. Wall prints and the view outside use textures. The table is 1.08 m across.
* Justin and Matt use the existing animated skeleton. Justin’s stylised likeness uses a custom texture, a broader build, reshaped jaw and head-mounted hair, beard and spectacles. The actors blink, move their mouths, shift in their seats and gesture. Speech timing is estimated from the line length. It does not track individual syllables from the device voice.
* WebGL 2 draws the room with a depth texture for shadows on Medium and above. Low skips that pass. A software rasteriser with the same scene, actors, cameras and choices covers unavailable, lost or stalled WebGL. That path simplifies lighting, filters and materials. On slow devices the image may soften.
* Static distribution size is 15,814,330 bytes including the new face map. The three illustrated office images are only in the earlier review captures. They are absent from the game. The new room adds no network service.

## Verification

Chromium on a Linux cloud host with software graphics. The captures above use High at 1920 × 1080 or Low for phones. Phone sizes use emulated touch input and viewports. There are no new hardware frame-rate claims.

* Run `node version.cjs`, `node tests/lint.cjs` and `node tests/game.cjs` from the root.
* Run `python tests/graphics/controls.py` for the full match path, report, camera, card trick, replies and replay on desktop, portrait and landscape.
* Run `python tests/graphics/office.py` with WebGL disabled by the test. It compares animated frames and 13 angles, changes orientation mid-hearing and taps the card itself during a second-yellow hearing.
* Reproduce the close-ups via `python tests/graphics/capture.py after/check --scenes office reply verdict`. Add `--camera room`, `--camera file` or a yaw in degrees to choose another angle. The capture server only binds to loopback.
