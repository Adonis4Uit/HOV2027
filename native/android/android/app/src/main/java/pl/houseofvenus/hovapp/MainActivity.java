package pl.houseofvenus.hovapp;

import android.content.Intent;
import android.net.Uri;
import android.os.Bundle;
import android.webkit.ServiceWorkerClient;
import android.webkit.ServiceWorkerController;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebView;
import androidx.browser.customtabs.CustomTabsIntent;
import com.getcapacitor.BridgeActivity;
import com.getcapacitor.BridgeWebViewClient;
import java.util.Arrays;
import java.util.HashSet;
import java.util.List;
import java.util.Set;

/**
 * HOV Venus App: houseofvenus.pl/hovapp in its own window.
 * - Pages of the app (and the few site pages the app needs: sign-in callbacks, password reset) stay inside.
 * - Every other page of the boutique opens in a browser tab, so the app stays the app.
 * - Without internet the pages come from the copy inside the APK (OfflinePack) or from the newer one kept by the page.
 * - Links to houseofvenus.pl/…/hovapp (e-mails, shares) and the sign-in return open inside the app.
 */
public class MainActivity extends BridgeActivity {
    private static final String START = "https://houseofvenus.pl/hovapp";
    private static final Set<String> HOSTS = new HashSet<>(Arrays.asList("houseofvenus.pl", "www.houseofvenus.pl"));
    private static final Set<String> LOCALES = new HashSet<>(Arrays.asList("pl", "en", "it"));
    /** First path parts that always stay in the app (files, the server's routes, Next.js assets). */
    private static final Set<String> ROOTS = new HashSet<>(Arrays.asList("api", "_next", "files", "brand", "media", "payments", "hovapp", "sw.js", "manifest.webmanifest"));
    /** Pages after the language that stay in the app. */
    private static final Set<String> PAGES = new HashSet<>(Arrays.asList("hovapp", "reset-password", "auth"));

    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(HomeWidgetPlugin.class);
        super.onCreate(savedInstanceState);
        final OfflinePack pack = new OfflinePack(getApplicationContext());
        WebView wv = getBridge().getWebView();
        wv.setWebViewClient(new BridgeWebViewClient(getBridge()) {
            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                Uri u = request.getUrl();
                if (request.isForMainFrame() && isSitePage(u)) {
                    openOutside(u);
                    return true;
                }
                return super.shouldOverrideUrlLoading(view, request);
            }

            private long again = 0;

            /** The very first page may be asked before this window is ready to answer from the copy: ask once more. */
            @Override
            public void onReceivedError(WebView view, WebResourceRequest request, WebResourceError error) {
                if (request.isForMainFrame() && pack.opens(request.getUrl()) && System.currentTimeMillis() - again > 5000) {
                    again = System.currentTimeMillis();
                    view.loadUrl(request.getUrl().toString());
                    return;
                }
                super.onReceivedError(view, request, error);
            }

            @Override
            public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
                WebResourceResponse kept = pack.answer(request);
                return kept != null ? kept : super.shouldInterceptRequest(view, request);
            }
        });
        // The page's own worker asks the network too: the same answers for it.
        ServiceWorkerController.getInstance().setServiceWorkerClient(new ServiceWorkerClient() {
            @Override
            public WebResourceResponse shouldInterceptRequest(WebResourceRequest request) {
                WebResourceResponse kept = pack.answer(request);
                return kept != null ? kept : getBridge().getLocalServer().shouldInterceptRequest(request);
            }
        });
        if (pack.opens(Uri.parse(START))) wv.loadUrl(START);
        openLink(getIntent());
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        openLink(intent);
    }

    /** An App Link (or a shared link) to the app: load it in the app's window. */
    private void openLink(Intent intent) {
        if (intent == null || intent.getData() == null) return;
        Uri u = intent.getData();
        if (!"https".equals(u.getScheme()) || !HOSTS.contains(u.getHost())) return;
        final String url = u.toString();
        WebView wv = getBridge().getWebView();
        wv.postDelayed(() -> wv.loadUrl(url), 250);
    }

    /** A page of the boutique (not of the app). */
    static boolean isSitePage(Uri u) {
        if (u == null || u.getHost() == null || !HOSTS.contains(u.getHost())) return false;
        List<String> p = u.getPathSegments();
        if (p.isEmpty()) return true;
        String first = p.get(0);
        if (ROOTS.contains(first)) return false;
        if (LOCALES.contains(first)) return p.size() < 2 || !PAGES.contains(p.get(1));
        return true;
    }

    private void openOutside(Uri u) {
        try {
            new CustomTabsIntent.Builder().setShowTitle(true).build().launchUrl(this, u);
        } catch (Exception e) {
            try { startActivity(new Intent(Intent.ACTION_VIEW, u)); } catch (Exception ignored) { }
        }
    }
}
