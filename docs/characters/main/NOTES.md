# Matthew · character review

## 0 · Baseline and defect audit

Starting revision `e09b5ad` includes the President work. The baseline uses the current game. Its neck and glasses already differ from earlier releases. The two visible attachments are reference photos A and B. There was no separate phone screenshot file for pixel matching. See [desktop and phone baseline captures](before/).

### Source and rendering paths

* Slot 1 in `dist/cast/squad.bin` combines the Microsoft Rocketbox Business Male 02 suit (m008) and Sports Male 01 head (m021). I checked the converted source arrays against the packed vertices. The original bind height is 1.804 m. There are 2,716 body vertices and 1,769 head vertices, 4,236 body triangles and 3,210 head triangles. The 11 floats per vertex encode XYZ in metres with Z up and −Y forward, UV with an extra 1 on head V and up to three bone and weight pairs. Indices are 16-bit. No triangle spans both materials.
* The 80-bone rig uses 3 × 4 matrices quantised to 1/10000 in `plays.bin` with 23 clips stored at 30 Hz. Head 5, eye bones 6–7, jaw group 8–12 and legs 72–79 share the skeleton with the rest of the cast. There are no imported morph targets. Facial movement is procedural. Hair and stubble are baked into the head map. The original conversion excluded opacity surfaces.
* `secretary.jpg` supplies the 2,048² face in place of tile 1 of the 2,048², 4 × 4 `faces.jpg` atlas. The suit, hands and shoes share tile 1 (zero-based) of `uniforms.jpg`, a 3,072² atlas of 1,024² tiles. The original actor has no pore, wool normal or roughness texture.
* `avatars.js` skins meshes, then caches cropped poses for the 2D pitch compositor. Near poses at scale 145 or above can use `portrait.js` with WebGL 2, smooth normals, mipmaps, antialiasing and a 512² depth map. Smaller or software poses use a CPU depth buffer with nearest texel sampling. Medium detail retains the full mesh with less shading. At scales up to 62 the clustered mesh has 1,053 vertices and 1,729 triangles. Its geometry was reduced **before** the glasses were appended. The cutover depends on screen size and quality. Pose times and angles are quantised. This is separate from the perspective office renderer and the stadium’s own seated-view atlas.
* `officeActors.js` takes the raw suit and applies a second neck fit, its own width and depth scaling, a blue colour adjustment and separate head detail geometry. The hearing uses perspective projection, an 85 mm speaker camera and independently lit WebGL materials or its own software fallback. The President’s mapped skin and muscle masks were exclusive to him.

### Scene, camera and UI inventory

| Entry points | Matthew in the baseline |
|---|---|
| Home, help, graphics and ground chooser before kick-off | A static 1,672 × 941 `cover.jpg` behind the title, with desktop and narrow CSS crops. The help and setup panels can cover the same image. No separate player icon. |
| Bench and seat picker | Reverse angle at Centenary and Victor Tedesco. Four spots beside the coach, between Nicky and Liam, beside the players or beside the physio. `sit`, `sit-clap` and `sit-rant` use the seated pelvis. Standing changes the state directly. |
| Seated 360° | Centenary home or away, selected or end seat, drag, automatic orbit, pinch, wheel and gyro. Looking down exposes the player’s own lap, sleeves and hands. `centenaryCast.js` bakes `sit` frame zero and excludes triangles above 0.925 m. It also builds the home occupant for the opposite view. Cells are 256² on Low and Medium and 512² on High and Ultra. Victor and the stadium fallback use a third-person horizontal orbit. |
| Match and perimeter | Standing follow camera, high gantry and free orbit on the main and opposite touchlines and both goal ends. `idle`, `walk`, `run`, standing `clap` or `rant`, routed travel, booking and spontaneous events. A first caution gives the card clip to the referee. |
| Conversations | Nearby, Squad and spontaneous exchanges share seated and standing two-shots. Bench partners can be on either side. Matthew listens in `sit` or `idle`, answers in `sit-talk` or `talk`. The 54 guest cards and the conversation icons depict other people. Team manager is a separate character. |
| Mischief | Bottle kick or throw (`kick` or `bottle`, then `rant`), opponent trip and brawl (`idle`, `trip`, `argue`), spectator lecture (`glare`, `argue`), whistle (`whistle`, `talk`) and mock award (`clap`). The opponent tumbles. The surrounding actors use `push`, `run`, `listen` and reaction clips. Matthew has no independent fall or pointing clip. |
| Dismissal | Straight red and second yellow share the referee shot, then Liam’s reprimand, Matthew’s reverse angle at 3.70–4.96 s and Liam’s final response. TV cuts off uses a two-shot. Matthew uses `argue`, `glare` and `idle`. At 6.45 s `throughTunnel` draws a rear-facing `exit` over the tunnel backdrop. |
| President’s Office | Opening question, hidden-card response, apology or cheeky reply and verdict. Justin’s angle can show the back of Matthew’s head. Speaker focus, manual selection, wide, orbit, tilt, zoom and report use the same actors. The report names him in text. Matthew samples `nervous` or `shrug` with procedural head, forearm, wrist and speech motion. |
| Other panels | Pause, in-match graphics, Mischief, travel, Squad, seats, full-time and dismissal results reuse or cover the last scene. Replay returns to the game. There is no separate player portrait in the HUD or match report. `viewports.html` embeds the same game. |

