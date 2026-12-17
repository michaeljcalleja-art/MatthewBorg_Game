# President’s office

## 0 · Reproduction and diagnosis

Baseline a605931. Both [desktop](before/desktop.png) and [phone](before/phone.png) are headless Chromium captures of the same straight-red hearing at 0.96 seconds, using tests/characters/president.py before. Desktop is 1920 × 1080 at DPR 1 on High, phone is 390 × 844 at DPR 3 on Medium. These reproduce the scene from the current branch. The latest attachment contains one frontal reference image, so there is no pixel-exact screenshot target.

* Geometry comes from Microsoft Rocketbox, m011 body plus m013 head in the first entry in officials.bin. The unmodified actor is slot 16 and shares the seated 30 Hz clip from plays.bin. Its 3,995 vertices include 1,701 head vertices and its 6,800 triangles index 11-float records. Each record has bind XYZ, UV (V plus one for head islands) and up to three bone/weight pairs. There are 80 bones and 23 clips, with head at index 5. There are no imported blend shapes. The old expressions are procedural offsets applied before linear blend skinning.
* The base is a slimmer, longer-faced adult. officeCharacter applies a few uniform scale ramps and extends the chin downward by up to 31 mm while narrowing the neck. It remaps only part of the face UVs. Features on the independent 1,254 × 1,254 lossy WebP atlas (president.webp) miss their geometry, especially at the lip and chin. Hair and eyebrows have baked contrast. A single opaque swept grid on bone 5 reuses the corner of the hair texture, with no loose fringe. The eye texture has a pale iris. The existing pipe spectacles follow bone 5 but use guessed depth, curved temples and a very shiny generic metal. Thin edges lose coverage. No lens geometry or transparent wire material was present.
* The beard in this revision is colour on the head, with no separate beard object. A narrow, hard-bounded jaw offset (X within 59 mm, depth below −68 mm and height between 1.50 and 1.619 m) drags only some lower-face vertices by up to 13 mm. It also uses the reshaped height for its mask. The static outer jaw and stretched UV strip on the underside give the appearance of a detached dark band. The neck ring combines mismatched bind poses on either side of the UV split, separate accumulated normals, baked beard colour and a strong fixed-height shading ramp.
* The body tile is the seventh 1,024² tile of uniforms.jpg (3,072²). A 195 × 77 px strip replaces sleeve pixels via thresholds. The black pass darkens part of the same islands. The remaining wrist accessory, collar, tiny 28 × 37 crest, and arm and hand UVs all share cloth shading. Forearm and wrist bends are superimposed on the animation. Volume is concentrated in the stomach and the upper arms are thin.
* The face has no normal, roughness or transmission map. The original lighting multiplies the warm source by tungsten, amber highlights and strong shadows. Suits and skin use simple specular terms.
* OfficeMath.view already divides focal length by the viewport aspect. The camera itself changes pose, field of view, and shift between orientations. Phone uses a different lateral offset and max(30°,22.8°/aspect) instead of 31.7°. The 390 × 564 visible scene rendered into 1,012 × 1,463 pixels, then composited into 1,170 × 1,692. Desktop used 1,920 × 1,080. DPR ceilings are 2/2.65/3/3 with area caps 0.73/1.48/2.5/3.65 MP that can fall to 51%. After a stalled GPU the original software fallback drops to 390,000 pixels and nearest sampling. Both GPU paths used the same decoded atlas, trilinear mips, biased sampling and no face anisotropy. No separate mobile compression or phone-only face warp was found.
* Other people use 18 rigs across the cast. Facial hair is in their UVs. Matthew’s frame geometry is head-bound. They share the limitations of split normals, low-resolution islands and the same sleeve helper. Extra faces are 512², the two close officials 1,024², Matthew 2,048². No new person references were used.

Only the reference as displayed in chat was available. The project already contained a generated game atlas. It is not the reference photo. Keep front.jpg, three-quarter.jpg and profile.jpg in the ignored references/president directory. Do not copy those originals into the game or review assets.

## 1 · Frontal targets

Visual estimates on the 800-pixel-wide reference guide the sculpt. Hair spans roughly 200 pixels. Crown to beard is about 290. Cheeks span about 176, jaw about 155 and the eye centres about 70. One eye occupies about 26 pixels. The straight brows sit 18–21 above the pupil centres. Nose base is roughly 42 below eye level and 37 across. The closed lip line is roughly 54 across and 75 below eye level. The chin extends another 82. Shoulder span near the tops of the sleeves is almost three face widths. The wearer’s left crest should sit on image right. These readings are approximate and are not detector results.

The front view suggests a full jaw, thick neck, rounded nose and short untidy brown fringe, with most of the grey on the front of the chin. I assume moderate rear skull projection, rounded occiput and a shallow beard taper at the neck. The sideburn depth, ear attachment, spectacle temples and back hair are estimates. Refine them against the optional side views later. The reference does not establish seated waist size, forearm depth, skin reflectance or hand poses.

### Local landmark check

Run these commands from the repository root with Python 3.12. The setup downloads tools only. The comparison works offline and prints aggregate measurements to standard output. Keep the original upright portrait in `references/president/front.jpg`. Use a tightly framed frontal photo of one person. Keep additional views as `three-quarter.jpg` and `profile.jpg` in the same private directory. The numerical comparison uses only the frontal view.

```sh
mkdir -p references/president
python -m venv references/president/venv
. references/president/venv/bin/activate
python -m pip install mediapipe==0.10.32
curl -fLsS https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task -o references/president/face_landmarker.task
python tests/graphics/president_landmarks.py --render-only
python tests/graphics/president_landmarks.py
```

