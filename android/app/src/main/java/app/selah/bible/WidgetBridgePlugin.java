package app.selah.bible;

import android.appwidget.AppWidgetManager;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/** Receives the widget snapshot from the web app and refreshes every placed widget. */
@CapacitorPlugin(name = "WidgetBridge")
public class WidgetBridgePlugin extends Plugin {
    static final String PREFS = "selah_widget";
    static final String KEY_JSON = "json";
    static final String KEY_ROUTE = "pending_route";
    static final String EXTRA_ROUTE = "selah_route";

    @PluginMethod
    public void update(PluginCall call) {
        String json = call.getString("json");
        if (json == null) { call.reject("json is required"); return; }
        Context ctx = getContext();
        ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit().putString(KEY_JSON, json).apply();
        refreshAll(ctx);
        call.resolve();
    }

    /** Returns (and clears) the page a widget tap asked to open, e.g. "/read/JHN/3". */
    @PluginMethod
    public void consumeRoute(PluginCall call) {
        SharedPreferences p = getContext().getSharedPreferences(PREFS, Context.MODE_PRIVATE);
        String route = p.getString(KEY_ROUTE, null);
        p.edit().remove(KEY_ROUTE).apply();
        JSObject r = new JSObject();
        r.put("route", route);
        call.resolve(r);
    }

    static void rememberRoute(Context ctx, Intent intent) {
        if (intent == null) return;
        String route = intent.getStringExtra(EXTRA_ROUTE);
        if (route != null) ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit().putString(KEY_ROUTE, route).apply();
    }

    static void refreshAll(Context ctx) {
        AppWidgetManager mgr = AppWidgetManager.getInstance(ctx);
        int[] ids = mgr.getAppWidgetIds(new ComponentName(ctx, VerseWidgetProvider.class));
        if (ids.length == 0) return;
        Intent i = new Intent(ctx, VerseWidgetProvider.class);
        i.setAction(AppWidgetManager.ACTION_APPWIDGET_UPDATE);
        i.putExtra(AppWidgetManager.EXTRA_APPWIDGET_IDS, ids);
        ctx.sendBroadcast(i);
    }
}
