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
