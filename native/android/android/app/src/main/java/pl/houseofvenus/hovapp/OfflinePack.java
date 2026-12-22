package pl.houseofvenus.hovapp;

import android.content.Context;
import android.content.res.AssetManager;
import android.net.ConnectivityManager;
import android.net.Network;
import android.net.NetworkCapabilities;
import android.net.Uri;
import android.util.Log;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.util.HashMap;
import java.util.Locale;
import java.util.Map;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

/**
 * The first copy of the app, inside the APK (assets/pack, made by native/android/pack.mjs).
 * With a network the site always answers (only the program files, whose address changes when they change, are read from
 * here to open faster). Without one the pages, the pictures and the program come from here, unless the newer copy kept
 * by the page itself (the service worker) answers first.
 */
final class OfflinePack {
    private static final String TAG = "OfflinePack";
    private final AssetManager assets;
    private final ConnectivityManager net;
    private final JSONObject docs;
    private final JSONObject files;

    OfflinePack(Context c) {
        assets = c.getAssets();
        net = (ConnectivityManager) c.getSystemService(Context.CONNECTIVITY_SERVICE);
        JSONObject d = new JSONObject(), f = new JSONObject();
        try {
            JSONObject index = new JSONObject(read("pack/index.json"));
            d = index.getJSONObject("docs");
            f = index.getJSONObject("files");
        } catch (IOException | JSONException e) {
            Log.i(TAG, "no copy inside this APK");
        }
        docs = d;
        files = f;
    }

    /** The answer from the copy, or null: then the request goes its ordinary way. */
    WebResourceResponse answer(WebResourceRequest r) {
        try {
            Uri u = r.getUrl();
            if (files.length() == 0 || u == null || u.getPath() == null || !"GET".equals(r.getMethod())) return null;
            String host = u.getHost() == null ? "" : u.getHost();
            boolean own = host.equals("houseofvenus.pl") || host.equals("www.houseofvenus.pl");
            String path = u.getPath();
            if (own && path.startsWith("/_next/static/")) {
                WebResourceResponse hit = file(path);
                if (hit != null) return hit;
            }
            if (online()) return null;
            if (!own) return host.endsWith(".supabase.co") ? file(light("https://" + host + path)) : null;
            if (path.equals("/_next/image")) {
                String q = u.getQueryParameter("url");
                if (q == null) return null;
                return picture(q.replaceFirst("^https://(www\\.)?houseofvenus\\.pl(?=/)", ""));
            }
            // Only whole pages: the data Next asks for while moving between pages must fail, so the page is opened.
            if (path.matches("^(/(pl|en|it))?/hovapp(/.*)?$")) return u.getQueryParameter("_rsc") == null ? page(path) : null;
            return picture(path);
        } catch (RuntimeException e) {
            return null;
        }
    }

    /** No network, and the copy has this page. */
    boolean opens(Uri u) {
        if (files.length() == 0 || u == null || u.getPath() == null || online()) return false;
        String p = u.getPath();
        return p.startsWith("/hovapp") || docs.has(p.length() > 1 && p.endsWith("/") ? p.substring(0, p.length() - 1) : p);
    }

    private boolean online() {
        if (net == null) return true;
        Network n = net.getActiveNetwork();
        if (n == null) return false;
        NetworkCapabilities c = net.getNetworkCapabilities(n);
        return c == null || c.hasCapability(NetworkCapabilities.NET_CAPABILITY_INTERNET);
    }

    private static String light(String address) {
        return "/__img?u=" + js(address);
    }

    /** The same as JavaScript's encodeURIComponent, which wrote the index. */
    private static String js(String s) {
        return Uri.encode(s, "!'()*");
    }

    private WebResourceResponse picture(String path) {
        for (String p : new String[] { path, path.replace("/hd/", "/") }) {
            WebResourceResponse hit = file(light(p));
            if (hit == null) hit = file(p);
            if (hit != null) return hit;
        }
        return null;
    }

    private WebResourceResponse page(String path) {
        String p = path.length() > 1 && path.endsWith("/") ? path.substring(0, path.length() - 1) : path;
        if (p.startsWith("/hovapp")) {
            String l = Locale.getDefault().getLanguage();
            String to = "/" + (l.equals("en") || l.equals("it") ? l : "pl") + p;
            return html("<!doctype html><meta charset=utf-8><style>html{background:#0a0710}</style><script>location.replace(" + JSONObject.quote(to) + ")</script>");
        }
        String f = docs.optString(p, "");
        if (f.isEmpty()) return null;
        try {
            return new WebResourceResponse("text/html", "utf-8", 200, "OK", headers(false), assets.open("pack/" + f));
        } catch (IOException e) {
            return null;
        }
    }

    private WebResourceResponse file(String key) {
        JSONArray x = files.optJSONArray(key);
        if (x == null) return null;
        try {
            return new WebResourceResponse(x.optString(1, "application/octet-stream"), null, 200, "OK", headers(true), assets.open("pack/" + x.optString(0)));
        } catch (IOException e) {
            return null;
        }
    }

    private static WebResourceResponse html(String s) {
        return new WebResourceResponse("text/html", "utf-8", 200, "OK", headers(false), new ByteArrayInputStream(s.getBytes(StandardCharsets.UTF_8)));
    }

    private static Map<String, String> headers(boolean keep) {
        Map<String, String> h = new HashMap<>();
        h.put("Cache-Control", keep ? "public, max-age=31536000, immutable" : "no-store");
        h.put("Access-Control-Allow-Origin", "*");
        return h;
    }

    private String read(String name) throws IOException {
        try (InputStream in = assets.open(name); ByteArrayOutputStream out = new ByteArrayOutputStream()) {
            byte[] b = new byte[16384];
            for (int n; (n = in.read(b)) > 0; ) out.write(b, 0, n);
            return out.toString("UTF-8");
        }
    }
}
