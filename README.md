# Matthew • Stay on the Bench

Serve **dist** over HTTP. Run `node version.cjs` after editing src/ to refresh the content-addressed script. Run `node tests/game.cjs` for gameplay regressions. Open /viewports.html to try phone layouts. All visual assets are served with the game.

## Controls

- WASD, arrows or joystick move Matthew. Shift runs. E stands or offers four seats. G walks to a destination. Steer to cancel a route.
- The touchline follows a 340 m perimeter. Keep off the playing surface. Stand in the rings to cool down.
- T talks to the nearest person. F or Squad works seated or standing. Call over any of 54 people, including both starting elevens, all nine home reserves, the match officials and a supporter. Pick 1 or 2 to reply and Enter to return. At the centre seat, T speaks to Nicky.
- Drag to turn the camera or use Q and R. V or 360° starts an automatic orbit. Press again to reset. Movement follows the view.
- C claps, B berates. M opens Mischief with the referee’s likely response shown beside each option. Esc pauses.
- Two yellows or a straight red lead to a row with Liam, the tunnel and a meeting in Swieqi. Justin reacts to the offence. Pick an apology or an excuse, then continue through his verdict to the match summary.
- In the office, drag or use the arrows to orbit and tilt. Pinch or scroll to zoom. Tap Justin or Matt to frame him. V alternates the wide and speaker views. Esc resets the camera. F opens the disciplinary report. During Justin’s opening question you can tap the red card or press H to try hiding it.

## Centenary Stadium

Choose Centenary at kick-off. While seated, press **360°** or **V**, or drag across the pitch. Drag up and down to look around. Pinch or scroll to zoom. **Away view** switches the camera to the other dugout. **End seat** is the small button next to the compass bearing. It looks toward the fourth official and the scoreboard. These camera changes leave Matt in his selected seat. **Gyro** uses an orientation sensor if the device provides one and grants access. Dragging returns control to your finger. Press **Reset** or **V** to return to the original shot.

The [survey](docs/stadium/REFERENCE.md), [dimensioned plan](docs/stadium/plan.png), [camera comparisons, panorama sets and contact sheets](docs/stadium/REVIEW.md) and [performance measurements](docs/stadium/PERFORMANCE.md) document the model. Adjust the dimensions, solar presets and 53 independent sign designs in [centenary.spec.json](stadiums/centenary.spec.json), then rebuild with `node version.cjs`. The engine uses the existing match canvas, rig and WebGL 2 support. Without WebGL 2 the game uses its earlier stadium graphics and horizontal orbit.

## Match pictures

Use the sliders button on the title screen or Graphics settings while paused. Settings last for the session. Golden hour and ACES are the defaults. Choose weather, quality and attendance. Mowing styles apply to Victor Tedesco. Centenary uses the roll direction of the artificial surface. Gantry camera applies while standing. Use the 360° control to leave that shot temporarily. The TV cuts option toggles the coach reverse angle.

Nicky Farrugia quietly takes the minutes. His Juventus and Inter banter is harmless. Liam, the head coach, wants one voice on the sideline. He intervenes if you distract the team. The voices and exchanges are fictional. Speech uses the device’s British English voice when available.

## Testing

Run `node tests/lint.cjs` after building. The browser suite needs Chromium, Python Playwright and Pillow. From the repository root run `python tests/graphics/controls.py` to try touch and keyboard input through to replay. Run `python tests/graphics/office.py` to exercise the software renderer with WebGL disabled. Run `python tests/graphics/capture.py after/check --bench` to capture all the scenes and measure four quality tiers. The developer harness is served only over loopback. See [measurements and limits](docs/graphics/RESULTS.md), [visual review](docs/graphics/REVIEW.md) and [asset register](THIRD_PARTY_ASSETS.md).

## Rendering and story

The 90-second comedy game has scripted goals and fictional dialogue. The stadiums and likenesses are artistic approximations. Speech relies on available device voices. The [president’s office](docs/graphics/OFFICE.md) is a real-time 3D room. Justin and Matthew use the match skeleton with seated poses, hand gestures, head turns and animated facial details. The WebGL 2 renderer has a software fallback with the same geometry and controls.

Blender converted the source FBX files into textured triangles, skin weights and 30 Hz skeletal poses. The browser deforms the meshes and uses a software depth buffer with smooth lighting. Cropped poses are cached for reuse on phones. The pitch, benches and actors rotate with the camera. Centenary uses procedural, instanced architecture. Victor Tedesco and the tunnel retain their image backdrops.

The squad binary stores 16 models and officials.bin supplies two more on the same skeleton. Each block begins with two little-endian 32-bit counts for vertices and indices, followed by 11 floats per vertex, 16-bit indices and padding to a four-byte boundary. The motion file holds 3×4 skinning matrices per bone quantised at 1/10000. Clip offsets in plays.json are measured in 16-bit elements.

## Credits

- Centenary survey © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright). See [the source log](THIRD_PARTY_ASSETS.md) for measurements and licences.

- [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox) commit 0943055db6ec570bcef9f2c8b41c9e5467c808f9, MIT, copyright Microsoft 2020. See dist/Rocketbox-LICENSE.txt. Adapted and recombined parts of Sports Male 01–04, Business Male 01–03, 05 and 06, and Male Adult 03, 04, 06, 07, 14, 16 and 17. Animation sources include idle breathe, idle angry, neutral and slow walks, run neutral, seated idle neutral, nervous, relaxed, look around and scratch head, seated shrug, clapping, listening and talking gestures. Additional joint animation for the bottle, trip, fall, whistle, pushes and referee card was authored for this game.
- Anton, SIL Open Font License in dist/OFL.txt.
- [Grass Ground](https://polyhaven.com/a/grass_ground) from Poly Haven, CC0.
- Generated cover, stadium, bench, tunnel and character texture art based on the supplied references. The room, furniture, props and hearing camera are built in code.
