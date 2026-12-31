# Society: Ashbourne Manor

An original, single-player social intrigue game prototype set in an English manor in 1924. The intended final device is Meta Quest 3S, hands only.

## v0.29.0 — a new great hall, and better light everywhere

The great hall is rebuilt after Highclere: a tall stone court with a carved gallery and painted shields, a pale ribbed roof lit from above, gilt leather, oak doors, a Gothic chimneypiece and a window arcade. Every room's light is solved again so that it travels from wall to wall, shade is easier to see into, and lamplight is less orange. Not yet tried on a real Quest.

## v0.28.0 — people who stand and dress like people
Everyone rests their weight on one leg and changes it now and then, casts a real shadow at the feet, and shades their own arms and legs. Each man has his own build, the women lighter shoulders and arms, the skirts real folds, and a seated skirt lies over the knees. They walk with their arms against their legs, talk with the whole upper body, make a gesture on the word that asks for it, and have small habits when nobody is speaking. Skirts swing.

## v0.27.0 — the household sounds the same in all three stories

Lord Ashbourne, Lady Margaret, Mrs Hale, James and Vivienne now have their ElevenLabs voices in The Entertainment too. Olivant's thoughts and Thomas keep their free voices there.

## v0.26.0 — The Valuation has the ElevenLabs cast

All 213 lines of The Valuation are spoken again by ElevenLabs, with the household's voices from The Invitation and a new one for Nell. The same terms apply as for v0.24.0 below: the game must stay free with this audio.

## v0.24.0 — every line of The Invitation is spoken

The 171 lines that had only captions now have a recording, by the same ElevenLabs cast as chapter 1. That audio was made on a pay-as-you-go account with no commercial licence, so the game must stay free with it, and its title credits elevenlabs.io.

## v0.22.1 — voices arrive with the characters

Each voice is fetched before it is needed, for every choice on offer, and a scene waits for its first voice before it appears. A download that gets stuck no longer holds up the lines after it. **How it ran** on the title screen lists any voice that came late. Not yet tried on a real Quest.

## v0.22.0 — speak your lines on the Quest

Press **Speak your lines aloud** on the title screen and allow the microphone. When it is your turn, say one of the lines on screen, on the page or in VR. The recogniser runs on your own device (28 MB, downloaded once, only if you ask for it), and nothing you say leaves it. Tapping and pinching always work, and **Mic on** turns it off. Not yet tried on a real Quest.

## v0.20.2 — the house front and its garden
- The walk is worn, raked gravel between stone kerbs, opening into a round about the fountain, with arms to two statues. The lawn is mown in stripes, with grass over the kerbs, and the hedges have leaves.
- The house front has real depth: mullioned windows set back behind leaded glass that reflects the garden, cornices, pilasters and sills that cast shade, an oriel, a porch with steps, oak doors and lanterns, chimney stacks and creeper.
- Checked on software renders and a simulated headset only, not a real phone or Quest.

## v0.20.1 — easier hands, no waiting for voices, sound that wakes

After the first play on a real Quest. Choosing on the card forgives a trembling hand, a finger can press the card directly, a story starts without waiting for its recording, and a pinch wakes the sound if the headset has put it to sleep. Not yet tried again on a Quest.

## v0.20.0 — The Entertainment is voiced
- Every line of **The Entertainment** is now spoken, Olivant's thoughts included, by Ming, a free, open speech model run offline (`tools/build_voices_ming.py`), so nothing is sent to a paid service. The Invitation and The Valuation keep the voices they had.
- The voices have been checked by machine, not by ear, and not yet tried on a real phone or Quest.

