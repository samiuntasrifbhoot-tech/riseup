package com.riseup.smartalarm;

import android.app.AlarmManager;
import android.app.NotificationManager;
import android.content.Context;
import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.os.PowerManager;
import android.provider.Settings;
import android.util.Base64;
import android.util.Log;

import androidx.core.content.ContextCompat;

import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.File;
import java.io.FileOutputStream;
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
        Boolean fadeIn = call.getBoolean("fadeIn", true);
        int[] repeatDays = null;
        try {
            JSArray arr = call.getArray("repeatDays");
            if (arr != null) {
                repeatDays = new int[arr.length()];
                for (int i = 0; i < arr.length(); i++) repeatDays[i] = arr.getInt(i);
            }
        } catch (Exception ignored) {}

        if (alarmId == null || triggerTimestamp == null) {
            call.reject("Missing required parameters: alarmId and triggerTimestamp are required");
            return;
        }

        Context context = getContext();
        boolean scheduled = AlarmManagerHelper.scheduleExactAlarm(
                context, alarmId, triggerTimestamp, label, soundId,
                volume != null ? volume : 85,
                vibration != null ? vibration : true,
                missionType,
                fadeIn != null ? fadeIn : true,
                repeatDays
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
    public void requestIgnoreBatteryOptimizations(PluginCall call) {        JSObject ret = new JSObject();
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

    /**
     * One-shot readiness check for the "Phone Setup" screen: does this
     * phone let RiseUp ring? Reports (a) battery-optimization exemption —
     * the main reason third-party alarms never ring on phones whose
     * battery saver kills background apps (e.g. Symphony Z60: only the
     * pre-installed system Clock is exempt by the maker), (b) exact-alarm
     * permission, (c) notifications enabled. Background activity /
     * auto-start cannot be read on stock Android, so the screen shows
     * manual steps for that one.
     */
    @PluginMethod
    public void checkPhoneSetup(PluginCall call) {
        JSObject ret = new JSObject();
        Context context = getContext();
        String pkg = context.getPackageName();

        boolean batteryExempt = false;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
            PowerManager pm = (PowerManager) context.getSystemService(Context.POWER_SERVICE);
            batteryExempt = pm != null && pm.isIgnoringBatteryOptimizations(pkg);
        } else {
            batteryExempt = true;
        }
        ret.put("batteryExempt", batteryExempt);

        boolean exactAlarm = true;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
            AlarmManager alarmManager = (AlarmManager) context.getSystemService(Context.ALARM_SERVICE);
            exactAlarm = alarmManager != null && alarmManager.canScheduleExactAlarms();
        }
        ret.put("exactAlarm", exactAlarm);

        NotificationManager nm = (NotificationManager) context.getSystemService(Context.NOTIFICATION_SERVICE);
        ret.put("notificationsEnabled", nm != null && nm.areNotificationsEnabled());

        ret.put("apiLevel", Build.VERSION.SDK_INT);
        call.resolve(ret);
    }

    /** Open the system notification settings page for this app. */
    @PluginMethod
    public void openNotificationSettings(PluginCall call) {
        JSObject ret = new JSObject();
        try {
            Intent intent = new Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS);
            intent.putExtra(Settings.EXTRA_APP_PACKAGE, getContext().getPackageName());
            intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            getContext().startActivity(intent);
            ret.put("opened", true);
        } catch (Exception e) {
            Log.e(TAG, "Failed to open notification settings: " + e.getMessage());
            ret.put("opened", false);
        }
        call.resolve(ret);
    }

    /**
     * Open the system "App info" page for RiseUp — where the user finds
     * Battery (Unrestricted) and "Allow background activity" on stock
     * Android, and any vendor auto-start switch.
     */
    @PluginMethod
    public void openAppDetailsSettings(PluginCall call) {
        JSObject ret = new JSObject();
        try {
            Intent intent = new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS);
            intent.setData(Uri.parse("package:" + getContext().getPackageName()));
            intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            getContext().startActivity(intent);
            ret.put("opened", true);
        } catch (Exception e) {
            Log.e(TAG, "Failed to open app details settings: " + e.getMessage());
            ret.put("opened", false);
        }
        call.resolve(ret);
    }

    /**
     * Save a custom uploaded/recorded tone (base64 data URL from the WebView)
     * as a real file in internal storage, so the native alarm service can
     * play it when the app is closed. Custom tones live ONLY in IndexedDB /
     * localStorage on the JS side — the native MediaPlayer cannot read them
     * from there, which is why custom tones never rang before.
     * File: <filesDir>/custom_sounds/<soundId>.<ext from mime type>.
     */
    @PluginMethod
    public void saveCustomSoundFile(PluginCall call) {
        String soundId = call.getString("soundId");
        String dataUrl = call.getString("dataUrl");
        JSObject ret = new JSObject();
        if (soundId == null || dataUrl == null || !dataUrl.contains(",")) {
            call.reject("Missing soundId or dataUrl");
            return;
        }
        try {
            String header = dataUrl.substring(0, dataUrl.indexOf(","));
            String base64 = dataUrl.substring(dataUrl.indexOf(",") + 1);
            String ext = "mp3";
            if (header.contains("audio/webm")) ext = "webm";
            else if (header.contains("audio/wav") || header.contains("audio/x-wav")) ext = "wav";
            else if (header.contains("audio/mp4") || header.contains("audio/aac")) ext = "m4a";
            else if (header.contains("audio/ogg")) ext = "ogg";
            else if (header.contains("audio/mpeg")) ext = "mp3";
            else if (header.contains("audio/flac")) ext = "flac";

            File dir = new File(getContext().getFilesDir(), "custom_sounds");
            if (!dir.exists()) dir.mkdirs();
            // Remove any older file for this sound id with another extension.
            File[] old = dir.listFiles();
            if (old != null) {
                for (File f : old) {
                    if (f.getName().startsWith(soundId + ".")) f.delete();
                }
            }
            File out = new File(dir, soundId + "." + ext);
            byte[] bytes = Base64.decode(base64, Base64.DEFAULT);
            try (FileOutputStream fos = new FileOutputStream(out)) {
                fos.write(bytes);
            }
            Log.i(TAG, "Saved custom tone " + soundId + " (" + bytes.length + " bytes) to " + out.getAbsolutePath());
            ret.put("success", true);
            ret.put("path", out.getAbsolutePath());
            call.resolve(ret);
        } catch (Exception e) {
            Log.e(TAG, "Failed to save custom tone: " + e.getMessage(), e);
            call.reject("Failed to save custom tone: " + e.getMessage());
        }
    }

    /**
     * Mute / unmute the tone that is currently ringing (mute button on the
     * ringing screen). Muting only silences the MediaPlayer volume — the
     * service keeps running so unmute works and the mission flow is intact.
     */
    @PluginMethod
    public void setAlarmMuted(PluginCall call) {
        Boolean muted = call.getBoolean("muted", true);
        Intent muteIntent = new Intent(getContext(), AlarmForegroundService.class);
        muteIntent.setAction(AlarmForegroundService.ACTION_MUTE_ALARM);
        muteIntent.putExtra(AlarmForegroundService.EXTRA_MUTED, muted != null ? muted : true);
        ContextCompat.startForegroundService(getContext(), muteIntent);
        JSObject ret = new JSObject();
        ret.put("success", true);
        call.resolve(ret);
    }

    @PluginMethod
    public void stopCurrentAlarm(PluginCall call) {
        Intent stopIntent = new Intent(getContext(), AlarmForegroundService.class);
        stopIntent.setAction(AlarmForegroundService.ACTION_STOP_ALARM);
        ContextCompat.startForegroundService(getContext(), stopIntent);

        JSObject ret = new JSObject();
        ret.put("success", true);
        call.resolve(ret);
    }

    @PluginMethod
    public void snoozeCurrentAlarm(PluginCall call) {
        Integer minutes = call.getInt("minutes", 5);
        Intent snoozeIntent = new Intent(getContext(), AlarmForegroundService.class);
        snoozeIntent.setAction(AlarmForegroundService.ACTION_SNOOZE_ALARM);
        snoozeIntent.putExtra(AlarmForegroundService.EXTRA_SNOOZE_MINUTES, minutes != null ? minutes : 5);
        ContextCompat.startForegroundService(getContext(), snoozeIntent);

        JSObject ret = new JSObject();
        ret.put("success", true);
        call.resolve(ret);
    }
}
