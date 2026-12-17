# Matthew • Stay on the Bench

Static browser game. Serve the **dist** directory over HTTP. No build or external API is needed.

- WASD or arrows move Matthew. On a phone, drag the thumbstick.
- C claps. B berates. Escape or the pause button pauses the match.
- Reach the glowing circles to lower rage. Two cautions end the match.
- WebGL 2 renders the 3D scene. Photo mode uses perspective projection, transparent character frames and a software-rendered pitch. It starts automatically without WebGL and is also available from pause on WebGL devices.

Run `node tests/game.cjs` for match and input regression checks with a stub renderer. Open `/viewports.html` for phone-size browser checks. A resized frame does not reproduce hardware touch or mobile browser quirks.

The stadiums are artistic reconstructions. The player movements and goals are scripted for a 90-second game. Speech depends on the browser's installed voices.

## Assets

- Three.js r160 (MIT, dist/LICENSE)
- Anton (SIL Open Font License, dist/OFL.txt)
- [Grass Ground](https://polyhaven.com/a/grass_ground) from Poly Haven (CC0)
- Original generated cover, player poses and stadium textures based on supplied references.
