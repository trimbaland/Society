# Development checkpoint 0.1.0

## Implemented
Story schema/reducer, 21 nodes, 46 authored edges, four ending classes, alternate letter route, phone app, notebook, local trace saves/backups, 3D room and interactive letter. WebXR hand-joint pinch state machine, room-anchored choice panel and fixed-spot fade teleport are experimental.

## Verified locally
- Node test suite: 15/15 passed. 1,867 guard-equivalent reachable states, all 21 nodes, all 46 authored choice edges and all four story endings reached. The projection retains fields relevant to existing guards; it does not enumerate every possible cosmetic event trace.
- Syntax checks for JS passed.
- Browser QA is executed in GitHub Actions because the workspace has no local Chromium binary. [Successful baseline run](https://github.com/trimbaland/Society/actions/runs/51918064621): 12/12 real-browser checks passed, including WebGL renders, shared story/3D state, phone viewport, evidence notebook, and offline reload/resume. [Actual browser screenshots and report](https://github.com/trimbaland/Society/actions/runs/51918064621/artifacts/17900152028) (download ZIP). The door and desk views reported 43 draw calls, 7,368 triangles and 10 shader programs each in desktop single-view Chromium software WebGL. This is a geometry/render proxy, not a headset performance result.
- Review of the baseline screenshots found the phone notification could obscure choice labels. The notification is now a non-overlay inline status, with a specific browser regression assertion and an updated service-worker cache; node and syntax tests passed again locally. The first revised workflow reached the new assertion but the check was incorrectly placed after a choice that adds no evidence. The test now checks immediately after reading the letter, when the notification is actually present, and captures an extra screenshot. Consult the latest workflow for the revised browser result.


## Not verified / limitations
- Physical Quest 3S: no session, hand tracking, locomotion comfort, CPU/GPU metrics or thermal soak tested.
- Room is a scale/staging greybox, procedural placeholder textures and mannequin. No lightmap bake, final material/art fidelity, face/rig animation, production VO, spatial audio or natural direct grab/handoff. A button or pointed letter opens the same semantic scene.
- The six-NPC dinner has not been stress-tested. Performance budget is provisional only. Do not call this shippable.
- Save is browser local; clearing site data loses progress. No cloud sync. PWA offline depends on a successful first online cache installation.

## Next gate
Check the latest browser workflow and revised screenshots, then run one physical Quest session on trusted HTTPS: hands-only entry, one hand at a time, pointing and pinch/release, re-tracking, letter inspect fallback, seated/standing reach, notebook, fade movement, exit/resume. Ask Ollie for comfort feedback and log device/runtime/build version and frame data. Only then author final room assets and a rigged, voiced character. Compare native Unity candidate with this WebXR proof before choosing production runtime.
