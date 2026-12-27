# Society visual acceptance gate — Places: English Country House (1925)

Ollie set this as the **minimum** quality bar, 26 December 2026. The earlier 0.2.x mesh and lighting proof cannot meet it merely by being fast or passing story tests. The target is the existing Places experience, not a generated aspirational concept. Compare actual views from the at-the-time approved build of Places; the checked-in picker render is [the country-house thumbnail](https://github.com/trimbaland/Places/blob/3e191f9aba567a61b083ebab0cf3bc2d7e7172fc/thumbs/country.webp). It evidences high-detail carved marble, textured wallcovering, a materially credible lamp, rug and tea set; it does not prove Quest smoothness. Use full runtime renders at equivalent viewing distance before accepting the room.

## Delivery sequence

1. Replace placeholder furniture and props with vetted CC0 (or properly credited CC BY) meshes with photographed maps; use original tailored period meshes where no match exists. Start with the same asset pipeline actually used in Places' country house, not more primitive blocks. Preserve Society's own 1924 library, storyline and interaction layout, intended summer weather and distinctive visual identity.
2. Material quality pass: correctly scaled wood, varnish, leather, textiles, damask, carved stone, brass and porcelain, colour and roughness/normal variation. Realistic profiles, gracefully rounded edges, trim, floor trim, realistic bookshelf/aged book detailing; no flat painted substitute for nearby objects.
3. Lighting pass: adapted Places offline bounce/occlusion bake (geometry hash, lamp descriptors, deterministic build, adjacent blockers, linear light, static surfaces only); shadow and warm bounce beneath furniture, meaningful window falloff, contact, corner AO, highlight roll-off and believable reflections. Re-bake after mesh/material/light displacement; check stale data and A/B. A static capture is only a specular approximation, not a substitute for GI.
4. Exterior: actual near terrace, hedges, trees and parterre depth with stereo parallax, far-field only for distant background. Appropriate summer references rather than recreating Places' winter garden.
5. Characters: the benchmark room has no close conversational actor; Society must additionally reach a coherent believable face, hands, tailoring, animation and gaze, with no uncanny placeholder. Keep transparent evidence UI legible in VR. No separate additional playable rooms until the one excerpt demonstrates quality.
6. Verify: matched doorway/desk/window/reverse and letter-close actual renders; quantify geometry, calls, texture memory and no shader compilation mid-session. Apply the 72 Hz / p95 gates on the user's Quest 3S; a desktop software-rendered proxy is not proof. Run story, save, offline, pinch and fallback QA so visuals cannot break the core loop.

## Grounded Places implementation references (read-only)

- [Country room materials](https://github.com/trimbaland/Places/blob/main/src/44_country_room.js), [architectural details](https://github.com/trimbaland/Places/blob/main/src/46_country_build.js), [photographed props](https://github.com/trimbaland/Places/blob/main/src/47_country_furnish.js), [seasonal garden](https://github.com/trimbaland/Places/blob/main/src/48_country_garden.js).
- [Realistic CC0 model pipeline](https://github.com/trimbaland/Places/blob/main/docs/REALISTIC_MODELS.md): 700–5000 tris for most nearby models, reuse normal/roughness, preserve scale, texture atlas and fallback.
- [Baked-light pipeline](https://github.com/trimbaland/Places/blob/main/docs/BAKED_LIGHT.md): offline radiosity, vertex and atlas storage, dependency invalidation and before/after comparison; never reuse the Places country bake in a differently laid-out Society room.
- [Window lighting and reflection method](https://github.com/trimbaland/Places/blob/main/src/18_rooms_light.js): window form factor, distance falloff, room-corner AO and room capture. Avoid extra live passes where possible.

## Checkpoint 0.2.4
First transfer of licensed model fidelity and static reflection approach. This is an intermediate step, not benchmark acceptance. See [MODEL_CREDITS.md](MODEL_CREDITS.md).

## Checkpoint 0.2.5
First material and scene-derived architectural lightmap pass; still an intermediate checkpoint. See [BAKE](BAKE.md) and [material provenance](MATERIAL_CREDITS.md). Full furnishing bounce, character and garden parallax remain incomplete.

## Checkpoint 0.2.6
Shared Places period finishes, three additional CC0 models, real static vertex irradiance on furnishings and batching by material. Architecture and furnishings now use one solved scene light field. Character production model/rig, near exterior and physical fit/comfort/performance are still unresolved. Judge via actual CI screenshots, never just the bake statistics.

## Checkpoint 0.2.7
Responds to the actual v0.2.6 render: calibrated aged-brown mahogany, deeper daylight and warmer lamp component, finer marble profiles and a real hearth fender, layered near garden volumes and far imagery. Require inspection of the matched window/door/desk/reverse screenshots and the new closer garden QA angle; the latter is not a new navigation spot. Character production model remains the major visual blocker alongside texel-level GI refinement and physical Quest verification.

## Checkpoint 0.2.8
A genuine textured 20K triangle Thomas with nine-bone authored skin replaces the visible mannequin when all maps/geometry decode. First test of a realistic character, not full animation or facial acting. Inspect actual close and matched doorway/desk captures; require physical headset validation and continue environment quality work.

## Checkpoint 0.2.9
Targets the v0.2.8 empty reverse wall, plain ceiling and short/angular window dressings: Georgian-style plaster ceiling trims and rose, six-arm electric brass chandelier, two south-wall sconces and a framed original estate landscape, west-wall framed fictional estate engraving, layered door casing, real shallow mantel and bookcase mouldings, full-height draped fabric with real rings and tassels, and textured irregular hedge surfaces. All stay clear of gameplay positions and preserve the original room layout. Shared fixture descriptors feed the live scene and offline BVH baker. The character's limited torso/head turn improves gaze toward the desk without facial acting. Inspect new ceiling and rear-wall actual captures, matched prior shots, and device performance before acceptance.

## Checkpoint 0.2.10
The v0.2.9 actual ceiling render revealed unacceptable spoke-like shadows and the doorway was only 1,993 triangles under the 100k provisional ceiling. Corrected offline fixture lighting to six sources (same shared bulb geometry and energy), while retaining four live lights, and simplified minor ornament meshes by 6,416 static triangles. Tightened named-spot budget to 95k and logged all six QA viewpoints. Confirm the lighting visually and check the new budgets; the benchmark is still not passed merely by the improved architecture.
