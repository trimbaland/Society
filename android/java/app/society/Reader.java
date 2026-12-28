package app.society;

import android.content.Context;
import android.os.Bundle;
import android.speech.tts.TextToSpeech;
import android.speech.tts.UtteranceProgressListener;
import android.speech.tts.Voice;
import java.io.File;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.Set;

/** Placeholder voices: the phone's own speech writes a line to a sound file, for lines the cast has not recorded yet. */
final class Reader {
    interface Out { void voiced(String key, boolean ok); }

    private final File folder;
    private final Out out;
    private final List<Runnable> waiting = new ArrayList<>();
    private TextToSpeech speech;
    private Boolean works;
    private final java.util.Map<String, String> picked = new java.util.TreeMap<>();

    Reader(Context context, Out out) {
        this.out = out;
        folder = new File(context.getCacheDir(), "voice");
        folder.mkdirs();
        File[] old = folder.listFiles();
        if (old != null) for (File f : old) f.delete();
        speech = new TextToSpeech(context, new TextToSpeech.OnInitListener() {
            @Override public void onInit(int status) { started(status == TextToSpeech.SUCCESS); }
        });
    }

    private synchronized void started(boolean ok) {
        works = ok;
        if (ok) speech.setOnUtteranceProgressListener(new UtteranceProgressListener() {
            @Override public void onStart(String key) {}
            @Override public void onDone(String key) { out.voiced(key, part(key).renameTo(file(key))); }
            @Override public void onError(String key) { onError(key, 0); }
            @Override public void onError(String key, int code) {
                part(key).delete();
                out.voiced(key, false);
            }
        });
        if (ok) fetchBritish();
        for (Runnable job : waiting) job.run();
        waiting.clear();
    }

    /** Keys come from the game's own page and are letters, digits and dashes only. */
    static boolean proper(String key) { return key.matches("[a-z0-9-]{1,60}"); }
    File file(String key) { return new File(folder, key + ".wav"); }
    private File part(String key) { return new File(folder, key + ".part"); }

    synchronized void read(final String key, final String text, final String lang, final String sex, final String want, final float pitch, final float rate) {
        if (works == null) {
            waiting.add(new Runnable() {
                @Override public void run() { read(key, text, lang, sex, want, pitch, rate); }
            });
            return;
        }
        if (!works || !proper(key)) {
            out.voiced(key, false);
            return;
        }
        if (file(key).length() > 1000) {
            out.voiced(key, true);
            return;
        }
        try {
            Voice voice = choose(lang, sex, want.split(" "));
            if (voice != null) speech.setVoice(voice);
            else speech.setLanguage(Locale.forLanguageTag(lang));
            // With only one voice on the phone, pitch is what still tells the men from the women.
            boolean wanted = voice != null && listed(voice.getName(), want.split(" ")) >= 0;
            speech.setPitch(wanted ? pitch : pitch * ("m".equals(sex) ? 0.82f : 1.06f));
            speech.setSpeechRate(rate);
            picked.put(key.substring(0, Math.max(0, key.indexOf('-'))), voice == null ? "default" : voice.getName());
            if (speech.synthesizeToFile(text, new Bundle(), part(key), key) != TextToSpeech.SUCCESS) out.voiced(key, false);
        } catch (RuntimeException broken) {
            out.voiced(key, false);
        }
    }

    /** If the phone has no British voices yet, asking for one is how its speech service knows to download them. */
    private void fetchBritish() {
        try {
            Voice missing = null;
            for (Voice v : speech.getVoices()) {
                if (!v.getName().startsWith("en-gb-x-") || v.isNetworkConnectionRequired()) continue;
                if (!v.getFeatures().contains(TextToSpeech.Engine.KEY_FEATURE_NOT_INSTALLED)) return;
                missing = v;
            }
            if (missing == null) return;
            speech.setVoice(missing);
            speech.synthesizeToFile("Good evening.", new Bundle(), part("warm"), "warm");
        } catch (RuntimeException none) {
            // The voices already on the phone will do.
        }
    }

    private static int listed(String name, String[] want) {
        for (int i = 0; i < want.length; i++) if (name.startsWith(want[i])) return i;
        return -1;
    }

    /** A named voice if the phone has it, then any that works offline in the right accent. */
    private Voice choose(String lang, String sex, String[] want) {
        Set<Voice> all = speech.getVoices();
        if (all == null) return null;
        Voice best = null;
        int top = 0;
        for (Voice v : all) {
            Set<String> features = v.getFeatures();
            if (v.isNetworkConnectionRequired() || features != null && features.contains(TextToSpeech.Engine.KEY_FEATURE_NOT_INSTALLED)) continue;
            if (!"en".equals(v.getLocale().getLanguage())) continue;
            int at = listed(v.getName(), want), score = 1 + v.getQuality() / 100;
            if (v.getLocale().toLanguageTag().startsWith(lang)) score += 20;
            if (at >= 0) score += 100 - at * 10;
            if (v.getName().contains("m".equals(sex) ? "#male" : "#female")) score += 15;
            if (score > top) {
                top = score;
                best = v;
            }
        }
        return best;
    }

    synchronized String about() {
        if (works == null) return "starting";
        if (!works) return "none";
        Set<Voice> all = speech.getVoices();
        StringBuilder names = new StringBuilder();
        if (all != null) for (Voice v : all) if ("en".equals(v.getLocale().getLanguage()) && !v.isNetworkConnectionRequired()) names.append(' ').append(v.getName()).append(v.getFeatures());
        return speech.getDefaultEngine() + " " + (all == null ? 0 : all.size()) + " " + picked + names;
    }

    synchronized void close() { speech.shutdown(); }
}
