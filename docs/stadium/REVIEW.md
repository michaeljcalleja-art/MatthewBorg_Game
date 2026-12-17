# Comparing the Ta’ Qali model with the ground

All pictures here are renders from the game. The numbers refer to the supplied views in their original order. No photographer’s originals, map screenshots, real sponsor artwork or textures taken from those images are reproduced. See the [measurement record](REFERENCE.md), [site plan](plan.png), [asset register](../../THIRD_PARTY_ASSETS.md) and [performance results](PERFORMANCE.md).

## Camera fit

Coordinates are local metres, written as X, Y, Z. Height is above the playing surface. Lenses are calculated on a 36 mm horizontal sensor from the final vertical field of view and the actual reference aspect ratio. The real EXIF, lens distortion and any cropping are unknown. In particular, P6 may include phone panorama stitching.

| View | Eye | Aim | Vertical field | Equivalent focal length | Conditions |
|---|---|---|---:|---:|---|
| P1, centre spot | 0, 1.29, 0 | 0, 3.26, 37.30 | 62.2° | 21.8 mm | Winter |
| P2, west end | −45.70, 1.43, 28.23 | −18, 4.52, 41.55 | 45.4° | 32.3 mm | Afternoon |
| P4, halfway | 0, 6.47, 39.12 | 0.84, −3.39, −23.20 | 20.6° | 66.0 mm | Summer |
| P5, east box | 13, 6.60, 39.80 | 41, 2.02, −4 | 24.3° | 62.7 mm | Overcast |
| P6, east seats | 35.30, 6.71, 44.26 | 11.70, −6.24, −26 | 60° | 14.3 mm | Winter |

The aim point controls the pitch of the camera. It can fall below the field. The first three sets of estimates are in [iterations.json](../../tests/stadium/iterations.json). The [dimension file](../../stadiums/centenary.spec.json) holds the final cameras. P3 is older and only informed the layout. P7 is used for the plan.

## Render history

Each cell opens the original resolution. Pass 1 includes the failed P4 placement inside the press box. Pass 4 reveals a depth conflict on the banner which is resolved in pass 5. P5 uses a staged corner drill with anonymous existing rigs. P4 deliberately omits the group.

| View | First fit | Repositioned | Recalibrated | Detail review | Final |
|---|---|---|---|---|---|
| P1 | ![P1 pass 1](match/pass-1/1.jpg) | ![P1 pass 2](match/pass-2/1.jpg) | ![P1 pass 3](match/pass-3/1.jpg) | ![P1 pass 4](match/pass-4/1.jpg) | ![P1 pass 5](match/pass-5/1.jpg) |
| P2 | ![P2 pass 1](match/pass-1/2.jpg) | ![P2 pass 2](match/pass-2/2.jpg) | ![P2 pass 3](match/pass-3/2.jpg) | ![P2 pass 4](match/pass-4/2.jpg) | ![P2 pass 5](match/pass-5/2.jpg) |
| P4 | ![P4 pass 1](match/pass-1/4.jpg) | ![P4 pass 2](match/pass-2/4.jpg) | ![P4 pass 3](match/pass-3/4.jpg) | ![P4 pass 4](match/pass-4/4.jpg) | ![P4 pass 5](match/pass-5/4.jpg) |
| P5 | ![P5 pass 1](match/pass-1/5.jpg) | ![P5 pass 2](match/pass-2/5.jpg) | ![P5 pass 3](match/pass-3/5.jpg) | ![P5 pass 4](match/pass-4/5.jpg) | ![P5 pass 5](match/pass-5/5.jpg) |
| P6 | ![P6 pass 1](match/pass-1/6.jpg) | ![P6 pass 2](match/pass-2/6.jpg) | ![P6 pass 3](match/pass-3/6.jpg) | ![P6 pass 4](match/pass-4/6.jpg) | ![P6 pass 5](match/pass-5/6.jpg) |

## Five most visible differences in each view and corrections

### P1 · From the spot

1. The National Stadium rose across the gap under the roof. Reduced its assumed rim height after checking its silhouette and added screening trees on the service side.
2. The booth read as a solid wall. Separated the two bands of glazing, raised the camera booth and modelled mullions and a projecting ledge.
3. The roof underside was too bright. Darkened the roof sheet and its structural edge while keeping the crown light.
4. The seats lost their six-colour pattern behind the crowd. Reduced occupancy, concentrated it under cover, increased plastic reflectance and corrected the spectator atlas sampling.
5. The grass was very dark against the stand. Added pile sheen that responds to view and sun direction. P1 remains noticeably warmer than the game’s winter pitch. P4 was the main colour reference for the new turf.

The final roof width is about 89% of the frame. The central entrance, halfway stripe and crown line up. The optical alignment and colours are approximate.

### P2 · Low oblique view

1. The initial view put the wall on the left. Moved the eye to the western end.
2. The touchline ran almost vertically. Moved the eye infield and aimed across the line, toward the wall.
3. The overhang started too far to the right. Adjusted eye distance and focal length against the near roof corner.
4. The podium and windows occupied too much of the foreground. Rebalanced camera height, angle and distance to the kerb.
5. The glass was washed out against the sky. Adjusted the lighting, reflections, roof shadow and the density of spectators near the end.

The concrete is relatively clean. The photograph has more local staining, glare and surface irregularity.

### P4 · From the stand to the shelters

1. The first camera was in concrete. Moved it to the front of the press area with a clear line of sight to halfway.
2. The board was cropped at the top in pass 2. Changed camera height, focal length and downward tilt.
3. The board and centreline were too precisely centred. Offset the aim slightly to put the vertical halfway line left of centre as in P4.
4. The yard and tree line had little depth. Added low stone runs across the gravel and varied the trees. Their exact number and positions remain inferred.
5. Panels broke through the pink banner seen across the pitch. Separated both faces from the backing, increased depth precision and repeated the render.

