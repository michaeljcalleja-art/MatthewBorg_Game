# Centenary performance and verification

The tests ran on a cloud Linux machine reporting an AMD EPYC 9V74 and four CPU cores of quota, in headless Chromium 156.0.8078.79 with software WebGL 2. Phone tests use Chromium touch and viewport emulation. No physical handset, accelerometer, Safari or dedicated gaming GPU was measured. The measurements cannot certify the 60 fps laptop or 30 fps handset targets.

## Matched shots

The [before](before.json) test used the graphics-realism head at 18159e2. The [after](after.json) test used the Centenary distribution. Both used 1920 × 1080, golden hour, ACES, a fixed camera per scene, two warm-up frames followed by 24 timed frames, the same simulation step and the same browser. Frame time includes requestAnimationFrame scheduling. The orbit entry is a stationary rotated view while standing. A separate seated turning test follows below.

| Tier | Shot | Frame ms, old → new | FPS, old → new | Canvas calls, old → new | GL calls on redraw | Payload MB, old → new |
|---|---|---:|---:|---:|---:|---:|
| Low | Bench | 18.94 → 16.63 | 52.8 → 60.1 | 13.29 → 7.96 | 24 | 13.56 → 13.96 |
| Low | Orbit | 23.13 → 16.91 | 43.2 → 59.1 | 111.54 → 65.54 | 55 | 13.56 → 13.96 |
| Low | Touchline | 19.72 → 16.09 | 50.7 → 62.2 | 87.13 → 76.79 | 46 | 13.56 → 13.96 |
| Low | Trip | 28.15 → 19.55 | 35.5 → 51.2 | 110.92 → 89.08 | 45 | 14.81 → 15.54 |
| Medium | Bench | 22.46 → 18.65 | 44.5 → 53.6 | 13.29 → 7.96 | 24 | 13.56 → 13.96 |
| Medium | Orbit | 32.59 → 18.06 | 30.7 → 55.4 | 156.67 → 85.46 | 55 | 13.56 → 13.96 |
| Medium | Touchline | 32.24 → 21.28 | 31.0 → 47.0 | 121.88 → 101.29 | 46 | 13.56 → 13.96 |
| Medium | Trip | 50.66 → 39.12 | 19.7 → 25.6 | 150.38 → 119.67 | 45 | 14.81 → 15.54 |
| High | Bench | 27.75 → 23.71 | 36.0 → 42.2 | 13.29 → 7.96 | 24 | 14.48 → 14.89 |
| High | Orbit | 47.58 → 32.13 | 21.0 → 31.1 | 215.79 → 104.54 | 55 | 14.48 → 14.89 |
| High | Touchline | 40.36 → 19.21 | 24.8 → 52.1 | 153.96 → 123.63 | 46 | 14.48 → 14.89 |
| High | Trip | 58.85 → 54.39 | 17.0 → 18.4 | 186.92 → 143.75 | 45 | 15.73 → 16.47 |
| Ultra | Bench | 42.25 → 28.48 | 23.7 → 35.1 | 13.29 → 7.96 | 24 | 14.48 → 14.89 |
| Ultra | Orbit | 68.88 → 46.38 | 14.5 → 21.6 | 250.00 → 111.54 | 55 | 14.48 → 14.89 |
| Ultra | Touchline | 59.86 → 29.01 | 16.7 → 34.5 | 182.96 → 142.04 | 46 | 14.48 → 14.89 |
| Ultra | Trip | 94.86 → 87.94 | 10.5 → 11.4 | 204.83 → 161.17 | 45 | 15.73 → 16.47 |

The four-shot means compare all four cameras at equal weight. Low 22.48 → 17.30 ms, Medium 34.49 → 24.28 ms, High 43.63 → 32.36 ms, Ultra 66.46 → 47.95 ms. Each of the sixteen measured shot and tier combinations improved in this run. A fixed shot cannot establish continuous-motion parity.

