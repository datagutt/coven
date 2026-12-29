package im.coven.android;

import android.app.Activity;
import android.content.ComponentName;
import android.content.Intent;
import android.content.ServiceConnection;
import android.content.res.Configuration;
import android.net.ConnectivityManager;
import android.net.Network;
import android.os.Build;
import android.os.Bundle;
import android.os.IBinder;
import android.provider.Settings;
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
        // When Android brings an old window back it repeats what that was opened with.
        try { Os.setenv("COVEN_LINK", state == null ? link(getIntent()) : "", true); } catch (android.system.ErrnoException no) { throw new RuntimeException(no); }
        // Opened by a notification.
        try { Os.setenv("COVEN_GO", Long.toString(state == null ? getIntent().getLongExtra("channel", 0) : 0), true); } catch (android.system.ErrnoException no) { throw new RuntimeException(no); }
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

    @Override protected void onNewIntent(Intent now) {
        super.onNewIntent(now);
        if (now.hasExtra("channel")) Phone.go(now.getLongExtra("channel", 0));
        String link = link(now);
        if (!link.isEmpty()) Phone.open(link);
    }

    /** The link to a server that the app was opened with, or "". A build for testing also takes it from adb, as typing one is slow. */
    private String link(Intent now) {
        String all = now.getDataString();
        if (all != null && all.startsWith("coven://")) return all.substring(8);
        String given = (getApplicationInfo().flags & android.content.pm.ApplicationInfo.FLAG_DEBUGGABLE) != 0 ? now.getStringExtra("link") : null;
        return given == null ? "" : given;
    }

    private Network net;

    private final ConnectivityManager.NetworkCallback nets = new ConnectivityManager.NetworkCallback() {
        @Override public void onAvailable(Network now) {
            // The first is the one the app started with.
            if (net != null && !net.equals(now)) Phone.awake();
            net = now;
        }
    };

    /** While this holds on to the service, it leaves the connection to the window. */
    private final ServiceConnection hand = new ServiceConnection() {
        @Override public void onServiceConnected(ComponentName which, IBinder with) {}
        // Its process ended. Should Android start it again, it must know that the window is here.
        @Override public void onServiceDisconnected(ComponentName which) { unbindService(this); take(); }
    };

    // Without a flag that would start it: it runs only when the user wants notifications.
    private void take() { bindService(new Intent(this, Rest.class), hand, 0); }

    @Override protected void onStart() {
        super.onStart();
        Phone.awake();
        take();
        Rest.start(this);
        getSystemService(ConnectivityManager.class).registerDefaultNetworkCallback(nets);
    }

    @Override protected void onStop() {
        getSystemService(ConnectivityManager.class).unregisterNetworkCallback(nets);
        net = null;
        Phone.left();
        unbindService(hand);
        super.onStop();
    }

    // ---- The switch for notifications

    void rest(int what) {
        if (what == 2) { startActivity(new Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS).putExtra(Settings.EXTRA_APP_PACKAGE, getPackageName())); return; }
        // What was bound to a service that ended isn't bound to the next.
        if (what == 1) { unbindService(hand); take(); }
        Rest.turn(this, what == 1);
        // Android asks at most twice, and then says no by itself.
        if (what == 1 && Build.VERSION.SDK_INT >= 33 && !Rest.allowed(this)) requestPermissions(new String[] {"android.permission.POST_NOTIFICATIONS"}, 1);
        Phone.later(0);
    }

    @Override public void onRequestPermissionsResult(int code, String[] what, int[] how) {
        super.onRequestPermissionsResult(code, what, how);
        Rest.start(this);
        Phone.later(0);
    }

    @Override protected void onDestroy() {
        Phone.view = null;
        super.onDestroy();
    }
}
