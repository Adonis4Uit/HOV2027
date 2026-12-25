package pl.houseofvenus.hovapp;

import android.appwidget.AppWidgetManager;
import android.content.ComponentName;
import android.content.Context;
import android.content.SharedPreferences;
import android.os.Build;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/** The page tells the widgets the language, the deck and the seed of the card of the day, and asks Android to put one on the home screen. */
@CapacitorPlugin(name = "HomeWidget")
public class HomeWidgetPlugin extends Plugin {
    @PluginMethod
    public void set(PluginCall call) {
        Context c = getContext().getApplicationContext();
        String seed = call.getString("seed", "guest"), lang = call.getString("lang", ""), deck = call.getString("deck", "");
        SharedPreferences p = HomeWidgets.prefs(c);
        boolean same = seed.equals(p.getString("seed", "guest")) && lang.equals(p.getString("lang", "")) && deck.equals(p.getString("deck", ""));
        if (!same) p.edit().putString("seed", seed).putString("lang", lang).putString("deck", deck).apply();
        new Thread(() -> HomeWidgets.refresh(c)).start();
        call.resolve();
    }

    @PluginMethod
    public void state(PluginCall call) {
        Context c = getContext();
        JSObject o = new JSObject();
        o.put("pin", Build.VERSION.SDK_INT >= 26 && AppWidgetManager.getInstance(c).isRequestPinAppWidgetSupported());
        o.put("day", HomeWidgets.ids(c, DayWidget.class).length);
        o.put("moon", HomeWidgets.ids(c, MoonWidget.class).length);
        call.resolve(o);
    }

    @PluginMethod
    public void pin(PluginCall call) {
        Context c = getContext();
        if (Build.VERSION.SDK_INT < 26 || !AppWidgetManager.getInstance(c).isRequestPinAppWidgetSupported()) { call.reject("no"); return; }
        Class<?> kind = "moon".equals(call.getString("kind")) ? MoonWidget.class : DayWidget.class;
        if (AppWidgetManager.getInstance(c).requestPinAppWidget(new ComponentName(c, kind), null, null)) call.resolve(); else call.reject("no");
    }
}
