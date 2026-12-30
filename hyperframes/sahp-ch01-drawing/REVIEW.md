# REVIEW — Software Architecture: The Hard Parts · Capítulo 1 (Drawing Explainer)

## Creative Calls & Architecture
- **Visual Direction:** Locked strictly to warm-white drafting paper (`#faf9f4`) with fineliner ink + cross-hatching + restrained teal (`#0d9488`), cobalt (`#2563eb`), terracotta orange (`#ea580c`), and selective highlighter drop shadows matching Tadeu's 3 reference drawings.
- **Zero Raster Text Typo Policy:** All 7 Nano Banana plates were generated completely text-free; all Brazilian Portuguese titles, code snippets (`ArchUnit`, `JDepend`, `docs/adr/0014-fila.md`), labels, and captions are editable HyperFrames DOM overlays using local `Kalam` + `Patrick Hand` + bundled `Inter`/`JetBrains Mono` (>= 28px floor).
- **Full Layered Living Motion (38 independent RGBA layers across 7 scenes):**
  - Scene 1 segmented via Nano Banana 3 native RGBA layer decomposition (4 pixel-aligned layers).
  - Scenes 2–7 segmented locally via `scripts/split-sketch-layers.py` (34 pixel-aligned transparent PNG layers, $0 extra API cost).
  - Every scene hides upcoming concepts until the exact ElevenLabs v4 word timestamp, dims previous context to 24%–36% graphite ghosting, wipe-draws connecting arrows, and adds subtle organic motion on active focal objects.
- **Storylines Not Built:** Rejected generic dark-mode code-editor walkthroughs and static full-plate slideshow zooms in favor of progressive hand-drawn whiteboard storytelling tailored for CS undergraduates.

## Automated & Visual Inspection
- **`hyperframes check --json`:** Passed with **0 errors, 0 warnings** across `lint` (9 files), `runtime`, `layout` (23 overlap checks), `contrast` (52/52 passed), `craft` (599 samples — 0 dead stretches, 0 unread lines, 0 text below floor), and `audio`.
- **Visual Frame Review (`snapshot --review` + 12-frame layered progression QA):**
  - Fixed Scene 4 `Service` and `Persistence` label positions so neither touches arrows or box borders, moved `CI · ArchUnit ✓` inside camera container clear of Tray 1.
  - Fixed Scene 3 ADR card text vertical offsets (`+34px` / `+36px`) clear of downward arrow tips.
  - Fixed Scene 5 camera zoom range (`1.05` / `y: -12`) so quadrant cards stay cleanly separated from header and artwork.
  - Tightened all scene seam exits (`0.22s` to `0.18` opacity) and entrances (`0.24s` from `0.25`) to remove blank-white flash at scene cuts.
  - Unified CSS backdrop (`#faf9f4`) with sampled Nano Banana paper RGB (`250, 249, 244`) for seamless infinite drafting paper.

## Weakest Shot & Future Polish
- Scene 6 (`Sysops Squad`) transitions cleanly across 3 segmented layers (monolith, laptop, vans), and in future iterations could further split individual comic steam puffs for independent particle loops.
- **Audio / BGM Note:** Voiceover is ElevenLabs `eleven_v4` (`Beto - Native Brazilian Specialist (PT-BR)`), normalized to `-15 LUFS`. No BGM track was added yet (HeyGen catalog auth is unauthenticated and synthetic audio is banned); audio metrics will be appended below after final render via `hyperframes audio --json`.

## Post-Render Audio Audit (Measured, Not Heard)
- Output file: `public/media/episodes/sahp-ch01-pt.mp4` (`19 MB`, `1920×1080`, `30 fps`, H.264 + 48 kHz stereo AAC, `190.27s`).
- Measured via `npx hyperframes audio public/media/episodes/sahp-ch01-pt.mp4 --json`:
  - `hasAudio`: true (`kind: "voice"`, `warnings: []`)
  - `onset`: `0.043s`, `tailEnd`: `188.808s`
  - `lufsIntegrated`: `-12.8 LUFS`, `lufsShortTermMax`: `-11.3 LUFS`
  - `samplePeakDb`: `-1.1 dB`, `truePeakDb`: `-1.0 dBTP`, `clipping.count`: `0`
  - Detected silences align 1:1 with the 6 inter-scene breaths (`~0.65s`) and final outro hold (`1.42s`).
