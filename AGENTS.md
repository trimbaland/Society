# Society development rules

Follow the Society v2.0 GDD's accepted scope. This is a new original game; preserve the story engine, current prototype and controller-free requirement. Do not copy protected game content.

- The first milestone is the library/letter excerpt: reliable hands-only choices, a readable clue, a consequence, save/reload and headset proof. No full estate or sequel expansion before it works.
- Narrative state is deterministic and engine agnostic. Keep stable node IDs and semantic guard/effect operations. Every critical clue has an alternate route. Add a regression test for any new choice/guard. No essential action depends on perfect gesture precision.
- Use metric dimensions, adequate reach, seated-compatible spots, fixed horizon, deliberate fade teleport and clear fallback actions. Never require controllers, two hands or physical furniture.
- Minimum visual quality is the existing Places English country house (1925), as confirmed by Ollie on 26 December; see docs/VISUAL_BENCHMARK.md. Do not claim visual acceptance from green tests or an asset concept.
- Geometry/art: near surfaces and objects need real 3D and meaningful detail. Distant scenery can be inexpensive. Work from actual runtime viewpoints; no fake concept render presented as a running game. Original or licence-verified assets only; preserve provenance.
- Target 72 Hz on Quest 3S, with 13.89 ms app frame interval, provisional p95 CPU/GPU ≤11.1 ms each, no recurring stalls. Places' 350k triangles/150 submissions per eye were estimator ceilings, not Unity guarantees; Society reserves actor/hands/UI headroom. Assess static/dynamic lighting, shader warmup, batching, culling, and transparency. No device performance claim without device data.
- No new shader/material compilation or long decoding during a scene. Bake only settled static geometry with adjacent context, validate dependencies; don't use stale bake results.
- Run npm test and actual browser QA. Review real app screenshots, geometry/winding/doorways, interaction and save fallbacks. A green exit code alone is not visual proof. Keep device vs proxy evidence explicit.
- Work on reviewable branches after initial scaffold. Don't recreate or overwrite unrelated assets, publish the game or modify Places. Report commit, commands, results, flaws, skipped checks and next smallest task.
