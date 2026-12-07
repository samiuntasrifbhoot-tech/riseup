package com.riseup.smartalarm;

import android.content.Intent;
import android.os.Build;
import android.os.Bundle;
import android.view.WindowManager;

import com.getcapacitor.BridgeActivity;
import com.getcapacitor.JSObject;

/**
 * Main Activity for RiseUp Smart Alarm.
 * Wakes the screen, turns on display over lock screen, and routes incoming alarm events.
 */
public class MainActivity extends BridgeActivity {

    @Override
    public void onCreate(Bundle savedInstanceState) {
        // Register the native AlarmBridge plugin with Capacitor
        registerPlugin(AlarmBridgePlugin.class);

        super.onCreate(savedInstanceState);

        // Turn on screen and show over keyguard/lock screen
        setupLockScreenFlags();

        // Check if opened by an active alarm
        handleAlarmIntent(getIntent());
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        setIntent(intent);
        setupLockScreenFlags();
        handleAlarmIntent(intent);
    }

    private void setupLockScreenFlags() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O_MR1) {
            setShowWhenLocked(true);
            setTurnScreenOn(true);
        } else {
            getWindow().addFlags(
                    WindowManager.LayoutParams.FLAG_SHOW_WHEN_LOCKED |
                    WindowManager.LayoutParams.FLAG_DISMISS_KEYGUARD |
                    WindowManager.LayoutParams.FLAG_TURN_SCREEN_ON
            );
        }
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
    }

    private void handleAlarmIntent(Intent intent) {
        if (intent == null) return;

        String alarmId = intent.getStringExtra("trigger_alarm_id");
        if (alarmId == null) {
            alarmId = intent.getStringExtra(AlarmManagerHelper.EXTRA_ALARM_ID);
        }
        // A snoozed alarm fires under "<originalId>__snooze" — strip the
        // suffix so the JS side finds the original alarm and shows its
        // ringing screen.
        if (alarmId != null && alarmId.endsWith("__snooze")) {
            alarmId = alarmId.substring(0, alarmId.length() - "__snooze".length());
        }

        if (alarmId != null && !alarmId.isEmpty()) {
            final String activeId = alarmId;
            // Notify the webview bridge that an alarm has fired
            getBridge().getWebView().postDelayed(() -> {
                try {
                    String script = "window.dispatchEvent(new CustomEvent('riseup_native_alarm_fired', { detail: { alarmId: '" + activeId + "' } }));";
                    getBridge().getWebView().evaluateJavascript(script, null);
                } catch (Exception ignored) {}
            }, 500);
        }
    }
}
