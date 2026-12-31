# Development checkpoint 0.29.0 — the great hall after Highclere, and new light (31 December 2026)

Ollie: "The great hall should resemble highclere closer reference attached. Can you improve lighting". References: a photograph of the real hall, and a picture of its four walls labelled as a layout.

- `src/hall3d.js` is the hall, sizes in `HALL`. Fire on the west wall, window arcade east, two oak doors and the lady in grey north, stone arch to the front door south. 9.6 by 14.4 m, 13.4 m to the ridge. The photograph shows the house today, so its framed colour photographs are left out, and so is its tall clock: The Entertainment depends on there being none.
- Ollie supplied four sheets (stone carving, oak, gilt leather, carpet), made with an image generator from our prompts: `assets/art-source/commission/hall-*.jpg`. `tools/build_hall_art.py` cuts them up in `sheets()` and draws the rest from formulas (string course, blind tracery, painted shields), into `assets/estate/hall.js`. The carved shields are blank and the invented coats are laid over them. Nothing is taken from the photographs.
- The lady in grey now hangs in the middle of the north wall, so `val_sisters` and `val_morning` are restaged. Nothing else in the stories moved.
- Light (`tools/bake_scenes.cpp`): light is followed for four bounces instead of one with a flat fill, and light off the room is shared between neighbouring points, which removes blotches. Sun and lamps are paler. `even` in `SETS` opens the shade and holds back glare at run time, for rooms and people alike. A full solve takes 30 to 40 minutes on four cores, the hall alone about four.
- Cost: the hall draws about 160,000 triangles against 171,000 before, and 330,000 with three people in view.
- Not done: there is no staircase in the hall, and the men and women in the gallery paintings are the ones already used below. NOT RUN on a phone or Quest.

# Development checkpoint 0.28.0 — standing, folds, shadows and builds (30 December 2026)

Ollie: "Keep trying to improve the characters". Looked at full length, people stood square like shop dummies, seemed pasted on the floor, wore tubes and shared one build.

- Standing (`src/motion3d.js`): the weight is on one leg, that hip is up and out, the back curves the other way, the free foot rests ahead with a loose knee. They change legs every 7 to 17 s, lifting the foot that moves. `ease` in `MANNER` says how much each person gives (Thomas and Finch little, Vivienne and Kitty most). Walking and sitting are as before.
- Shadow (`src/figure-light.js`): eleven capsules, joint to joint, stand for the body (`bars` in `cast3d.js`). `floorShadow` is a 20 x 20 sheet shaded per vertex from them, plus the two shoes per pixel; seven of them shade the figure itself. No shadow map and no extra pass.
- Builds: `build:[chest, waist, shoulders]` in `LOOKS` as fractions of the shared suit, with `belly` in metres; `letOut` now also fits the recut coats. The lounge coat is 2 cm longer, which covers a hole at the back of the trousers.
- Women (`tools/women`): `slim` lightens arms, calves, shoulders and hips of the base mesh. Skirt folds are cut in the mesh, deeper, with narrow valleys. Over the hips the bodice moves as the sash does, so neither shows through the other.
- Seated skirts (`seat` in `src/women3d.js`): a second set of skin weights lays the skirt along the thighs and drops it from the knees; before, the legs came through it.

Then Ollie asked for "anything more you can do to improve the character animations" (31 December 2026). All in `src/motion3d.js` unless said:

- Walk: arms used to swing with the leg on the same side and the hips rose and leaned at the wrong moments. Both now follow `apart`, where the feet are furthest apart; pelvis and shoulders turn against each other. A test holds this for all 18 people. Walkers watch where they are going and look up as they arrive; turns ease in and out (`cast3d.js`).
- Talk: the back turns, leans and tips with the hand that speaks, shoulders rise with both hands, gestures are a fifth larger and one can run into the next (`chain`). `cueOf` in `src/lips.js` finds words that call for a movement (no, yes, me, you, all, or one said hard), and `people` in `play.js` calls `cue` just before the word; it is made if the hands are free.
- Quiet: `ways` are other stances a person drifts into, `idle` small habits from `IDLE` (cuff, pearls, skirt). A hand in the pocket was tried and left out: it stays outside the cloth.
- Skirts: the vertex shader moves cloth below the hips by `state.sway`, a damped spring driven by the step, the speed and the turn in `cast3d.js`. No simulation and no extra geometry.
- Cost in a software browser, before and after: dinner 346,243 to 348,776 triangles with the same 87 draws; arrival 336,617 to 339,039. That is close to the 350,000 limit, so a further guest at that table needs something else made lighter. NOT RUN on a phone or Quest.

# Development checkpoint 0.27.0 — the household's voices in The Entertainment (31 December 2026)

Ollie asked for the main cast in ElevenLabs voices with the credit that was left, and chose the household.

