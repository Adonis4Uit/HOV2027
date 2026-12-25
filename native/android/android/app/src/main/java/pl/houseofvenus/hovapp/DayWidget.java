package pl.houseofvenus.hovapp;

import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.BroadcastReceiver;
import android.content.Context;

/** Card and Moon of the day on the home screen: see HomeWidgets. */
public class DayWidget extends AppWidgetProvider {
    @Override
    public void onUpdate(Context c, AppWidgetManager m, int[] ids) {
        final BroadcastReceiver.PendingResult r = goAsync();
        final Context app = c.getApplicationContext();
        new Thread(() -> {
            try { HomeWidgets.refresh(app); } finally { r.finish(); }
        }).start();
    }
}
