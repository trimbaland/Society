# Development checkpoint 0.1.0

## Implemented
Story schema/reducer, 21 nodes, 46 authored edges, four ending classes, alternate letter route, phone app, notebook, local trace saves/backups, 3D room and interactive letter. WebXR hand-joint pinch state machine, room-anchored choice panel and fixed-spot fade teleport are experimental.

## Verified locally
- Node test suite: 15/15 passed. 1,867 guard-equivalent reachable states, all 21 nodes, all 46 authored choice edges and all four story endings reached. The projection retains fields relevant to existing guards; it does not enumerate every possible cosmetic event trace.
- Syntax checks for JS passed.
- Browser QA was blocked locally: Chromium executable is unavailable in the workspace; separate browser cannot reach its localhost. The first GitHub Actions run passed the story job but its browser installer did not support the new Ubuntu 26.04 default runner. The browser job is now pinned to Ubuntu 24.04 for a compatibility retry. Consult workflow results and screenshots before representing the graphics as reviewed.

## Not verified / limitations
- Physical Quest 3S: no session, hand tracking, locomotion comfort, CPU/GPU metrics or thermal soak tested.
- Room is a scale/staging greybox, procedural placeholder textures and mannequin. No lightmap bake, final material/art fidelity, face/rig animation, production VO, spatial audio or natural direct grab/handoff. A button or pointed letter opens the same semantic scene.
- The six-NPC dinner has not been stress-tested. Performance budget is provisional only. Do not call this shippable.
- Save is browser local; clearing site data loses progress. No cloud sync. PWA offline depends on a successful first online cache installation.

## Next gate
Review actual browser renders and resolve issues, then run one physical Quest session on trusted HTTPS: hands-only entry, one hand at a time, pointing and pinch/release, re-tracking, letter inspect fallback, seated/standing reach, notebook, fade movement, exit/resume. Ask Ollie for comfort feedback and log device/runtime/build version and frame data. Only then author final room assets and a rigged, voiced character. Compare native Unity candidate with this WebXR proof before choosing production runtime.
