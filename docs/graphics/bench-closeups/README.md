# Matthew and Nicky on the bench

[Play the game](https://matthew-stay-on-the-bench.michaeljcalleja.chatgpt.site/)

Choose **Centenary** and press **Talk** at kick-off. Nicky sits on Matthew’s left. Pick either reply to see Matthew take his turn. Use **Squad** to talk to Liam on the right. A red card leads to Liam’s reaction and Justin’s hearing in Swieqi.

## Portrait comparisons

Both columns show the same scenes, camera settings, match minute and animation time in Chromium. The emulated viewport is 394 × 696 with 3× pixel density, Medium graphics and the winter preset. The match canvas grew from 520 × 919 to 946 × 1,670. The images include the actual controls and text. Select a frame to inspect it at full size.

| Previous live build | Updated game |
| --- | --- |
| [![Nicky conversation before the fix](before/nicky.jpg)](before/nicky.jpg) | [![Nicky on his own seat](after/nicky.jpg)](after/nicky.jpg) |
| [![The dugout before](before/bench.jpg)](before/bench.jpg) | [![The new dugout](after/bench.jpg)](after/bench.jpg) |
| [![Speaking with Liam before](before/liam.jpg)](before/liam.jpg) | [![Speaking with Liam after](after/liam.jpg)](after/liam.jpg) |
| [![Liam reacts to the dismissal before](before/coach.jpg)](before/coach.jpg) | [![Liam reacts to the dismissal after](after/coach.jpg)](after/coach.jpg) |
| [![Justin’s office before](before/office.jpg)](before/office.jpg) | [![Justin’s office after](after/office.jpg)](after/office.jpg) |

## What changed

Previously both seated bodies rotated toward each other by 60 degrees. Their shins and feet crossed in the gap between adjacent seats. Now the pelvis, thigh, calf, ankle and toe joints keep their seated transforms throughout the exchange. The spine turns at the waist, the head follows the other speaker, and one forearm lifts with the line. The conversation camera respects the side of the bench where the other person sits.

The main characters now use a WebGL 2 close-up pass with a depth map for self-shadowing, filtered face and clothing textures, soft highlights and anti-aliased edges. Matthew’s glasses have solid rims and side arms. Nicky and Liam have fitted shirts and separate insignia. The office and bench share the collar and sleeve treatment. Justin’s beard follows the jaw mesh, and his office camera devotes more pixels to the visible portion of the scene on phones.

The stadium now has moulded dugout seats, a shadow map for the shelters, weathered blockwork and more varied turf. Bags and bottles sit clear of the centre pair.

## What to expect

These are still stylised game models. Some fingers and elbows remain angular. The motion clips repeat, distant spectators use cutouts and the 360° view uses fixed seated poses. Devices without WebGL 2 use the software character renderer and the original stadium backdrop. The higher resolution costs more graphics memory and rendering time. The desktop and touch checks used Chromium on Linux with software graphics. They do not measure physical iPhone or laptop performance.

## Reproduce the comparison

Run from the root with Chromium, Playwright and Pillow installed.

```sh
node version.cjs
node tests/graphics/seating.cjs
mkdir -p /tmp/swieqi-617972f
git archive 617972f dist | tar -x -C /tmp/swieqi-617972f
python tests/graphics/closeups.py /tmp/swieqi-previous --baseline /tmp/swieqi-617972f/dist
python tests/graphics/closeups.py /tmp/swieqi-current
```

The pose test checks all 120 seated frames, two directions and both speakers. The camera test checks both halves of each exchange with Nicky and Liam, including left and right order, chair separation, turn direction and speaker changes. The test tools and images are outside the public distribution.

## Desktop rendering checks

[Review all 34 camera views](../after/check/contact.jpg) or inspect the [previous timings](../../stadium/after.json) and [updated timings](../after/check/metrics.json).

The table gives frames per second for the previous release and the update, in that order. The test ran under Linux on an AMD EPYC 9V74 with a four-core quota and headless Chromium 156.0.8078.79 using software WebGL 2. Each scene used a 1920 × 1080 viewport, the golden-hour preset, the fixed camera setting and 24 measured frames after two warm-up frames.

| Graphics | Bench | 360° orbit | Touchline | Trip and brawl |
| --- | ---: | ---: | ---: | ---: |
| Low | 60.1 → 47.4 | 59.1 → 60.0 | 62.2 → 52.5 | 51.2 → 54.4 |
| Medium | 53.6 → 42.9 | 55.4 → 53.6 | 47.0 → 38.1 | 25.6 → 24.7 |
| High | 42.2 → 42.9 | 31.1 → 38.3 | 52.1 → 44.9 | 18.4 → 19.3 |
| Ultra | 35.1 → 34.7 | 21.6 → 33.6 | 34.5 → 23.6 | 11.4 → 12.5 |

The 34 scene captures and the bench and touchline measurements come from c10e9bf. The final change in 52fbc50 reduces data transfers for moving groups on software graphics. We repeated the orbit and trip measurements with that change. The High brawl improved from 8.8 fps in the first pass of this update to 19.3 fps. The sharper rendering costs time on the touchline at every tier. The High setting missed the 60 fps target on this software renderer. Performance on a physical phone or a laptop GPU remains unmeasured.
