package com.riseup.smartalarm;

import android.app.AlarmManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.os.Build;
import android.util.Log;

import org.json.JSONArray;
import org.json.JSONObject;

import java.util.Calendar;

/**
 * Native Android AlarmManager Helper.
 * Uses exact hardware AlarmClock scheduling (setAlarmClock) to guarantee
 * firing even when device is locked, in deep sleep (Doze mode), or battery saver is active.
 */
public class AlarmManagerHelper {
    private static final String TAG = "RiseUpAlarmHelper";
    private static final String PREFS_NAME = "riseup_native_alarm_prefs";
    private static final String KEY_ALARMS = "active_alarms_json";

    public static final String ACTION_ALARM_TRIGGER = "com.riseup.smartalarm.ACTION_ALARM_TRIGGER";
    public static final String EXTRA_ALARM_ID = "extra_alarm_id";
    public static final String EXTRA_ALARM_LABEL = "extra_alarm_label";
    public static final String EXTRA_ALARM_SOUND = "extra_alarm_sound";
    public static final String EXTRA_ALARM_VOLUME = "extra_alarm_volume";
    public static final String EXTRA_ALARM_VIBRATE = "extra_alarm_vibrate";
    public static final String EXTRA_ALARM_MISSION = "extra_alarm_mission";

    public static void saveAlarms(Context context, String alarmsJson) {
        SharedPreferences prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
        prefs.edit().putString(KEY_ALARMS, alarmsJson).apply();
    }

    public static String getStoredAlarms(Context context) {
        SharedPreferences prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
        return prefs.getString(KEY_ALARMS, "[]");
    }

    /**
     * Schedule an exact alarm using AlarmManager.setAlarmClock()
     */
    public static boolean scheduleExactAlarm(Context context, String alarmId, long triggerAtMillis,
                                             String label, String soundId, int volume,
                                             boolean vibrate, String missionType) {
        AlarmManager alarmManager = (AlarmManager) context.getSystemService(Context.ALARM_SERVICE);
        if (alarmManager == null) {
            Log.e(TAG, "AlarmManager service is null");
            return false;
        }

        // Check if Android 12+ requires permission check
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
            if (!alarmManager.canScheduleExactAlarms()) {
                Log.w(TAG, "canScheduleExactAlarms() is FALSE on Android 12+");
            }
        }

        Intent intent = new Intent(context, AlarmReceiver.class);
        intent.setAction(ACTION_ALARM_TRIGGER);
        intent.putExtra(EXTRA_ALARM_ID, alarmId);
        intent.putExtra(EXTRA_ALARM_LABEL, label);
        intent.putExtra(EXTRA_ALARM_SOUND, soundId);
        intent.putExtra(EXTRA_ALARM_VOLUME, volume);
        intent.putExtra(EXTRA_ALARM_VIBRATE, vibrate);
        intent.putExtra(EXTRA_ALARM_MISSION, missionType);

