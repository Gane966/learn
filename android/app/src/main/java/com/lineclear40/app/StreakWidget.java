package com.lineclear40.app;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.widget.RemoteViews;

import org.json.JSONObject;

import java.util.Calendar;
import java.util.Locale;

/** Home-screen widget: current streak and today's status. Tapping it opens the app on Today. */
public class StreakWidget extends AppWidgetProvider {

    static final String PREFS = "lineclear_widget";
    static final String KEY = "data";

    private static final int GREEN = 0xFF46C27D;
    private static final int AMBER = 0xFFF2B632;
    private static final int GREY = 0xFF9AA8B9;

    @Override
    public void onUpdate(Context context, AppWidgetManager manager, int[] ids) {
        for (int id : ids) manager.updateAppWidget(id, build(context));
    }

    /** Called by the app whenever progress changes. */
    static void refresh(Context context) {
        AppWidgetManager manager = AppWidgetManager.getInstance(context);
        int[] ids = manager.getAppWidgetIds(new ComponentName(context, StreakWidget.class));
        for (int id : ids) manager.updateAppWidget(id, build(context));
    }

    static RemoteViews build(Context c) {
        RemoteViews v = new RemoteViews(c.getPackageName(), R.layout.widget_streak);
        String json = c.getSharedPreferences(PREFS, Context.MODE_PRIVATE).getString(KEY, null);

        int saved = 0, next = 1, total = 41, lastDay = 0;
        String last = "";
        try {
            if (json != null) {
                JSONObject o = new JSONObject(json);
                saved = o.optInt("s", 0);
                next = o.optInt("next", 1);
                total = o.optInt("total", 41);
                lastDay = o.optInt("lastDay", 0);
                last = o.optString("last", "");
            }
        } catch (Exception ignored) { }

        Calendar now = Calendar.getInstance();
        String today = day(now);
        now.add(Calendar.DATE, -1);
        String yesterday = day(now);

        // The streak only survives if a day was cleared today or yesterday.
        int streak = (last.equals(today) || last.equals(yesterday)) ? saved : 0;
        int lamp;
        String status;
        if (json == null) {
            lamp = GREY;
            status = "Open to start Day 1";
        } else if (last.equals(today)) {
            lamp = GREEN;
            status = "Day " + lastDay + " cleared";
        } else if (next > total) {
            lamp = GREEN;
            status = "Plan complete";
        } else if (last.equals(yesterday)) {
            lamp = AMBER;
            status = "Day " + next + " waiting";
        } else {
            lamp = GREY;
            status = "Day " + next + " waiting";
        }

        v.setTextViewText(R.id.w_num, String.valueOf(streak));
        v.setTextViewText(R.id.w_label, streak == 1 ? "day streak" : "days streak");
        v.setTextViewText(R.id.w_status, status);
        v.setTextColor(R.id.w_lamp, lamp);

        Intent open = new Intent(c, MainActivity.class);
        open.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        PendingIntent pi = PendingIntent.getActivity(c, 0, open,
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        v.setOnClickPendingIntent(R.id.w_root, pi);
        return v;
    }

    private static String day(Calendar c) {
        return String.format(Locale.US, "%04d-%02d-%02d",
                c.get(Calendar.YEAR), c.get(Calendar.MONTH) + 1, c.get(Calendar.DAY_OF_MONTH));
    }
}
