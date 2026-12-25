package im.coven.android;

import android.app.AlarmManager;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.RemoteInput;
import android.app.Service;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.net.ConnectivityManager;
import android.net.Network;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.os.IBinder;
import android.os.Looper;
import android.os.PowerManager;
import android.os.SystemClock;
import android.service.notification.StatusBarNotification;
import android.system.Os;
import android.util.Log;
import java.io.File;
import java.io.IOException;
import java.nio.charset.StandardCharsets;

/**
 * Notifications while the window isn't on screen. It runs in a process of its own (see the manifest), which has no
 * window and stays small, and lives on when the app is swiped away. The window binds to it while it is on screen,
 * and then it keeps no connection. What it hears and shows is decided in rest.blood; this is what that needs of Android.
 */
public final class Rest extends Service {
    // rest.blood has the same.
    private static final int HERE = 1, AWAY = 2, NETWORK = 3, ALARM = 4, ANSWER = 5, GONE = 6, THERE = 7, STOP = 8;
    /** The ids of notifications; those about a channel also have its number for a tag. */
    private static final int LASTING = 1, MESSAGE = 2, UNSENT = 3;
    /** Notification.FLAG_LIFETIME_EXTENDED_BY_DIRECT_REPLY, which came with Android 15. */
    private static final int ANSWERED = 1 << 16;
    private static final String MESSAGES = "messages", QUIET = "connection";
    /** Longer than anything takes that must not be interrupted: dialling, with looking up the address. */
    private static final long HOLD_MS = 45000;

    private static Rest me;
    private static NotificationManager board;
    private static PowerManager.WakeLock lock;
    private static String said = "Connecting…";
    private static boolean begun;

    private static native void begin();
    private static native void tell(int what, long channel, long seq, long more, byte[] text);

    // ---- The switch, also for the window's process

    private static File mark(Context c) { return new File(c.getFilesDir(), "rest"); }

    static boolean on(Context c) { return mark(c).exists(); }

    static boolean allowed(Context c) { return c.getSystemService(NotificationManager.class).areNotificationsEnabled(); }

    static void turn(Context c, boolean on) {
        try { if (on) mark(c).createNewFile(); else mark(c).delete(); } catch (IOException no) { Log.w("coven", "the switch", no); }
        // Else Android would start a process for it whenever the phone starts.
        c.getPackageManager().setComponentEnabledSetting(new ComponentName(c, Woken.class), on ? PackageManager.COMPONENT_ENABLED_STATE_ENABLED : PackageManager.COMPONENT_ENABLED_STATE_DEFAULT, PackageManager.DONT_KILL_APP);
        if (on) start(c); else c.stopService(new Intent(c, Rest.class));
    }

    /** Starts it if it is to run. Android refuses that at some times; then the next one is when the app is opened. */
    static void start(Context c) {
        if (!on(c) || !allowed(c)) return;
        try { c.startForegroundService(new Intent(c, Rest.class)); } catch (IllegalStateException no) { Log.w("coven", "not now", no); }
    }

    /** The window shows a channel, so there is nothing left to tell of it. */
    static void seen(Context c, long channel) {
        NotificationManager n = c.getSystemService(NotificationManager.class);
        for (StatusBarNotification s : n.getActiveNotifications()) if (s.getId() == MESSAGE && Long.toString(channel).equals(s.getTag())) {
            n.cancel(s.getTag(), MESSAGE);
            try { c.startService(new Intent(c, Rest.class).setAction("gone").putExtra("channel", channel)); } catch (IllegalStateException no) { Log.w("coven", "not now", no); }
        }
    }

    // ---- Its life

    private final ConnectivityManager.NetworkCallback nets = new ConnectivityManager.NetworkCallback() {
        @Override public void onAvailable(Network now) { hold(true); tell(NETWORK, 0, now.getNetworkHandle(), 0, null); }
        @Override public void onLost(Network old) { tell(NETWORK, 0, 0, 0, null); }
    };

