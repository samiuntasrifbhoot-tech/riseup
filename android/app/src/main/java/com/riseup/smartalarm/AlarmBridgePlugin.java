package com.riseup.smartalarm;

import android.app.AlarmManager;
import android.content.Context;
import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.os.PowerManager;
import android.provider.Settings;
import android.util.Log;

import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

import org.json.JSONArray;
import org.json.JSONObject;

import java.util.Date;

/**
 * Capacitor Plugin bridging JavaScript UI with Android's native AlarmManager,
 * Audio Service, WakeLock, and system permission flows.
 */
@CapacitorPlugin(name = "AlarmBridge")
public class AlarmBridgePlugin extends Plugin {
    private static final String TAG = "AlarmBridgePlugin";

    @PluginMethod
    public void scheduleAlarm(PluginCall call) {
        String alarmId = call.getString("alarmId");
        Long triggerTimestamp = call.getLong("triggerTimestamp");
        String label = call.getString("label", "RiseUp Alarm");
        String soundId = call.getString("soundId", "radar");
        Integer volume = call.getInt("volume", 85);
        Boolean vibration = call.getBoolean("vibration", true);
        String missionType = call.getString("missionType", "none");

        if (alarmId == null || triggerTimestamp == null) {
            call.reject("Missing required parameters: alarmId and triggerTimestamp are required");
            return;
        }

        Context context = getContext();
        boolean scheduled = AlarmManagerHelper.scheduleExactAlarm(
                context, alarmId, triggerTimestamp, label, soundId,
                volume != null ? volume : 85,
                vibration != null ? vibration : true,
                missionType
        );

        JSObject ret = new JSObject();
        ret.put("success", scheduled);
        ret.put("scheduledTime", new Date(triggerTimestamp).toString());
        call.resolve(ret);
    }

    @PluginMethod
    public void cancelAlarm(PluginCall call) {
        String alarmId = call.getString("alarmId");
        if (alarmId == null) {
            call.reject("Missing alarmId");
            return;
        }

        AlarmManagerHelper.cancelAlarm(getContext(), alarmId);
        JSObject ret = new JSObject();
        ret.put("success", true);
        call.resolve(ret);
    }

    @PluginMethod
    public void cancelAllAlarms(PluginCall call) {
        Context context = getContext();
        String json = AlarmManagerHelper.getStoredAlarms(context);
        try {
            JSONArray arr = new JSONArray(json);
            for (int i = 0; i < arr.length(); i++) {
                String id = arr.getJSONObject(i).optString("id");
                if (!id.isEmpty()) {
                    AlarmManagerHelper.cancelAlarm(context, id);
                }
            }
        } catch (Exception ignored) {}

        JSObject ret = new JSObject();
        ret.put("success", true);
        call.resolve(ret);
    }

    @PluginMethod
    public void syncAllAlarms(PluginCall call) {
        String alarmsJson = call.getString("alarmsJson");
        if (alarmsJson == null) {
            call.reject("Missing alarmsJson");
            return;
        }

        Context context = getContext();
        AlarmManagerHelper.saveAlarms(context, alarmsJson);
        AlarmManagerHelper.rescheduleAllAlarms(context);

        JSObject ret = new JSObject();
        ret.put("success", true);
        call.resolve(ret);
    }

    @PluginMethod
    public void checkExactAlarmPermission(PluginCall call) {
        JSObject ret = new JSObject();
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
            AlarmManager alarmManager = (AlarmManager) getContext().getSystemService(Context.ALARM_SERVICE);
            boolean canSchedule = alarmManager != null && alarmManager.canScheduleExactAlarms();
            ret.put("canSchedule", canSchedule);
            ret.put("apiLevel", Build.VERSION.SDK_INT);
        } else {
            ret.put("canSchedule", true);
            ret.put("apiLevel", Build.VERSION.SDK_INT);
        }
        call.resolve(ret);
    }

    @PluginMethod
    public void requestExactAlarmSettings(PluginCall call) {
        JSObject ret = new JSObject();
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
            try {
                Intent intent = new Intent(Settings.ACTION_REQUEST_SCHEDULE_EXACT_ALARM);
                intent.setData(Uri.parse("package:" + getContext().getPackageName()));
                intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                getContext().startActivity(intent);
                ret.put("opened", true);
            } catch (Exception e) {
                Log.e(TAG, "Failed to open exact alarm settings: " + e.getMessage());
                ret.put("opened", false);
            }
        } else {
            ret.put("opened", false);
        }
        call.resolve(ret);
    }

    @PluginMethod
    public void requestIgnoreBatteryOptimizations(PluginCall call) {
        JSObject ret = new JSObject();
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
            try {
                PowerManager pm = (PowerManager) getContext().getSystemService(Context.POWER_SERVICE);
                String pkg = getContext().getPackageName();
                if (pm != null && !pm.isIgnoringBatteryOptimizations(pkg)) {
                    Intent intent = new Intent(Settings.ACTION_REQUEST_IGNORE_BATTERY_OPTIMIZATIONS);
                    intent.setData(Uri.parse("package:" + pkg));
                    intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                    getContext().startActivity(intent);
                    ret.put("opened", true);
                } else {
                    ret.put("opened", false);
                }
            } catch (Exception e) {
                Log.e(TAG, "Failed to open battery optimization settings: " + e.getMessage());
                ret.put("opened", false);
            }
        } else {
            ret.put("opened", false);
        }
        call.resolve(ret);
    }

    @PluginMethod
    public void stopCurrentAlarm(PluginCall call) {
        Intent stopIntent = new Intent(getContext(), AlarmForegroundService.class);
        stopIntent.setAction(AlarmForegroundService.ACTION_STOP_ALARM);
        getContext().startService(stopIntent);

        JSObject ret = new JSObject();
        ret.put("success", true);
        call.resolve(ret);
    }

    @PluginMethod
    public void snoozeCurrentAlarm(PluginCall call) {
        Intent snoozeIntent = new Intent(getContext(), AlarmForegroundService.class);
        snoozeIntent.setAction(AlarmForegroundService.ACTION_SNOOZE_ALARM);
        getContext().startService(snoozeIntent);

        JSObject ret = new JSObject();
        ret.put("success", true);
        call.resolve(ret);
    }
}
