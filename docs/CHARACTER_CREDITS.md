# Thomas: original character pipeline (v0.2.8)
Thomas is Society's fictional young adult footman in 1924, not a reconstruction of a real person or another game's character.

- Authored reference: FLUX.3 Klein (free generation tier), original studio A-pose reference from period tailoring instructions. Request ID `01a2b595-3017-7872-b607-6edaabc8b6ee`. Checked in at `assets/characters/source/Thomas-source.png`.
- Textured 3D source: Hyper3D Rodin v2.5 (free generation tier), image-to-3D, seed 17856, PBR A-pose, delight, 20,000 triangles; request ID `01a2b595-ec59-7461-ba55-b620ea7243c4`. GLB checked in at `assets/characters/source/Thomas-raw.glb`; SHA-256 `cd04e10b2a6655ab6fab5db089fa3c98038ca204d0d06296bd8c120146966b4d`. Original generated mesh, not a licensed commercial character library asset. Review provider's current commercial-use terms before commercial distribution.
- Runtime asset built from GLB by `python3 tools/import_character.py` (NumPy, Pillow). Unity/WebXR-ready original GLB is **unrigged**; Society's WebXR pack adds quantized geometry, a manually authored nine-bone hierarchy, normalized weights, 1.77m height, embedded albedo/normal/roughness-metal maps. Texture size limited to 1024/1024/512 pixels, no runtime external dependencies.
- WebGL skin: one draw, simple restrained shoulder/forearm rest pose, head gaze and slight spine movement; reduced motion respected. No walking, facial blendshapes, lip sync, blinking, hand articulation, retargeted animation, cloth physics or device proof. The older procedural mannequin is retained as a fallback; the actual imported skin must be apparent and separately tested in both hosted and portable builds.
- Inspect actual close, doorway and desk render before acceptance. The source GLB has been checked at front and three-quarter in Blender; an asset render is not proof of correct runtime pose or lighting.

# Lady Margaret, Vivienne Lang and Mrs Hale (v0.7.0)
Fictional characters, not likenesses of real people.

- Base: MakeHuman base mesh, shape targets, facial expression units, rig weights and eye model/texture, from https://github.com/makehumancommunity/makehuman at commit `a8bc2d54ff0ac92e78ff71431b1023eda42bf482`. The project's `LICENSE.ASSETS.md` releases these assets under CC0 1.0 (public domain, commercial use permitted). None of MakeHuman's program code (AGPL) is used or included.
- Made for Society by `tools/build_women.py`: individual faces and ages, pose, skin fallback, lashes, iris colour, hair, dresses, collars, shoes, pearls, ambient shading and the packed files in `assets/characters/`. Deterministic; needs NumPy, SciPy, OpenCV, Pillow and gcc.
- Rebuild: `MAKEHUMAN_DATA=<clone>/makehuman/data python3 tools/build_women.py`.

# Commissioned portraits and fabrics (v0.11.0)
- James, Lord Ashbourne, Lady Margaret, Mrs Hale and Vivienne: five AI-generated portrait sheets (front and side view) of invented people, made to our prompts and supplied by the project owner on 28 December 2026, with one sheet of six fabrics. Originals: `assets/art-source/commission/{james,lord,margaret,hale,vivienne,fabrics}.jpg`. No real person is depicted. Check the generating service's terms before commercial release.
- v0.11.1 adds `thomas.jpg`, made the same way from our prompt and supplied the same day; its head is `assets/characters/thomas-head.js`. The scan above is still the men's body and still plays Thomas in the library study.
- `tools/women/likeness.py` reshapes the CC0 MakeHuman head to hand-marked points on both views and projects the portrait onto it. James and Lord Ashbourne wear these heads on Thomas's body; their coat colour and weave come from the fabric sheet (`tools/pack_fabrics.py`).
- v0.13.0: the hands of all six people, including the men, come from the CC0 MakeHuman base mesh, shaped and coloured by `tools/build_women.py`. The hands of the original Thomas scan are hidden in the story scenes; the scan file is unchanged.

# Twelve visitors and three fabric sheets (v0.18.0)
- Mr Dunmore, Hugh Lovell, Dr Helen Carr, Count Nikolai Varenin, Kitty Marlowe, Mrs Pike, Great-Aunt Honoria, Clementine Ashbourne, Inspector Garrick, Mr Finch, Daisy Webb and Jack Rudd: twelve AI-generated portrait sheets (front and side view) of invented people, made to our prompts and supplied by the project owner on 30 December 2026, with three sheets of six fabrics each. Originals: `assets/art-source/commission/{dunmore,lovell,carr,varenin,marlowe,pike,honoria,clementine,garrick,finch,daisy,rudd,colour-fabrics,day-fabrics,more-fabrics}.jpg`. No real person is depicted. Check the generating service's terms before commercial release.
- Heads, hands, women's bodies and dresses are built from the same CC0 MakeHuman base mesh as the household, by the same tools. The men wear these heads on Thomas's scanned suit.
