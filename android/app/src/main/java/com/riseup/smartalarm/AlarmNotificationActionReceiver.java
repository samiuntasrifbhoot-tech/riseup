package com.riseup.smartalarm;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.util.Log;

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
            context.startService(serviceIntent);
        } catch (Exception e) {
            Log.e(TAG, "Failed to route action to AlarmForegroundService: " + e.getMessage(), e);
        }
    }
}