Animations named `relaxed`, `scan` and `scratch` are available in the shared clip library. The normal playable bench uses `sit`. Lighting presets, quality tiers and dialogue branches reuse these views. A scene capture is a representative time sample. It cannot certify every combination of orbit angle, clip time and response.

### Defect analysis

1. **Head and hair.** The inherited m021 face and albedo dictate the narrow shape, long chin, light eyes, low dense hairline and isolated moustache and goatee. The material contains baked light and dark regions. The near shader multiplies the face by a second actor-specific tint and darkens the crown by UV height. The office uses different light and colour transforms.
2. **Torn neck.** The source head and suit have incompatible open rings of 28 and 22 edges. Assembly compressed XY by 0.58 on 124 lower-head vertices below 1.55 m and forced 96 below 1.53 m to exactly that plane. I reproduced these operations on the source head and obtained the packed coordinates. The front suit opening descends to 1.501 m. This leaves an abrupt ledge and folded interior triangles. The existing `fitNeck` matches the boundary positions, weights and edge normals. It does not reconstruct the flattened inner surface. Separate UVs and the raised white fold can still expose a line on rotation. The far clusterer can choose different representatives on either side of the join.
3. **Face band.** The model stores duplicate positions for UV cuts. Lighting normals are accumulated by index, and the original seam pass only shares the collar normals. Split shading, baked contrast and the 512² self-shadow pass can all mark the face. The CPU path also flips each vertex normal independently toward the camera. There is no mixed face–suit triangle. I could not isolate the precise diagonal reported from the supplied two photos, so this diagnosis is provisional.
4. **Glasses.** `headDetails(false)` uses 2.73 mm radius tubes and still thicker arms. The frames follow bone 5, but fixed bridge and temple coordinates have no fitted ear hooks or transparent lens surfaces. The pitch encodes them with negative U and a constant dark material. The office uses generic reflective metal. The heavy outline comes from tube diameter and pixel coverage.
5. **Body, shoulders and hands.** A generic suit is stretched across X by 1.055 in the match and 1.05 in the hearing. The seated clamp squeezes the arm below 1.1 m but leaves the upper sleeve wide. Coarse clavicle-to-upper-arm weights and broad folds meet an abrupt silhouette change. The original arms keep their reach while the torso remains slim. Hands are small islands on the same JPEG as the suit. The neutral seat clip leaves palms on the knees. Only the speaking pose lifts a forearm. No individual finger relaxation pass exists.
6. **Suit and clarity.** Texture-painted detail sits on a low-density jacket with some real folded collar geometry. The material lacks a separate weave map. The two renderers tint dark cloth differently. Match canvas DPR caps are 1.75, 2.4, 2.75 and 3, further limited by pixel area and adaptive scaling. Near pose scale is independently capped at 405, 708, 840 or 1,000. A software GPU can reduce this again to 190, 225, 288 or 340 in orbit and crowd incidents. A 2K source cannot recover edges once a smaller cached pose is enlarged. The normal match lens uses 61 mm for the bench with additional crops. Pitch characters are projected locally before compositing. There is no separate lower-quality phone JPEG.
7. **Other cast.** All 18 loaded rigs share the kit adapters, split normals and distance limits. Most extras have 512² head tiles. The two bench officials use 1,024² heads and a shared short-sleeve adaptation. Their match-specific arm fullness pass affects only positive X. Generic near smoothing originally ran on slots 1, 16 and 17. Justin has his own groom and collar work in the previous branch. No new references were sought for any of these people.