The reference includes people, a blank screen and real advertising. The render shows a running scoreboard and fictitious lettering. The centre circle and bench endpoints differ slightly because the camera calibration is an estimate.

### P5 · East penalty area

1. A column bisected the right edge. Moved the eye forward of the obstructing support.
2. The goal was too small, then partly cropped. Matched the apparent mouth width, pulled back and rotated the final camera toward the goal.
3. Too much of the near penalty area was visible. Narrowed the field of view and adjusted the camera pitch.
4. The field was too saturated and the overhead net had a gap near the corner. Reduced overcast saturation and joined the two net runs.
5. The empty box provided no scale comparison. Placed fictional players in a corner drill using the match skeletons, without matching anyone’s identity.

The match choreography, kits, secondary structures and vegetation differ from the photograph.

### P6 · From the open seats

1. Too much of the canopy crossed the image. Moved farther east and changed the yaw to keep the end column on the left.
2. The east goal was out of frame. Widened the angle across the pitch and tested the crop against both goals.
3. The scoreboard was too far right. Shifted the aim until the screen was just left of centre.
4. Crowd sprites were cut through the middle. Corrected the atlas grid and concentrated spectators under the central roof, leaving most exposed rows empty.
5. The near seats were too bright and the turf strips too strong. Softened the seat colour variation and reduced the angular pile contrast.

The near row spacing, right-hand goal position, seats, eaves and skyline remain visibly approximate. This is a rectilinear projection.

## Plan check

![North-up orthographic plan of the 3D model](plan.png)

The camera is 155 m above the centre with its top edge oriented to true north. The plan scale is 12.41 pixels per metre at native resolution. The labels use the same basis as the model. This is an internal dimension check. Independent comparisons use the corner and roof readings in [REFERENCE.md](REFERENCE.md).

| Feature | External reading | Model | Resolution of comparison |
|---|---|---|---|
| Playing lines | P7 about 852 × 558 px, 100 × 65 m published | 100 × 65 m | Calibrating rulers |
| Long axis | P7 roughly 14.5° south of east | 14.458° | Consistent |
| Covered section | P7 X about −27.3 to +25.8, Z +35.9 to +46.4 | X ±26.7, Z +35.91 to +46.92 | Each edge within 0.9 m of the image estimate |
| Stand footprint | OSM 114.8 × 10.6 m, front +39.3 to +40.3 | 109 × 10.6 m, front +37.3 | Front differs by 2–3 m. The polygon may include end services or exclude the front walkway |
| Shelters | P7 about 90–100 px in length | 10.9 m each, 92.9 px at P7 scale | Compatible length. Individual surveyed coordinates unavailable |
| Screen | P4 centred over halfway, P7 narrow magenta structure behind the row | X 0, Z −39.46 | Depth and frame thickness estimated |

To check against P7 at its supplied size, use the mean corner position (631.25, 437) px, scales 8.52 and 8.58 px/m and a clockwise 14.458° rotation from image right. The model projects the front roof corners to (334, 679) and (775, 792) and the rear corners to (310, 770) and (751, 884). The west and east seat centres project to (609, 102) and (813, 155), the screen centre to (716, 109) and the wall endpoints to (102, 631) and (1001, 863). These are comparison coordinates for the original picture. Independent one-metre accuracy across all four structures remains unverified.

## Bench views

The centre of the 4096 × 2048 equirectangular is the direction across the pitch. Screen right points toward the west goal. Six square views taken from the same eye use guard texels and ray-space projection. Each lighting condition has an independent render. The match layer is omitted from the architectural panoramas. The seated neighbours and fourth official remain in place.

| Bench | Clear summer | Broken cloud | Overcast | Floodlit | Eight headings, up and down | View toward halfway |
|---|---|---|---|---|---|---|
| East, home | [Summer](panorama/east-summer.jpg) | [Winter](panorama/east-winter.jpg) | [Cloud](panorama/east-cloud.jpg) | [Night](panorama/east-night.jpg) | [Sheet](east-contact.jpg) | [Inside end](east-end.jpg) |
| West, visitors | [Summer](panorama/west-summer.jpg) | [Winter](panorama/west-winter.jpg) | [Cloud](panorama/west-cloud.jpg) | [Night](panorama/west-night.jpg) | [Sheet](west-contact.jpg) | [Inside end](west-end.jpg) |

At the middle seat, the person beside you and the frame naturally cover part of the scoreboard. Select **End seat** to look from the inside end of the same row. From there the screen is steeply oblique, like the real sightline. The goals appear diagonally across a wide view. From the central east seat, their centres are about 59° clockwise and 314° clockwise. The corresponding west-seat angles are about 46° and 301°. Looking directly along a row at 90° or 270° shows the adjacent players. The sheets include true zenith and nadir. The playable view limits neck tilt to −70° and +80°.

## How to reproduce

Run from the repository root. The capture driver needs Chromium, Python Playwright, NumPy, SciPy, Pillow and DejaVu Sans. The game itself has no new package or network dependency.

```sh
node version.cjs
node tests/lint.cjs
node tests/game.cjs
node tests/stadium/spec.cjs
python tests/stadium/controls.py
python tests/graphics/controls.py
python tests/graphics/office.py
python tests/stadium/render.py docs/stadium/match/pass-5
OPENBLAS_NUM_THREADS=1 python tests/stadium/project.py docs/stadium
python tests/graphics/capture.py after/check --bench
```

The procedural materials can be regenerated separately with `python tests/stadium/surfaces.py`. The study cameras and screenshot controls are served only by the test driver. The distribution contains the game, its data and its textures. No review pictures ship with the game.
