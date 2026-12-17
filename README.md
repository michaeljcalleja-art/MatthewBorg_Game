# Matthew • Stay on the Bench

Serve **dist** over HTTP. Run `node version.cjs` after edits to src/ to refresh the content-addressed script. No external API is needed. Run `node tests/game.cjs` for the match and input regression checks. Open `/viewports.html` to check phone layouts.

- Move with WASD, arrows or the joystick. Walking gets Matt up. Use E to stand or select a seat, G to walk to a destination and T to talk. Manual steering cancels navigation.
- Left and right follow a 340 m perimeter. The camera turns towards the pitch on each new side. Up moves onto the pitch and risks a caution.
- Pick 1 or 2 in conversations. The match clock pauses for replies. C claps and B berates. Escape pauses play.
- The match is a 90-second comedy game with scripted goals. The stadiums and characters are artistic approximations. Speech uses installed voices.

## Rendering

The player, officials, staff and squads use textured 3D meshes. Blender converted the FBX files into indexed triangles, skin weights and 30 Hz skeletal transforms. The browser deforms each mesh and draws it with a software depth buffer, caching recently used views to limit repeated work on phones. The pitch uses perspective projection. Stands and the reverse-angle bench view use image backdrops.

## Credits

- [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox) commit 0943055db6ec570bcef9f2c8b41c9e5467c808f9, MIT, copyright Microsoft 2020. See dist/Rocketbox-LICENSE.txt. Adapted Business Male 02, 03, 05 and Sports Male 02, 03. Male clips include idle breathe 01, walk neutral, run neutral, sit chair idle neutral 01, claphands 01, gestic talk excited 01, gestic talk neutral 01 and sit chair gestic shrug 01.
- Anton (SIL Open Font License, dist/OFL.txt)
- [Grass Ground](https://polyhaven.com/a/grass_ground) from Poly Haven (CC0)
- Generated cover, dugout and stadium imagery based on the conversation and photo references.