The audit captured 51 views and the review added six more against the same frozen build. There are 57 views on each of two emulated screens. Run `python tests/characters/main_scenes.py before --dist /path/to/e09b5ad/dist` from the repository root with Playwright, Pillow and Chromium. Desktop uses 1920 × 1080 at DPR 1 High, phone uses 390 × 844 at DPR 3 Medium. The [review gallery](README.md) links to the full captures and contact sheets.

## 1 · Reference and targets

Only inline views were available. No original file was on disk. A is the frontal, softly lit likeness target. Estimated from the visible 1280-square preview, cheeks span roughly 269 px, ears about 300 px, crown to chin about 402 px, central hairline to chin about 352 px. Iris centres are approximately (478,316) and (584,319), about 39% of cheek width apart. One opening is about 43 px wide, brow to pupil about 28 px, bridge to nose base about 75 px. Estimate nose width about 69 px, mouth 96–104 px, lower jaw about 215 px and neck about 210 px. The acetate frame has a heavier brow, a rounded lower corner and a slight temple flare. The temples recede higher than the centre. B suggests arched dark brows, smile creases and a short brushed crown. Its close elevated camera makes the nose look larger. Use A for colour and even jaw stubble. The game retains the tie and closed white shirt.

Profile depth, ear projection, the nape, the occluded side of the hair, shoulder thickness and hand dimensions are estimates. Allow optional `profile.jpg`, `three-quarter.jpg` and `back.jpg` beside `front.jpg` and `no-glasses.jpg` in the ignored `references/main/` directory for future fitting. Do not put these in dist. There is no runtime photo dependency.

The shared offline checker uses the [same pinned local model as Justin](../president/NOTES.md). Run `python tests/graphics/face_landmarks.py --person main --view A --model /path/to/face_landmarker.task` and repeat for B. Crop unrelated bystanders locally if the single-face guard triggers. The optional `--render-only` switch reports geometry without reading a source photo. The paired mode measures mean distance after translation, rotation and uniform scaling of all 478 points, divided by photo width between landmarks 234 and 454.

## 2 · Bind fit and surfaces

Matthew and Justin use one compact Wendland radial basis field. Matthew’s constraints in `src/mainHead.js` are manually placed symmetric points in the existing bind-space millimetres. They preserve ear contact, widen the jaw and cheeks, adjust the eye centres and bridge, round the nose and lower the chin. Duplicate vertices, gums, teeth and tongue sample the same field. No imported morph targets exist. The animation controls are evaluated on the fitted bind pose.

The two 2048² WebP maps are final local derivatives of the prior game atlas. Reduced low-frequency light and pigment variation, warmer cheek and nose colour, softened beard gradients, short seeded strokes, clipped temples, arched brows, smile creases and brown irises replace the goatee treatment. Relief packs XY slopes derived from fine luminance, stubble and pore noise with roughness in blue. Glasses are absent from this material. These are artist estimates. No photo projection, photo-based inpainting or measured colour transfer was possible.

## 3 · Assembly

The lower throat is rebuilt above the existing paired collar boundaries with twelve constrained relaxation steps and blended spine/neck/head weights. The two UV charts have shared boundary positions, interpolated edges and shared normals. The two materials stay separate. Shading also joins split skin normals on faces and hands. All 18 actors use this adapter and near-pose smoothing. Both bench officials now have symmetric sleeve fullness. The seated armrest constraint has a gradual transition through the sleeve.

The new suit keeps its folded lapels, collar, tie knot, trouser and shoe meshes. Its rest-shape edits widen the torso, shorten the forearm, soften joint weights, taper the fingertips and redistribute wrist and hand UVs. A 2048² suit bake supplies the wool, silk, cuffs, creases, leather and hand details. The normal perturbation is a filtered weave in the shader. Buttons and a pocket welt are additional skinned geometry. Cuff exposure and the crease vary with pose. No manufacturer mark was introduced.

The high and middle meshes add seeded tapered hair strips rooted on the triangles over a painted crop. Their coverage is filtered with multisampling where available. Solid acetate rims, hinge pins, a bridge, bent arms and almost-clear lenses follow the head joint. The far version clusters the fitted suit, keeps the painted scalp, preserves the collar and uses a simpler frame. The tests exercise all 18 necks, the reconstructed throat on stored frames plus 15 synthetic directions and all three frame variants.

## 4 · Pose and continuity