The first invocation only measures the render. The second requires both the photo and `docs/characters/president/after/portrait.png`. Use `--render PATH` for another candidate. The script checks the model digest, rejects ambiguous detections and does not save images or landmark coordinates. The optional `--anchors` prints selected render coordinates for mesh fitting. Retain any redirected output in the ignored reference directory.

We convert all 478 corresponding points to 2D pixel coordinates, scaling each axis by the actual image dimension. We fit an orientation-preserving similarity transform from the render to the reference by least squares over all points. The score is the mean Euclidean distance after alignment divided by the reference width between landmarks 234 and 454, multiplied by 100. Lower is closer, with a target under 5. We allow uniform scale, translation and rotation. No mirroring, nonuniform scaling, warping or point rejection is used. The result estimates projected facial geometry. Hair, beard volume, the perceived shape of the glasses and resemblance still require visual review. Expression and camera differences can affect the result.

## 2 · Fit and materials

The compact radial basis solve in src/presidentHead.js uses manually chosen symmetric constraints on the eyes, brow, nose, cheeks, chin, ear and vault. The displacement is evaluated at bind positions before any pose. Skin weights, topology, UV islands and facial bones survive unchanged. The neck tapers into the shirt opening. None of the cast’s other head meshes inherit the field.

The two 2,048² WebP maps are derived locally from the game’s previous UV material. The colour bake registers the lip and underside of the chin, compresses broad contrast and bright spots, softens skin variation and adds dark brown irides, stubble and a greyer chin. The packed tangent slopes (RG) and roughness (B) come from high frequencies and added grain. WebGL decodes to RGBA8 and builds trilinear mips with up to 8× anisotropy when available. They are high quality lossy source files, without runtime block compression. Extra texels improve filtering but cannot restore photographic detail lost in the earlier atlas. There were no painted glasses to remove. Without the source file, photographic projection, source inpainting and direct colour sampling could not be done.

## 3 · Head details, garment and cast

* A seeded groom builds overlapping, swept scalp ribbons above a recessed underlayer and tapered locks on the cheeks, upper lip, chin and jaw. The beard roots store triangle indices and barycentric coordinates. Each frame they are reconstructed from the final skinned and smoothed vertices and normals. This transfers facial deformation to the roots without a second jaw rig or a hanging shell. The tips are short procedural offsets. The shader uses strand coverage, directional highlights and MSAA alpha-to-coverage where supported. The software renderer simplifies the material and omits the glass.
* Dark swept frames, bridge, hinges, nose pads and hooks follow bone 5. Clear lens polygons draw last with depth testing and a faint reflection. The neck has an extra strip between the two open rings and blended normals. It retains a separate UV boundary.
* The outfit module creates a 2K canvas from the inherited shirt and procedural skin. The sleeves and forearms have new coordinates, softer elbow weighting, extra volume and a separate skin material. The old disconnected watch triangles are suppressed. Collar leaves, button band, buttons and the vector-drawn crest are mapped to additional triangles pinned to the torso. Hands still use the original finger topology. The club shield keeps the game’s owl art. No sponsor or manufacturer was added.
* The non-president fixes cover all 18 source rigs. tests/graphics/necks.cjs checks the head and shirt boundaries and triangle winding. Vertex normals are blended on near views. The officials use the existing bare arm source, and the secretary’s frames now sit nearer the bridge and appear in near 360° views. Stubble moves with the jaw pivot. At distance the original simpler geometry and smaller maps remain. A posed knee and hand can still meet during some seated clips. No other character’s identity has been fitted to a photo.

## 4 · Animation and lighting

Eight text-driven shapes interpolate over the existing line duration. Bones 8–12 hinge together. Brow, smile and cheek fields are evaluated on the fitted face, plus blinks and small iris shifts. The gaze aims toward the speaker camera. It does not track the viewer around the room. Timing follows the letters and estimated duration. There is no phoneme or waveform analysis. The choices, words and outcomes are unchanged.

The actor shader adds a broad warm terminator, cool fill, neutral key, rear separation, eyelid shading and a corneal glint. The shirt uses a distance-filtered weave and grazing sheen. Depth-map shadows, desk contact factors and a filmic highlight shoulder remain. The room has its own shader so dense hair work does not run on the walls. Low omits shadow mapping, and a software-rendering path keeps simple lighting.

The geometry test checks 80 combinations of five expressions and eight mouth shapes at their intended opening and at full gape. It checks finite coordinates, facial displacement and root attachment on 2,551 beard cards. Maximum root distance from its moving triangle is 0.72 mm (the root starts slightly under the skin). Maximum expression displacement is 18.31 mm. The neck test checks 46 attachment points over 120 seated samples. These tests bound deformation. They do not prove the absence of every possible self-intersection.

## 5 · Framing and clarity

The speaker camera has one eye position and an 85 mm focal length on the 24 mm gate at default zoom. It adjusts the crop and sensor shift to available space. The framing gives dialogue and tool controls their original space. The hearing observes container, window and orientation changes. WebGL speaker view uses device DPR up to 2 on Low and 3 on other tiers, with a UHD pixel ceiling. The CPU path caps speaker view at 2.1 megapixels. A single slow shader compilation no longer triggers immediate software fallback.

The optical-axis sphere in tests/graphics/office_projection.py measured 319 × 319 on desktop and 346 × 346 in both phone orientations and after rotating back. At DPR 3 the visible portrait canvas is 1,170 × 1,692 above the replies. Across 2,890 projected vertices the largest coordinate change after removing crop and scale was 0.000000051 of the short edge. This checks camera geometry independently of device speed and antialiasing. [Projection measurements](after/projection.json)
