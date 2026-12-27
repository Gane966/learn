package com.lineclear40.app;

import android.app.Activity;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageInfo;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.os.SystemClock;
import android.widget.Toast;
import android.webkit.JavascriptInterface;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

public class MainActivity extends Activity {

    private WebView web;
    private final Handler ui = new Handler(Looper.getMainLooper());
    private boolean visible = false;
    private String pendingBase = null;      // newer pages downloaded, waiting for a safe moment to switch
    private long lastCheck = 0;

    /** Lets the app hand the current streak to the home-screen widget. */
    static class WidgetBridge {
        private final Context ctx;
        WidgetBridge(Context ctx) { this.ctx = ctx.getApplicationContext(); }

        @JavascriptInterface
        public void updateWidget(String json) {
            ctx.getSharedPreferences(StreakWidget.PREFS, Context.MODE_PRIVATE)
               .edit().putString(StreakWidget.KEY, json).apply();
            StreakWidget.refresh(ctx);
        }

        /** Installed version, so the app can tell when a newer one is available. */
        @JavascriptInterface
        public int getVersionCode() {
            try {
                PackageInfo p = ctx.getPackageManager().getPackageInfo(ctx.getPackageName(), 0);
                return Build.VERSION.SDK_INT >= 28 ? (int) p.getLongVersionCode() : p.versionCode;
            } catch (Exception e) {
                return 0;
            }
        }
    }

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        web = new WebView(this);
        setContentView(web);

        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);   // keeps progress on the phone (and works offline)
        s.setAllowFileAccess(true);
        s.setTextZoom(100);
        web.addJavascriptInterface(new WidgetBridge(this), "LineClearNative");

        web.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                Uri u = request.getUrl();
                if ("file".equals(u.getScheme())) return false;
                startActivity(new Intent(Intent.ACTION_VIEW, u));   // open outside links in the browser
                return true;
            }
        });

        String base = WebUpdater.baseUrl(this);
        if (savedInstanceState != null && base.equals(savedInstanceState.getString("base"))) {
            web.restoreState(savedInstanceState);
        } else {
            web.loadUrl(base + "index.html#today");
        }
    }

    /* ---------- pages update themselves (see WebUpdater) ---------- */

    private void checkForNewPages() {
        long now = SystemClock.elapsedRealtime();
        if (lastCheck != 0 && now - lastCheck < 60_000) return;      // at most once a minute
        lastCheck = now;
        WebUpdater.check(this, newBase -> ui.post(() -> { pendingBase = newBase; trySwitch(); }));
    }

    /** Switches to the new pages unless a test, an exam or an editor is open; then it tries again a little later. */
    private void trySwitch() {
        if (pendingBase == null || web == null || !visible) return;
        web.evaluateJavascript("(window.lcCanReload ? lcCanReload() : true) ? '1' : '0'", r -> {
            if (pendingBase == null) return;
            if ("\"1\"".equals(r)) {
                String base = pendingBase;
                pendingBase = null;
                web.loadUrl(base + pageOf(web.getUrl()));
                Toast.makeText(this, "Line Clear updated to the latest version", Toast.LENGTH_SHORT).show();
            } else {
                ui.postDelayed(this::trySwitch, 5000);
            }
        });
    }

    /** "file:///…/interview.html#day-2" -> "interview.html#day-2" */
    private static String pageOf(String url) {
        if (url == null) return "index.html#today";
        int h = url.indexOf('#');
        String path = h < 0 ? url : url.substring(0, h), hash = h < 0 ? "" : url.substring(h);
        String page = path.substring(path.lastIndexOf('/') + 1);
        if (!page.endsWith(".html")) page = "index.html";
        return page + hash;
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        // Opened from the widget while the app was already running: go to Today (unless a test is open).
        if (web != null) web.evaluateJavascript("if(!window.Z){location.hash='today';}", null);
    }

    // Screen time: stop counting when the app leaves the screen, start again when it comes back.
    @Override
    protected void onPause() {
        visible = false;
        if (web != null) web.evaluateJavascript("window.lcHide&&lcHide()", null);
        super.onPause();
    }

    @Override
    protected void onResume() {
        super.onResume();
        visible = true;
        if (web != null) web.evaluateJavascript("window.lcShow&&lcShow()", null);
        trySwitch();
        checkForNewPages();
    }

    @Override
    protected void onSaveInstanceState(Bundle outState) {
        super.onSaveInstanceState(outState);
        web.saveState(outState);
        outState.putString("base", WebUpdater.baseUrl(this));
    }

    @Override
    public void onBackPressed() {
        // Close dialogs / tests / tabs first; exit only from the Today screen.
        web.evaluateJavascript("(window.appBack && window.appBack()) ? '1' : '0'", result -> {
            if (!"\"1\"".equals(result)) finish();
        });
    }
}
