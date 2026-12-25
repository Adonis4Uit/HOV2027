package pl.houseofvenus.hovapp;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.graphics.Canvas;
import android.graphics.Color;
import android.graphics.Paint;
import android.graphics.Path;
import android.graphics.RectF;
import android.net.Uri;
import android.util.Log;
import android.view.View;
import android.widget.RemoteViews;
import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.text.SimpleDateFormat;
import java.util.Arrays;
import java.util.Date;
import java.util.HashSet;
import java.util.Locale;
import java.util.Set;
import java.util.TimeZone;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

/**
 * The widgets of the home screen (1.0.4, D35): «Card and Moon of the day» and «Moon of the day».
 * The site gives, once every few days, the names of the 22 cards and the Moon of the next two weeks (/api/hovapp/widget); which card is today's is
 * worked out here (twin of apps/web/src/lib/day-card.ts), so the date of birth never leaves the phone and the widget goes on without a network.
 */
final class HomeWidgets {
    private static final String TAG = "HomeWidgets", PREFS = "hov_widget", SITE = "https://houseofvenus.pl";
    private static final long FRESH = 2L * 24 * 3600_000;
    private static final Set<String> LANGS = new HashSet<>(Arrays.asList("pl", "en", "it"));

    private HomeWidgets() { }

    static SharedPreferences prefs(Context c) { return c.getSharedPreferences(PREFS, Context.MODE_PRIVATE); }

    static String lang(Context c) {
        String l = prefs(c).getString("lang", "");
        if (LANGS.contains(l)) return l;
        String phone = Locale.getDefault().getLanguage();
        return LANGS.contains(phone) ? phone : "en";
    }

    /** The card of the day, 1–22: the same number the page shows (day in UTC, seed = date of birth or «guest»). */
    static int card(String day, String seed) {
        int h = 0x811C9DC5;
        String s = day + "|" + seed;
        for (int i = 0; i < s.length(); i++) h = (h ^ s.charAt(i)) * 16777619;
        return (int) (Math.abs((long) h) % 22) + 1;
    }

    static String today() {
        SimpleDateFormat f = new SimpleDateFormat("yyyy-MM-dd", Locale.US);
        f.setTimeZone(TimeZone.getTimeZone("UTC"));
        return f.format(new Date());
    }

    static int[] ids(Context c, Class<?> kind) { return AppWidgetManager.getInstance(c).getAppWidgetIds(new ComponentName(c, kind)); }

    /** Draws every widget with what the phone has; then, with a network, brings what is missing and draws again. Never on the main thread. */
    static void refresh(Context c) {
        if (ids(c, DayWidget.class).length + ids(c, MoonWidget.class).length == 0) return;
        draw(c);
        boolean changed = fetchTexts(c);
        if (ids(c, DayWidget.class).length > 0) changed |= fetchCard(c);
        if (changed) draw(c);
    }

    private static JSONObject texts(Context c) {
        try { return new JSONObject(prefs(c).getString("texts", "{}")); } catch (JSONException e) { return new JSONObject(); }
    }

    private static File picture(Context c, int n) {
        String deck = prefs(c).getString("deck", "");
        return new File(c.getCacheDir(), "widget-card-" + n + "-" + deck.replaceAll("[^a-z0-9-]", "") + ".img");
    }

    private static boolean fetchTexts(Context c) {
        SharedPreferences p = prefs(c);
        String l = lang(c), key = l + "|" + p.getString("deck", "");
        if (key.equals(p.getString("textsKey", "")) && System.currentTimeMillis() - p.getLong("textsAt", 0) < FRESH) return false;
        try {
            String body = new String(get(SITE + "/api/hovapp/widget?l=" + l + "&d=" + Uri.encode(p.getString("deck", ""))), StandardCharsets.UTF_8);
            new JSONObject(body).getJSONArray("moon");
            p.edit().putString("texts", body).putString("textsKey", key).putLong("textsAt", System.currentTimeMillis()).apply();
            return true;
        } catch (IOException | JSONException e) {
            Log.i(TAG, "texts later: " + e.getMessage());
            return false;
        }
    }

    private static boolean fetchCard(Context c) {
        SharedPreferences p = prefs(c);
        int n = card(today(), p.getString("seed", "guest"));
        File f = picture(c, n);
        if (f.exists() && f.length() > 0) return false;
        try {
            byte[] img = get(SITE + "/api/hovapp/card/image?v=card&n=" + n + "&d=" + Uri.encode(p.getString("deck", "")));
            if (BitmapFactory.decodeByteArray(img, 0, img.length) == null) return false;
            File[] old = c.getCacheDir().listFiles((dir, name) -> name.startsWith("widget-card-"));
            if (old != null && old.length > 6) for (File o : old) if (!o.delete()) Log.i(TAG, "kept " + o.getName());
            try (FileOutputStream out = new FileOutputStream(f)) { out.write(img); }
            return true;
        } catch (IOException e) {
            Log.i(TAG, "picture later: " + e.getMessage());
            return false;
        }
    }

    private static byte[] get(String url) throws IOException {
        HttpURLConnection h = (HttpURLConnection) new URL(url).openConnection();
        h.setConnectTimeout(3500);
        h.setReadTimeout(4000);
        try {
            if (h.getResponseCode() != 200) throw new IOException("answer " + h.getResponseCode());
            try (InputStream in = h.getInputStream(); ByteArrayOutputStream out = new ByteArrayOutputStream()) {
                byte[] b = new byte[16384];
                int k;
                while ((k = in.read(b)) > 0) {
                    out.write(b, 0, k);
                    if (out.size() > 4_000_000) throw new IOException("too big");
                }
                return out.toByteArray();
            }
        } finally {
            h.disconnect();
        }
    }

