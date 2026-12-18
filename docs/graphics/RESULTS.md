# Graphics and controls report

This records the first seven graphics passes. The [interactive 3D office](OFFICE.md) supersedes the earlier hearing images and the office limitations recorded here.

1. **Light** • Baked a CC0 outdoor probe. Added sRGB conversion for skinned subjects, exposure presets, per-channel ACES and AgX fits, projected shadows and contact patches.
2. **Pitch** • Combined four Grass Ground scan channels, mip selection, directional mowing, near grass strokes, wear, textured paint, drains and sprinkler heads. Kept the 104 × 66 m field and 340 m walk.
3. **Grounds** • Dressed both stands with original supporter cutouts, fictional boards, flags, live scoring, floodlight glow and reacting rows. Added run-off equipment, a sagging net and a signed, darker tunnel.
4. **People** • Added Nicky Farrugia and Liam with custom head maps, portraits, distinctive builds and shirts on the existing rig. Kept nine reserves plus the assistant, keeper coach and physio. Added higher-resolution close-up shading, small eyelid, mouth and cloth movements.
5. **Interactions** • Squad works standing or seated. All 54 targets have at least two openings. There are 122 base exchanges plus callbacks. Nicky quietly trades Juve and Inter digs with Matt. Liam interrupts distractions and argues after a straight red or a second yellow before the walk to Justin. Added ball panels, goal cues, fall contact and bottle spray.
6. **Camera** • Added the gantry option, eased close framing, selective background softness, a reverse angle and five conditions. The roof lights and weather respond to the chosen preset.
7. **Runtime** • Added four selectable tiers, automatic selection, adaptive pixel scale, distant mesh reduction, cached scenery, bounded poses, deferred assets, loading progress, lint and end-to-end browser coverage.

## Performance

Chromium 156.0.8078.79 on a cloud Linux AMD EPYC 9V74 host with four logical CPUs of quota, GPU disabled and DPR 1. Each view uses a deterministic seed and frame. Timings average 24 animation frame intervals after two warmups per view. The harness advances game time by 1/60 s per sample and fixes resolution within each tier. Real play adapts resolution. Tiers did not exist before, so the four baseline rows are separate runs of the same code. Small differences between runs are noise. Timings preceded a CSS-only change to hide controls on direct office entry. Distribution size includes that change.

| 1080p FPS | Bench | Orbit angle | Touchline | Brawl |
|---|---:|---:|---:|---:|
| Low | 30.7 → 40.2 | 19.5 → 42.4 | 25.8 → 48.6 | 18.0 → 35.9 |
| Medium | 37.0 → 50.7 | 20.4 → 31.1 | 25.1 → 33.9 | 18.9 → 23.0 |
| High | 32.5 → 36.9 | 21.6 → 21.1 | 24.0 → 28.0 | 17.9 → 17.0 |
| Ultra | 36.0 → 24.4 | 23.1 → 15.9 | 25.8 → 17.2 | 16.1 → 10.2 |

At a 390 × 844 viewport on the same host, Low recorded 60.1 fps for bench, 60.1 fps for orbit, 60.2 fps for touchline, 54 fps for the brawl.

Static files grew from 12,948,639 to 15,823,832 bytes (+22.2%). High at the bench fetched 12.95 → 14.41 MB over loopback. The working tree grew from 13.1 to about 112.6 MB uncompressed. 96.5 MB are review JPEGs excluded from the game. No file reaches 50 MB.

Operations count selected Canvas API submissions including offscreen work. Triangles count indexed avatar triangles processed on cache misses, not field primitives. JS time measures synchronous draw work. Images estimate decoded RGBA source size from the harness image list. Poses count cached RGBA surfaces. These figures exclude canvas intermediates, copies, CSS backgrounds, light data, mesh storage and browser overhead. They are not a GPU memory measurement. Load counts resource bytes through scene entry on the static test server, including UI and scene images.

## Before at 1920 × 1080

