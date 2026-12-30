# Voices
- **The Invitation**: the owner's ElevenLabs cast recording, with the device's own speech for lines not yet recorded.
- **The Valuation**: computer-made speech from Ming-3.0-tts-0.5B by inclusionAI, MIT License, https://huggingface.co/inclusionAI/Ming-3.0-tts-0.5B, run offline. No account, no fee, and nothing is sent to a service.
- **The Entertainment**: not recorded yet. The device speaks where it can, and captions carry the rest.

Each character copies a short reference clip in `tools/voices/`. Those clips are synthetic too: Margaret and Vivienne were made by Ming from a written description, the others by Kokoro-82M (hexgrad, Apache License 2.0, https://huggingface.co/hexgrad/Kokoro-82M). No real person's voice was copied. The `CAST` table in `tools/build_voices_ming.py` says who uses which, and is shared by both stories so that the household sounds the same. After changing a line or a voice, run that tool: only the changed lines are spoken again if `.voices/` is still there. The model files are not in the repository.

## Going back to Kokoro
The first recording of The Valuation (0.16.0 to 0.19.0) was spoken by Kokoro. To restore it, take `story/valuation-voices.js` and `assets/audio/Valuation-Voices.mp3` from commit df77718 and name that file in `sw.js`. `tools/build_voices.py` still makes it from scratch.

## Checking a recording
Ming sometimes drops the last word or two of a line while the pace still looks normal, so transcribe the clips and compare them with the script. In The Valuation five lines needed help: `val_lord.receipt.1` and `val_gather.b5` are other takes, `val_desk.b0` and `end_val_honest` were spoken in two halves and joined, and `val_candle.hear.0` was given to the model as "Coffing". The tool does not repeat this by itself: a run from an empty `.voices/` needs the same check.