    private static void draw(Context c) {
        AppWidgetManager m = AppWidgetManager.getInstance(c);
        JSONObject t = texts(c), moon = moonNow(t.optJSONArray("moon"));
        String l = lang(c);
        PendingIntent open = PendingIntent.getActivity(c, 7, new Intent(Intent.ACTION_VIEW, Uri.parse(SITE + "/" + l + "/hovapp/widget"), c, MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK), PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        String date = new SimpleDateFormat("EEE d MMMM", new Locale(l)).format(new Date());

        int[] days = ids(c, DayWidget.class), moons = ids(c, MoonWidget.class);
        if (days.length > 0) {
            int n = card(today(), prefs(c).getString("seed", "guest"));
            JSONArray cards = t.optJSONArray("cards");
            JSONObject a = cards == null ? null : cards.optJSONObject(n - 1);
            RemoteViews v = new RemoteViews(c.getPackageName(), R.layout.widget_day);
            v.setTextViewText(R.id.w_date, date);
            v.setTextViewText(R.id.w_title, a == null ? c.getString(R.string.widget_wait) : a.optString("t"));
            v.setTextViewText(R.id.w_words, a == null ? "" : a.optString("w"));
            Bitmap b = small(picture(c, n), 260, 400);
            if (b != null) v.setImageViewBitmap(R.id.w_card, b);
            v.setViewVisibility(R.id.w_card, b == null ? View.GONE : View.VISIBLE);
            moonInto(v, moon, 72);
            v.setOnClickPendingIntent(R.id.w_root, open);
            m.updateAppWidget(days, v);
        }
        if (moons.length > 0) {
            RemoteViews v = new RemoteViews(c.getPackageName(), R.layout.widget_moon);
            moonInto(v, moon, 180);
            v.setOnClickPendingIntent(R.id.w_root, open);
            m.updateAppWidget(moons, v);
        }
    }

    private static void moonInto(RemoteViews v, JSONObject moon, int px) {
        v.setViewVisibility(R.id.w_moon, moon == null ? View.INVISIBLE : View.VISIBLE);
        if (moon == null) return;
        v.setImageViewBitmap(R.id.w_moon, disc(moon.optDouble("a", 0), px));
        v.setTextViewText(R.id.w_sign, moon.optString("s"));
        v.setTextViewText(R.id.w_phase, moon.optString("p"));
    }

    /** The row of the list that holds now; null when the list has run out (weeks without a network). */
    private static JSONObject moonNow(JSONArray list) {
        if (list == null) return null;
        long now = System.currentTimeMillis();
        JSONObject best = null;
        for (int i = 0; i < list.length(); i++) {
            JSONObject r = list.optJSONObject(i);
            if (r == null || r.optLong("t") > now) break;
            best = r;
        }
        return best != null && now - best.optLong("t") < 13L * 3600_000 ? best : null;
    }

    /** The Moon as it looks from the northern half of the Earth: `angle` 0 new, 90 first quarter, 180 full. */
    static Bitmap disc(double angle, int px) {
        Bitmap b = Bitmap.createBitmap(px, px, Bitmap.Config.ARGB_8888);
        Canvas k = new Canvas(b);
        float r = px / 2f - 2, m = px / 2f;
        Paint dark = new Paint(Paint.ANTI_ALIAS_FLAG), light = new Paint(Paint.ANTI_ALIAS_FLAG), rim = new Paint(Paint.ANTI_ALIAS_FLAG);
        dark.setColor(Color.parseColor("#3A2A3C"));
        light.setColor(Color.parseColor("#F4E7CF"));
        rim.setStyle(Paint.Style.STROKE);
        rim.setStrokeWidth(Math.max(1f, px / 90f));
        rim.setColor(Color.parseColor("#88C9A46A"));
        k.drawCircle(m, m, r, dark);
        double a = ((angle % 360) + 360) % 360;
        boolean waxing = a <= 180;
        float half = (float) (Math.cos(Math.toRadians(a)) * r); // from +r (new) through 0 (quarter) to −r (full)
        RectF full = new RectF(m - r, m - r, m + r, m + r), in = new RectF(m - Math.max(0.1f, Math.abs(half)), m - r, m + Math.max(0.1f, Math.abs(half)), m + r);
        Path p = new Path();
        // The lit limb: right half while it grows, left half while it wanes; then back along the terminator.
        p.addArc(full, waxing ? -90 : 90, 180);
        boolean crescent = half > 0;
        p.arcTo(in, waxing ? 90 : 270, crescent ? -180 : 180);
        p.close();
        k.drawPath(p, light);
        k.drawCircle(m, m, r, rim);
        return b;
    }

    private static Bitmap small(File f, int w, int h) {
        if (!f.exists()) return null;
        BitmapFactory.Options o = new BitmapFactory.Options();
        o.inJustDecodeBounds = true;
        BitmapFactory.decodeFile(f.getPath(), o);
        int s = 1;
        while (o.outWidth / (s * 2) >= w && o.outHeight / (s * 2) >= h) s *= 2;
        o.inJustDecodeBounds = false;
        o.inSampleSize = s;
        return BitmapFactory.decodeFile(f.getPath(), o);
    }
}
