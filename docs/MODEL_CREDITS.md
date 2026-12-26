# Model provenance — Ashbourne Manor

The first asset-fidelity pass uses already converted CC0 Poly Haven models from Ollie's Places repository, main (v108, 3e191f9aba567a61b083ebab0cf3bc2d7e7172fc). Source and licence confirmed in [Places credits](https://github.com/trimbaland/Places/blob/main/docs/MODEL_CREDITS.md) and [conversion spec](https://github.com/trimbaland/Places/blob/main/tools/models/photo.json). No external asset fetching needed for runtime. Removed far LOD for this single tight room, retained the same near positions, normals, UVs and indices, kept base colour and repacked normal/ORM maps to max 512px. Teapot supplies the shared cup/saucer material atlas, not a placed mesh.

| Society asset | Poly Haven source | Places blob | Licence |
|---|---|---|---|
| armchair (x2) | ArmChair_01 | 95f62a7cbec76f92817d2f6528344afd9ba556ef | CC0 |
| canape | Sofa_01 | 5aa09a0df31d57cce34d3ebe0a37da6e5fa8d79f | CC0 |
| cup | tea_set_01 | eaac05af62d567d41f614bee1301f4bdc82689e3 | CC0 |
| saucer | tea_set_01 | 1588e93122f446eb4df70c5ce331ce974e6801b0 | CC0 |
| teapot (maps only) | tea_set_01 | 4cbd02e5d82f31a6e6fa632ec29d827ebae48282 | CC0 |

Geometry scaled and placed within the previous room footprint. Where decoding fails, show the existing procedural fallback. The rest of the room, portrait and evidence are original Society content. No copy of the Places room layout, baked light, custom art or audio has been imported. Repacking is reproducible with `tools/import_places_models.py` from the Places photoModel JSON and Pillow.
