package io.github.dkutko.dotsgame;

import android.app.Activity;
import android.content.res.Configuration;
import android.os.Build;
import android.os.Bundle;
import android.view.View;
import android.view.Window;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.view.WindowManager;
import java.nio.charset.StandardCharsets;
import org.bloodlang.ui.BloodView;

/** Holds the View of the game. Everything on the screen is drawn by Blood. */
public final class GameActivity extends Activity {
    static {
        System.loadLibrary("dots");
    }

    /** Known to android.blood. */
    private static final int THEME = 1;
    private static final int NOTE = 2;

    /** Where notes of the game go; the game calls from its own thread. */
    private static volatile Device device;

    private static final int EDGE_TO_EDGE = View.SYSTEM_UI_FLAG_LAYOUT_STABLE
            | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION;

    private BloodView game;

    @Override protected void onCreate(Bundle state) {
        super.onCreate(state);
        Window window = getWindow();
        WindowManager.LayoutParams layout = window.getAttributes();
        layout.layoutInDisplayCutoutMode = Build.VERSION.SDK_INT >= 30
                ? WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_ALWAYS
                : WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES;
        window.setAttributes(layout);
        game = new BloodView(this);
        game.setId(R.id.game); // the same in every Activity, so Android gives the saved match back
        if (Build.VERSION.SDK_INT >= 30) {
            window.setDecorFitsSystemWindows(false);
        } else {
            game.setSystemUiVisibility(EDGE_TO_EDGE);
        }
        setContentView(game);
        BloodView view = game;
        device = new Device(getApplicationContext(), note -> {
            view.postEvent(NOTE, note.getBytes(StandardCharsets.UTF_8));
            view.post(view::requestFrame);
        });
    }

    /** Called by jni/notes.c. */
    static void note(byte[] text) {
        Device now = device;
        if (now != null) now.note(new String(text, StandardCharsets.UTF_8));
    }

    @Override public void onAttachedToWindow() {
        super.onAttachedToWindow();
        // The window tells us first and the View a moment later; until then the View drops every note.
        game.post(device::start);
        tellTheme();
        fitStatusBar();
    }

    @Override protected void onResume() {
        super.onResume();
        tellTheme();
    }

    @Override public void onConfigurationChanged(Configuration now) {
        super.onConfigurationChanged(now);
        tellTheme();
        fitStatusBar();
    }

    /** On a phone on its side the height is precious: the status bar comes back by a swipe from the edge. */
    private void fitStatusBar() {
        Configuration now = getResources().getConfiguration();
        boolean hide = now.orientation == Configuration.ORIENTATION_LANDSCAPE && now.smallestScreenWidthDp < 500;
        if (Build.VERSION.SDK_INT < 30) {
            int flags = game.getSystemUiVisibility() | EDGE_TO_EDGE;
            int full = View.SYSTEM_UI_FLAG_FULLSCREEN | View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY;
            game.setSystemUiVisibility(hide ? flags | full : flags & ~full);
            return;
        }
        WindowInsetsController bars = getWindow().getInsetsController();
        if (bars == null) return;
        bars.setSystemBarsBehavior(WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
        if (hide) bars.hide(WindowInsets.Type.statusBars());
        else bars.show(WindowInsets.Type.statusBars());
    }

    private void tellTheme() {
        int mode = getResources().getConfiguration().uiMode & Configuration.UI_MODE_NIGHT_MASK;
        boolean dark = mode == Configuration.UI_MODE_NIGHT_YES;
        game.setDarkStatusBarIcons(!dark);
        game.post(() -> {
            game.postEvent(THEME, new byte[] { (byte)(dark ? 1 : 0) });
            game.requestFrame();
        });
    }
}