The same fitted bind coordinates feed the match cache, office and first-person cut. The title is a local clapping render of the fifth fitting over the existing stadium art, with a pose-specific head turn and sunset rim. No existing player portrait was found elsewhere. The lap uses the same trousers, hands and sleeves, a still baked seat pose and a dedicated mipmapped 2K suit upload on demand. The opposite distant bench uses atlas shading and omits the clear panes so they cannot become opaque.

Matthew’s six expressions modulate the eyelids, gaze, cheeks and brows. Eight mouth controls use the existing dialogue rhythm and articulated jaw, tooth rows, gums and tongue. The timing approximates syllables from text. Gaze follows the shot direction, without scene-wide eye tracking. Added asymmetric seated wrist, shoulder and finger movement. Foot-cycle timing accounts for travel speed, with no foot plant IK or cloth simulation. The skinned coat follows the body.

A follow-up stress test with the final head and suit exposed one reversed triangle at simultaneous 65° yaw and 30° pitch when the radial fit also widened the lower throat. Fading the field completely above the repaired collar fixes that extreme. The regression now checks the fully fitted geometry against all 1,753 source frames and 15 synthetic turns. The animation test also checks 129 split vertices and 96 mood/shape/opening cases. It verifies transforms and numerical continuity. It does not prove zero self-intersections.

## 5 · Projection and sharpness

The composited pitch follows the visible game container, including rotation, browser chrome and DPR changes. Device density is capped at 2× Low or 3× otherwise, subject to the 8,294,400 pixel budget. Dynamic resolution can still reduce the stadium. Bench, seated and standing chats and the coach reverse angle use an 85 mm equivalent projection with fixed subject distances. The handheld crop adapts to the controls. Both the original GPU and software rasterisers project the posed joints and props with the same lens. The office retains its own 85 mm speaker camera.

Matthew’s close-pose resolution ceiling is 610/924/1104/1260 pixels per metre from Low to Ultra. Source head, relief and wool stay 2048² on every tier. The shader uses mipmaps and anisotropy when supported. Runtime storage is uncompressed RGBA8. The lens and lapel edges use coverage sampling on supported WebGL contexts. The CPU fallback omits transparent panes and microstructure. The lap upload adds about 21.3 MiB including mips per active stadium context. Desktop and mobile show different areas and different amounts of background detail depending on the tier.

The match probe projects a tangent sphere contour through the live pose transform. The office probe renders and reads back a test sphere. Both check screen axes against one another and compare the projected head or pose coordinates before and after orientation changes. Raw measurements are linked in the gallery. The final close inspection also led to smaller, tapered nose rests and a smoother saddle bridge.

## 6 · Fitting record

I compared five pairs of [rendered fittings](after/iterations.jpg) against the two visible references. Each row describes the discrepancies in the earlier image and what I changed for the next pair. The long-lens front and raised unframed view use the same head, skin, stubble and tie. The comparisons use simple gradients to approximate the background colours. The studio does not reconstruct the scenery, open shirt or drink.

| Round | A · front with glasses | B · raised view without glasses |
|---|---|---|
| 1 → 2 | The beard looked solid, the cheek boundary was abrupt, the rims looked high and fine, the smile peaked too much and the teeth were too white. I reduced the beard field, feathered the edge, lowered and thickened the rims, eased the corners and reduced the enamel lift. | The lids pinched shut, brows were wide apart, the crown looked curly, the centre hairline was too pointed and the chin looked angular. I opened the lids, pulled the brow arches inward, shortened the top strips, eased the point and softened the lower jaw. |
| 2 → 3 | The cheeks lacked fullness, the frames were upright boxes, the nose was short, the moustache was pale and the hair had bright pinholes. I advanced the cheeks, flared the frame, lowered the nose tip, darkened upper-lip growth and increased coverage with narrower strips. | The crop was loose, the eyes looked startled, the brows sat too high, the chin looked too short and the lower lip lacked colour. I moved the camera in, reduced lid expansion, lowered the brow band, extended the chin and restored lip colour. |
| 3 → 4 | The lower jaw still tapered too early, the nasolabial fold was absent, the stubble was sparse, the lenses were too round and the crown looked straight up. I widened the jaw anchors, added soft cheek folds, restored stubble, squared the lower corners and combed the strips diagonally. | The eye spacing was wide, the inner brows looked smudged, the chin had no lip break, the lower lids were flat and the view showed too much scalp. I moved the eye anchors inward, tightened the brow pigment, shaded the lip break and lower lids, and reduced the camera elevation. |
| 4 → 5 | The head was small in frame, the hinge detail was faint, the nose tip looked flat, the jaw hair looked too brown and the throat looked narrow. I moved the camera closer, enlarged the pins, projected the tip, cooled the hairs and tried a wider neck. The combined turn test then led me to keep the collar ring fixed. | The forehead was short, the crown too spiky, the smile creases faint, the lip boundary pale and the chin still short. I adjusted the hairline, reduced strip rise, broadened the smile folds, tinted the lip and lowered the chin. |

