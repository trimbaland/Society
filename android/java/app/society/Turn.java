package app.society;

import java.util.Arrays;

/** Decides when the player starts and finishes speaking. Plain Java: fed 20 ms frames of 16 kHz sound. */
final class Turn {
    static final int FRAME = 320, NOTHING = 0, STARTED = 1, PAUSED = 2, ENDED = 3;
    private static final int BEFORE = 20, PAUSE = 26, END = 65, LEAST = 12, MOST = 700;

    private final short[] sound = new short[FRAME * (MOST + BEFORE + END + 2)];
    private final short[] lead = new short[FRAME * BEFORE];
    private int leadFrames, frames, lastVoice, voiced, quiet, run;
    private boolean speaking, pauseSent;
    private double floor = 120;
    double level;

    int feed(short[] frame) {
        double sum = 0, mean = 0;
        for (int i = 0; i < FRAME; i++) mean += frame[i];
        mean /= FRAME;
        for (int i = 0; i < FRAME; i++) sum += (frame[i] - mean) * (frame[i] - mean);
        level = Math.sqrt(sum / FRAME);
        double gate = Math.max(130, floor * 2.4 + 40);
        boolean voice = level > (speaking ? gate * 0.65 : gate);
        // The room's own level: drops quickly, rises slowly, and barely moves while someone is talking.
        floor += (level < floor ? 0.15 : speaking ? 0.0008 : 0.02) * (level - floor);
        if (!speaking) {
            System.arraycopy(lead, FRAME, lead, 0, FRAME * (BEFORE - 1));
            System.arraycopy(frame, 0, lead, FRAME * (BEFORE - 1), FRAME);
            leadFrames = Math.min(BEFORE, leadFrames + 1);
            run = voice ? run + 1 : Math.max(0, run - 1);
            if (run < 4) return NOTHING;
            speaking = true;
            pauseSent = false;
            frames = leadFrames;
            System.arraycopy(lead, FRAME * (BEFORE - leadFrames), sound, 0, FRAME * leadFrames);
            lastVoice = frames;
            voiced = run;
            quiet = 0;
            return STARTED;
        }
        System.arraycopy(frame, 0, sound, frames * FRAME, FRAME);
        frames++;
        if (voice) {
            voiced++;
            lastVoice = frames;
            quiet = 0;
            pauseSent = false;
        } else quiet++;
        if (quiet >= END || frames >= MOST) return ENDED;
        if (quiet >= PAUSE && !pauseSent && voiced >= LEAST) {
            pauseSent = true;
            return PAUSED;
        }
        return NOTHING;
    }

    /** A cough or a knock is too short to be a line. */
    boolean worthHearing() { return voiced >= LEAST; }

    /** What has been said so far, trimmed after the last word. */
    short[] clip() { return Arrays.copyOf(sound, Math.min(frames, lastVoice + 12) * FRAME); }

    void next() {
        speaking = false;
        frames = voiced = quiet = run = leadFrames = 0;
        Arrays.fill(lead, (short) 0);
    }
}
