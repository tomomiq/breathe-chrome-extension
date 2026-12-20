# Breathe

## What it is
A Chrome new-tab extension, also a web page, that guides box breathing (4-4-4-4) with a visual of diaphragmatic (belly) breathing.
A warm, glowing "breath" made of silky light strands, mist and sparkles is drawn in at the mouth, fills the lungs and belly, is held, then rises out as a plume.
Aesthetic reference: stock "wind / breath trail" vector art — soft white/warm strands with additive glow on near-black. Must feel natural and never loop.

## Files
No libraries, no build step.
- `index.html`: page markup and styles, including the small "Built by emotions-atwork.com" credit in the bottom-right corner.
- `breathe.js`: all the JavaScript (WebGL, particles, breath cycle). It lives in its own file because Chrome extensions refuse to run inline `<script>` code.
- `manifest.json`: makes the folder a Chrome extension that replaces the new-tab page. Requests no permissions.
- `fonts/`: bundled Nunito (guide word and countdown) and its licence `OFL.txt`, which must ship with the font.
- `icons/`: the extension icon (a warm ember on near-black) at 16, 48 and 128 px, listed under `icons` in `manifest.json`.
- `store/`: Chrome Web Store listing material, not part of the extension. `listing.md` is the text to paste into the developer dashboard; its summary must match `description` in `manifest.json`. `screenshots/` holds three 1280×800 PNGs (inhale, exhale rising, exhale plume), captured from a headless Chrome window over one breath cycle, before the credit was added.

## Run it
**Online:** https://tomomiq.github.io/breathe-chrome-extension/
It's served by GitHub Pages from the `main` branch, so every push to `main` updates it within a minute or two.

**In a browser:** open `index.html` directly.

**As a Chrome new tab (unpacked, for development):**
1. Go to `chrome://extensions` and turn on **Developer mode** (top right).
2. Click **Load unpacked** and pick this folder.
3. Open a new tab. If Chrome asks about the new-tab change, click **Keep it**.

Notes:
- After editing any file, click ↻ on the Breathe card in `chrome://extensions`, then open a fresh tab.
- Unpacked extensions only run while Developer mode is on, and break if this folder moves.
- Chrome adds a footer naming the extension on overridden new tabs. The extension can't hide it; users can, via **Customize Chrome → Footer**.

## Install it on your Chrome (no Chrome Web Store needed)
1. **Download it.** On this page, click the green **Code** button, then **Download ZIP**. (Or use a zip someone sent you.)
2. **Unzip it** into a folder you won't move or delete, for example `Documents/breathe`. Chrome reads the extension from this folder every time you open a tab.
3. **Load it in Chrome.**
   1. Go to `chrome://extensions`.
   2. Turn on **Developer mode** (top right).
   3. Click **Load unpacked** and pick the folder that has `manifest.json` directly inside it. From GitHub's zip, that's the `breathe-chrome-extension-main` folder.
4. **Open a new tab.** If Chrome asks whether to keep the new-tab change, click **Keep it**.

Good to know:
- **Developer mode must stay on.** If you turn it off, Chrome disables the extension.
- **Updates aren't automatic.** To get a newer version, download it again, replace the files in your folder, then click ↻ on the Breathe card in `chrome://extensions`.
- **Hide Chrome's footer:** Chrome adds a bar naming the extension at the bottom of new tabs. You can turn it off via **Customize Chrome → Footer**.
- **On a work laptop?** Your IT may have disabled Developer mode. If the toggle is greyed out, this way of installing won't work for you.

To send someone just the extension files instead of the whole repo, run this from the project folder:
```bash
zip -r ~/Desktop/breathe.zip manifest.json index.html breathe.js fonts icons -x "*.DS_Store"
```

## Tech stack
- Raw WebGL2 + vanilla JS (no Three.js). Falls back from RGBA16F render targets (EXT_color_buffer_float) to RGBA8.
- CPU particle simulation (up to 7000 particles) driven by 3D simplex noise. Organic motion uses curl noise: the curl of a noise potential, which gives
  swirling, divergence-free flow.
- GPU: GLSL simplex noise (Ashima/McEwan) for mist advection and texture.

## Coordinate system
World units: y from -1 (bottom) to 1 (top); x from -A to A, where A = aspect (width/height). Layout is centered on x = 0.
- Mouth M = (0, 0), the exact screen center.
- Trachea split ≈ (0, -0.1).
- Lungs: two hand-made polygons (LUNG_R, mirrored LUNG_L with a heart notch), apex ≈ y -0.02, base ≈ y -0.36, x ≈ ±0.05 to ±0.28.
- Diaphragm: dome y(x) = dCur - 0.07*(x/0.27)^2. dCur goes from -0.33 (empty) to -0.41 (full).
- Belly/abdomen: region from just under the diaphragm to y = -0.66; half-width
  ≈ 0.21 with a rounded bottom; widens about 12% when full.

