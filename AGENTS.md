## Graphics standards

- Run `node version.cjs`, `node tests/game.cjs` and `python -m http.server 3000 --directory dist`. Keep exactly one current content-addressed game script.
- Run `python tests/graphics/capture.py --serve 3919` and open `/harness.html?scene=bench&camera=fixed&preset=golden&tier=high&frame=0`. The driver needs Chromium, Python Playwright and Pillow. Never ship the harness in dist. Use `python tests/graphics/capture.py after/check --bench` for the full suite. Compare to docs/graphics/before.
- Keep the 340 m route and established controls intact. Check phones in both orientations. Target 60 fps at 1080p High on a mid-range laptop and 30 fps Low on a mid-range phone. Report actual hardware, scene and tier. Never claim device performance from viewport emulation.
- New third-party assets must be CC0, MIT, Apache-2.0 or CC-BY with attribution. Record origin, author, licence, retrieval date and modifications in THIRD_PARTY_ASSETS.md. No ripped, gated or unknown assets. Keep single files below 50 MB.

- Run `node tests/lint.cjs` and `python tests/graphics/controls.py` before publishing. Keep the screenshots in GitHub and deploy only the static distribution.
