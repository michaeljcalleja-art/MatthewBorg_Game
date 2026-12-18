# Graphics plan, starting at 18ec7a5

## Findings

This is a static game with a custom, unversioned software renderer. The baseline version is match-d2949d725780.js. Chromium 156.0.8078.79 supplies Canvas 2D. No three.js, WebGL, physics engine or package manager is involved. I checked the installed Playwright 1.62 API and the [Canvas filtering documentation](https://developer.mozilla.org/en-US/docs/Web/API/CanvasRenderingContext2D/imageSmoothingQuality). Use feature detection since browsers differ.

Run `node version.cjs`, then serve `dist` via `python -m http.server 3000 --directory dist`. Test with `node tests/game.cjs`. There was no linter. The harness in tests/graphics runs in an isolated headless Chromium with GPU disabled. It never ships in dist.

- src/avatars.js deforms the Microsoft Rocketbox characters on the CPU and shades textured triangles in a software depth buffer. It caches cropped poses. The 16 indexed bind meshes in dist/cast/squad.bin use three influences per vertex. plays.bin holds 30 Hz world transforms for 80 bones. plays.json indexes them. faces.jpg and uniforms.jpg are atlas textures with 512 and 1024 pixel cells. MIT terms accompany the game.
- src/pitch.js projects the 104 × 66 m field, goals, markings, actors and dugouts, composites the ground0/1.jpg and bench.jpg plates, and samples turf.jpg. The perimeter is 340 m. Retain it to preserve navigation. Original set dressing includes photographic plates, a 0.48 m seat, 1.55 m flagpoles and 7.32 × 2.44 m goals. Existing line widths top out at 11 cm.
- src/camera.js drives orbit and inverse steering. src/staging.js frames the six incidents, referee and tunnel. src/incidents.js owns their dialogue and the office stills. src/game.js owns clock, input and discipline. src/touchline.js provides seats, proximity and scripted exchanges. The original lighting uses camera-relative normals and flat ellipses. Menus and score controls live in dist/index.html.
- Initial measurements are in before/metrics.json. All four baseline labels exercise identical code, so differences are noise. Baseline distribution is 12,948,639 bytes. A cache miss means a fresh skinned mesh. On this software browser even the unchanged build misses the requested hardware targets.

## Phases

1. Add a single lighting configuration, outdoor probe, linear-light arithmetic for meshes, tone comparison, contact and directional shadows, quality and weather controls. Scale effects from the outset.
2. Sample the scanned field channels, add distance filtering, mowing response, blades, worn paint and runoff details. Preserve the field and player coordinates.
3. Integrate original sponsor and crowd sheets, daylight and floodlight treatments, reactive stands, props, nets, wind and tunnel details.
4. Add Nicky and Liam on the same skeleton, improve the portraits, vary body, fabric, hair and expression. Rocketbox is an older rig with limited close-up detail. Retain its detailed meshes and improve them consistently. Use generated skin textures for the two approved likenesses.
5. Add motion cues, look direction, exchanges and interventions. Keep existing controls, score, caution thresholds, saves and audio. Only alter interactions requested by the user. Use timing, venue, proximity and recent events for variety.
6. Frame conversations and incidents, add a high long-lens view and restrained lens effects. Keep the controllable orbit.
7. Verify tier budgets, loading, weather and mobile layouts. Document results and gaps. Compare each capture set with baseline and a broadcast reference reviewed outside the repository.

## Sources and risks

Use only the existing MIT Rocketbox rig and clips, [Grass Ground](https://polyhaven.com/a/grass_ground) by Charlotte Baglioni and [Kloppenheim 06](https://polyhaven.com/a/kloppenheim_06) by Greg Zaal, both CC0. Generate original artwork for new people, fictional owl crests, stands, sponsor signs and supporter cutouts. Swieqi and the named personal cast and grounds are retained by explicit instruction. Do not fetch gated content or execute anything from a downloaded asset.

The principal cost is rasterising uncached poses, followed by copying large canvases. Canvas has no programmable depth or GPU sampler, so prefer prefiltering, cached masks, atlases, projected shadows and projected blade layers. Photographic stands and office plates cannot receive geometric shadows. Keep the current rig format unless a compatible compression path can be validated. The cloud machine does not represent a laptop GPU or phone. Report results for the actual test host.