## v0.19.0 — six new places, and a walk round the house
- New rooms: the **kitchen** below stairs, the **billiard room**, the **Blue Room** (a guest bedroom, by day and by night) and the **conservatory**. New grounds: the **walled garden** with its vinery, and the **lake** with a round temple, landing stage and boat.
- **Look round the house** on the title screen walks you through all twelve places, new and old, door by door, by daylight or after dark, on a phone, a computer or in VR.
- The library and study have buttoned leather club chairs in place of an armchair of a 1950s pattern.
- They are ready for story scenes, but none of the three stories goes there yet.

## v0.18.0 — twelve visitors for any story, and clothes for daytime
- Twelve new people can be used in any story: Mr Dunmore the art dealer, Hugh Lovell the barrister, Dr Helen Carr the physician, Count Nikolai Varenin, Kitty Marlowe the columnist, Mrs Pike the cook, Great-Aunt Honoria, Clementine Ashbourne the niece, Inspector Garrick, Mr Finch the butler, Daisy Webb the housemaid and Jack Rudd the chauffeur. `story/people.js` keeps their names, colours, habits and wants. **None of the three stories stages them yet.**
- Lord Ashbourne, Lady Margaret, James and Vivienne now wear flannel, lilac, tweed and jade by day, and evening dress only at night. By day the two men wear lounge suits with long ties.
- Inspector Garrick wears a three-piece lounge suit and long tie, and Jack Rudd a double-breasted chauffeur's tunic, in place of the evening tailcoat.
- The insides of the men's sleeves no longer shine white. The backs of heads no longer show pale patches, and trousers no longer show pale flecks.
- A visitor's face and clothes load only when a scene needs them. Not yet tried on a real phone or Quest, and the visitors have no voices yet.

## v0.17.0 — a third story: The Entertainment
- The title screen now offers three stories. In **The Entertainment** you are Olivant Tremble, who has come to stage a parlour murder over Hallowe'en weekend, 1924, in a house that they have never visited and know by heart. Seven parts were posted. Eight have arrived.
- Five chapters, 29 scenes including four endings, in the same rooms with the same household, on a phone, a computer or in VR.
- Voiced from v0.20.0. Not yet tried on a real phone or Quest.

## v0.16.0 — a second story: The Valuation
- The title screen now offers two stories, **The Invitation** and **The Valuation**, on a phone, a computer or in VR. Each keeps its own saved place, and neither needs the other.
- In The Valuation you are Nell Farrow, sent by a London auctioneer to put a figure on the house. Five chapters, 27 scenes, 213 spoken lines and four endings, in the same rooms with the same household.
- Every line was first voiced by Kokoro, a free, open speech model run offline (`tools/build_voices.py`), so nothing is sent to a paid service. The Invitation keeps its cast recording.
- Not yet tried on a real phone or Quest, and the voices have been checked by machine, not by ear.

## v0.15.0 — the whole game in the headset
- Every scene, choice, voice and ending now plays in VR as well as on a phone or computer: open the game in the Quest browser and choose **Play in VR**. It is the same story, and you can leave and re-enter VR without losing your place.
- A card below the speaker's face shows what is said and your choices. Point, pinch and let go to choose; a controller works too but is never needed. The notebook, sound, card position and leaving VR are on the same card.
- You are placed at each scene's viewpoint, seated or standing, with a short fade between places and a level horizon throughout. Voices come from where people are, and an arrow shows which way to turn.
- In the headset the film look is applied while surfaces are drawn, hands use fewer triangles, and sharpness steps down by itself if the headset falls behind.
- **Not yet tried on a real Quest**: comfort, hand tracking and speed are unmeasured.

## v0.14.0 — improvement pass, with the VR library update
- The library in VR now has drawn hands, steadier pointing, recorded lines and a clearer panel, joined with everything in v0.13.0.
- Papers on the study desk no longer glare like lamps, faces and clothes in the great hall are brighter by day, and carpets show a firmer pattern and woollen knots close to.
- Only people the camera can see are drawn, which halves the work in some dinner and Sunday views.
- Rooms left behind are fully released, so memory no longer grows through a playthrough.

