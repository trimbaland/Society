package app.society;

import android.Manifest;
import android.app.Activity;
import android.content.pm.ApplicationInfo;
import android.content.pm.PackageManager;
import android.os.Bundle;
import android.view.View;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import java.io.ByteArrayInputStream;
import java.io.FileInputStream;
import java.io.IOException;
import org.json.JSONException;
import org.json.JSONObject;

/** Runs the bundled game offline and gives it the microphone. The app has no internet permission. */
public class MainActivity extends Activity implements Microphone.Out, Reader.Out {
    private static final String HOST = "society.local";
    private WebView web;
    private Microphone microphone;
    private Reader reader;
    private boolean asking, front;
    private String wanted;

    @Override
    protected void onCreate(Bundle saved) {
        super.onCreate(saved);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        // Draw right up to the camera cut-out; the page keeps its own text clear of it.
        WindowManager.LayoutParams look = getWindow().getAttributes();
        look.layoutInDisplayCutoutMode = WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES;
        getWindow().setAttributes(look);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_DRAWS_SYSTEM_BAR_BACKGROUNDS);
        getWindow().setNavigationBarColor(0);
        getWindow().setStatusBarColor(0);
        microphone = new Microphone(getApplicationContext(), this);
        reader = new Reader(getApplicationContext(), this);
        WebView.setWebContentsDebuggingEnabled((getApplicationInfo().flags & ApplicationInfo.FLAG_DEBUGGABLE) != 0);
        web = new WebView(this);
        web.setBackgroundColor(0xFF0D1512);
        web.getSettings().setJavaScriptEnabled(true);
        web.getSettings().setDomStorageEnabled(true);
        web.getSettings().setMediaPlaybackRequiresUserGesture(false);
        web.addJavascriptInterface(new Bridge(), "SocietyMic");
        web.setWebViewClient(new WebViewClient() {
            @Override public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
                String path = request.getUrl().getPath();
                if (HOST.equals(request.getUrl().getHost()) && path != null && !path.contains("..")) {
                    try {
                        if (path.startsWith("/voice/") && path.endsWith(".wav") && Reader.proper(path.substring(7, path.length() - 4)))
                            return new WebResourceResponse("audio/wav", null, new FileInputStream(reader.file(path.substring(7, path.length() - 4))));
                        return new WebResourceResponse(type(path), "UTF-8", getAssets().open("game" + path));
                    } catch (IOException missing) {
                        // Falls through to not found.
                    }
                }
                return new WebResourceResponse("text/plain", "UTF-8", 404, "Not found", null, new ByteArrayInputStream(new byte[0]));
            }
            @Override public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                return !HOST.equals(request.getUrl().getHost());
            }
            @Override public boolean onRenderProcessGone(WebView view, RenderProcessGoneDetail detail) {
                microphone.stop();
                recreate();
                return true;
            }
        });
        setContentView(web);
        web.loadUrl("https://" + HOST + "/index.html");
    }

    static String type(String path) {
        String end = path.substring(path.lastIndexOf('.') + 1);
        switch (end) {
            case "html": return "text/html";
            case "js": case "mjs": return "text/javascript";
            case "json": case "webmanifest": return "application/json";
            case "css": return "text/css";
            case "svg": return "image/svg+xml";
            case "webp": return "image/webp";
            case "png": return "image/png";
            case "jpg": case "jpeg": return "image/jpeg";
            case "mp3": return "audio/mpeg";
            default: return "application/octet-stream";
        }
    }

    private void tell(final JSONObject message) {
        runOnUiThread(new Runnable() {
            @Override public void run() {
                web.evaluateJavascript("window.societyEar&&societyEar(" + message.toString().replace("\u2028", " ").replace("\u2029", " ") + ")", null);
            }
        });
    }

    @Override public void state(String state) {
        try {
            tell(new JSONObject().put("state", state));
        } catch (JSONException impossible) {
            throw new IllegalStateException(impossible);
        }
    }

    @Override public void heard(String text, boolean last) {
        try {
            tell(new JSONObject().put("text", text).put("last", last));
        } catch (JSONException impossible) {
            throw new IllegalStateException(impossible);
        }
    }

    @Override public void voiced(final String key, final boolean ok) {
        runOnUiThread(new Runnable() {
            @Override public void run() { if (Reader.proper(key)) web.evaluateJavascript("window.societyVoice&&societyVoice('" + key + "'," + ok + ")", null); }
        });
    }

    private boolean allowed() { return checkSelfPermission(Manifest.permission.RECORD_AUDIO) == PackageManager.PERMISSION_GRANTED; }

    private void begin(String lines) {
        wanted = lines;
        if (!allowed()) {
            if (!asking) {
                asking = true;
                requestPermissions(new String[] {Manifest.permission.RECORD_AUDIO}, 1);
            }
        } else if (front && lines != null) microphone.start(lines);
    }

    @Override
    public void onRequestPermissionsResult(int code, String[] names, int[] results) {
        asking = false;
        if (!allowed()) state("denied");
        else if (wanted != null && front) microphone.start(wanted);
        state("permission");
    }

    @Override
    protected void onResume() {
        super.onResume();
        front = true;
        web.onResume();
        if (wanted != null && allowed()) microphone.start(wanted);
    }

    @Override
    protected void onPause() {
        front = false;
        microphone.stop();
        web.onPause();
        super.onPause();
    }

    @Override
    protected void onDestroy() {
        reader.close();
        web.destroy();
        super.onDestroy();
    }

    @Override
    public void onWindowFocusChanged(boolean focused) {
        super.onWindowFocusChanged(focused);
        if (focused) web.setSystemUiVisibility(View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY | View.SYSTEM_UI_FLAG_FULLSCREEN
            | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_LAYOUT_STABLE | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN
            | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION);
    }

    @Override public void onBackPressed() {
        if (web.canGoBack()) web.goBack(); else moveTaskToBack(true);
    }

    private final class Bridge {
        private final boolean supported = Ear.supported();

        @JavascriptInterface public boolean supported() { return supported; }

        /** Writes a line in the phone's own voice; societyVoice(key, ok) says when it can be fetched from /voice/key.wav. */
        @JavascriptInterface public void voice(String key, String text, String lang, String sex, String want, float pitch, float rate) {
            reader.read(key, text, lang, sex, want, pitch, rate);
        }
        @JavascriptInterface public String voices() { return reader.about(); }

        /** Asks for the microphone once and loads the model, so the first line is quick. */
        @JavascriptInterface public void prepare() {
            microphone.prepare();
            runOnUiThread(new Runnable() {
                @Override public void run() { if (!allowed()) begin(null); }
            });
        }

        @JavascriptInterface public void start(final String lines) {
            runOnUiThread(new Runnable() {
                @Override public void run() { begin(lines); }
            });
        }

        @JavascriptInterface public void stop() {
            runOnUiThread(new Runnable() {
                @Override public void run() {
                    wanted = null;
                    microphone.stop();
                }
            });
        }
    }
}
