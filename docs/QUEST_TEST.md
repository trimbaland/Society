# Quest 3S hands-only test — v0.2.5

**Status:** physical device not yet tested. No hosting enabled by this checkpoint. Use a trusted HTTPS test origin serving the repository's exact branch build. The localhost exception is local to the computer running the browser, not the headset. A development-only, reachable secure origin must be chosen separately; do not make a public game release merely to run this test.

## Preparation

- Record build/commit, Quest OS and browser versions, refresh rate requested/reported, room light and seated or standing.
- Use an unobstructed, well-lit space and the headset boundary. Test seated first; do not reach for real furniture. Stop if the experience feels uncomfortable.
- Open `library.html`; confirm the flat preview and the Enter hands-only VR button. No controllers required.
- `python3 tools/build_quest_test.py` writes only this scene to `dist/quest-test`, ready for a static HTTPS host. Check that copy with `SOCIETY_SITE=dist/quest-test python3 tools/xr_qa.py`.

## What to notice first

- Your hands appear as pale gloves; a dot marks the choice you are pointing at. With no hands in view for a few seconds, the panel asks for them.
- Recorded lines play from Thomas's position (Mrs Hale's from the panel, Arthur's thoughts unplaced), with a soft tick on each selection.
- Holding the headset's recentre button returns you to your place in the room.

## Session

1. Enter VR; note whether hand tracking and local-floor reference space initialize. Check that the room is level and readable.
2. Move the dialogue panel with **Reposition**; the player location must remain unchanged. Check that the actor and envelope remain accessible by looking around.
3. Use only the left hand to select a conversational choice. Hover and release over the same target. Reset the excerpt outside VR for the next route; repeat with only the right hand.
4. On a dedicated reset, choose **Desk**; ensure fade, no unexpected body movement and safe seated reach. Inspect the envelope using near-hand pinch and release if reachable without leaning; otherwise use ray selection or the Inspect choice. Do not force reach.
5. Check interrupted pinch and temporary tracking loss: the game must not advance. After reacquisition, deliberately open the hand and select again.
6. Read the quote and use the notebook. Verify that one clue is recorded and readable. Return the letter or take the refusal route and compare the consequence.
7. Exit VR, reopen, verify the same node and evidence resume; test real-world tracking again in normal lighting only if comfortable.
8. Use **Prototype diagnostics > Copy diagnostics** after exiting VR. The last XR session report retains frame intervals, missing viewer poses, losses/reacquisitions and releases (per hand). Copy and share the result plus written comfort/legibility observations. It does not include actual GPU/CPU timings or compositor frame drops; use device profiling for those.

## Gates

- No accidental story transition, no controller-only step, no unrecoverable state. Either hand independently and menu fallback.
- Target 72 Hz after headroom profiling, no repeated stalls. 15-minute soak only after a short comfortable test. Browser animation intervals alone do not prove CPU/GPU frame budgets.
- Note issues by exact step, state/node, hand, spot, and reproduction. No claim of production readiness until physical results are reviewed and accepted.
