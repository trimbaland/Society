package app.society;

import java.io.IOException;
import java.nio.MappedByteBuffer;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Paths;
import java.util.Arrays;
import java.util.List;

/** Whisper on the phone's own processor. Audio never leaves the device and is never written to storage. */
final class Ear {
    static final class Heard {
        final String text;
        final double sure, silent;
        Heard(String text, double sure, double silent) { this.text = text; this.sure = sure; this.silent = silent; }
    }

    private static boolean loaded;

    private Ear() {}

    /** Every core must have the instructions the library was built for, or it would crash part-way through. */
    static boolean supported() {
        String chip = System.getProperty("os.arch");
        if ("x86_64".equals(chip)) return true;  // The test emulator. No phone build carries this library.
        if (!"aarch64".equals(chip)) return false;
        try {
            int cores = 0;
            for (String line : new String(Files.readAllBytes(Paths.get("/proc/cpuinfo")), StandardCharsets.UTF_8).split("\n")) {
                if (!line.startsWith("Features")) continue;
                List<String> has = Arrays.asList(line.substring(line.indexOf(':') + 1).trim().split("\\s+"));
                cores++;
                if (!has.contains("asimddp") || !has.contains("asimdhp") || !has.contains("fphp")) return false;
            }
            return cores > 0;
        } catch (IOException | RuntimeException error) {
            return false;
        }
    }

    static synchronized boolean load(MappedByteBuffer model) {
        if (!loaded) {
            System.loadLibrary("society_ear");
            loaded = open(model, model.capacity());
        }
        return loaded;
    }

    /** Null if stopped part-way. */
    static synchronized Heard hear(short[] pcm, int count, String hint) {
        double[] sure = new double[2];
        int threads = Math.max(2, Math.min(4, Runtime.getRuntime().availableProcessors()));
        byte[] text = run(pcm, count, hint == null || hint.isEmpty() ? null : hint.getBytes(StandardCharsets.UTF_8), threads, sure);
        return text == null ? null : new Heard(clean(new String(text, StandardCharsets.UTF_8)), sure[0], sure[1]);
    }

    /** Whisper marks noise like [BLANK_AUDIO] or (wind blowing). Nobody said those. */
    static String clean(String raw) {
        return raw.replaceAll("\\[[^\\]]{0,60}\\]|\\([^)]{0,60}\\)|♪", " ").replaceAll("\\s+", " ").trim();
    }

    static native void halt(boolean on);
    private static native boolean open(MappedByteBuffer model, int length);
    private static native byte[] run(short[] pcm, int count, byte[] hint, int threads, double[] sure);
}
