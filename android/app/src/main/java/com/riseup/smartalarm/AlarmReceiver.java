package com.riseup.smartalarm;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.os.Build;
import android.os.PowerManager;
import android.util.Log;

import androidx.core.content.ContextCompat;

/**
 * BroadcastReceiver triggered by Android's hardware RTC AlarmManager.
 * Runs instantly even when the screen is locked and CPU is in deep Doze mode.
 */
public class AlarmReceiver extends BroadcastReceiver {
    private static final String TAG = "RiseUpAlarmReceiver";
    private static PowerManager.WakeLock sWakeLock;

    @Override
    public void onReceive(Context context, Intent intent) {
        Log.i(TAG, "Hardware Alarm Clock broadcast received! Action: " + intent.getAction());

        // Acquire WakeLock immediately to ensure CPU stays awake while starting Foreground Service
        PowerManager pm = (PowerManager) context.getSystemService(Context.POWER_SERVICE);
        if (pm != null) {
            if (sWakeLock == null) {
                sWakeLock = pm.newWakeLock(
                        PowerManager.PARTIAL_WAKE_LOCK | PowerManager.ACQUIRE_CAUSES_WAKEUP,
                        "RiseUp::AlarmWakeLock"
                );
                sWakeLock.setReferenceCounted(false);
            }
            if (!sWakeLock.isHeld()) {
                sWakeLock.acquire(60000); // 60 seconds safety timeout
                Log.d(TAG, "Acquired WakeLock for Alarm Service startup");
            }
        }

        // Forward to AlarmForegroundService
        Intent serviceIntent = new Intent(context, AlarmForegroundService.class);
        serviceIntent.putExtras(intent);

        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                ContextCompat.startForegroundService(context, serviceIntent);
            } else {
                context.startService(serviceIntent);
            }
        } catch (Exception e) {
            Log.e(TAG, "Failed to start AlarmForegroundService: " + e.getMessage(), e);
        }
    }

    public static void releaseWakeLock() {
        if (sWakeLock != null && sWakeLock.isHeld()) {
            try {
                sWakeLock.release();
                Log.d(TAG, "Released WakeLock");
            } catch (Exception ignored) {}
        }
    }
}
