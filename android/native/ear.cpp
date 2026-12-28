// Whisper kept loaded between lines, tuned for one short spoken line at a time.
#include <jni.h>
#include <algorithm>
#include <atomic>
#include <string>
#include <vector>
#include "whisper.h"

namespace {
whisper_context *ctx = nullptr;
std::atomic<bool> stop{false};
void quiet(ggml_log_level, const char *, void *) {}  // Never write what was said to the system log.
bool aborted(void *) { return stop.load(); }
}

extern "C" JNIEXPORT jboolean JNICALL Java_app_society_Ear_open(JNIEnv *env, jclass, jobject model, jint length) {
    whisper_log_set(quiet, nullptr);
    if (ctx) return JNI_TRUE;
    void *data = env->GetDirectBufferAddress(model);
    if (!data) return JNI_FALSE;
    whisper_context_params cp = whisper_context_default_params();
    cp.use_gpu = false;
    ctx = whisper_init_from_buffer_with_params(data, (size_t) length, cp);
    return ctx ? JNI_TRUE : JNI_FALSE;
}

extern "C" JNIEXPORT void JNICALL Java_app_society_Ear_halt(JNIEnv *, jclass, jboolean on) { stop = on == JNI_TRUE; }

// Returns UTF-8 bytes, or null if stopped. `sure` receives the mean word probability and the no-speech probability.
extern "C" JNIEXPORT jbyteArray JNICALL Java_app_society_Ear_run(JNIEnv *env, jclass, jshortArray pcm, jint count, jbyteArray hint,
                                                               jint threads, jdoubleArray sure) {
    if (!ctx) return nullptr;
    std::vector<float> samples(std::max<jint>(count, 17600), 0.0f);
    std::vector<jshort> raw(count);
    env->GetShortArrayRegion(pcm, 0, count, raw.data());
    int peak = 1;
    for (jshort v : raw) peak = std::max(peak, std::abs((int) v));
    const float gain = std::min(12.0f / 32768.0f, 0.7f / peak);  // Lift a quiet speaker, never clip a loud one.
    for (jint i = 0; i < count; i++) samples[i] = raw[i] * gain;

    std::string prompt;
    if (hint) {
        prompt.resize(env->GetArrayLength(hint));
        env->GetByteArrayRegion(hint, 0, (jsize) prompt.size(), reinterpret_cast<jbyte *>(&prompt[0]));
    }
    whisper_full_params p = whisper_full_default_params(WHISPER_SAMPLING_GREEDY);
    p.language = "en";
    p.n_threads = threads;
    p.no_context = true;
    p.no_timestamps = true;
    p.single_segment = true;
    p.suppress_nst = true;
    p.temperature_inc = 0.0f;  // One answer, quickly. Re-listening is cheaper than retrying.
    p.max_tokens = 64;
    // The encoder normally processes 30 seconds. A line is a few, so only look at that much.
    p.audio_ctx = std::min(1500, std::max(384, (int) (samples.size() / 320) + 96));
    if (!prompt.empty()) p.initial_prompt = prompt.c_str();
    p.print_progress = p.print_realtime = p.print_special = p.print_timestamps = false;
    p.abort_callback = aborted;
    const int code = whisper_full(ctx, p, samples.data(), (int) samples.size());
    if (code != 0 || stop) return nullptr;

    std::string text;
    double sum = 0, silent = 0;
    long tokens = 0;
    const whisper_token eot = whisper_token_eot(ctx);
    for (int i = 0; i < whisper_full_n_segments(ctx); i++) {
        text += whisper_full_get_segment_text(ctx, i);
        silent = std::max(silent, (double) whisper_full_get_segment_no_speech_prob(ctx, i));
        for (int t = 0; t < whisper_full_n_tokens(ctx, i); t++) {
            if (whisper_full_get_token_id(ctx, i, t) >= eot) continue;
            sum += whisper_full_get_token_p(ctx, i, t);
            tokens++;
        }
    }
    const jdouble out[2] = {tokens ? sum / tokens : 0, silent};
    env->SetDoubleArrayRegion(sure, 0, 2, out);
    jbyteArray bytes = env->NewByteArray((jsize) text.size());
    if (bytes) env->SetByteArrayRegion(bytes, 0, (jsize) text.size(), reinterpret_cast<const jbyte *>(text.data()));
    return bytes;
}