Canvas calls count the same instrumented 2D operations in both builds. The old ground used zero WebGL draws. The GL column shows actual submissions on the last background rebuild, including the sky. While that camera, light and any visible scoreboard are unchanged, each subsequent frame adds **zero** stadium GL draws. Animated field actors and incidents continue on the match canvas. A turn that stays inside the cached software frustum uses one reprojection draw. The JSON includes the last rebuild’s triangle count and the cumulative number of background rebuilds, including scene preparation. Canvas and GL counts represent different kinds of work.

Download is the browser’s encoded bytes for the scene including the page on the local HTTP server. The complete distribution grew from 15,814,330 to 17,816,020 bytes, a difference of 2,001,690 bytes. Main images are loaded on demand so the player need not download both stadiums. The first bench uses three new procedural WebP maps. The full distribution retains earlier assets for Victor Tedesco, the office and the compatibility path. Individual image memory, mesh buffers, additional texture storage and first-use GPU shader compilation are separate costs. The new panorama, reference, comparison and instrumentation files are excluded from the distribution.

### Longer front-bench run

A second paired test alternates the old and new builds for each tier on the same machine. After an extra twelve-frame warm-up the driver averages 120 frames. These [independent results](steady.json) show the sensitivity to cache state and scheduling. Both samples are retained.

| Tier | Frame ms, old → new | FPS, old → new | Canvas calls, old → new |
|---|---:|---:|---:|
| Low | 17.76 → 17.31 | 56.3 → 57.8 | 13.03 → 7.77 |
| Medium | 19.05 → 16.69 | 52.5 → 59.9 | 13.03 → 7.77 |
| High | 26.73 → 18.76 | 37.4 → 53.3 | 13.03 → 7.77 |
| Ultra | 39.17 → 21.49 | 25.5 → 46.5 | 13.03 → 7.77 |

## Seated turning and stalls

In a [separate test](motion.json), the camera turns by 0.028 radians each frame on High at 1280 × 720. Twelve samples follow two warm-ups. One synchronous pixel read per sample forces completion of the canvas work. The seated first-person path is independent of the front-facing neighbour cache. This stresses the CPU-to-GPU exchange. It is distinct from the fixed-camera frame pacing above.

| Build | Mean ms | Median ms | Slowest ms |
|---|---:|---:|---:|
| Previous | 85.53 | 61.85 | 237.90 |
| New | 67.84 | 16.35 | 605.10 |

The software WebGL path caches a wider field from the same seated eye and checks all four corner rays before reuse. Looking beyond that area rebuilds the geometry pass. The slowest frame above is a visible hitch on the software driver. Full resolution returns when the camera settles. Hardware WebGL takes the direct geometry path. Without WebGL 2 the game remains playable through the original backdrop and horizontal orbit. The first-person architectural view requires WebGL 2.

## Verification

* Bundle generation, digest, parse and size checks. Existing game regressions exercise the four seating choices, 54 conversations, incidents, dismissals, travel and replay.
* Site checks cover 1,692 bucket seats, 34 dugout seats, 53 sign slots, repeatable colours and positions, finite indexed geometry, solar elevations and camera axes at both tilt limits in 5° steps.
* Real input events on emulated 390 × 844 and 844 × 390 touch screens and a 1440 × 900 desktop exercise both benches, end seat, drag, pinch or wheel, simulated orientation events, reset and venue isolation. The full-match suite covers the red card, Liam, tunnel, Justin’s 3D office and replay. The office has a separate WebGL-disabled test.
* The 34-scene screenshot harness ran in two batches. One initial run exceeded the 15 s setup timeout at the trip scene while a separate renderer was exporting panoramas. The remaining batch was recaptured independently. The motion and fixed benchmarks ran separately. The seated turn test used the same turning code and preceded the last optimisation of the front-facing bench shot. The final fixed and 120-frame bench tests include that optimisation. See [visual review and commands](REVIEW.md).

For the supplemental tests, export the old distribution first and use the current testing harness for both versions.

```sh
mkdir -p /tmp/centenary-base
git archive 18159e2 -- dist | tar -x -C /tmp/centenary-base
python tests/stadium/motion.py /tmp/centenary-base/dist dist /tmp/spin.json
python tests/stadium/steady.py /tmp/centenary-base/dist dist /tmp/steady.json
```