| Tier | View | FPS | Frame ms | JS ms | Canvas ops | Mesh triangles | Images MiB | Poses MiB | Load MB |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|
| low | bench | 30.7 | 32.6 | 9.2 | 15 | 3,107 | 92.0 | 7.8 | 12.95 |
| low | orbit | 19.5 | 51.4 | 19.9 | 312 | 22,668 | 92.0 | 14.3 | 12.95 |
| low | touchline | 25.8 | 38.8 | 11.6 | 291 | 29,233 | 92.0 | 6.0 | 12.95 |
| low | trip | 18.0 | 55.5 | 26.4 | 296 | 33,233 | 92.0 | 25.4 | 12.95 |
| medium | bench | 37.0 | 27.0 | 7.5 | 15 | 3,107 | 92.0 | 7.8 | 12.95 |
| medium | orbit | 20.4 | 49.1 | 17.3 | 312 | 22,668 | 92.0 | 14.3 | 12.95 |
| medium | touchline | 25.1 | 39.8 | 12.7 | 291 | 29,233 | 92.0 | 6.0 | 12.95 |
| medium | trip | 18.9 | 52.8 | 24.8 | 296 | 33,233 | 92.0 | 25.4 | 12.95 |
| high | bench | 32.5 | 30.8 | 7.7 | 15 | 3,107 | 92.0 | 7.8 | 12.95 |
| high | orbit | 21.6 | 46.3 | 18.6 | 312 | 22,668 | 92.0 | 14.3 | 12.95 |
| high | touchline | 24.0 | 41.8 | 12.9 | 291 | 29,233 | 92.0 | 6.0 | 12.95 |
| high | trip | 17.9 | 55.7 | 26.8 | 296 | 33,233 | 92.0 | 25.4 | 12.95 |
| ultra | bench | 36.0 | 27.8 | 7.8 | 15 | 3,107 | 92.0 | 7.8 | 12.95 |
| ultra | orbit | 23.1 | 43.3 | 15.3 | 312 | 22,668 | 92.0 | 14.3 | 12.95 |
| ultra | touchline | 25.8 | 38.7 | 11.6 | 291 | 29,233 | 92.0 | 6.0 | 12.95 |
| ultra | trip | 16.1 | 62.0 | 33.1 | 296 | 33,233 | 92.0 | 25.4 | 12.95 |

## After at 1920 × 1080

| Tier | View | FPS | Frame ms | JS ms | Canvas ops | Mesh triangles | Images MiB | Poses MiB | Load MB |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|
| low | bench | 40.2 | 24.9 | 9.9 | 13 | 3,331 | 82.6 | 2.7 | 13.48 |
| low | orbit | 42.4 | 23.6 | 9.7 | 112 | 10,891 | 82.6 | 5.3 | 13.48 |
| low | touchline | 48.6 | 20.6 | 6.5 | 87 | 6,855 | 82.6 | 2.1 | 13.48 |
| low | trip | 35.9 | 27.9 | 12.9 | 111 | 10,785 | 106.6 | 4.9 | 14.42 |
| medium | bench | 50.7 | 19.7 | 7.0 | 13 | 3,331 | 82.6 | 5.1 | 13.48 |
| medium | orbit | 31.1 | 32.1 | 13.1 | 157 | 11,718 | 82.6 | 7.7 | 13.48 |
| medium | touchline | 33.9 | 29.5 | 10.0 | 122 | 9,543 | 82.6 | 3.2 | 13.48 |
| medium | trip | 23.0 | 43.4 | 19.0 | 150 | 17,071 | 106.6 | 8.8 | 14.42 |
| high | bench | 36.9 | 27.1 | 12.0 | 13 | 3,331 | 98.6 | 12.3 | 14.41 |
| high | orbit | 21.1 | 47.3 | 22.5 | 216 | 13,686 | 98.6 | 13.5 | 14.41 |
| high | touchline | 28.0 | 35.7 | 13.4 | 154 | 12,798 | 98.6 | 5.1 | 14.41 |
| high | trip | 17.0 | 58.7 | 27.9 | 187 | 19,296 | 122.6 | 15.4 | 15.34 |
| ultra | bench | 24.4 | 41.0 | 14.1 | 13 | 3,331 | 98.6 | 18.0 | 14.41 |
| ultra | orbit | 15.9 | 63.0 | 23.5 | 250 | 15,054 | 98.6 | 18.4 | 14.41 |
| ultra | touchline | 17.2 | 58.0 | 18.8 | 183 | 15,942 | 98.6 | 6.2 | 14.41 |
| ultra | trip | 10.2 | 98.0 | 47.8 | 205 | 24,601 | 122.6 | 25.8 | 15.34 |

## After at 390 × 844

