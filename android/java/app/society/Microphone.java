package app.society;

import android.content.Context;
import android.content.pm.ApplicationInfo;
import android.content.res.AssetFileDescriptor;
import android.media.AudioFormat;
import android.media.AudioRecord;
import android.media.MediaRecorder;
import android.media.audiofx.AcousticEchoCanceler;
import android.media.audiofx.NoiseSuppressor;
import java.io.File;
import java.io.FileInputStream;
import java.io.IOException;
import java.io.InputStream;
import java.nio.ByteBuffer;
import java.nio.ByteOrder;
import java.nio.channels.FileChannel;
import java.util.Arrays;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

/** Listens only while it is the player's turn, and turns what they say into text. */
final class Microphone {
    interface Out {
        void state(String state);
        void heard(String text, boolean last);
    }

    private final Context context;
    private final Out out;
    private final ExecutorService brain = Executors.newSingleThreadExecutor();
    private volatile int session;
    private volatile String hint = "";

    Microphone(Context context, Out out) {
        this.context = context;
        this.out = out;
    }

    /** Loads the model ahead of the first line. */
    void prepare() {
        brain.execute(new Runnable() {
            @Override public void run() { ready(); }
        });
    }

    private boolean ready() {
        try (AssetFileDescriptor file = context.getAssets().openFd("ear.bin");
             FileInputStream input = new FileInputStream(file.getFileDescriptor())) {
            return Ear.load(input.getChannel().map(FileChannel.MapMode.READ_ONLY, file.getStartOffset(), file.getLength()));
        } catch (Exception | LinkageError error) {
            return false;
        }
    }

    synchronized void start(String lines) {
        hint = lines;
        final int mine = ++session;
        Ear_halt(false);
        new Thread(new Runnable() {
            @Override public void run() { listen(mine); }
        }, "society-microphone").start();
    }

    synchronized void stop() {
        session++;
        Ear_halt(true);
        out.state("off");
    }

    private static void Ear_halt(boolean on) {
        try {
            Ear.halt(on);
        } catch (LinkageError notLoadedYet) {
            // Nothing is running yet.
        }
    }

    /** Test builds only: a recording left in the app's own folder stands in for the microphone. */
    private InputStream rehearsal() {
        if ((context.getApplicationInfo().flags & ApplicationInfo.FLAG_DEBUGGABLE) == 0) return null;
        try {
            return new FileInputStream(new File(context.getFilesDir(), "say.pcm"));
        } catch (IOException none) {
            return null;
        }
    }

    private void rehearse(int mine, InputStream sound) {
        try (InputStream input = sound) {
            out.state("listening");
            Turn turn = new Turn();
            byte[] raw = new byte[Turn.FRAME * 2];
            short[] frame = new short[Turn.FRAME];
            while (mine == session && input.read(raw) == raw.length) {
                ByteBuffer.wrap(raw).order(ByteOrder.LITTLE_ENDIAN).asShortBuffer().get(frame);
                follow(mine, turn, frame);
                Thread.sleep(20);
            }
        } catch (IOException | InterruptedException error) {
            if (mine == session) out.state("failed");
        }
    }

    private void follow(int mine, Turn turn, short[] frame) {
        int event = turn.feed(frame);
        if (event == Turn.STARTED) out.state("hearing");
        else if (event == Turn.PAUSED) think(mine, turn.clip(), false);
        else if (event == Turn.ENDED) {
            if (turn.worthHearing()) think(mine, turn.clip(), true);
            else out.state("listening");
            turn.next();
        }
    }

    private void listen(final int mine) {
        InputStream instead = rehearsal();
        if (instead != null) {
            rehearse(mine, instead);
            return;
        }
        int bytes = Math.max(AudioRecord.getMinBufferSize(16000, AudioFormat.CHANNEL_IN_MONO, AudioFormat.ENCODING_PCM_16BIT), 16000);
        AudioRecord record = null;
        AcousticEchoCanceler echo = null;
        NoiseSuppressor noise = null;
        try {
            record = new AudioRecord(MediaRecorder.AudioSource.VOICE_RECOGNITION, 16000, AudioFormat.CHANNEL_IN_MONO, AudioFormat.ENCODING_PCM_16BIT, bytes);
            if (record.getState() != AudioRecord.STATE_INITIALIZED) throw new IllegalStateException();
            if (AcousticEchoCanceler.isAvailable()) echo = AcousticEchoCanceler.create(record.getAudioSessionId());
            if (echo != null) echo.setEnabled(true);
            if (NoiseSuppressor.isAvailable()) noise = NoiseSuppressor.create(record.getAudioSessionId());
            if (noise != null) noise.setEnabled(true);
            record.startRecording();
            if (record.getRecordingState() != AudioRecord.RECORDSTATE_RECORDING) throw new IllegalStateException();
            if (mine == session) out.state("listening");
            Turn turn = new Turn();
            short[] frame = new short[Turn.FRAME];
            while (mine == session) {
                int got = 0;
                while (got < frame.length && mine == session) {
                    int read = record.read(frame, got, frame.length - got);
                    if (read <= 0) throw new IllegalStateException();
                    got += read;
                }
                if (mine != session) break;
                follow(mine, turn, frame);
            }
        } catch (RuntimeException error) {
            if (mine == session) out.state("failed");
        } finally {
            if (echo != null) echo.release();
            if (noise != null) noise.release();
            if (record != null) record.release();
        }
    }

    private short[] lastClip;
    private String lastText = "";

    private void think(final int mine, final short[] clip, final boolean last) {
        brain.execute(new Runnable() {
            @Override public void run() {
                if (mine != session) return;
                // The pause and the end of a line are usually the same sound: do not work it out twice.
                if (!Arrays.equals(clip, lastClip)) {
                    out.state("thinking");
                    if (!ready()) {
                        if (mine == session) out.state("failed");
                        return;
                    }
                    Ear.Heard heard = Ear.hear(clip, clip.length, hint);
                    if (heard == null || mine != session) return;
                    lastClip = clip;
                    lastText = heard.sure < 0.35 ? "" : heard.text;
                }
                if (mine != session) return;
                if (!lastText.isEmpty()) out.heard(lastText, last);
                if (last && mine == session) out.state("listening");
            }
        });
    }
}