- `assets/audio/Entertainment-Voices-3.mp3` holds all 210 lines: 133 by ElevenLabs v4 for Lord Ashbourne, Lady Margaret, Mrs Hale, James and Vivienne, and the 77 Ming recordings of Olivant and Thomas, unchanged. `tools/build_voices_eleven.py story entertainment` made it; `FREE` there says who keeps the free voice.
- **Licence:** as for 0.24.0 below, no commercial use, and `elevenlabs.io` stays in the title.
- Every new clip was transcribed and compared with its line. The acting has not been judged by ear, and nothing here has run on a Quest.

# Development checkpoint 0.26.0 — The Valuation has the ElevenLabs cast (31 December 2026)

Ollie called the Kokoro voices "ok but not great", then chose ElevenLabs for this story and Emma for Nell from three samples.

- `assets/audio/Valuation-Voices-3.mp3` and `story/valuation-voices.js` hold all 213 lines, made with ElevenLabs v4 by `tools/build_voices_eleven.py story valuation`. The household has the voices of `src/cast.js`.
- **Licence:** as for 0.24.0 below, no commercial use, and `elevenlabs.io` stays in the title.
- Every clip was transcribed and compared with its line. The acting has not been judged by ear beyond a short sample, and nothing here has run on a Quest.

# Development checkpoint 0.24.0 — every line of The Invitation is spoken (31 December 2026)

After chapter 1, 171 of 189 lines had no recording and were silent on the Quest. Ollie chose ElevenLabs for them: "Record now, the game stays free".

- `assets/audio/Invitation-Voices-3.mp3` and `story/invitation-voices.js` hold those 171 lines, made with ElevenLabs v4 by `tools/build_voices_eleven.py` in the seven voices of `src/cast.js`. `src/voices.js` uses them only where the first recording has no passage; that recording is untouched.
- **Licence:** made without a paid plan, so no commercial use, and `elevenlabs.io` must stay in the game's title: the page titles, the manifest name and the title screen, in VR too. To sell the game, take a paid plan and record these lines again.
- Every clip was transcribed and compared with its line; four were bought again. The acting has not been judged by ear beyond an eight-line sample, and nothing here has run on a Quest.

# Development checkpoint 0.22.1 — voices arrive with the characters (30 December 2026)

Ollie, on the Quest: a woman walked up and only spoke about 20 seconds later, then the voices came, and later lines had trouble too. What the Quest itself did is unknown, but one stuck request gives the same result here: it was given up after 20 seconds, the lines behind it waited for it, and a line went on without its voice after 8. With every third request swallowed, 0.22.0 showed the first line silent at 14 s, the first voice at 21 s and the third line silent.

- `src/reel.js`: a request with no answer after 2.5 seconds gets a second one beside it, up to four; nobody waits more than 1.2 s for another line's request. The offline copy is read piece by piece from storage, not held in memory, and voice requests skip the browser cache and the service worker.
- `voices.fetch` brings the lines of every possible next scene onto the device while the player chooses, and a story's first lines before its title. `voices.ready` holds back a scene, or a character walking in, until the line can be heard (at most 9 s, under black at a change of scene).
- `sw.js` brings in a new version two files at a time, not all at once.
- In a headset, a line waits up to 6 s, once, for sleeping sound to wake.
- **How it ran** on the title screen shows, from this device only, late voices, sleeping sound and the share of late pictures in VR.
- `tools/late_qa.py` plays the opening of each story with every third request swallowed. NOT RUN on a Quest.

# Development checkpoint 0.22.0 — speaking the lines on the Quest (30 December 2026)

Ollie reported that voice recognition did not appear or work on the Quest. Two causes: the headset card never drew the microphone and entering VR switched listening off, and the web version relied on the browser's own speech recognition, which the Quest browser does not appear to have (no Meta page promises it; not checked on the device).

- `src/ear.js` listens with Vosk in a worker (`src/ear-worker.js`, `vendor/vosk/`, `assets/ear/`; credits in `docs/VOICES.md`). It is given only the lines on offer and counts everything else as noise, which lowers a match (`src/speech.js`). It is used where the browser has no recogniser, or where a headset is present. The Android app keeps Whisper.
- The microphone question is asked on the page, not in VR. On later visits listening starts by itself if the browser still allows the microphone. The card shows the listening state and a Mic on/off button; off releases the microphone.
- Measured on a desktop processor with computer-made voices, British and American: 86 of 86 lines right, 0 of 8 pieces of household talk taken for a line, also at 48 kHz with added hiss (58 of those lines). Recognition took about an eighth of the length of the speech. A Quest is slower; speed, microphone and echo there are NOT TESTED.
- `tools/ear_qa.py` (and `--vr`) plays `tools/ear/room.wav` into a pretend microphone: talk first, which must choose nothing, then a line.

# Development checkpoint 0.20.2 — the house front and its garden (30 December 2026)

Ollie: "the exterior of the house looks very basic. The path is just a thick white line for example."

