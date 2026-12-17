# Matthew • Stay on the Bench

Serve **dist** over HTTP. Run `node version.cjs` after editing src/ to refresh the content-addressed script. Run `node tests/game.cjs` for gameplay regressions. Open /viewports.html to try phone layouts. All visual assets are served with the game.

## Controls

- WASD, arrows or joystick move Matthew. Shift runs. E stands or offers four seats. G walks to a destination. Steer to cancel a route.
- The touchline follows a 340 m perimeter. Keep off the playing surface. Stand in the rings to cool down.
- T talks to the nearest person. While seated, F or Squad opens portraits of all nine reserves, both coaches, the physio and two club officials. Choose a reply with 1 or 2.
- Drag to turn the camera or use Q and R. V or 360° starts an automatic orbit. Press again to reset. Movement follows the view.
- C claps, B berates. M opens Mischief with the referee’s likely response shown beside each option. Esc pauses.
- Two yellows or a straight red lead to the tunnel and a meeting in Swieqi. Justin reacts to the offence. Pick an apology or an excuse, then continue through his verdict to the report.

## Rendering and story

The 90-second comedy game has scripted goals and fictional dialogue. The stadiums and likenesses are artistic approximations. Speech relies on available device voices. The three office shots are interactive illustrated dialogue scenes.

Blender converted the source FBX files into textured triangles, skin weights and 30 Hz skeletal poses. The browser deforms the meshes and uses a software depth buffer with smooth lighting. Cropped poses are cached for reuse on phones. The pitch, benches and actors rotate with the camera. Stadium architecture and the tunnel use image backdrops.

The squad binary stores 16 models. Each block begins with two little-endian 32-bit counts for vertices and indices, followed by 11 floats per vertex, 16-bit indices and padding to a four-byte boundary. The motion file holds 3×4 skinning matrices per bone quantised at 1/10000. Clip offsets in plays.json are measured in 16-bit elements.

## Credits

- [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox) commit 0943055db6ec570bcef9f2c8b41c9e5467c808f9, MIT, copyright Microsoft 2020. See dist/Rocketbox-LICENSE.txt. Adapted and recombined parts of Sports Male 01–04, Business Male 01–03, 05 and 06, and Male Adult 03, 04, 06, 07, 14, 16 and 17. Animation sources include idle breathe, idle angry, neutral and slow walks, run neutral, seated idle neutral, nervous, relaxed, look around and scratch head, seated shrug, clapping, listening and talking gestures. Additional joint animation for the bottle, trip, fall, whistle, pushes and referee card was authored for this game.
- Anton, SIL Open Font License in dist/OFL.txt.
- [Grass Ground](https://polyhaven.com/a/grass_ground) from Poly Haven, CC0.
- Generated cover, stadium, bench, tunnel and office art based on the conversation and photo references.