The [final front](after/portrait-A.png) and [unframed portrait](after/portrait-B.png) include the post-fitting neck and glasses corrections. The residual differences I see are the more symmetric expression and hair, a more angular jaw in profile, cleaner skin than the photograph, different eye highlights and the game-specific suit. The three-quarter and back views are artistic estimates. The top strips can sparkle at the silhouette, especially in the software rendering path.

### Measured results

**Reference-to-render mean landmark difference is unavailable.** No source files were accessible to the detector. The under-5% target is unverified. Local MediaPipe 0.10.32 found one face with 478 points on each render. The following percentages are fractions of the rendered facial width between points 234 and 454. They are descriptive measurements, not errors. The manual estimates in section 1 use different visual endpoints.

| Render | Width | Width / height | Iris spacing | Eye width | Eye opening | Brow to iris | Nose length | Nose width | Mouth | Jaw | Cheeks |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| [A](after/render-A.json) | 266.62 px | 0.921 | 42.26% | 17.69% | 5.52% | 14.84% | 33.40% | 26.15% | 41.79% | 82.61% | 99.27% |
| [B](after/render-B.json) | 208.52 px | 0.870 | 44.21% | 19.01% | 5.72% | 15.90% | 37.11% | 29.23% | 44.22% | 80.26% | 98.65% |

A’s detected irises sit at (470.94, 321.59) and (583.61, 322.68), compared with a rough visual reading of (478, 316) and (584, 319). B shows why a close raised lens is a poor primary source of dimensions. It gives the same model a proportionally larger nose and more apparent space between the eyes.

### Review coverage

The [match](after/match-projection.json) checks four shots at desktop, phone, rotated phone and phone again, using Medium throughout to isolate projection. The largest drift after accounting for the crop was below 0.00000031 m. The [Matthew office](after/office-projection.json) and [Justin office](after/justin-projection.json) probes check the speaker lens at High. All sphere measurements were equal within a raster pixel. This verifies aspect and pose alignment, while different presentation crops, graphics tiers, fallback paths and pixel sampling can still change individual pixels.

At both Low portrait and High desktop the lap test found 34 seat placements of one 3,747-triangle cut, with native UVs, no upload before entering the seated camera, one 2048² upload on entry, 4× anisotropy, mipmaps, and no WebGL error on switching benches. The first-person lap and distant stadium occupants use baked poses. They do not have continuous hand or speech animation in that camera.

### Geometry and reproducibility

The high rig contains 9,902 vertices and 11,688 triangles including 72 lens triangles. The middle rig contains 5,716 vertices and 8,870 triangles. The button and pocket test samples the areas of all 408 added cloth-detail triangles in the motion bank. Their extremes were 69.6% and 109.0% of rest area. Position and matrix checks cannot test every self-contact, nor the appearance of an individual hand across all frames.

To repeat the review from a local checkout, put the original static tree outside the working copy and run the commands below. Playwright uses the local Chromium executable and the renderer serves test pages only over loopback. The iteration montage requires the five historical working renders in chronological order. It does not open photos.

```sh
node version.cjs
node tests/lint.cjs
node tests/game.cjs
node tests/stadium/spec.cjs
node tests/graphics/seating.cjs
node tests/graphics/necks.cjs
node tests/characters/geometry.cjs
node tests/characters/mainHair.cjs
node tests/characters/mainMotion.cjs
python tests/characters/main_scenes.py before --dist /path/to/e09b5ad/dist
python tests/characters/main_scenes.py after
python tests/characters/main_studio.py --all
python tests/graphics/match_projection.py --out docs/characters/main/after/match-projection.json
python tests/graphics/office_projection.py --person main --out docs/characters/main/after/office-projection.json
python tests/graphics/office_projection.py --out docs/characters/main/after/justin-projection.json
python tests/graphics/match_lap.py --out docs/characters/main/after
python tests/graphics/office.py
python tests/graphics/controls.py
```

