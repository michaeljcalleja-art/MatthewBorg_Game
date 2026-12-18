# Justin Fenech in the President’s Office

[Technical notes and limitations](NOTES.md) · [Portrait iterations](after/iterations.jpg) · [Full face detail](after/head.png)

The portrait uses the same rig and material as the hearing. The source photo was visible in chat only. I fitted the character by eye using the existing game texture. No source photo appears in this review.

[![Neutral in-engine portrait](after/portrait.png)](after/portrait.png)

## The hearing

The same straight-red incident at 0.96 seconds in headless Chromium. Open any image for the full capture. The phone viewport is 390 × 844 at DPR 3, including the reply controls. The desktop viewport is 1920 × 1080 at DPR 1.

| View | Before on a605931 | After |
|---|---|---|
| Desktop | [![Desktop before](before/desktop.png)](before/desktop.png) | [![Desktop after](after/desktop.png)](after/desktop.png) |
| Phone | [![Phone before](before/phone.png)](before/phone.png) | [![Phone after](after/phone.png)](after/phone.png) |

[Matthew’s collar during the final fitting pass](after/collar.jpg) shows the separate fix to the other speaker’s neckline.

## Motion review

[![Eight camera angles](after/turntable.jpg)](after/turntable.jpg)

[![Five expressions](after/expressions.jpg)](after/expressions.jpg)

[![Eight natural speech shapes](after/speech.jpg)](after/speech.jpg)

[![Eight speech shapes at full jaw opening](after/jaw.jpg)](after/jaw.jpg)

[![Forty expression and mouth pairings at full opening](after/combined.jpg)](after/combined.jpg)

## Measurements

* [Projection and rotation](after/projection.json) compare 2,890 projected vertices and the width and height of a sphere across desktop and phone crops.
* [Local face detection](after/render-measurements.json) gives proportions for the render alone. The comparison with the original photo and the under-5% target remain open.
* [Office frame times](after/timing.txt) are software WebGL samples with synchronous readback. A physical phone and a hardware-accelerated laptop still need testing.
* [Notes](NOTES.md) describe assumptions, remaining visual limitations and how to reproduce the checks locally. [Sources and licences](../../../THIRD_PARTY_ASSETS.md) cover the inherited assets and offline tools.