        int requestCode = Math.abs(alarmId.hashCode());
        int flags = PendingIntent.FLAG_UPDATE_CURRENT;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
            flags |= PendingIntent.FLAG_IMMUTABLE;
        }

        PendingIntent pendingIntent = PendingIntent.getBroadcast(context, requestCode, intent, flags);

        // Show Intent for AlarmClockInfo: opens MainActivity if tapped from lock screen
        Intent showIntent = new Intent(context, MainActivity.class);
        showIntent.putExtra(EXTRA_ALARM_ID, alarmId);
        showIntent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        PendingIntent showPendingIntent = PendingIntent.getActivity(context, requestCode + 10000, showIntent, flags);

        try {
            AlarmManager.AlarmClockInfo alarmClockInfo = new AlarmManager.AlarmClockInfo(triggerAtMillis, showPendingIntent);
            alarmManager.setAlarmClock(alarmClockInfo, pendingIntent);
            Log.i(TAG, "Successfully scheduled AlarmClock for ID: " + alarmId + " at " + triggerAtMillis);
            return true;
        } catch (SecurityException se) {
            Log.e(TAG, "SecurityException scheduling exact alarm: " + se.getMessage());
            // Fallback for devices restricting setAlarmClock
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                alarmManager.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, triggerAtMillis, pendingIntent);
            } else {
                alarmManager.setExact(AlarmManager.RTC_WAKEUP, triggerAtMillis, pendingIntent);
            }
            return true;
        } catch (Exception e) {
            Log.e(TAG, "Error scheduling alarm: " + e.getMessage(), e);
            return false;
        }
    }

    /**
     * Cancel an alarm by ID
     */
    public static void cancelAlarm(Context context, String alarmId) {
        AlarmManager alarmManager = (AlarmManager) context.getSystemService(Context.ALARM_SERVICE);
        if (alarmManager == null) return;

        Intent intent = new Intent(context, AlarmReceiver.class);
        intent.setAction(ACTION_ALARM_TRIGGER);
        int requestCode = Math.abs(alarmId.hashCode());
        int flags = PendingIntent.FLAG_UPDATE_CURRENT;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
            flags |= PendingIntent.FLAG_IMMUTABLE;
        }

        PendingIntent pendingIntent = PendingIntent.getBroadcast(context, requestCode, intent, flags);
        alarmManager.cancel(pendingIntent);
        pendingIntent.cancel();
        Log.i(TAG, "Cancelled alarm ID: " + alarmId);
    }

    /**
     * Re-schedule all stored enabled alarms (e.g. after phone reboot)
     */
    public static void rescheduleAllAlarms(Context context) {
        String json = getStoredAlarms(context);
        if (json == null || json.isEmpty()) return;

        try {
            JSONArray array = new JSONArray(json);
            long now = System.currentTimeMillis();

            for (int i = 0; i < array.length(); i++) {
                JSONObject obj = array.getJSONObject(i);
                boolean enabled = obj.optBoolean("enabled", true);
                if (!enabled) continue;

                String id = obj.optString("id");
                String timeStr = obj.optString("time", "07:00");
                String label = obj.optString("label", "RiseUp Alarm");
                String soundId = obj.optString("soundId", "radar");
                int volume = obj.optInt("volume", 85);
                boolean vibrate = obj.optBoolean("vibration", true);
                String missionType = "none";
                if (obj.has("mission")) {
                    missionType = obj.getJSONObject("mission").optString("type", "none");
                }

                JSONArray repeatDaysArr = obj.optJSONArray("repeatDays");
                int[] repeatDays = null;
                if (repeatDaysArr != null && repeatDaysArr.length() > 0) {
                    repeatDays = new int[repeatDaysArr.length()];
                    for (int j = 0; j < repeatDaysArr.length(); j++) {
                        repeatDays[j] = repeatDaysArr.getInt(j);
                    }
                }

                long nextTrigger = calculateNextTrigger(timeStr, repeatDays);
                if (nextTrigger > now) {
                    scheduleExactAlarm(context, id, nextTrigger, label, soundId, volume, vibrate, missionType);
                }
            }
        } catch (Exception e) {
            Log.e(TAG, "Failed to reschedule all alarms from JSON", e);
        }
    }

    /**
     * Calculate next trigger timestamp for a given HH:mm and repeatDays array
     */
    public static long calculateNextTrigger(String timeStr, int[] repeatDays) {
        String[] parts = timeStr.split(":");
        int targetH = Integer.parseInt(parts[0]);
        int targetM = Integer.parseInt(parts[1]);

        Calendar now = Calendar.getInstance();

        if (repeatDays == null || repeatDays.length == 0) {
            // One-time alarm: today if future, else tomorrow
            Calendar target = Calendar.getInstance();
            target.set(Calendar.HOUR_OF_DAY, targetH);
            target.set(Calendar.MINUTE, targetM);
            target.set(Calendar.SECOND, 0);
            target.set(Calendar.MILLISECOND, 0);

            if (target.getTimeInMillis() <= now.getTimeInMillis() + 1000) {
                target.add(Calendar.DAY_OF_YEAR, 1);
            }
            return target.getTimeInMillis();
        }

        // Repeating alarm: check up to next 7 days
        for (int dayOffset = 0; dayOffset <= 7; dayOffset++) {
            Calendar check = Calendar.getInstance();
            check.add(Calendar.DAY_OF_YEAR, dayOffset);
            check.set(Calendar.HOUR_OF_DAY, targetH);
            check.set(Calendar.MINUTE, targetM);
            check.set(Calendar.SECOND, 0);
            check.set(Calendar.MILLISECOND, 0);

            // Calendar.DAY_OF_WEEK: Sun=1, Mon=2, Tue=3, Wed=4, Thu=5, Fri=6, Sat=7
            // Our app repeatDays: Sun=0, Mon=1, Tue=2, Wed=3, Thu=4, Fri=5, Sat=6
            int appDay = check.get(Calendar.DAY_OF_WEEK) - 1;

            boolean matchesDay = false;
            for (int d : repeatDays) {
                if (d == appDay) {
                    matchesDay = true;
                    break;
                }
            }

            if (matchesDay) {
                if (dayOffset == 0) {
                    if (check.getTimeInMillis() > now.getTimeInMillis() + 1000) {
                        return check.getTimeInMillis();
                    }
                } else {
                    return check.getTimeInMillis();
                }
            }
        }

        // Fallback: tomorrow
        Calendar fallback = Calendar.getInstance();
        fallback.add(Calendar.DAY_OF_YEAR, 1);
        fallback.set(Calendar.HOUR_OF_DAY, targetH);
        fallback.set(Calendar.MINUTE, targetM);
        fallback.set(Calendar.SECOND, 0);
        fallback.set(Calendar.MILLISECOND, 0);
        return fallback.getTimeInMillis();
    }
}
