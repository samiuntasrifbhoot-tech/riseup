package com.riseup.smartalarm;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.util.Log;

/**
 * Re-schedules all active alarms when the Android device reboots or app is updated.
 */
public class BootReceiver extends BroadcastReceiver {
    private static final String TAG = "RiseUpBootReceiver";

    @Override
    public void onReceive(Context context, Intent intent) {
        if (intent == null) return;
        String action = intent.getAction();
        Log.i(TAG, "Device rebooted or package updated! Action: " + action);

        if (Intent.ACTION_BOOT_COMPLETED.equals(action) ||
            "android.intent.action.LOCKED_BOOT_COMPLETED".equals(action) ||
            Intent.ACTION_MY_PACKAGE_REPLACED.equals(action)) {

            // Re-schedule all alarms in Android's AlarmManager
            AlarmManagerHelper.rescheduleAllAlarms(context);
            Log.i(TAG, "Successfully re-registered all active alarms with AlarmManager after reboot.");
        }
    }
}
