package app.selah.bible;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.Context;
import android.content.Intent;
import android.graphics.Color;
import android.widget.RemoteViews;
import org.json.JSONArray;
import org.json.JSONObject;
import java.text.SimpleDateFormat;
import java.util.Date;
import java.util.Locale;

/**
 * Home-screen widget. Shows the verse of the day, a pinned verse, or where you left off,
 * in a paper or night style, as chosen in the app's Settings. The app sends two weeks of
 * daily verses at a time, so the widget changes each day even if the app is not opened.
 */
public class VerseWidgetProvider extends AppWidgetProvider {

    @Override
    public void onUpdate(Context ctx, AppWidgetManager mgr, int[] ids) {
        for (int id : ids) mgr.updateAppWidget(id, build(ctx));
    }

    static RemoteViews build(Context ctx) {
        RemoteViews v = new RemoteViews(ctx.getPackageName(), R.layout.widget_verse);
        String label = "Verse of the day", text = "Open Selah to load today’s verse.", ref = "", route = "/today";
        boolean night = false;
        try {
            String raw = ctx.getSharedPreferences(WidgetBridgePlugin.PREFS, Context.MODE_PRIVATE).getString(WidgetBridgePlugin.KEY_JSON, null);
            if (raw != null) {
                JSONObject o = new JSONObject(raw);
                night = "night".equals(o.optString("style"));
                String content = o.optString("content", "votd");
                if ("pinned".equals(content) && !o.isNull("pinned")) {
                    JSONObject p = o.getJSONObject("pinned");
                    label = "Pinned"; text = p.optString("text"); ref = p.optString("ref"); route = "/today";
                } else if ("continue".equals(content) && !o.isNull("continue")) {
                    JSONObject c = o.getJSONObject("continue");
                    label = "Continue reading"; text = c.optString("ref"); ref = "Tap to open where you left off";
                    route = c.optString("url", "#/read").replaceFirst("^#", "");
                } else {
                    String today = new SimpleDateFormat("yyyy-MM-dd", Locale.US).format(new Date());
                    JSONArray days = o.optJSONArray("days");
                    if (days != null && days.length() > 0) {
                        JSONObject pick = days.getJSONObject(days.length() - 1);
                        for (int i = 0; i < days.length(); i++) {
                            JSONObject d = days.getJSONObject(i);
                            if (today.equals(d.optString("date"))) { pick = d; break; }
                        }
                        text = pick.optString("text"); ref = pick.optString("ref");
                    }
                }
            }
        } catch (Exception ignored) { }

        v.setTextViewText(R.id.widget_label, label.toUpperCase(Locale.ROOT));
        v.setTextViewText(R.id.widget_text, text);
        v.setTextViewText(R.id.widget_ref, ref);
        v.setInt(R.id.widget_root, "setBackgroundResource", night ? R.drawable.widget_bg_night : R.drawable.widget_bg_paper);
        v.setTextColor(R.id.widget_text, night ? Color.parseColor("#E8E1D5") : Color.parseColor("#24211C"));
        v.setTextColor(R.id.widget_ref, night ? Color.parseColor("#B3AA9B") : Color.parseColor("#5E574E"));
        v.setTextColor(R.id.widget_label, night ? Color.parseColor("#D98A74") : Color.parseColor("#8A2F24"));

        Intent open = new Intent(ctx, MainActivity.class);
        open.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        open.putExtra(WidgetBridgePlugin.EXTRA_ROUTE, route);
        PendingIntent pi = PendingIntent.getActivity(ctx, route.hashCode(), open, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        v.setOnClickPendingIntent(R.id.widget_root, pi);
        return v;
    }
}
