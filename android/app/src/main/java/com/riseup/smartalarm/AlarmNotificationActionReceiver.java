package com.riseup.smartalarm;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.util.Log;

import androidx.core.content.ContextCompat;

/**
 * BroadcastReceiver for handling Notification actions (Snooze & Dismiss).
 */
public class AlarmNotificationActionReceiver extends BroadcastReceiver {
    private static final String TAG = "RiseUpNotifAction";

    @Override
    public void onReceive(Context context, Intent intent) {
        if (intent == null) return;
        String action = intent.getAction();
        Log.i(TAG, "Notification action received: " + action);

        Intent serviceIntent = new Intent(context, AlarmForegroundService.class);
        serviceIntent.setAction(action);
        serviceIntent.putExtras(intent);

        try {
            // Must use startForegroundService: plain startService() throws
            // IllegalStateException when the app is in the background
            // (Android 8+ background service restrictions).
            ContextCompat.startForegroundService(context, serviceIntent);
        } catch (Exception e) {
            Log.e(TAG, "Failed to route action to AlarmForegroundService: " + e.getMessage(), e);
        }
    }
}
