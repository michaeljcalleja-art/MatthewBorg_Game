# External asset register

## Inherited from 18ec7a5

| Work and source | Author | Licence | Retrieval | Use |
|---|---|---|---|---|
| [Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox/tree/0943055db6ec570bcef9f2c8b41c9e5467c808f9) | Microsoft | MIT, dist/Rocketbox-LICENSE.txt | 2026-12-17, original import | Converted adult bodies, face UVs, head meshes and motion clips. Model and clip identifiers in README. |
| [Anton](https://github.com/google/fonts/tree/main/ofl/anton) | Anton Project authors | SIL OFL 1.1, dist/OFL.txt | Inherited font, original download date unverified | Existing interface type. No additional fonts imported. |
| [Grass Ground](https://polyhaven.com/a/grass_ground) | Charlotte Baglioni | CC0 | 2026-12-17 | Existing reduced turf diffuse. |

## This branch

| Work and source | Author | Licence | Retrieval | Use |
|---|---|---|---|---|
| [Kloppenheim 06](https://dl.polyhaven.org/file/ph-assets/HDRIs/hdr/1k/kloppenheim_06_1k.hdr) | Greg Zaal, Poly Haven | [CC0](https://polyhaven.com/license) | 2026-12-17 | Sampled the 1K RGBE radiance map to bake directional diffuse and rough reflection lighting. |
| [Grass Ground 1K files](https://api.polyhaven.com/files/grass_ground) | Charlotte Baglioni, Poly Haven | [CC0](https://polyhaven.com/license) | 2026-12-17 | Diffuse, nor_gl, Rough, AO JPG data for the perspective turf sampler. |

The two new character portraits, UV repaints, owl brand, sign atlas and spectator sheet are original generated art using the supplied references and the existing licensed rig. The stadium plates, cover, dugout and tunnel art are inherited generated scenes. No real broadcast imagery is shipped. No paid or login-only asset was used.

The new officials use the inherited Male Adult 06 polo body (m011) and head meshes m013 and m012. The head maps for Nicky and Liam replace the original colour layers, retaining UV layout. Matthew uses the inherited m021 colour source at 2048 on higher tiers. The additional mesh indices use the same MIT source and import date as the original pack.

## Justin’s office

The supplied photographs informed a new stylised facial texture at `dist/cast/president.webp`. The texture was generated specifically for the existing UV layout. The photos themselves are absent from the build. The president uses the MIT m011 and m013 meshes described above with new proportions, a remapped jaw and hairline, a dark club shirt, a separate beard, a sculpted crown and glasses. Both people use existing seated Rocketbox clips with procedural motion layered on top. The room, furniture, moving card, desk papers and lighting are original code. The framed ground picture and window use two existing stadium images. There are no additional third-party downloads.

## Centenary survey, 17 December 2026

[Survey and individual links](docs/stadium/REFERENCE.md). © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), ODbL. Overpass France and the OSM API supplied measurements. The Geofabrik Malta extract was checked for availability. Mapzen / AWS Terrain Tiles Skadi N35E014 supplied skyline angle measurements from public elevation data ([source notes](https://github.com/tilezen/joerd/blob/master/docs/attribution.md)). The Copernicus GLO-30 DSM tile for N35 E014 was consulted for comparison, © DLR e.V. 2010–2014 and © Airbus Defence and Space GmbH 2014–2018, provided under COPERNICUS by the European Union and ESA. The Malta FA, BDFutbol, Commons images 01–07 by Ies, and the seven supplied views are visual or factual references only. No downloaded photos, map tiles, extracts, elevation rasters, original logos or third-party code are included. Stadium surfaces, advertising art and geometry are generated for this game.

### President portrait measurement tools

Retrieved 17 December 2026 for local testing only. No detector, model weights, original photo or dependency binaries ship with the game.

- Google MediaPipe team, [MediaPipe 0.10.32](https://pypi.org/project/mediapipe/0.10.32/), [Apache 2.0](https://github.com/google-ai-edge/mediapipe/blob/master/LICENSE), unchanged Python package.
- Google MediaPipe team, [Face Landmarker float16 v1](https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task), [Apache 2.0 model card](https://huggingface.co/litert-community/MediaPipe-FaceLandmarker), unmodified. SHA-256 `64184e229b263107bc2b804c6625db1341ff2bb731874b0bcc2fe6544e0bc9ff`.
- OpenCV team, [OpenCV 4.12.0](https://opencv.org/license/), Apache 2.0, imported by MediaPipe using the [headless Python wrapper](https://pypi.org/project/opencv-python-headless/4.12.0.88/) 4.12.0.88, MIT wrapper, unchanged.

The President update reworks the existing game atlas and MIT rig documented above. Face colour and relief are local material bakes from the previous president.webp and procedural grain. No reference photo or additional third-party character asset is distributed.

### Matthew · main-character-likeness

The fitted mesh, procedural hair and frames, cloth alterations, colour, stubble and relief were made locally from the game’s existing Microsoft Rocketbox m008 and m021 derivatives (CC0, original sources and retrieval dates above). The cover and review sheets use the game render. No new third-party photo or model was acquired. Offline measurements reuse the President review’s Apache-2.0 MediaPipe Face Landmarker release and checksum. Neither detector nor reference files ship in the game.
