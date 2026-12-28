package app.society;

import java.io.*;
import java.nio.ByteBuffer;
import java.nio.ByteOrder;
import java.nio.channels.FileChannel;
import java.nio.file.*;

/** Feeds 16 kHz mono recordings through the same start/stop detection and engine as the phone. */
public class Bench {
    public static void main(String[] args) throws Exception {
        try (RandomAccessFile f = new RandomAccessFile(args[0], "r")) {
            if (!Ear.load(f.getChannel().map(FileChannel.MapMode.READ_ONLY, 0, f.length()))) throw new IOException("model");
        }
        // stdin: id <tab> pcm path <tab> hint
        BufferedReader in = new BufferedReader(new InputStreamReader(System.in, "UTF-8"));
        PrintStream out = new PrintStream(System.out, true, "UTF-8");
        for (String line; (line = in.readLine()) != null; ) {
            String[] p = line.split("\t", -1);
            byte[] raw = Files.readAllBytes(Paths.get(p[1]));
            short[] pcm = new short[raw.length / 2];
            ByteBuffer.wrap(raw).order(ByteOrder.LITTLE_ENDIAN).asShortBuffer().get(pcm);
            Turn turn = new Turn();
            short[] frame = new short[Turn.FRAME];
            for (int at = 0; at + Turn.FRAME <= pcm.length; at += Turn.FRAME) {
                System.arraycopy(pcm, at, frame, 0, Turn.FRAME);
                int event = turn.feed(frame);
                if (event == Turn.PAUSED || event == Turn.ENDED) {
                    if (turn.worthHearing()) {
                        short[] clip = turn.clip();
                        long t = System.nanoTime();
                        Ear.Heard h = Ear.hear(clip, clip.length, p[2]);
                        out.printf("%s\t%s\t%.2f\t%.2f\t%.2f\t%.2f\t%s%n", p[0], event == Turn.ENDED ? "end" : "pause", at / 16000.0, clip.length / 16000.0,
                            (System.nanoTime() - t) / 1e9, h.sure, h.text);
                    }
                    if (event == Turn.ENDED) turn.next();
                }
            }
            out.println(p[0] + "\tdone");
        }
    }
}
