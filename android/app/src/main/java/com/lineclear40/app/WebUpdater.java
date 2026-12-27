package com.lineclear40.app;

import android.content.Context;
import android.content.SharedPreferences;
import android.net.Uri;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;

/**
 * Keeps the app's pages up to date without installing a new APK.
 *
 * The APK carries a copy of the pages (assets). Each time the app opens, this asks the server for the list of page
 * files and their SHA-256 hashes (/api/web-manifest), downloads only the files that differ from the copy in use,
 * checks every hash, and writes the full set to a new folder (files/web-<version>). Only when everything is
 * complete and correct does the app switch to that folder, so a failed or half download never breaks the app.
 * Progress is kept: pages in the app's own folder share storage with the bundled pages (both are file:// pages).
 */
final class WebUpdater {
    static final String SERVER = "https://lineclear.onrender.com";
    private static final String PREFS = "web_update";
    private static boolean running = false;

    interface Ready { void onReady(String newBase); }

    private static SharedPreferences prefs(Context c) {
        return c.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
    }

    /** Folder with the newest downloaded pages, or null to use the pages inside the APK. */
    static File activeDir(Context c) {
        String d = prefs(c).getString("dir", null);
        if (d == null) return null;
        File f = new File(c.getFilesDir(), d);
        return new File(f, "index.html").isFile() ? f : null;
    }

    /** Address the pages are loaded from, ending in "/". */
    static String baseUrl(Context c) {
        File d = activeDir(c);
        return d == null ? "file:///android_asset/" : Uri.fromFile(d).toString() + "/";
    }

    /** Checks for new pages in the background. Calls ready (on a background thread) when new pages are in place. */
    static void check(Context ctx, Ready ready) {
        final Context c = ctx.getApplicationContext();
        synchronized (WebUpdater.class) {
            if (running) return;
            running = true;
        }
        new Thread(() -> {
            try {
                String base = update(c);
                if (base != null) ready.onReady(base);
            } catch (Exception e) {
                // Offline, or the server is still waking up: the app keeps its current pages and tries on the next open.
            } finally {
                synchronized (WebUpdater.class) { running = false; }
            }
        }, "web-update").start();
    }

    private static String update(Context c) throws Exception {
        JSONObject m = new JSONObject(new String(get(SERVER + "/api/web-manifest"), StandardCharsets.UTF_8));
        String version = m.getString("version");
        if (!version.matches("[0-9a-f]{8,64}")) return null;
        SharedPreferences sp = prefs(c);
        if (version.equals(sp.getString("version", ""))) return null;          // already up to date

        JSONArray files = m.getJSONArray("files");
        File cur = activeDir(c);
        int changed = 0;
        for (int i = 0; i < files.length(); i++) {
            JSONObject f = files.getJSONObject(i);
            byte[] have = readCurrent(c, cur, safePath(f.getString("p")));
            if (have == null || !sha256(have).equals(f.getString("h"))) changed++;
        }
        if (changed == 0) {                                                   // the pages in use are already this version
            sp.edit().putString("version", version).apply();
            return null;
        }

        File tmp = new File(c.getFilesDir(), "web-download");
        deleteTree(tmp);
        for (int i = 0; i < files.length(); i++) {
            JSONObject f = files.getJSONObject(i);
            String p = safePath(f.getString("p")), h = f.getString("h");
            byte[] b = readCurrent(c, cur, p);
            if (b == null || !sha256(b).equals(h)) b = get(SERVER + "/" + p + "?v=" + version);
            if (b.length != f.getLong("n") || !sha256(b).equals(h)) throw new Exception("Hash mismatch for " + p);
            write(new File(tmp, p), b);
        }
        // The server address for the phone comes from the app itself, not from the server's copy.
        write(new File(tmp, "config.js"), readAll(c.getAssets().open("config.js")));

        File dest = new File(c.getFilesDir(), "web-" + version);
        deleteTree(dest);
        if (!tmp.renameTo(dest)) throw new Exception("Could not move the new pages into place");
        sp.edit().putString("dir", dest.getName()).putString("version", version).commit();

        File[] all = c.getFilesDir().listFiles();                           // remove older copies
        if (all != null) for (File f : all) if (f.getName().startsWith("web-") && !f.equals(dest)) deleteTree(f);
        return Uri.fromFile(dest).toString() + "/";
    }

    private static String safePath(String p) throws Exception {
        if (!p.matches("[A-Za-z0-9._-]+(/[A-Za-z0-9._-]+)*") || p.contains("..")) throw new Exception("Bad path " + p);
        return p;
    }

    private static byte[] readCurrent(Context c, File dir, String p) {
        try {
            if (dir != null) {
                File f = new File(dir, p);
                return f.isFile() ? readAll(new FileInputStream(f)) : null;
            }
            return readAll(c.getAssets().open(p));
        } catch (Exception e) {
            return null;
        }
    }

    private static byte[] get(String url) throws Exception {
        HttpURLConnection h = (HttpURLConnection) new URL(url).openConnection();
        h.setConnectTimeout(20000);
        h.setReadTimeout(90000);                       // the free server can take about a minute to wake up
        h.setUseCaches(false);
        try {
            if (h.getResponseCode() != 200) throw new Exception("HTTP " + h.getResponseCode() + " for " + url);
            return readAll(h.getInputStream());
        } finally {
            h.disconnect();
        }
    }

    private static byte[] readAll(InputStream in) throws Exception {
        try (InputStream i = in; ByteArrayOutputStream o = new ByteArrayOutputStream()) {
            byte[] buf = new byte[16384];
            int n;
            while ((n = i.read(buf)) > 0) o.write(buf, 0, n);
            return o.toByteArray();
        }
    }

    private static void write(File f, byte[] b) throws Exception {
        File d = f.getParentFile();
        if (d != null && !d.isDirectory() && !d.mkdirs()) throw new Exception("Could not create " + d);
        try (FileOutputStream o = new FileOutputStream(f)) { o.write(b); }
    }

    private static String sha256(byte[] b) throws Exception {
        byte[] d = MessageDigest.getInstance("SHA-256").digest(b);
        StringBuilder s = new StringBuilder();
        for (byte x : d) s.append(String.format("%02x", x));
        return s.toString();
    }

    private static void deleteTree(File f) {
        File[] kids = f.listFiles();
        if (kids != null) for (File k : kids) deleteTree(k);
        f.delete();
    }
}