The [build and geometry log](after/geometry-and-game.txt) includes the four-seat and full-match tests. Headless Chromium exercised keyboard at 1440 × 900 and touch at 390 × 844 and 844 × 390 through replay. The controls suite uses DPR 1. The separate captures and mobile projection checks use DPR 3. A random referee chat took focus during the first desktop camera reset. For the repeat on desktop and landscape the test page cleared its own surprise schedule after kick-off, in the same manner as the graphics harness. Timeouts were extended to accommodate software rendering. No changes were made to the game or its interruption schedule. The full-match Node test separately covers three interruptions. The WebGL-disabled office run covered animated poses, orbit, resize, a card tap and the second-yellow ending. The completed checks reported no console errors.


### Timing review

These are single observations in headless Chromium 156.0.8078.79 on the Linux cloud host, AMD EPYC 9V74, four-core quota, software WebGL with GPU disabled, 1920 × 1080 DPR 1. Each sample has two warm-up frames and 24 timed animation intervals. I ran the builds one at a time using the same golden-hour seed with `python tests/graphics/capture.py /tmp/review --bench-only`. The timer includes the next animation frame. Short trials are sensitive to scheduling, shader compilation, and which animation frames are already cached.

[Original e09b5ad](before/timings.json) · [Initial rebuild](after/initial-timings.json) · [Final](after/timings.json). Each cell gives frames per second in that order. Higher is better.

| Tier | Bench | Orbit | Touchline | Trip and brawl |
|---|---:|---:|---:|---:|
| Low | 51.3 / 34.9 / 40.6 | 57.8 / 52.9 / 51.1 | 52.6 / 47.8 / 40.6 | 52.5 / 26.7 / 28.8 |
| Medium | 35.5 / 34.7 / 33.3 | 54.3 / 42.6 / 45.4 | 40.4 / 41.8 / 44.6 | 25.4 / 18.2 / 20.4 |
| High | 37.8 / 35.4 / 37.2 | 48 / 39 / 38.6 | 47.7 / 40 / 42.1 | 19.3 / 14.1 / 17.9 |
| Ultra | 33 / 32.1 / 29.4 | 27 / 26.1 / 37.6 | 31.5 / 34.8 / 34.7 | 12.2 / 14.1 / 15.2 |

The initial rebuild added denser geometry, sharper close poses, multiple 2K textures and additional animation work. The final pass reuses the position, normal, light and depth buffers. The CPU path writes directly into the visible crop. It also limits the size of the software pose after the other players join the brawl at 1.57 seconds. The Low and Medium software versions of this shot can use the middle hair mesh. The overlay, head fit, source maps and GPU rendering path retain the same resolution settings.

I compared the shared-buffer change to phase 5 with `python tests/characters/main_pixels.py /path/to/54f2481/dist`. All 78 canvas hashes and wrist positions agreed across the 18 rigs. The gallery retains the phase 5 captures for unchanged poses. I captured the affected brawl view again in the final build on desktop and phone. The performance adjustment only affects the software cut after the other actors arrive. The earlier contact shot uses the original setting.

**Frame-rate parity was not achieved on this host.** Several scenes lost frames per second, especially the brawl. The timings are useful for comparing builds on this software renderer. They cannot establish 60 fps on a laptop or 30 fps on a phone.

### Limits

* Likeness is hand-fitted. No original photo was stored in the repository or sent to a service. Photo A projection, B eye and brow transfer, de-lighting of the actual photographs, source-based proportions and a paired detector score are outstanding. Future photographs require a new fit. Copying them into the private directory alone will not update the game.
* The existing game uses cached, skinned 3D poses on the match canvas, a separate seated stadium camera and full perspective in the office. The first-person lap and distant stadium occupants use baked poses. Mesh density at the jaw, fingers, ears and suit remains finite. The new normal fields and hand remapping cannot recreate all the detail absent from the source mesh and atlas.
* The source suit already includes a folded collar and tie. Their geometry was adapted. Fine seams, trouser creases and shoe details are primarily material features. The cloth follows the skeleton with subtle existing movement. There is no separate cloth solver, dynamic collision system or new animations for actions the game does not contain.
* Shared corrections cover neck continuity, shading, armrest transitions, joints and image sampling. The other cast retains its existing heads, hand charts and original texture resolutions. No new likeness was made for any other person. Numerical checks and representative renders cannot rule out every intersection, foot slip, skinning crease or rare combination of angle and pose.
* Neither a physical iPhone nor a hardware-accelerated laptop was available. The frame-rate targets and identical performance across hardware tiers remain unverified. No gameplay, save, dialogue or menu logic changed. This review is stacked on the existing President branch and does not change the live site.
