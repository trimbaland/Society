# Material provenance: original period finish

The user owns and authorized access to Places and set its English Country House as the standard. The first Society period-material pass reuses ten material tiles from the owner's Places project, not its scene layout, story or lightmap: damask, parquet, rug, gilt, cornice, books, fireplace, brick, velvetO, brocade. Source: [Places country material bundle](https://github.com/trimbaland/Places/blob/3e191f9aba567a61b083ebab0cf3bc2d7e7172fc/src/45_country_tex_data.js), described by the Places material code as Ollie's four sheets. Stored unchanged as embedded WebP images; texture UVs, colour multipliers, mapping and the actual new 1924 library geometry differ. The relief photograph is only used on separately modelled mouldings/pilasters/header; no whole-room projection. See MODEL_CREDITS.md for separate CC0 model provenance. No additional music, external images or assets are used. 

## Shared period finishes in v0.2.6
Six more original Places shared photo tiles are reused unchanged from [LIB_TEXP](https://github.com/trimbaland/Places/blob/3e191f9aba567a61b083ebab0cf3bc2d7e7172fc/src/36_lib_tex_data.js): mahog, burl, brass, leather, marble, linen. Places' country house actually consumes these same tiles. Society assigns them to its distinct geometry, with material-specific tinting/roughness, slight wood relief, marble fire surround, aged brass and luminous textile lampshade. Their source is Places’ own shared sheets (Orient Express, Paris and Capri). No scene geometry/layout or bake is copied.

## v0.2.7 additions
The original country material bundle also supplies yew and charlog, used for the real garden hedge geometry and the unlit logs. Flags and gravel come from the owner's [second country material bundle](https://github.com/trimbaland/Places/blob/3e191f9aba567a61b083ebab0cf3bc2d7e7172fc/src/60_country_tex2_data.js). All are unchanged embedded tiles; calibrated surface colour is in runtime materials, not changed source art. The near terrace and low hedges use original Society geometry, distinct from Places' winter garden.

## v0.8.0 estate materials
`tools/import_places_art.py` copies the owner's own photographic tiles, paintings and cut-outs from the owner's Places repository (commit 8f59541) and `tools/pack_estate.py` packs those in use into `assets/estate/art.js`. No Places room layout, light or audio is copied. Re-dyed silks, carpets and upholstery are made at run time from those tiles.

## v0.10.0 commissioned pictures
Seven images made by the owner with an image generator from prompts written for this project, supplied 28 December 2026. Originals: `assets/art-source/commission`. Prepared by `tools/import_commission.py` into `assets/estate/commission.js`.

## v0.29.0 great hall
Four sheets made by the owner with an image generator from prompts written for this project, supplied 31 December 2026: stone carving, oak doors and panelling, gilt leather, carpet. Originals: `assets/art-source/commission/hall-*.jpg`. `tools/build_hall_art.py` cuts them up into `assets/estate/hall.js` and draws the string course, blind tracery and painted shields from formulas. The owner's photographs of Highclere were used only to look at: no pixel of them is in the game, and the coats of arms are invented.