## Breath cycle
Box breathing: Inhale 4 s, Hold 4 s, Exhale 4 s, Hold 4 s, looping.
Durations are fixed in `P` at the top of `breathe.js` (`inh`, `hin`, `exh`, `hout`).
Phases with zero length are skipped. Phase progress is stored as a fraction.
- fill (0–1): eases up during the inhale, 1 during the hold, eases down during the exhale, 0 during the rest. Lungs and belly fill AT THE SAME TIME.
- The diaphragm drops with fill; lungs stretch down 23.5% from the apex and widen 6%; the belly is pushed down and widens.
- Timing is exact: all inhaled air passes the mouth before the inhale ends.
- Guide text at the bottom: phase word (Inhale / Hold / Exhale / Hold), a number that COUNTS UP each second (1..N), and a thin progress bar.

## Particle states
0. Drawn in: spawned around the mouth during the first 70% of the inhale. Curves inward to M (random bow), descends to the trachea split, then travels to its home point. 42% go to the belly, 29% to each lung.
1. Pooled: sits at its home point (scaled live by fill), with a tiny circular micro-orbit plus noise wobble. Released at a random moment in the first 65% of the exhale (everything left is released at the second Hold).
2. Rising: travels back to the center line and up to the mouth.
3. Plume: free particle leaving the mouth. Upward jet that decays slowly, plus constant gentle lift. Anisotropic turbulence: horizontal curl is scaled down by "Side sway" and grows with age. Gentle cone spread ("Plume width"). Lifetime 3.5–6 s.
4. Ambient mote: faint drifting sparkles across the whole screen.

Motion of guided states (0–2) eases toward a moving target point, so it is always continuous.

## Rendering pipeline (per frame)
1. Mist buffer (half resolution): advect the previous frame (move it along the wind plus a curl-noise field), let it fade, then add soft gaussian point sprites for the particles.
2. Trail buffer (full resolution, with mipmaps): advect weakly and fade ("Trail length"), then draw each particle as a 1 px additive LINE from its previous to its current position. This makes the silky strands. Mipmaps are regenerated each frame for a cheap bloom.
3. Composite: strands + mipmap glow + mist (modulated by fbm noise detail) + body glow, then soft tone mapping (1 - exp(-x)), warm tint, vignette and dither. Body glow: a lung-shaped mask (canvas-drawn texture, blurred via mipmaps) that brightens and expands with fill; a glowing diaphragm dome line with a darker band around it so it stays readable when full; a soft abdomen shape.
4. Sparkle points drawn additively on top (twinkling). Air above the mouth stays still until the exhale begins, and air inside the body barely moves, so nothing seems to escape during Hold.

## Settings (fixed, no controls)
All tuning values live in `P` at the top of `breathe.js`; the tint is `TINT` (warm).
* Air: Turbulence (`turb`) .35, Swirl detail (`scale`) 1.1, Evolution speed (`evolve`) .25, Drift .05, Exhale force (`force`) 1, Plume width (`width`) .35, Side sway (`sway`) .3
* Look: Particle amount 1, Trail length .7, Mist .6, Sparkles .5, Glow .8, Body glow (`belly`) .7

The earlier version had a Controls panel with sliders for all of these, plus other
patterns (4·7·8, Coherent 5.5, Long exhale 4·6, custom), tints, Pause, New seed and Reset.
It was removed before launch. To use it for tuning again, run `git checkout with-controls-panel`
(then `git checkout main` to come back).

## Decisions made so far
- Vertical column perspective (screen = body); mouth at the exact center.
- Exhale should look like real breath: a rising, gently widening plume, not
  sideways swirls.
- Nothing escapes the mouth during Hold.
- Diaphragmatic look: a diaphragm dome that moves, lung shapes, and an abdomen
  (not a separate circle). Lungs and belly fill together.
- Warm tint; count up, not down; "Inhale/Exhale" wording.
- Launches as box breathing (4-4-4-4) only, with no controls. The panel was removed rather than hidden, to keep the shipped code simple (bookmarked as the git tag `with-controls-panel`).
- Ships as a Chrome extension that takes over the new-tab page; the animation starts on load.
- Everything is bundled (font included), with no network requests, so it works offline and needs no permissions. The credit is a plain link, so it loads nothing until clicked.
- The credit stays quiet: small, dim, reading upward along the right edge, and brighter on hover or keyboard focus.

## Ideas not yet done
* Chrome Web Store release. Listing text and screenshots are ready in `store/`. Still to do: make the zip (command under "Install it on your Chrome"), upload it, and fill in the privacy form ("collects no data")
* PWA (install, offline); share/preview metadata
* Mobile? 
