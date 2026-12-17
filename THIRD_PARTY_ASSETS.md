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