| Tier | View | FPS | Frame ms | JS ms | Canvas ops | Mesh triangles | Images MiB | Poses MiB | Load MB |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|
| low | bench | 60.1 | 16.6 | 3.9 | 13 | 3,331 | 82.6 | 1.7 | 13.48 |
| low | orbit | 60.1 | 16.6 | 3.8 | 71 | 2,695 | 82.6 | 0.9 | 13.48 |
| low | touchline | 60.2 | 16.6 | 3.9 | 54 | 3,263 | 82.6 | 1.0 | 13.48 |
| low | trip | 54.0 | 18.5 | 8.6 | 88 | 7,300 | 106.6 | 2.2 | 14.42 |
| medium | bench | 57.6 | 17.4 | 4.7 | 13 | 3,331 | 82.6 | 2.2 | 13.48 |
| medium | orbit | 61.3 | 16.3 | 4.9 | 98 | 4,484 | 82.6 | 1.4 | 13.48 |
| medium | touchline | 60.0 | 16.7 | 4.5 | 76 | 4,580 | 82.6 | 1.3 | 13.48 |
| medium | trip | 57.3 | 17.5 | 11.3 | 116 | 15,226 | 106.6 | 3.9 | 14.42 |
| high | bench | 53.3 | 18.8 | 7.2 | 13 | 3,331 | 98.6 | 2.5 | 14.41 |
| high | orbit | 57.6 | 17.4 | 5.9 | 143 | 4,959 | 98.6 | 2.1 | 14.41 |
| high | touchline | 60.4 | 16.6 | 5.0 | 91 | 5,124 | 98.6 | 1.4 | 14.41 |
| high | trip | 53.7 | 18.6 | 12.2 | 131 | 15,469 | 122.6 | 4.0 | 15.34 |
| ultra | bench | 53.0 | 18.9 | 6.4 | 13 | 3,331 | 98.6 | 2.5 | 14.41 |
| ultra | orbit | 55.9 | 17.9 | 6.6 | 171 | 5,898 | 98.6 | 2.5 | 14.41 |
| ultra | touchline | 57.2 | 17.5 | 6.3 | 110 | 5,896 | 98.6 | 1.5 | 14.41 |
| ultra | trip | 44.8 | 22.3 | 13.1 | 149 | 16,551 | 122.6 | 4.1 | 15.34 |

## Visual comparison

Sequence and framing are held as close as the content permits. Nicky and Liam use the prior conversation camera for their baselines, coach uses the earlier red-card shot and gantry uses the earlier touchline at the same position. The updated tunnel frame advances by the added conversation duration. The test driver handles rain, lighting, quality, camera and frame selection. Render-only scenes do not create production shortcuts.

[Original](before/contact.jpg) · [Final](after/phase-7/contact.jpg) · [Phone](after/mobile/contact.jpg) · [Review](REVIEW.md) · [Plan](PLAN.md)

## Limits and follow-up

- The 60 fps High laptop and 30 fps Low phone targets remain unverified on physical devices. Software-rendered 1080p falls short, especially with multiple moving close-ups. Some views are slower than the baseline. The orbit benchmark holds the selected angle. Turning the camera continuously incurs additional work.
- This is still a custom software renderer. Canvas filters, a pre-sampled light probe and projected masks approximate parts of the brief. There is no complete linear HDR pipeline, true shadow-map cascade, universal prop shadow receiving, temporal AA, full anisotropic sampling, screen-space AO or physical wet reflections. The projected tufts are short screen-space strokes.
- The stands and dugout remain photographic layers. Supporters share a small billboard atlas. Not every spectator is an individual actor. Staff props, crowd animations and lighting are partial. The camera does not traverse a fully modelled tunnel or stadium. The three original office illustrations and title poster remain fixed.
- The inherited Rocketbox meshes and clips are still visible in close-up. The two new likenesses are stylised. Reuse of faces, occasional overlap, foot slide and abrupt transitions are possible. There is no new full mocap library, full foot IK, simulated cloth, fully rigged eyes, advanced hair or ragdoll simulation. Goal and bottle effects are timed. The distant football is a scripted backdrop.
- The custom quantised rig files and WebP/JPEG atlases stay compatible with the existing rasteriser. It has no GLB or KTX2 pipeline. A renderer and asset conversion project would be needed for those formats to reduce GPU costs.
- Interactions use authored branches and context. Both elevens and the principal touchline roles are selectable. Crowd members use a supporter representative. Justin remains in the hearing. The explicit request to keep the Swieqi cast and grounds overrides the generic fictional-only brief. New sponsors and extras are fictional.
- No paid, gated or login-dependent assets are pending. No account action is needed to play. The pull request is open for review and the website is published separately.
