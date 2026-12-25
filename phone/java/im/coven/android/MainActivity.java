package im.coven.android;

import android.app.Activity;
import android.content.res.Configuration;
import android.net.ConnectivityManager;
import android.net.Network;
import android.os.Build;
import android.os.Bundle;
import android.os.SystemClock;
import android.system.Os;
import android.view.View;
import android.view.WindowManager;
import org.bloodlang.ui.BloodView;

/** The app is one BloodView; it survives a rotation, see the manifest. */
public final class MainActivity extends Activity {
    @Override protected void onCreate(Bundle state) {
        super.onCreate(state);
        // Where the app's own code keeps the token: a folder no other app can read, left out of backups.
        try { Os.setenv("COVEN_HOME", getFilesDir().getPath(), true); Os.setenv("COVEN_DEVICE", Build.MODEL, true); } catch (android.system.ErrnoException no) { throw new RuntimeException(no); }
        System.loadLibrary("coven");
        // The chat goes behind the system's bars, on Android 15 whether one asks for it or not.
        if (Build.VERSION.SDK_INT >= 30) getWindow().setDecorFitsSystemWindows(false);
        else getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_LAYOUT_STABLE | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN);
        if (Build.VERSION.SDK_INT < 35) { getWindow().setStatusBarColor(0); getWindow().setNavigationBarColor(0); }
        getWindow().getAttributes().layoutInDisplayCutoutMode = WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES;
        // A link to sign in with can be given to a build for testing, as typing one is slow.
        if ((getApplicationInfo().flags & android.content.pm.ApplicationInfo.FLAG_DEBUGGABLE) != 0) {
            String link = getIntent().getStringExtra("link");
            try { if (link != null) Os.setenv("COVEN_LINK", link, true); } catch (android.system.ErrnoException no) { throw new RuntimeException(no); }
        }
        // With Android's own way of blending, as the emotes' makers saw them.
        BloodView view = new BloodView(this, BloodView.Blending.SRGB);
        view.setId(View.generateViewId());
        // Moving emotes need no more than 30 frames a second.
        view.setBoostAnimations(false);
        Phone.view = view;
        Phone.look(this);
        setContentView(view);
    }

    @Override public void onConfigurationChanged(Configuration now) {
        super.onConfigurationChanged(now);
        Phone.look(this);
    }

    /** How long the app may be away before its connection isn't trusted, in milliseconds. */
    private static final long AWAY = 15000;
    private long left = Long.MAX_VALUE;
    private Network net;

    private final ConnectivityManager.NetworkCallback nets = new ConnectivityManager.NetworkCallback() {
        @Override public void onAvailable(Network now) {
            // The first is the one the app started with.
            if (net != null && !net.equals(now)) Phone.awake();
            net = now;
        }
    };

    @Override protected void onStart() {
        super.onStart();
        if (SystemClock.elapsedRealtime() > left && SystemClock.elapsedRealtime() - left > AWAY) Phone.awake();
        getSystemService(ConnectivityManager.class).registerDefaultNetworkCallback(nets);
    }

    @Override protected void onStop() {
        left = SystemClock.elapsedRealtime();
        getSystemService(ConnectivityManager.class).unregisterNetworkCallback(nets);
        super.onStop();
    }

    @Override protected void onDestroy() {
        Phone.view = null;
        super.onDestroy();
    }
}