    @Override public void onCreate() {
        super.onCreate();
        me = this;
        board = getSystemService(NotificationManager.class);
        lock = getSystemService(PowerManager.class).newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "coven:rest");
        lock.setReferenceCounted(false);
        NotificationChannel quiet = new NotificationChannel(QUIET, "Connection", NotificationManager.IMPORTANCE_LOW);
        quiet.setDescription("Android wants this one while Coven listens for messages. You can turn it off.");
        quiet.setShowBadge(false);
        board.createNotificationChannel(quiet);
        board.createNotificationChannel(new NotificationChannel(MESSAGES, "Messages", NotificationManager.IMPORTANCE_HIGH));
        try { Os.setenv("COVEN_HOME", getFilesDir().getPath(), true); } catch (android.system.ErrnoException no) { throw new RuntimeException(no); }
        System.loadLibrary("coven");
    }

    /** Lets the connection begin, once it is known whether the window is on screen. */
    private void ready() {
        if (begun) return;
        begun = true;
        // These are from before Android stopped the process.
        for (StatusBarNotification s : board.getActiveNotifications()) if (s.getId() == MESSAGE) {
            Bundle x = s.getNotification().extras;
            tell(THERE, x.getLong("coven.channel"), x.getLong("coven.seq"), x.getLong("coven.unread"), null);
        }
        getSystemService(ConnectivityManager.class).registerDefaultNetworkCallback(nets);
        begin();
    }

    @Override public int onStartCommand(Intent asked, int flags, int id) {
        // Android ends the app if it doesn't hear this soon after `startForegroundService`.
        try { startForeground(LASTING, lasting()); } catch (IllegalStateException no) { Log.w("coven", "not in the foreground", no); }
        if (!on(this) || !allowed(this)) { stopForeground(STOP_FOREGROUND_REMOVE); stopSelf(); return START_NOT_STICKY; }
        ready();
        String what = asked == null ? null : asked.getAction();
        if (what == null) return START_STICKY;
        long channel = asked.getLongExtra("channel", 0);
        if (what.equals("gone")) tell(GONE, channel, 0, 0, null);
        Bundle words = RemoteInput.getResultsFromIntent(asked);
        if (what.equals("answer") && words != null && words.getCharSequence("words") != null) {
            String text = asked.getStringExtra("before") + words.getCharSequence("words");
            hold(true);
            tell(ANSWER, channel, asked.getLongExtra("seq", 0), asked.getLongExtra("answers", 0), text.getBytes(StandardCharsets.UTF_8));
        }
        return START_STICKY;
    }

    @Override public IBinder onBind(Intent from) { tell(HERE, 0, 0, 0, null); return new android.os.Binder(); }
    @Override public void onRebind(Intent from) { tell(HERE, 0, 0, 0, null); }
    // Also when the window's process dies.
    @Override public boolean onUnbind(Intent from) { hold(true); tell(AWAY, 0, 0, 0, null); return true; }

    /** The process goes too, once the thread has kept what it must. */
    @Override public void onDestroy() {
        if (!on(this)) board.cancelAll();
        if (begun) { getSystemService(ConnectivityManager.class).unregisterNetworkCallback(nets); tell(STOP, 0, 0, 0, null); }
        super.onDestroy();
    }

    /** Android's alarm, which has the phone awake only until `onReceive` returns. */
    static void alarmed(Context c) { if (begun) { hold(true); tell(ALARM, 0, 0, 0, null); } else start(c); }

    // ---- What the thread asks. Called from there.

    static void hold(boolean on) { if (on) lock.acquire(HOLD_MS); else if (lock.isHeld()) lock.release(); }

    static void alarm(long ms) {
        AlarmManager a = me.getSystemService(AlarmManager.class);
        PendingIntent to = PendingIntent.getBroadcast(me, 0, new Intent(me, Woken.class), PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        if (ms > 0) a.setAndAllowWhileIdle(AlarmManager.ELAPSED_REALTIME_WAKEUP, SystemClock.elapsedRealtime() + ms, to); else a.cancel(to);
    }

    static void line(byte[] text) {
        said = new String(text, StandardCharsets.UTF_8);
        board.notify(LASTING, me.lasting());
    }

    static void drop(long channel) {
        long seq = renew(channel);
        if (seq == 0) { board.cancel(Long.toString(channel), MESSAGE); return; }
        // One that was answered stays when it is taken away, on newer Androids, until it was shown anew, and that
        // takes a moment. By then there may be a newer message, which must stay.
        new Handler(Looper.getMainLooper()).postDelayed(() -> {
            StatusBarNotification s = shown(channel);
            if (s != null && s.getNotification().extras.getLong("coven.seq") == seq) board.cancel(s.getTag(), MESSAGE);
        }, 500);
    }

    private static StatusBarNotification shown(long channel) {
        for (StatusBarNotification s : board.getActiveNotifications()) if (s.getId() == MESSAGE && Long.toString(channel).equals(s.getTag())) return s;
        return null;
    }

    /** Shows the one of a channel again if it was answered, which also empties its field, and returns its message. Else 0. */
    private static long renew(long channel) {
        StatusBarNotification s = shown(channel);
        if (s == null) return 0;
        Notification n = s.getNotification();
        if ((n.flags & ANSWERED) == 0 && !n.extras.containsKey(Notification.EXTRA_REMOTE_INPUT_HISTORY)) return 0;
        n.flags = n.flags & ~ANSWERED | Notification.FLAG_ONLY_ALERT_ONCE;
        board.notify(s.getTag(), MESSAGE, n);
        return n.extras.getLong("coven.seq");
    }

    static void show(long channel, long seq, long unread, long answers, boolean loud, boolean can, byte[] title, byte[] text, byte[] before) {
        String words = new String(text, StandardCharsets.UTF_8);
        Bundle keep = new Bundle();
        keep.putLong("coven.channel", channel);
        keep.putLong("coven.seq", seq);
        keep.putLong("coven.unread", unread);
        Notification.Builder b = me.about(channel).setContentTitle(new String(title, StandardCharsets.UTF_8)).setContentText(words)
            .setStyle(new Notification.BigTextStyle().bigText(words)).setCategory(Notification.CATEGORY_MESSAGE).addExtras(keep)
            .setDeleteIntent(me.does("gone", channel, new Intent(), PendingIntent.FLAG_IMMUTABLE));
        if (unread > 1) b.setSubText("and " + (unread - 1) + " more before it");
        // One that belongs to a group whose summary is to make the sound makes none.
        if (!loud) b.setGroup("quiet").setGroupAlertBehavior(Notification.GROUP_ALERT_SUMMARY);
        if (can) {
            Intent answer = new Intent().putExtra("seq", seq).putExtra("answers", answers).putExtra("before", new String(before, StandardCharsets.UTF_8));
            // Android puts the words in, so it must be able to change it.
            PendingIntent to = me.does("answer", channel, answer, Build.VERSION.SDK_INT >= 31 ? PendingIntent.FLAG_MUTABLE : 0);
            b.addAction(new Notification.Action.Builder(null, "Reply", to).addRemoteInput(new RemoteInput.Builder("words").setLabel("Message").build()).setAllowGeneratedReplies(false).build());
        }
        board.notify(Long.toString(channel), MESSAGE, b.build());
    }

    static void unsent(long channel, byte[] text, byte[] why) {
        String words = new String(text, StandardCharsets.UTF_8), reason = new String(why, StandardCharsets.UTF_8);
        String all = words.isEmpty() ? reason : reason + "\n" + words;
        board.notify(Long.toString(channel), UNSENT, me.about(channel).setContentTitle("Not sent").setContentText(reason).setStyle(new Notification.BigTextStyle().bigText(all)).build());
        // The field of the one that was answered waits until it is shown anew.
        renew(channel);
    }

    // ---- Notifications

    /** By name, as the code isn't built with the numbers of resources. The app's own id may be another than that of its resources. */
    private int icon() { return getResources().getIdentifier("rest", "drawable", getResources().getResourcePackageName(getApplicationInfo().icon)); }

    private PendingIntent opens(long channel) {
        Intent i = new Intent(this, MainActivity.class).setAction(Intent.ACTION_VIEW).setData(Uri.parse("coven:" + channel)).putExtra("channel", channel).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        return PendingIntent.getActivity(this, 0, i, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }

    /** What pressing or putting away a notification sends here. Android tells two apart by action and data. */
    private PendingIntent does(String what, long channel, Intent with, int flags) {
        return PendingIntent.getService(this, 0, with.setClass(this, Rest.class).setAction(what).setData(Uri.parse("coven:" + channel)).putExtra("channel", channel), PendingIntent.FLAG_UPDATE_CURRENT | flags);
    }

    private Notification.Builder about(long channel) {
        return new Notification.Builder(this, MESSAGES).setSmallIcon(icon()).setColor(0xffff6f3c).setContentIntent(opens(channel)).setAutoCancel(true);
    }

    private Notification lasting() {
        Notification.Builder b = new Notification.Builder(this, QUIET).setSmallIcon(icon()).setColor(0xffff6f3c).setContentTitle(said).setContentIntent(opens(0)).setShowWhen(false).setOngoing(true).setVisibility(Notification.VISIBILITY_SECRET).setCategory(Notification.CATEGORY_SERVICE);
        return b.build();
    }
}