- `src/grounds3d.js` now holds `terrace` (moved out of `rooms3d.js`), so `terrace_day` changes on the title screen, in the stories and in Look round the house alike.
- House: `elevation()` cuts the commissioned photograph into stones, listed in pixels of that photograph with a depth in metres (`WING`, `TOWER`, `CENTRE`). A later stone lies over an earlier one; edges, corners and returns follow. The photograph's left half serves both sides, mirrored. To move a window or cornice, change its numbers and rerun `tools/bake_scenes.py`.
- Path: its shape is `WALK`, shared with the shader (`WALK` in `src/shine.js`), which wears the gravel by distance from the edge. `MOWN` stripes the lawn. Neither adds a texture or a pass.
- `mason().quad` can name where its light is measured (`at`), read by `tools/export_scenes.mjs`: corners hidden behind the next stone otherwise come out black.
- Soft shadows under cut-out planting are one mesh, not one each, in every outdoor place.
- Cost from the title view: 97,000 to 148,000 triangles, 154 to 110 draws. The solved light for this set grew from 214 KB to 587 KB.
- Not done: topiary, flowers, urns and trees are still cut-out photographs that turn to face you. NOT RUN on a phone or Quest.

# Development checkpoint 0.20.1 — fixes from the first play on a real Quest (30 December 2026)

Ollie's report: choosing was very hard; "Calling the cast" stayed up for ages; then there was no sound at all. The simulated headset had passed all of it, with a perfectly still hand, a local server and a browser that never puts sound to sleep.

