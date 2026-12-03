package com.lineclear40.app;

import android.app.Activity;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageInfo;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.webkit.JavascriptInterface;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

public class MainActivity extends Activity {

    private WebView web;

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

        if (savedInstanceState != null) {
            web.restoreState(savedInstanceState);
        } else {
            web.loadUrl("file:///android_asset/index.html#today");
        }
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
        if (web != null) web.evaluateJavascript("window.lcHide&&lcHide()", null);
        super.onPause();
    }

    @Override
    protected void onResume() {
        super.onResume();
        if (web != null) web.evaluateJavascript("window.lcShow&&lcShow()", null);
    }

    @Override
    protected void onSaveInstanceState(Bundle outState) {
        super.onSaveInstanceState(outState);
        web.saveState(outState);
    }

    @Override
    public void onBackPressed() {
        // Close dialogs / tests / tabs first; exit only from the Today screen.
        web.evaluateJavascript("(window.appBack && window.appBack()) ? '1' : '0'", result -> {
            if (!"\"1\"".equals(result)) finish();
        });
    }
}