## v0.13.0 — jointed hands and new movement
- Everyone has hands with three joints to a finger, nails and knuckles. Before, no hand had finger joints and the fingers were set bending slightly backwards. The men no longer use the scan's hands; new ones are fitted in linen cuffs.
- All body movement is new (`src/motion3d.js`). Gestures start on stressed syllables and go raise, stroke, hold, return, rest; each person has their own. Hands fold together, lie on the table at dinner, rest on the knees, or hold a paper by both edges.
- Eyes move first and the head follows. Weight shifts from foot to foot. Feet stay planted when walking, and the ladies take shorter steps.
- Vivienne's pearls hang from the neck, and seated coat-tails are clean.

## v0.12.1 — steady picture, closed roof, one microphone button
- The picture no longer flickers: the scene is drawn with 24-bit depth instead of 16, and surfaces that shared a plane (house front, chimneypieces, terrace step, hedges) are separated.
- The hall's upper walls reach the roof, so no sky shows above the gallery. Every room was relit; light no longer leaks round wall and ceiling edges.
- Pressing the microphone takes the closest line on screen, even from half a line. In the app it still also opens by itself. The keyboard-dictation box is gone.
- Pages inside the Claude phone app are given no microphone by that app, so there the game says so and lines are tapped.

## v0.12.0 — five new scenes, placeholder voices, and hands
- The mystery now turns on Arthur himself. New scenes: clause nine, ten past two, a Tuesday, what was put in front of him, and two suitcases. The final choices follow from them; four endings as before, each with new lines.
- Every line without a cast recording is spoken by the phone's own voice (`src/standin.js`, `Reader.java`). It is free and works offline. A recording replaces it as soon as its cue is added to `CUES` in `src/voices.js`.
- Arms are solved to real hand positions (now `src/motion3d.js`): clasped, behind the back, on the knees, holding a paper. New props: hat box, suitcases, held papers (`src/props3d.js`).
- Saves from earlier versions start again, because the story has changed.

## v0.11.1 — Thomas joins the portraits
- Thomas has the face of his own commissioned portrait. All six people are now made the same way. The men's collars fit their necks.

## v0.11.0 — the owner's commissioned faces and cloth
- James, Lord Ashbourne, Lady Margaret, Mrs Hale and Vivienne now have the faces of the commissioned portraits: each 3D head is reshaped to its front and side view, and the portrait's own skin and hair are wrapped round it. They still blink, smile and speak.
- James and Lord Ashbourne no longer share Thomas's head. Coats, dresses and sleeves use the commissioned fabrics.
- The room light is unchanged. Not yet judged on a real phone or headset.

## v0.10.0 — the owner's commissioned pictures

- Photographic house front over real 3D masses, a lake view beyond every window, sprite trees and planting, and photographic walls for the hall and drawing room.

## v0.9.0 — say your line, hands-free

- Android app with the microphone built in: when the choices appear it is already listening; say a line and the scene goes on. Whisper runs on the phone. Tapping always works, and the microphone button turns listening off.
- In the browser page, the older tap-to-dictate and typed fallbacks remain.

## v0.8.0 — the house at the standard of Places

- All six rooms and the garden front rebuilt on the owner's photographic materials and paintings, with carved chimneypieces, open grates, gilt frames, swagged curtains, mirrors that reflect the room, dressed tables, palms, flowers and clocks.
- The offline light solve now stores the direction light arrives from, so carving, silk and wood catch it; floors carry their own finer light and shadow; people are lit from the same solve.
- New picture stage: high dynamic range, soft glow, film curve and grade (`src/shine.js`). Devices without it fall back to plain rendering.
- Construction kit in `src/kit3d.js`, rooms in `src/rooms3d.js`, art loading in `src/estate.js`; assets imported by `tools/import_places_art.py`.

## v0.7.0 — Lady Margaret, Vivienne and Mrs Hale, rebuilt