- Choosing (`src/aim.js`): the headset's own pinch (hand button and select events) replaces our fingertip distances, which remain only where a browser gives nothing else. The point is steadied, the nearest button is taken, the button is the one pointed at longest just before the pinch, and a short loss of tracking is forgiven. A finger can press the card itself. The card is nearer, its buttons taller, one hand points at a time, and Leave VR asks twice.
- Waiting: Begin waited for up to 7.6 MB for The Invitation and another 8 to 9 MB for the other stories, while the offline copy fetched all 26 MB alongside. Lines are now fetched singly (HTTP ranges; `src/tape.js` cuts The Invitation's MP3 by time), the full recording is kept after 30 seconds of play, and long black screens say what is happening. The story's first room is built before the title.
- Sound: the most likely cause is that The Invitation was decoded whole, about 90 MB, and a failure was silent; it was not reproduced off the device. Lines are now decoded singly, every press and pinch wakes sleeping sound, and both a sleeping sound system and a voice that cannot be loaded are announced.
- `tools/xr_sim.js` now trembles, dips and pinches as a Quest reports it; even-numbered parts of `xr_play_qa.py` have fingertips only. Still NOT RUN on a Quest.

# Development checkpoint 0.20.0 — voices for The Entertainment (30 December 2026)
`tools/build_voices_ming.py entertainment` speaks each line with Ming-3.0-tts-0.5B (MIT), from one reference clip per person in `tools/voices/`, and writes `assets/audio/Entertainment-Voices-2.mp3` and `story/entertainment-voices.js`. Clips are cached in `.voices/`, so only changed lines are spoken again. `tests/entertainment.test.js` fails if a line's words change without a new clip. The Valuation still uses Kokoro.

Ming sometimes drops the last words of a line without sounding rushed, so transcribe every new clip before shipping it. Here all 210 were transcribed: six had lost words or misread one and were spoken again, and every line now comes back complete, apart from numerals, spellings and words that sound alike. Nobody has judged the acting by ear. No phone or Quest has run it.

# Development checkpoint 0.19.0 — six new places, and a walk round the house (30 December 2026)
`src/places3d.js` holds the kitchen, billiard room, Blue Room, conservatory, walled garden and lake; their light settings are in `SETS` in `src/rooms3d.js` with the rest. Sets: `kitchen_day`, `billiard_night`, `bedroom_day`, `bedroom_night`, `conservatory_day`, `walled_day`, `lake_day`. All geometry is original; pictures and models are the ones already shipped. Of the nine earlier sets, only the library and study changed (see the armchair below).

To use a place in a story, name its set in a shot in `src/staging3d.js`; standing points that work are in `src/walk.js`. No story scene is set in them yet. `src/walk.js` also holds the doors between places, used by **Look round the house** on the title screen. It never reads or writes a saved story. To look at one with people in it: `ashbourne.view(set, eye, look, cast)`.

The library and study had an armchair of a 1950s pattern. `clubchair` in `places3d.js`, a buttoned hide club chair on brass castors, replaces all three. The old model (`easychair`) is still packed; to go back, restore the `k.put('easychair', …)` calls in `rooms3d.js` and rerun `tools/bake_scenes.py`.

Not done: no evening version of the kitchen, conservatory or grounds, no daylight version of the billiard room or dining room, nobody is about while you look round. Reviewed as software renders and with a simulated headset only; no phone or Quest has run it.

# Development checkpoint 0.18.0 — reusable visitors and daytime clothes (30 December 2026)
To put a visitor in a story: add `lovell:VISITORS.lovell` (from `story/people.js`) to the pack's `PEOPLE`, then stage the same id in `staging3d.js`. The scene loads their data itself (`household()` in `src/play.js`). They are not precached by `sw.js`; it keeps them after the first use, so a story that uses one should add that person's file and their cloth sheet (`cloth-visitors.js`, or `cloth-more.js` for those in `MORE` in `women3d.js`) to `FILES` to work offline from the start. Each still needs a voice.

To make another person: a front-and-side sheet at 1728 by 1152 in `assets/art-source/commission`, points marked in `tools/women/likeness.py`, a build in `tools/women/who.py`, `tools/build_women.py`, then `STYLE`/`WEAVE` in `women3d.js`, `LOOKS` in `cast3d.js` and `MANNER` in `motion3d.js`. `tests/people.test.js` checks nothing is missed. Cloth is cut by `tools/pack_wardrobe.py`. `ashbourne.view(set,eye,at,cast)` shows anyone in any room.

Clothes follow the room: a set whose name ends in `_day` means day clothes, for those listed in `DAY` in `women3d.js`. Thomas and Mrs Hale keep their livery. Linen is packed but nobody wears it yet.

`cut:'lounge'` or `cut:'tunic'` in `LOOKS` gives a man another coat: `src/coats.js` measures the scan and lays a new front, skirt and collar over it, in the same cloth, for 5,000 to 6,300 triangles. Garrick and Rudd use it. `dayCut` does the same by day only: James and Lord Ashbourne wear lounge suits in `_day` rooms and tails at night.

How people are drawn and move (same checkpoint). Everything is inside each surface's own shader; there are no extra passes, lights or shadow maps.
- Skin (`SKIN_LIGHT` in `figure-light.js`): red wraps furthest round the turn into shade, relief is softest in red, two highlights. The blue channel of each face's relief map marks painted hair, which gets a band of light along the strand instead (`HAIR_LIGHT`). Arms and necks take pores and mottle from one small tile (`pores` in `women3d.js`).
- `uHead`: a ball at the jaw shades and shadows the neck, collar and shoulders, set each frame in `cast3d.js`.
- Eyes (`eyeOf`): lids shade the globe from the measured opening (`lids` in the data), which stays with the lids while the eye turns. A wet edge on the lower lid is part of the eye mesh, single hairs part of the lash mesh, so neither adds a draw.
- Speech (`src/lips.js`): the voice opens the jaw, the letters shape the lips (five new shapes in `SHAPES`: round, wide, press, lift, frown). With a recording, `wordTimes` holds words back through its pauses. This is English spelling, not phonemes: good enough at a yard, wrong for some words. `moodOf` reads a question, a hard line or a warm one from the text.
- Brows rise just before a stressed word; speakers glance away more than listeners; listeners nod in pauses (`motion3d.js`).
- `ashbourne.clock({who,say:true,words})` then `clock({by:33})` steps anyone through a line for review.
- Morphs are stored only for the points that move. Rebuild a person with `tools/build_women.py`; other tools must read the third entry, the list of points.
- Cost against the commit before, same scenes: 2 to 3 per cent more triangles, 1 or 2 more draws, and 1 to 9 per cent more time a frame in a software renderer. That is not a device measurement. In the simulated headset the widest dinner view is about 344,000 triangles per eye (362,000 before), under the 350,000 estimate: `setLighter` now also thins the chandelier's crystals and leaves out the single hairs, which come last in the lash mesh (`fine` in the data says where).
- Men's hairlines turn the corner at the temple in a curve (`temples` in `tools/women/skin.py`; `temple` in `MEN` sets the radius, 4.2 cm unless given).

Known limits: the other men still share the scanned tailcoat, so the Count and Lovell differ from James in cloth and head only; a recut coat's skirt is left out when he sits, as the tails are; Mr Dunmore's stoutness is a reshaping of that suit. The first six visitors together come to about 502,000 triangles in the hall, over the 350,000 headset estimate, so keep three or fewer of them in one view. Existing heads were rebuilt to clear pale patches at the back; their shapes did not change. Women with Margaret's neckline have the face map turned about a line further back (`axis` in `skin.py`), or shoulder shading lands on the throat. The twelve visitors and the cloth sheets are about 26 MB of files, all in the Android app. Software renders only: no phone or headset has run this.

# Development checkpoint 0.17.0 — a third story, The Entertainment (30 December 2026)
Olivant Tremble, who sells parlour murders by post, stages one at Ashbourne. `story/entertainment.js` is the story; its scenes begin `ent_` in `staging3d.js`. New props in `props3d.js`: `eighth` (the envelope), `plan` (the game's floor plan) and `clock` (the hall clock, back from the stables). `pack.letter.heading` names the paper the player reads.

Voices: recorded in 0.20.0, above.

Clue rule: the family can be told only with proof (the trunk or the peppermint tin) and knowledge of the 1911 letter. Each can still be asked for on the last morning, but only one of them. `tests/entertainment.test.js` holds this.

Simulated phone and headset only: up to 129 draws and 362,000 triangles per eye. Not run on a phone or Quest.

# Development checkpoint 0.16.0 — a second story, The Valuation (30 December 2026)
`story/index.js` lists the stories; `state.mode` names the one being played (`story`, `valuation`, or `slice`, the library excerpt), and `packOf(state)` finds its content. Scene ids are unique across stories, so staging stays one table. Existing saves of the first story still load. To add a story: write a pack like `story/valuation.js`, list it, stage its scenes in `staging3d.js`.

Voices: `tools/build_voices.py` speaks each line with Kokoro-82M (Apache 2.0) and writes one file of separate clips; `voices.js` decodes only the next few. A test fails if a line's words change without being spoken again. Machine check: transcribing the clips back matched 96 to 98.5 per cent of words for each character, the misses being mostly numerals and names. Nobody has judged the acting by ear. To replace a character with recordings later, only this file and its table change.

The plot rests on the same portrait hanging in the hall, the dining room and the drawing room. Moving or changing `pLady` in `rooms3d.js` would break the story.

Simulated headset only: up to 133 draws and 362,000 triangles per eye (dinner, as before). Not run on a phone or Quest.

# Development checkpoint 0.15.0 — the whole game in the headset (29 Dec)
`src/vr.js` mirrors the page: it draws the page's caption, choices and tools on a card and presses the page's own buttons, so there is one story path for every device. `src/vr-layout.js` has the sums (viewpoint, card height, speaker direction, resolution steps). `CustomToneMapping` in `src/shine.js` stands in for `createPicture()`, whose passes are not used in a headset; glow and vignette are therefore missing there. Rooms are built only behind the black fade. `src/lighter.js` thins hands from about 11,000 to 5,000 triangles.

Simulated headset only (`tools/xr_play_qa.py`; `--part 1/4` to run parts side by side): one route of 33 choices from title to ending, each hand, leaving and returning midway, eyes and facing at every scene, nothing hiding the card. Triangles per eye: 97,000 to 319,000, and 362,000 at dinner, just over the 350,000 estimate; up to 164 draws per eye, at dawn on the terrace, where the estimate was 150. No physical Quest has run it: speed, comfort, tracking, legibility and the length of the black pauses while rooms build are unknown. Garden sprites near the terrace are still flat. Lines without a recording are captions only where the browser has no speech of its own.

Hosting: the owner approved GitHub Pages on 29 December, for trying the game on their own Quest. `index.html` asks search engines not to list it.

# Development checkpoint 0.14.0 — improvement pass (29 Dec), joined with the VR library update
`inView()` in `src/play.js` hides people outside the camera's view; `owned` in `src/kit3d.js` lists the render targets and textures a room must free itself; `PILE` in `src/shine.js` is the carpet detail (the source picture is only 448 pixels across, so a sharper one would still help). Room geometry and solved light are unchanged. Looking through all 38 scenes and endings in one go, triangles fell from 443,000 to 223,000 for Lord Ashbourne's dinner view and from 395,000 to 231,000 for the Sunday gathering; the widest dinner view is still 387,000. Textures held settled near 140 instead of climbing to 216. Reviewed as software renders only: no phone or headset has run this build.

# Development checkpoint 0.13.0 — jointed hands and rebuilt body movement after the owner's report (28 Dec) that hands and animation were distracting
Skeleton is now 49 joints (`ORDER` in `tools/women/body.py`): trunk and limbs, 30 finger joints, feet, eyes, forearm turn. `src/motion3d.js` replaces `pose3d.js`. `tests/motion.test.js` checks that fingers fold into the palm, hands never jump, and feet do not slide. To look at movement: `ashbourne.clock({who,say,by})` steps time by hand; `put` and `walk` place people. Reviewed as software-rendered film strips only; not seen on a phone or in a headset. Hands add about 10,000 triangles a person. Limits: when one hand gestures the other keeps its folded shape; nobody sits down or stands up in view; standing hands behind the back touch slightly.

# Library excerpt in VR, first headset try (28 December 2026)

Drawn hands from tracked joints, the headset's steadied pointing ray (finger direction only as a fallback), a margin around the target while pinching, a prompt when no hands are seen, recentring, mipmapped panel text, and the recorded lines of this excerpt (`assets/audio/Library-Voices.mp3`, cut from Society-Voices-2.mp3). Verified with the simulated headset only. No physical Quest result yet.

# Development checkpoint 0.12.1 — flicker, roof gap and light leaks fixed after the owner's first phone report (28 Dec); microphone reduced to one button. `tools/bake_scenes.cpp` now solves points in the plane of a wall or ceiling from just inside. `ashbourne.near(n)` nudges the depth range: pictures that change with it reveal surfaces sharing a plane.

# Development checkpoint 0.12.0 — story twists (content 0.3.0), placeholder voices, arm poses and scene props. Room geometry and light unchanged. Lines still to record: everything performed around chapters 2–5 and the central lines of closed_account, night_fire, night_ashes, hale_design and dawn. Phone voice quality depends on the voices installed on the phone.

# Development checkpoint 0.11.1 — Thomas's portrait added; whole cast now shares one method. Thomas's original scan remains as the men's body.

# Development checkpoint 0.11.0 — commissioned faces and fabrics
Five heads shaped and painted from the owner's portraits (`tools/women/likeness.py`), male heads fitted to the scanned body's collar (`man()` in `tools/build_women.py`), fabrics cut by `tools/pack_fabrics.py`. Known limits: hair is a sculpted surface, so there are no loose strands at the silhouette; the back of each head is inferred from the side view; Thomas keeps his original scan; full dinner cast is about 390k triangles, over the headset estimate. Next: judge on a phone, then reduce for headset.

# Development checkpoint 0.10.0 — commissioned pictures: house front, park, planting and walls

Seven pictures supplied by the owner (`assets/art-source/commission`) are keyed, cleaned and packed by `tools/import_commission.py`. The house front is cut into layers over real masses (main range, porch, two square towers, great tower); the park is mirrored round the horizon behind the terrace and every window; trees, topiary, urns and flowers are sprites that turn to the viewer; the drawing-room and hall elevations cover their walls with pilasters and rails standing proud; cupboard doors, gilt pilasters and frieze come from the bookcase picture. The books themselves stay as before, because the supplied shelves were half empty.

Reviewed as software renders only. Not measured: phone frame rate, headset. Sprites have no thickness: in a headset, near ones (urns, first topiary) will need real geometry. They add about one draw call each on the terrace (150 in the widest view), to be merged before headset work.

# Development checkpoint 0.9.0 — hands-free lines on Android

The Android app (`android/`) runs the same game offline and opens the microphone whenever it is the player's turn. `Turn.java` decides when they have started and stopped; Whisper base.en (whisper.cpp v1.9.6, the engine and pinned model used by Pocket Voice) turns it into words on the phone, told which lines are on screen; `src/speech.js` matches the words to a choice. Audio is never stored or sent, and the app has no internet permission.

Measured: 61/61 cast lines matched and 0/61 unrelated lines accepted, on a desktop (`android/test/Bench.java`); the whole story by simulated voice (`tools/voice_qa.py`); two spoken lines through the installed app on an Android 14 emulator (`tools/phone_qa.py`, synthetic voice fed in place of the microphone). Not measured: a real microphone, the owner's voice, speed, heat and battery on a real phone.

Build: the Android parts workflow leaves the shell, library and model on `android-parts`; `tools/pack_android.py` adds the game and signs it. The signing key is not in the repository.

# Development checkpoint 0.8.1 — the cast recording ships with the game

`assets/audio/Society-Voices-2.mp3` (supplied by the owner) is bundled and loads by itself. It covers chapter 1 and the central line of each later scene; the rest is captioned.

# Development checkpoint 0.8.0 — environments rebuilt to the Places standard

Reviewed only as software renders on a desktop at phone and wide sizes. Not measured: phone frame rate, headset. The picture stage adds a multisampled half-float target and a glow chain, which must be reconsidered for headset use. Places itself was read, not modified.

# Earlier: checkpoint 0.7.0 — the women rebuilt

About 50k triangles each. The busiest scenes (dinner, Sunday, saloon) are heavier than in 0.6.0; phone frame rate is unmeasured and headset use needs a lighter variant of these figures as well as of the saloon. The men still share one reshaped scan. Hands are posed, not animated finger by finger. No headset test.

# Earlier: checkpoint 0.6.0 — the longer script

`SCRIPT` in story/content.js holds lines performed around each node; it is presentation only and never changes state. Length (20–24 min) is a reading-speed estimate, not a timed human playthrough. Recording: chapter 1 complete, chapters 2–5 central lines only; the file is not bundled. No headset test.

# Earlier: checkpoint 0.5.0 — great-house interiors and cast voices

Saloon is about 200k triangles: acceptable for phones and desktops, but it needs a lighter variant before headset use. No headset test. Script length is unchanged.

# Earlier: checkpoint 0.4.0 — staged 3D story

Every story node now plays as a 3D scene with the household present. Women are derived stand-ins; recorded voices and VR entry for the new scenes are outstanding. No headset test.

# Earlier: checkpoint 0.3.0 — headset-free development

Physical headset testing is deferred to the final stage, by owner decision (27 December 2026). Until then the simulated-headset run is the gate for VR logic, reach and occlusion; comfort, tracking quality and frame rate remain unproven.

- Late-frame diagnostic now uses 1.35 periods of the reported refresh rate. The old 13.89 ms threshold equalled a healthy 72 Hz frame.
- At the desk the VR panel is nearer and smaller (same angular size) and kept above the blotter, so a seated player's lower buttons are not inside the furniture.
- North curtain no longer passes through the bookcase; cord tie-backs have thickness; continuous stile behind the panelling; hedges use metric UVs. Lighting rebaked.
- Spoken line selection and cast voice playback added; story content and save schema unchanged.
- Owner's target for the first release: a complete, fully voiced five-chapter demo with multiple rooms and every character present.

# Earlier: checkpoint 0.2.10 — corrected chandelier lighting and fixture detail LOD

The v0.1.0 story model is preserved: 21 nodes, 46 authored edges, four ending classes, alternate letter route, phone app, notebook, local trace saves/backups. Save schema and content version remain 0.1.0.

## Changes in this checkpoint

- Original texture studies: oak grain, wallpaper, world-space floor and rug contact gradients, woven rug medallion, leather, garden backdrop, envelope, letter, a fictional ancestor portrait. Deterministic generated textures only. No external images, meshes, sound or asset licensing dependencies.
- Existing metric shell enriched with layered panelling, recessed bookcases, individually banded books, moulded fireplace, brass accessories, shaped desk legs, rounded leather chairs/sofa, draped curtains, and an original clothed Thomas scale/pose study. Instanced static geometry with shared material maps; no dynamic shadow maps or per-frame texture generation.
- Sealed/open letter and character visibility follow the story's custody and current node. The open letter uses the exact canonical quote; reading is legible on a separate high-contrast paper panel on phone, desktop and in VR. Mrs Hale is off-screen until a later character pass.
- A closer desk spot enables experimental one-hand near-letter selection, while pointing and explicit menu actions continue to work. One semantic selection on stable pinch release, no direct grabbing or physics. Side-anchored, repositionable VR panel should leave more of the view available; physical validation required.
- Baseline CI: [15 Node and 13 browser checks passed](https://github.com/trimbaland/Society/actions/runs/51918528216), [v0.1 actual renders](https://github.com/trimbaland/Society/actions/runs/51918528216/artifacts/17900089048). Baseline desktop room 43 calls / 7,368 triangles / 10 programs.

## Self-review corrections from v0.2.0

[v0.2.0 passed 19 Node and 20 browser checks](https://github.com/trimbaland/Society/actions/runs/51919680473), with [actual runtime evidence](https://github.com/trimbaland/Society/actions/runs/51919680473/artifacts/17901116173). Desktop doorway: 87 calls / 69,242 triangles; desk: 78 calls / 66,590 triangles. The review found separated shoes/trouser hems, a cropped left edge of the desktop panel, and a desk view too tight on the character. The v0.2.1 pass corrects mesh connection, balances the head, simplifies repeated geometry, reframes desk/panel, and paints consistent window-light shapes into floor/rug maps. These are authored lighting approximations, not validated lightmaps. Added XR session record retained across exit (interval history, pose availability and per-hand tracking/release counts), and a [physical Quest test protocol](QUEST_TEST.md).

## Additional review fixes

[v0.2.1 passed 21 Node and 22 browser assertions](https://github.com/trimbaland/Society/actions/runs/51950901409). [Actual runtime evidence](https://github.com/trimbaland/Society/actions/runs/51950901409/artifacts/17913187240). Both named views were 94 calls / 51,708 triangles / 11 programs. Review confirmed the character is grounded and the panel fits; the reverse and window views revealed repeated garden images and stiff segmented curtains, and the caption partly covered the envelope. v0.2.2 uses a single continuous garden proxy, wavy curtain geometry, a slightly reframed desk, and a caption outside the canvas. A repeatable portable review builder creates offline self-contained phone and library HTML from the same source, with explicit file-origin storage and HTTPS XR caveats. Fixed blocked localStorage access so it cannot crash or silently claim reset success. CI tests the portable pages offline; the workflow summary links the actual evidence artifact.

## v0.2.3 changes

- Replaced the procedural distant garden and ancestor canvas with embedded original generated art, with procedural fallback and [provenance](ARTWORK.md). Decoding before renderer startup keeps the scene free of late texture decoding. The garden is still a flat far-field proxy.
- The static analytic light mask projects the window panes and mullions onto floor and rug, including approximate occlusion from desk, chair and sofa volumes. Shared coordinates keep the rug aligned; it is not a physically solved GI bake.
- Tailored jacket cross-sections, damped gaze toward the actual viewer world position (including XR rig offset), and a downward glance at the letter. No new rig, lip sync, or narrative changes.
- Added letter hover feedback for the actual desktop pointer and the same XR near/ray target, cleared on selection and tracking loss. The low-precision button/fallback is unchanged.
- [v0.2.2 verification](https://github.com/trimbaland/Society/actions/runs/51951541823): 22 Node / 27 browser checks; 93 calls / 44,028 triangles / 12 programs in software WebGL, portable files offline.

## Country-house benchmark, v0.2.4

Ollie explicitly requires at least the Places English country house's realism. [Visual acceptance gate](VISUAL_BENCHMARK.md) sets distinct deliverables and a no-premature-acceptance rule. First import of actual CC0 photographed armchairs, sofa, and tea set from the proven Places pipeline (see [credits](MODEL_CREDITS.md)); replace procedural fallbacks only when the assets decode. A single 128px room cube is captured before the first frame, without Thomas/UI, for static PBR reflections on model and selected architectural materials. It remains a static specular approximation, not a radiance/occlusion bake. The actual story layout and placements remain unchanged. v0.2.3 passed 24 Node and 31 browser checks, 92 submissions/43,924 triangles in the desktop views, [CI](https://github.com/trimbaland/Society/actions/runs/51958845923).

## v0.2.5 — architecture and lighting

Period material tiles from the user-owned Places project are mapped at metric scale on actual Society architecture: silk damask, herringbone parquet, Persian rug, gilt relief, book spines, brocade and carved marble. [Materials provenance](MATERIAL_CREDITS.md). Fireplace header and pilasters retain real separate profiles. The architecture now has six scene-derived diffuse maps solved offline from the runtime triangles, including actual furniture occlusion, soft window/direct light, contact occlusion and one-bounce estimate. [Bake pipeline](BAKE.md). The visible actor and furnishings are still live-lit. Previous v0.2.4: 25 Node + 33 browser checks, 88 calls/44,121 triangles doorway, physical Quest not run.

## Verification

- 27/27 Node checks pass locally: all 1,867 guard-equivalent states, all 21 nodes and all 46 choice edges; new staging/near-letter assertions and tracking dropout test. All JavaScript syntax checks and browser QA Python compile pass.
- Latest CI captures actual 3D doorway, desk, open-letter, reverse, window and desktop simulations of the XR canvas, plus desktop and mobile evidence presentation. Checks include actual canvas hit selection, the fallback button, staged prop visibility, panel framing, actual letter projection, unobstructed caption, portable file mode and offline/reload, and provisional desktop geometry ceiling (115 submissions and 100k triangles). Inspect the run and its screenshots before reporting final metrics.
- Desktop software-WebGL views are proxies for layout and geometry only; never infer Quest timing from them.

## Remaining gates and limitations

Physical Quest remains untested. This is a material and shape study, not final production art. No multibounce production GI, production exterior geometry, production rig/lip sync, authentic actor likeness, spatial audio, direct physics grab/handoff or six-NPC stress test. The next gate is a trusted HTTPS physical hands-only session: entry, either hand independently, ray and near-letter pinch/release, re-tracking, letter menu equivalent, reposition, seated/standing reach, notebook, fade movement, exit/resume, thermal and frame timing. Compare native Unity candidate with this WebXR proof before choosing production runtime. No public game hosting has been enabled. Browser saves are local only.

## v0.2.6 — shared static diffuse lighting
Static furnishings, panelling, trim and models now receive vertex irradiance from the same offline solver as the architectural maps; static opaque mesh batches are merged by original material while retaining UVs and normal/roughness maps. Runtime rejects incompatible layout fingerprints before modifying the original scene. Six Places shared material tiles and three licensed Poly Haven models establish more credible mahogany, polished burl, brass, linen, marble, reading table, bust and mantel pieces. The lamp, pose study and summer garden still need production art. No story change. See [bake notes](BAKE.md), [credits](MODEL_CREDITS.md) and [material source](MATERIAL_CREDITS.md).

## v0.2.7 — visual self-review correction
The actual v0.2.6 CI rendered successfully (29 Node / 37 browser assertions, [run](https://github.com/trimbaland/Society/actions/runs/51998586837)); doorway 88 calls / 58,249 triangles / 29 programs (desktop proxy). However the rendered mahogany was excessively red, sunlight did not reach far enough into the room, the hearth lacked material depth and the near garden was still a flat photograph. This pass calibrates the red-heavy source tile's linear channels, lowers broad ambient fill, increases window/warmer lamp contribution and brings the sun deeper through the actual openings, then rebakes from the updated geometry. Add marble mantel profiles, three dimensional grate/fender/logs, basic outdoor terrace/hedge volumes in front of distant artwork, and a modest correction to Thomas' costume silhouette. The exterior geometry is not the final landscape, nor is the prototype actor a production character. A/B the same actual runtime views and check the new garden-close QA angle.

## v0.2.8 — character study

Original 20,000-triangle textured character, simple nine-bone skin, restrained idle/gaze, and portable asset embedding. See [character provenance](CHARACTER_CREDITS.md). This is not a finished production character or a benchmark acceptance. Prior room geometry/bakes remain unchanged. Actual browser and Quest evidence must be verified separately.

## v0.2.9 — architectural upgrade

Replaces the visually empty backs of the room with original framed artwork and sconces; adds ceiling panel mouldings, a ceiling rose and six-arm brass fixture, improved floor-length curtains, bookcase pilasters, mantle detail and door architrave. Shared live and baked fixture descriptors eliminate duplicate lamp coordinates and the original room geometry is re-exported. Head and spine share bounded gaze turn. The original interaction and save logic is unchanged. No physical Quest test or benchmark acceptance; inspect actual browser captures.

The [v0.2.9 CI run](https://github.com/trimbaland/Society/actions/runs/52080036437) passed 33 Node + 42 browser checks. [Actual browser evidence](https://github.com/trimbaland/Society/actions/runs/52080036437/artifacts/17963959081) confirms richer rear wall, longer curtains, plasterwork and chandelier; doorway 61 calls / 98,007 triangles, desk 59 / 93,904, 31 GPU programs. Review rejected the unnatural ceiling spoke shadow from the central equivalent fixture; near-ceiling geometry was too close to the 100k proxy cap.

## v0.2.10 self-review correction

Use six energy-normalized light sources derived from shared chandelier bulb geometry in the offline bake, retaining four live fixtures. Replace only small hooks, bulbs, finials and leaf relief with bounded lower-tessellation meshes, saving 6,416 exported static triangles. Tighten the two named view geometry ceilings to 95k and record additional camera counts. Require actual runtime screenshot reinspection before claiming improvement. No Quest 3S physical test.
