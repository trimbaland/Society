# Development checkpoint 0.2.0 — material, staging and evidence pass

The v0.1.0 story model is preserved: 21 nodes, 46 authored edges, four ending classes, alternate letter route, phone app, notebook, local trace saves/backups. Save schema and content version remain 0.1.0.

## Changes in this checkpoint

- Original texture studies: oak grain, wallpaper, world-space floor and rug contact gradients, woven rug medallion, leather, garden backdrop, envelope, letter, a fictional ancestor portrait. Deterministic generated textures only. No external images, meshes, sound or asset licensing dependencies.
- Existing metric shell enriched with layered panelling, recessed bookcases, individually banded books, moulded fireplace, brass accessories, shaped desk legs, rounded leather chairs/sofa, draped curtains, and an original clothed Thomas scale/pose study. Instanced static geometry with shared material maps; no dynamic shadow maps or per-frame texture generation.
- Sealed/open letter and character visibility follow the story's custody and current node. The open letter uses the exact canonical quote; reading is legible on a separate high-contrast paper panel on phone, desktop and in VR. Mrs Hale is off-screen until a later character pass.
- A closer desk spot enables experimental one-hand near-letter selection, while pointing and explicit menu actions continue to work. One semantic selection on stable pinch release, no direct grabbing or physics. Side-anchored, repositionable VR panel should leave more of the view available; physical validation required.
- Baseline CI: [15 Node and 13 browser checks passed](https://github.com/trimbaland/Society/actions/runs/51918528216), [v0.1 actual renders](https://github.com/trimbaland/Society/actions/runs/51918528216/artifacts/17900089048). Baseline desktop room 43 calls / 7,368 triangles / 10 programs.

## Verification

- 19/19 Node checks pass locally: all 1,867 guard-equivalent states, all 21 nodes and all 46 choice edges; new staging/near-letter assertions and tracking dropout test. All JavaScript syntax checks and browser QA Python compile pass.
- Latest CI captures actual 3D doorway, desk, open-letter and desktop simulations of the XR canvas, plus desktop and mobile evidence presentation. Checks include actual canvas hit selection, the fallback button, staged prop visibility, offline/reload, and provisional desktop geometry ceiling (115 submissions and 100k triangles). Inspect the run and its screenshots before reporting final metrics.
- Desktop software-WebGL views are proxies for layout and geometry only; never infer Quest timing from them.

## Remaining gates and limitations

Physical Quest remains untested. This is a material and shape study, not final production art. No live lightmaps, real exterior geometry, production rig/lip sync, authentic actor likeness, spatial audio, direct physics grab/handoff or six-NPC stress test. The next gate is a trusted HTTPS physical hands-only session: entry, either hand independently, ray and near-letter pinch/release, re-tracking, letter menu equivalent, reposition, seated/standing reach, notebook, fade movement, exit/resume, thermal and frame timing. Compare native Unity candidate with this WebXR proof before choosing production runtime. No public game hosting has been enabled. Browser saves are local only.
