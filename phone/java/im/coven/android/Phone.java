package im.coven.android;

import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.ClipData;
import android.content.ClipboardManager;
import android.content.Context;
import android.content.Intent;
import android.content.res.Configuration;
import android.graphics.Bitmap;
import android.graphics.Canvas;
import android.graphics.Paint;
import android.graphics.Rect;
import android.net.Uri;
import android.os.Build;
import android.os.Handler;
import android.os.Looper;
import android.view.HapticFeedbackConstants;
import android.view.View;
import android.view.WindowInsetsController;
import android.widget.Toast;
import java.nio.ByteBuffer;
import java.nio.ByteOrder;
import java.nio.charset.StandardCharsets;
import java.util.Locale;
import org.bloodlang.ui.BloodView;

/** What the app's own code (phone.c) asks of Android. Called from any thread. */
final class Phone {
    private static final int NEWS = 1, AWAKE = 2, LEFT = 3, GO = 4, OPEN = 5;
    private static final Handler main = new Handler(Looper.getMainLooper());
    private static final Runnable frame = () -> { BloodView v = Phone.view; if (v != null) v.requestFrame(); };
    static volatile BloodView view;
    private static volatile boolean dark = true;

    /** By name, as the code isn't built with the numbers of resources. The app's own id may be another than that of its resources. */
    static int resource(Context c, String name, String kind) { return c.getResources().getIdentifier(name, kind, c.getResources().getResourcePackageName(c.getApplicationInfo().icon)); }

    /** One of the texts Android shows for us, from res/values/words.xml, in the phone's language. */
    static String word(Context c, String name) { return c.getString(resource(c, name, "string")); }

    /** The phone's language, such as "nb-NO". */
    static byte[] language() { return Locale.getDefault().toLanguageTag().getBytes(StandardCharsets.UTF_8); }

    /** Something came from the server. */
    static void news() {
        BloodView v = view;
        if (v != null) v.postEvent(NEWS, null);
    }

    /** A frame in `ms`, for the next step of a moving emote. Until then nothing is drawn. */
    static void later(long ms) {
        main.removeCallbacks(frame);
        main.postDelayed(frame, ms);
    }

    static boolean dark() { return dark; }

    static void look(Context c) {
        dark = (c.getResources().getConfiguration().uiMode & Configuration.UI_MODE_NIGHT_MASK) != Configuration.UI_MODE_NIGHT_NO;
        news();
    }

    /** Whether the system's own signs must be dark, which depends on the theme. */
    static void bars(boolean dark) {
        BloodView v = view;
        if (v != null) main.post(() -> {
            v.setDarkStatusBarIcons(dark);
            // The buttons below are left to us.
            if (Build.VERSION.SDK_INT >= 30) {
                int light = WindowInsetsController.APPEARANCE_LIGHT_NAVIGATION_BARS;
                WindowInsetsController c = v.getWindowInsetsController();
                if (c != null) c.setSystemBarsAppearance(dark ? light : 0, light);
            } else {
                int light = View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR, now = v.getSystemUiVisibility();
                v.setSystemUiVisibility(dark ? now | light : now & ~light);
            }
        });
    }

    static void open(byte[] url) {
        BloodView v = view;
        if (v != null) main.post(() -> {
            try { v.getContext().startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse(new String(url, StandardCharsets.UTF_8)))); }
            catch (ActivityNotFoundException no) { Toast.makeText(v.getContext(), word(v.getContext(), "no_app"), Toast.LENGTH_SHORT).show(); }
        });
    }

    static void copy(byte[] text) {
        BloodView v = view;
        if (v != null) main.post(() -> {
            v.getContext().getSystemService(ClipboardManager.class).setPrimaryClip(ClipData.newPlainText("Coven", new String(text, StandardCharsets.UTF_8)));
            // From Android 13 on the system says so itself.
            if (Build.VERSION.SDK_INT < 33) Toast.makeText(v.getContext(), word(v.getContext(), "copied"), Toast.LENGTH_SHORT).show();
        });
    }

    static void buzz() {
        BloodView v = view;
        if (v != null) main.post(() -> v.performHapticFeedback(HapticFeedbackConstants.LONG_PRESS));
    }

    /** The first chat is on screen. Android logs how long that took. */
    static void shown() {
        BloodView v = view;
        if (v != null) main.post(() -> ((Activity) v.getContext()).reportFullyDrawn());
    }

    /** The app or the network came back: what was connected may be dead without anybody having said so. */
    static void awake() {
        BloodView v = view;
        if (v != null) v.postEvent(AWAKE, null);
    }

    /** The app isn't on screen any more. */
    static void left() {
        BloodView v = view;
        if (v != null) v.postEvent(LEFT, null);
    }

    /** Goes to a channel, for whoever pressed its notification. */
    static void go(long channel) {
        BloodView v = view;
        if (v != null) v.postEvent(GO, ByteBuffer.allocate(8).order(ByteOrder.LITTLE_ENDIAN).putLong(channel).array());
    }

    /** Shows where a link leads, for whoever pressed it in the browser. */
    static void open(String link) {
        BloodView v = view;
        if (v != null) v.postEvent(OPEN, link.getBytes(StandardCharsets.UTF_8));
    }

    /** Whether there are notifications while the app isn't on screen: 0 for no, 1 for yes, 2 when Android doesn't let them through. */
    static int rests() {
        BloodView v = view;
        if (v == null || !Rest.on(v.getContext())) return 0;
        return Rest.allowed(v.getContext()) ? 1 : 2;
    }

    /** Turns them on (1) or off (0), or opens Android's settings about them (2). */
    static void rest(int what) {
        BloodView v = view;
        if (v != null) main.post(() -> ((MainActivity) v.getContext()).rest(what));
    }

    static void seen(long channel) {
        BloodView v = view;
        if (v != null) Rest.seen(v.getContext(), channel);
    }

    /** An emoji as `side` by `side` RGBA pixels, or null when the phone's font has none. */
    static byte[] emoji(byte[] text, int side) {
        String s = new String(text, StandardCharsets.UTF_8);
        Paint p = new Paint(Paint.ANTI_ALIAS_FLAG | Paint.SUBPIXEL_TEXT_FLAG);
        if (!p.hasGlyph(s)) return null;
        p.setTextSize(side * 0.84f);
        Rect r = new Rect();
        p.getTextBounds(s, 0, s.length(), r);
        if (r.width() <= 0 || r.height() <= 0) return null;
        float most = Math.max(r.width(), r.height());
        if (most > side) { p.setTextSize(p.getTextSize() * side / most); p.getTextBounds(s, 0, s.length(), r); }
        Bitmap b = Bitmap.createBitmap(side, side, Bitmap.Config.ARGB_8888);
        new Canvas(b).drawText(s, (side - r.width()) / 2f - r.left, (side - r.height()) / 2f - r.top, p);
        // Not copyPixelsToBuffer, which has colours multiplied by how solid they are.
        int[] argb = new int[side * side];
        b.getPixels(argb, 0, side, 0, 0, side, side);
        b.recycle();
        ByteBuffer out = ByteBuffer.allocate(argb.length * 4);
        for (int c : argb) out.putInt(c << 8 | c >>> 24);
        return out.array();
    }
}
