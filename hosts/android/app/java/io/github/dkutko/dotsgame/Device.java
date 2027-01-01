package io.github.dkutko.dotsgame;

import android.content.ClipData;
import android.content.ClipboardManager;
import android.content.Context;
import android.content.SharedPreferences;
import android.os.Handler;
import android.os.Looper;
import android.util.Log;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.util.Locale;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import org.json.JSONException;
import org.json.JSONObject;

/** What the game asks of the phone, see packages/bridge: requests to the server and the kept settings. */
final class Device {
    interface Listener {
        void hear(String note);
    }

    private static final int PATIENCE_MS = 12_000;

    private final ExecutorService network = Executors.newCachedThreadPool();
    private final SharedPreferences kept;
    private final Listener game;
    private final ClipboardManager clipboard;
    private final String page;
    private final String url;
    private final String key;

    Device(Context context, Listener game) {
        this.game = game;
        String env = "";
        String url = "";
        String key = "";
        String page = "";
        try (InputStream file = context.getAssets().open("server.json")) {
            JSONObject server = new JSONObject(read(file));
            env = server.optString("env");
            url = server.optString("url");
            key = server.optString("key");
            page = server.optString("page");
        } catch (IOException | JSONException e) {
            Log.w("dots", "no server.json, so only offline play", e);
        }
        this.url = url;
        this.key = key;
        this.page = page;
        clipboard = context.getSystemService(ClipboardManager.class);
        // Accounts of the local server mean nothing to the real one.
        kept = context.getSharedPreferences("dots." + env, Context.MODE_PRIVATE);
    }

    /** What was kept the last time. */
    void start() {
        game.hear("language\n" + Locale.getDefault().toLanguageTag());
        game.hear("place\n" + page);
        game.hear("kept\n" + kept.getString("settings", ""));
    }

    void note(String text) {
        if (text.startsWith("keep\n")) kept.edit().putString("settings", text.substring(5)).apply();
        if (text.startsWith("copy\n")) new Handler(Looper.getMainLooper()).post(() -> copy(text.substring(5)));
        if (text.startsWith("ask\n")) {
            String[] parts = text.split("\n", 5);
            network.execute(() -> game.hear("answer\n" + parts[1] + "\n" + ask(parts[2], parts[3], parts[4])));
        }
    }

    private void copy(String text) {
        boolean done = clipboard != null;
        if (done) clipboard.setPrimaryClip(ClipData.newPlainText("", text));
        game.hear(done ? "copied\n1" : "copied\n0");
    }

    /** The status on the first line, then the body. Status 0: no answer. */
    private String ask(String path, String token, String body) {
        HttpURLConnection link = null;
        try {
            link = (HttpURLConnection) new URL(url + path).openConnection();
            link.setConnectTimeout(PATIENCE_MS);
            link.setReadTimeout(PATIENCE_MS);
            link.setRequestMethod("POST");
            link.setRequestProperty("content-type", "application/json");
            link.setRequestProperty("apikey", key);
            if (!token.isEmpty()) link.setRequestProperty("authorization", "Bearer " + token);
            link.setDoOutput(true);
            try (OutputStream out = link.getOutputStream()) {
                out.write(body.getBytes(StandardCharsets.UTF_8));
            }
            int status = link.getResponseCode();
            try (InputStream in = status < 400 ? link.getInputStream() : link.getErrorStream()) {
                return status + "\n" + (in == null ? "" : read(in));
            }
        } catch (IOException e) {
            Log.w("dots", "no answer from the server: " + e.getMessage());
            return "0\n";
        } finally {
            if (link != null) link.disconnect();
        }
    }

    private static String read(InputStream in) throws IOException {
        ByteArrayOutputStream out = new ByteArrayOutputStream();
        byte[] part = new byte[8192];
        for (int n = in.read(part); n >= 0; n = in.read(part)) out.write(part, 0, n);
        return new String(out.toByteArray(), StandardCharsets.UTF_8);
    }
}
