package im.coven.android;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

/** The phone was started or the app updated, or it is time to look after the connection. */
public final class Woken extends BroadcastReceiver {
    @Override public void onReceive(Context c, Intent why) { if (why.getAction() == null) Rest.alarmed(c); else Rest.start(c); }
}