- The three women are new models with real female anatomy, individual faces and ages, painted skin, separate eyes and lashes, combed hair and draped 1924 dress. Blinking, speech and smiles are now true facial shapes.
- Built offline by `tools/build_women.py` from the public-domain (CC0) MakeHuman base mesh; see docs/CHARACTER_CREDITS.md.

## v0.6.0 — the longer script

- 33 scenes (12 new) and about 185 performed lines; every choice now gets a spoken answer from the room, and other characters join in. Estimated 20–24 minutes a playthrough.
- The camera turns to whoever is speaking, and people walk in to deliver a line.
- Chapter 1 is fully recorded; later chapters have their central lines, with the rest captioned.
- Content version 0.2.0: saves from earlier builds start again.

## v0.5.0 — great-house interiors, cast voices, speaking by keyboard microphone

- Interiors rebuilt as original rooms in the manner of a Barry/Allom great house, with Highclere Castle as the owner's reference: a double-height Gothic saloon with gilt leather, a column-divided library, yellow silk dining room, green silk drawing room and a towered garden front. Nothing is a survey or copy of the real rooms.
- Baked surfaces now also reflect a per-room capture, with relief taken from the surface image; fires and candles are animated. Light is stored per set in `assets/materials/bakes/`.
- `src/voices.js` plays one cast recording (`assets/audio/Society-Voices-2.mp3`, 64 passages, ElevenLabs v4) with lip movement from its loudness. It ships with the game and loads by itself; **Add the voices** appears only if that load fails.
- **Say your line** falls back to a text field for the phone keyboard's own microphone where the page is given none.
- All synthetic noise (fire crackle, clock) was removed.

## v0.4.0 — the whole story as staged 3D scenes

- `index.html` is now the game: all 21 story nodes play as live 3D scenes in seven settings (hall, dining room, library, study, drawing room, terrace; day and night). The page version moved to `text.html`; the VR library proof stays at `library.html`.
- `src/cast3d.js` derives six distinct people from the one scanned character: reshaped, recoloured, dressed, with blinking, lip movement, gestures and walking. The three women are stand-ins until real models exist.
- `src/rooms3d.js` + `tools/bake_scenes.py` build and light the rooms; `src/staging3d.js` holds blocking and camera; `src/play.js` runs the scenes; `tools/play_qa.py` plays it to an ending.
- Generic preview voices were removed: they did not match the characters. Only cast recordings will be used.

## v0.3.0 — playable without a headset, simulated VR testing, spoken lines

- Drag, touch or arrow keys look around the 3D library; the story sits directly beneath the view on phones.
- **Say your line:** speak a choice instead of tapping it (`src/speech.js`). Only a choice on screen can be selected; unclear speech selects nothing. Needs browser speech input, so tapping always remains.
- **Voices:** cast in `src/cast.js`. Final recordings are not bundled yet; a temporary preview voice stands in where the host provides one.
- `tools/xr_qa.py` plays the real VR code with a simulated headset and hands; `tools/act_qa.py` covers looking, speaking and voices. Neither is evidence of headset comfort, tracking or speed.


- A phone/desktop story prototype with five **abbreviated** chapters, 21 authored nodes, evidence, commitments, relationships and four reachable ending classes.
- The focused library/letter excerpt, with alternate evidence routes and the same save/semantic actions on phone and 3D page.
- A metric-scale original library material-and-form study: patterned rug, wood, rolled-arm seating, bookcases and fireplace, a sealed/open letter plus button equivalent, and Thomas as an original textured nine-bone character study (procedural fallback). The original ancestor canvas, estate landscape and distant garden artwork are embedded for offline use; the reverse wall, ceiling, bookcases and fireplace have actual layered detailing, full-height curtains, a six-arm chandelier and two sconces; real near exterior geometry now separates terrace/hedges from the far image; the architectural lightmaps and static furnishing vertex irradiance are solved offline from the current room geometry. The envelope highlights on a valid hover.
- Experimental hands-only WebXR session entry, near-letter and ray pinch-release selection, repositionable side-anchored readable dialogue and fade movement between fixed spots. **Not tested on a physical Quest.**
- Local save event replay and backup, offline-first web app, deterministic tests and CI browser evidence workflow.

