# Voices
- **The Invitation**: the owner's ElevenLabs cast recording, with the device's own speech for lines not yet recorded.
- **The Valuation**: Kokoro-82M by hexgrad, Apache License 2.0, https://huggingface.co/hexgrad/Kokoro-82M, run on a computer through kokoro-onnx (MIT). No account, no fee, and nothing is sent to a service.
- **The Entertainment**: Ming-3.0-tts-0.5B by inclusionAI, MIT licence, https://huggingface.co/inclusionAI/Ming-3.0-tts-0.5B, run on a computer by `tools/build_voices_ming.py`. Each part follows a short reference clip in `tools/voices/`, every one of them made by a speech model, so no real person's voice is copied.

Which voice each character has, with its speed and pitch, is the `CAST` table in `tools/build_voices.py`. After changing a line or a voice, run that tool: only the changed lines are spoken again if `.voices/` is still there. The model files are not in the repository.
