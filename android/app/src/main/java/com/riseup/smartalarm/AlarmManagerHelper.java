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
    public static final String EXTRA_ALARM_FADE_IN = "extra_alarm_fade_in";
    public static final String EXTRA_ALARM_ONE_TIME = "extra_alarm_one_time";

    public static void saveAlarms(Context context, String alarmsJson) {
        SharedPreferences prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
        prefs.edit().putString(KEY_ALARMS, alarmsJson).apply();
    }

    public static String getStoredAlarms(Context context) {
        SharedPreferences prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
        return prefs.getString(KEY_ALARMS, "[]");
    }

    /**
     * Mark one alarm disabled in native storage (used when a one-time alarm
     * has fired, so a later rescheduleAllAlarms() — e.g. after reboot —
     * never rings it again tomorrow).
     */
    public static void disableAlarmInStorage(Context context, String alarmId) {
        try {
            String json = getStoredAlarms(context);
            JSONArray array = new JSONArray(json);
            boolean changed = false;
            for (int i = 0; i < array.length(); i++) {
                JSONObject obj = array.getJSONObject(i);
                if (alarmId.equals(obj.optString("id"))) {
                    obj.put("enabled", false);
                    changed = true;
                    break;
                }
            }
            if (changed) {
                saveAlarms(context, array.toString());
                Log.i(TAG, "Disabled one-time alarm in storage: " + alarmId);
            }
        } catch (Exception e) {
            Log.e(TAG, "Failed to disable alarm in storage: " + alarmId, e);
        }
    }

    /**
     * Schedule an exact alarm using AlarmManager.setAlarmClock().
     * If the user has not granted SCHEDULE_EXACT_ALARM (Android 12+), fall
     * back to an inexact setAndAllowWhileIdle() alarm so the alarm still
     * rings (a few minutes late at worst) instead of never ringing at all.
     */
    public static boolean scheduleExactAlarm(Context context, String alarmId, long triggerAtMillis,
                                             String label, String soundId, int volume,
                                             boolean vibrate, String missionType, boolean fadeIn) {
        return scheduleExactAlarm(context, alarmId, triggerAtMillis, label, soundId, volume,
                vibrate, missionType, fadeIn, null);
    }

    public static boolean scheduleExactAlarm(Context context, String alarmId, long triggerAtMillis,
                                             String label, String soundId, int volume,
                                             boolean vibrate, String missionType) {
        return scheduleExactAlarm(context, alarmId, triggerAtMillis, label, soundId, volume,
                vibrate, missionType, true, null);
    }

    public static boolean scheduleExactAlarm(Context context, String alarmId, long triggerAtMillis,
                                             String label, String soundId, int volume,
                                             boolean vibrate, String missionType, boolean fadeIn,
                                             int[] repeatDays) {
        AlarmManager alarmManager = (AlarmManager) context.getSystemService(Context.ALARM_SERVICE);
        if (alarmManager == null) {
            Log.e(TAG, "AlarmManager service is null");
            return false;
        }

        // Check if Android 12+ requires permission check
        boolean canScheduleExact = true;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
            canScheduleExact = alarmManager.canScheduleExactAlarms();
            if (!canScheduleExact) {
                Log.w(TAG, "canScheduleExactAlarms() is FALSE on Android 12+ — using inexact fallback");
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
        intent.putExtra(EXTRA_ALARM_FADE_IN, fadeIn);
        intent.putExtra(EXTRA_ALARM_ONE_TIME, repeatDays == null || repeatDays.length == 0);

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

        // Without the exact-alarm permission, setAlarmClock() throws, so go
        // straight to the inexact fallback: the alarm still rings, just not
        // to the exact second. (setExactAndAllowWhileIdle also needs the
        // permission on API 31+, so use setAndAllowWhileIdle as last resort.)
        if (!canScheduleExact) {
            try {
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                    alarmManager.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, triggerAtMillis, pendingIntent);
                } else {
                    alarmManager.set(AlarmManager.RTC_WAKEUP, triggerAtMillis, pendingIntent);
                }
                Log.i(TAG, "Scheduled INEXACT fallback alarm for ID: " + alarmId + " at " + triggerAtMillis);
                return true;
            } catch (Exception e) {
                Log.e(TAG, "Inexact fallback scheduling failed: " + e.getMessage(), e);
                return false;
            }
        }

        try {
            AlarmManager.AlarmClockInfo alarmClockInfo = new AlarmManager.AlarmClockInfo(triggerAtMillis, showPendingIntent);
            alarmManager.setAlarmClock(alarmClockInfo, pendingIntent);
            Log.i(TAG, "Successfully scheduled AlarmClock for ID: " + alarmId + " at " + triggerAtMillis);
            return true;
        } catch (SecurityException se) {
            Log.e(TAG, "SecurityException scheduling exact alarm: " + se.getMessage());
            // Fallback for devices restricting setAlarmClock (also guarded:
            // a second SecurityException must not crash the plugin call).
            try {
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                    alarmManager.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, triggerAtMillis, pendingIntent);
                } else {
                    alarmManager.set(AlarmManager.RTC_WAKEUP, triggerAtMillis, pendingIntent);
                }
                Log.i(TAG, "Scheduled INEXACT fallback alarm for ID: " + alarmId + " after SecurityException");
                return true;
            } catch (Exception e2) {
                Log.e(TAG, "Inexact fallback scheduling failed: " + e2.getMessage(), e2);
                return false;
            }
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
                    boolean fadeIn = obj.optBoolean("fadeIn", true);
                    scheduleExactAlarm(context, id, nextTrigger, label, soundId, volume, vibrate, missionType, fadeIn, repeatDays);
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