The prototype is not a finished chapter, final art, voice acting, physics-grab interaction or a native Unity build. No live site is published. The production engine remains a decision after a real hands/character/performance spike.

The accepted minimum visual target is the existing Places English country house, not this intermediate prototype. See [benchmark](docs/VISUAL_BENCHMARK.md) and [model credits](docs/MODEL_CREDITS.md) and [character provenance](docs/CHARACTER_CREDITS.md).

The six architectural faces use a deterministic offline ray-traced diffuse bake with separate UVs, actual furniture occlusion and an approximate one-bounce estimate. See [bake notes](docs/BAKE.md) and [material provenance](docs/MATERIAL_CREDITS.md). Static furnishings now share the same ray-traced irradiance field through per-vertex RGB. Their original texture/normal/roughness maps and static specular cube remain; only the actor, story props and near exterior remain live-lit. Four live fixture descriptors feed the room. The offline bake resolves the six chandelier bulbs as separate light sources from the shared geometry descriptor, without adding six GPU lights.

## Run locally

Requires Python 3 and a modern browser. There are no package dependencies for the game at runtime.

    python3 -m http.server 8080

Open http://localhost:8080/ for the narrative prototype or /library.html for the 3D excerpt. For Quest immersive WebXR, serve from a **trusted HTTPS origin** that is reachable by the headset (localhost only means the headset itself). The game is static files, so GitHub Pages serving the branch root is enough. No accounts or external services are required in runtime.

## Portable review (no hosting needed)

    python3 tools/build_review.py evidence/portable

Extract `evidence/Society-Portable-Review.zip` and open either self-contained HTML page in a modern browser. Keep both files together to navigate between the flat story and 3D preview. The pages are built from the current source, not separate mockups. They work without network access for desktop/phone preview; file-origin storage may differ or be blocked, and immersive VR still requires the standard build on trusted HTTPS. The Actions artifact includes these files and measured QA. 

## Tests

    npm test
    for f in src/*.js story/*.js sw.js; do node --check "$f"; done

Optional actual browser QA (local or Actions; Chromium installation required):

    python -m pip install playwright==1.58.0
    python -m playwright install chromium
    python tools/browser_qa.py

The QA workflow uploads screenshots and a browser report; these are desktop software-WebGL proxies, not evidence of physical headset performance. See docs/STATUS.md for the test status and remaining gates, and docs/QUEST_TEST.md for the headset test protocol. XR intervals and per-hand tracking counters remain available after exit.

## Architecture

- story/index.js — the list of stories; story/valuation.js and story/entertainment.js are the second and third, and story/valuation-voices.js and story/entertainment-voices.js (generated) say where each of their clips starts.
- story/content.js — the first story: original authored dialogue, nodes, choices, requirements, effects and ending definitions.
- src/core.js — deterministic state reducer; save trace, content validation, stale-input protection and portable semantics.
- src/save.js — local main/backup snapshots; isolated full-story and excerpt saves.
- src/app.js — accessible phone/desktop client with journal and choices.
- src/room.js / decor.js / staging.js / library.js / pinch.js — 3D scale proof and hand-only interaction experiment using vendored Three.js r128.
- tests/ — schema, branch coverage, save and pinch unit tests.
- tools/browser_qa.py / .github/workflows/qa.yml — real browser renders and smoke tests.

Three.js vendor code is MIT, retained from the existing Places dependency with licence and original blob identity. All authored game text and room placeholder geometry are original. No third-party art or music is bundled. The full confidential production GDD is maintained separately; the repo contains the development checkpoint and working docs only.
