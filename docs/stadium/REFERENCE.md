# Centenary Stadium, Ta’ Qali

## Survey before modelling

The seven supplied views are numbered P1–P7 in upload order. Measurements below are readings from the pictures on screen. None of those pictures or satellite pixels are assets. P3 only informs the horizon and training ground. The more recent surface, seats and LED casing take precedence.

* [Malta FA venue record](https://www.mfa.com.mt/about-us/facilities/centenary-stadium/) confirms the opening on 13 August 1999, the adjacent National Stadium, one VIP and press area and 1,700 published places. [BDFutbol](https://www.bdfutbol.com/en/s/100361.html) lists 100 × 65 m. [Malta FA’s 7 July 2025 announcement](https://www.mfa.com.mt/news/general/new-artificial-surface-inaugurated-at-centenary-stadium-in-ta-qali/) confirms the artificial replacement and FIFA Quality Pro classification.
* [Commons series 01–07](https://commons.wikimedia.org/wiki/Category:Ta%27_Qali_Centenary_Stadium) by Ies provides the reverse elevation. Views 01, 02 and 04–07 show parking, vegetation, buff stone, a red parapet, a central arched entrance, five flagpoles and a taller external light tower. Their age limits their value for colours inside the ground.
* © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright). Overpass France response on 17 December 2026, 197 ways, compared with the [OSM map API](https://api.openstreetmap.org/api/0.6/map?bbox=14.410,35.893,14.420,35.901). The main public Overpass endpoint returned 502. Working query at [overpass.openstreetmap.fr](https://overpass.openstreetmap.fr/api/interpreter) below.

```overpass
[out:json][timeout:35];way(around:400,35.89660,14.41540);out geom;
```

## Plan in metres

Use [the dimension file](../../stadiums/centenary.spec.json) to adjust the model. Origin at 35.8966008 N, 14.41540265 E is the mean of the four corners of OSM way 247277112. Each unit is one metre. X points towards the east goal at true bearing 104.458°, Z towards the stand at 194.458°, Y up. For local coordinates, project longitude and latitude differences to east and north using 90285 and 110958 m/degree and dot into those two horizontal axes. The average long edge of the 118.4 × 72.8 m mapped surface gives the rotation. This surface includes margins. The game’s original 340-unit walking circuit is a control coordinate, distinct from the markings.

```
                        true N ↖ 14.46° from top
  pine belt             yard, cypress, crane
                  score (0,−39.46)       limestone Z −38.95
     west (−12.36,−37.16)   4th   (+12.36,−37.16) east
     +------------------------+------------------------+ Z −32.5
     |                        |                        |
  W  |    X −50             (0,0)              X +50   |  E
     |                        |                        |
     +------------------------+------------------------+ Z +32.5
           apron +35.45 to +37.30, canopy lip +35.91
      stand −54.5 to +54.5, front +37.3, rear +47.9
         service court, National Stadium (+32.6,+195.8)
```

P7 corners approximately (291,61), (1111,274), (976,812), (147,601) give 8.52 and 8.58 px/m. The circle diameter is about 151–156 px and the 16.5 m box depth about 140 px. The roof corners give X −27.3 to +25.8 and Z +35.9 to +46.4. OSM bleachers 652666141 have a 114.8 × 10.6 m outline with a front edge at +39.3 to +40.3. The covered roof is shorter than the seating. P7 includes service space at either end and the leading edge can overhang the wall. P2 shows a very narrow apron. The model favours P7 for the roof, P2 for the wall setback and OSM for depth. The discrepancy exceeds one metre. Dugouts and scoreboard have no individual mapped footprint. These dimensions are photographic estimates.

## Elevations and evidence

M means measured against the indicated ruler, E a visual estimate, A a conservative assumption, F a published or regulation value. H, M and L rate confidence. Heights above the pitch unless specified. Repeated trim and fastener details are illustrative.

| Feature | Source and method | Model value | Basis | Confidence |
|---|---|---|---|---|
| Field | P7, BDFutbol, association | 100 × 65, synthetic, 11 cm lines | F | H |
| Markings | P5, P7 and football dimensions | boxes 40.32 × 16.5 and 18.32 × 5.5, penalty spot 11, arcs 9.15, corners 1 | F | H |
| Pile | P4, about 4½ bands per 18.3 m circle | 4 m rolls parallel to halfway, dark infill | E | M |
| Goal, net and flags | P5, P6 and standard opening | 7.32 × 2.44 clear, 2.05 deep, 115 mm net, 1.55 flags | F/E | H/M |
| Apron and kerb | P2, P7 | 1.85 deep, kerb 105 mm | E | M |
| Podium | P1 door ~37 px and wall ~45 px at ~17 px/m | continuous rendered wall 2.6, central double gate 3.14 × 2.29 | M | M |
| Windows, red cabinets and doors | P1 ~22 openings visible across central 60 m, P2 | 1.06 × 0.79, 2.57 spacing, six side doors, six cabinets, outer repeats inferred | E | M |
| Rail | P1, P2, P6 | 1.18 high, 1.67 bays, 48 mm posts | E | M |
| Tier | P1 ~9–10 rows, P6 ~8–9 buckets between breaks | 20 blocks of nine, 19 intervening aisles. Ten 0.76 × 0.365 steps, central two blocks have only four rows. 1,692 seats | E | M |
| Colours | P1, P6 sample across differently lit blocks | red 23%, blue 18%, yellow 12%, white 25%, green 11%, near-black 11% | E | M |
| VIP and press | P1, middle two blocks | two glazed levels, 10.36 wide, main gallery top 9.47, 1 m camera booth above it, 3.94 landing and stairs | E | M |
| Roof | P1 ~981 px, P7 ~455 px | 53.4 × 11.01, fascia at 11.32, six columns, five principal spans plus cantilever tips and bracing | M/E | M |
| Crown | P1, Commons 06–07 | rise 1.91 on 14 chord, 1.04 round badge, five 2.58 m aerials | E | M |
| Team shelters | P4 crops both outer ends, P7 ~90–100 px each | 10.9 × 1.83 × 2.28 high, about 16 seats visible at right, 17 fitted at 0.613 spacing including Matt. Six hoops, 1.14 bend | E | M |
| Viewpoints | P4, seated adult | Y 1.20, Z −36.944, above central seat of either bench | A | M |
| Fourth official, technical markings | P4, P7 | short central 3.35 shelter, pink apron, two dashed boxes out to 1 m from touchline | E | M |
| Limestone | P4, compare to end frame | Z −38.95, height 2.34, 0.615 × 0.286 courses, 9 mm joints, 1.32 gate, four bins | E | M |
| Scoreboard | P4, casing 241 × 156 px vs seat row at ~32 px/m | 7.76 × 4.88, underside 2.64, LED 6.61 × 2.55 | M/E | M |
| Sponsor panels | P4–6 | central 13.85 × 1.01, ordinary panels 4.28 × 1, omit stand front | E | M |
| Mesh, poles and hoarding | P3–7, compare goal mouth | net height 12.55, 5.82 spacing, east sheets 3.47, fence at X ±59.4 | E | L |
| Four main lights | OSM nodes 10277889166/168/170/177, P1, P6 | (−63.64,−37.63), (68.29,−37.73), (−63.23,43.13), (66.44,42.99). 30.3 high, 6 × 5 lamps | M/E | H/L |
| West and east grounds | P3, P7, ways 724532799, 1162396767 | full west training pitch centred −119,−2. East support pitch 39.8 × 16.45 centred 74,−1.5, shorter masts and portable goals | M/A | M |
| Yard and vegetation | P4–6, way 47507004 | paving, gravel, young cypress at −43.5, mature pines near −125. Kiosk at 29,−55, temporary crane at −42,−154 | E/A | L |
| Roads and built edges | ways 498319516, 138462103, 1162396768, 1225775795, 957401430, 464903462, Commons | selected coarse alignments to 340 m. Service and parking details, secondary pitches, low buildings, trees and fences between observed edges are inferred | M/A | L |
| National Stadium | ways 15679610, 138152393, 1162396751, nodes 10277889165/176 | bowl about 200 × 230, centre 32.6,195.8, assumed 14.6 rim after testing the P1 silhouette, 43 m lights. Near roof hides much of rim, lights clear it at oblique angles | M/E | M |
| Skyline | SRTM plus Copernicus cross-check below | 180 measured elevation angles, stronger ridge west and SW, lower NE. No invented landmark towers | M | M |

The [Mapzen Skadi N35E014 elevation grid](https://s3.amazonaws.com/elevation-tiles-prod/skadi/N35/N35E014.hgt.gz) was sampled at 2° intervals clockwise from true north, 420–8,400 m every 30 m, using bilinear interpolation and the maximum angle relative to the centre elevation plus 1.2 m. Below-horizontal rays were floored at zero. The SRTM-based profile peaks at 3.83° near 252°. Cross-check against [Copernicus GLO-30](https://copernicus-dem-30m.s3.amazonaws.com/Copernicus_DSM_COG_10_N35_00_E014_00_DEM/Copernicus_DSM_COG_10_N35_00_E014_00_DEM.tif) gives 4.06° near 258°. The ridge is rendered at a common optical distance to preserve bearings, with illustrative terraced strips. Local relief and objects smaller than the cell size are uncertain.

## Geometry and assumptions after camera checks

* The venue dimensions and colours, OSM locations, elevations, lenses, lighting times and sign slots live in the [JSON specification](../../stadiums/centenary.spec.json). The construction scripts contain small trim details such as mullion thicknesses, seat lips, screw spacing, truss divisions, prop offsets, generated cars and sparse rural scatter. Those details are artistic estimates. The model is intended for exterior match views. No enclosed concourse or VIP interior was surveyed.
* A 53.4 m roof covers 49% of the entire 109 m building, or 52% of the 103.6 m seating run. The roof footprint measured on P7 and the apparent width from P1 outweighed the initial 55–60% estimate. The booth projection and upper glazing are inferred from P1. Each chair uses an instanced bucket mesh. The nominal default occupancy is 6.1%, weighted toward the covered blocks with a seeded scatter. Spectators are distant cutouts from the existing game. Nearby substitutes use the 3D rig.
* The main stand is 74.24 m from the centre bench eyes to its front wall. The 216 mm forward offset places the eye just ahead of the seat centre. The inside-end seats are at X ±7.456. The east row is assigned to Swieqi and the west to the visitors because the user’s directions make west screen-right. That team allocation is a gameplay convention. The two camera buttons never transfer a player or change the match simulation. Matt’s normal bench shot looks back from 4.9 m in front of the row. His 360° view is a separate first-person projection.
* Hardware, bags, bottles, bins, extinguisher boxes, crane, vehicles, gates and fourth official are informed by the views or ordinary stadium use. Fasteners are 12 mm radius. Bags are 510 × 244 × 265 mm and the bottle height is 242 mm. The precise placement of props and service entrances, billboard sequence, trees, gravel dividers and lines of sight between objects is inferred. Pitch dimensions, bearings, steps and shelter offsets can be adjusted independently. The LED follows the same whole match minute and score as the HUD.
* The eastern auxiliary outline is the smaller mapped surface. The western full pitch and further north-west pitch are included. The map does not support another full-size pitch immediately behind the east goal. The south skyline uses a simplified elliptical National Stadium, its lights, trees and service frontage. The southern and westward views include low terraced terrain. The actual extent of vegetation and the ownership, height and function of the secondary structures are uncertain.
* All four requested presets use the dates in the specification in UTC. The solar approximation uses a fractional-year declination and equation of time. Artificial light is a cooler fill plus lamp emission and actor shadows. Glass and perspex use approximate sky reflections. Floodlight photometry, haze, simultaneous non-solar shadows, material colours, moisture, exact camera sensors and the weather on the dates of the reference photographs are uncalibrated.
* The active match uses the existing animated player compositor with a 3D ground underneath it. Players in the adjacent seats hold baked seated poses in the first-person view. In the front-facing view, Matt and the two neighbours nearest him animate and the outer row holds its pose until the camera changes. Near the third-person tracking camera, cutaways let it pass behind structures. The legacy game world still measures the walk around the pitch as 340 control units. Mapped positions on the north touchline interpolate between the two bench centres, so distances in the HUD and the visible architecture can differ slightly during travel. Scripted interactions are unchanged.
* Edit each `artwork` entry as a text, background and foreground triple. Slot 0 is the roof emblem, 1 the magenta sponsor, 2 the halfway banner and 3–52 the perimeter sequence. A generated atlas packs those independent designs for batching. The large screen has a separate canvas texture.
