package com.riseup.smartalarm;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Context;
import android.content.Intent;
import android.content.pm.ServiceInfo;
import android.media.AudioAttributes;
import android.media.AudioManager;
import android.media.MediaPlayer;
import android.media.RingtoneManager;
import android.net.Uri;
import android.os.Build;
import android.os.IBinder;
import android.os.VibrationEffect;
import android.os.Vibrator;
import android.util.Log;

import androidx.annotation.Nullable;
import androidx.core.app.NotificationCompat;

/**
 * Foreground Service for Active Alarm.
 * Plays loud looping sound via USAGE_ALARM stream, vibrates device,
 * and presents FullScreenIntent to wake up and display lock-screen mission UI.
 */
public class AlarmForegroundService extends Service {
    private static final String TAG = "RiseUpAlarmService";
    public static final String CHANNEL_ID = "riseup_alarm_channel_high";
    public static final int NOTIFICATION_ID = 9001;

    public static final String ACTION_STOP_ALARM = "com.riseup.smartalarm.ACTION_STOP_ALARM";
    public static final String ACTION_SNOOZE_ALARM = "com.riseup.smartalarm.ACTION_SNOOZE_ALARM";

    private MediaPlayer mediaPlayer;
    private Vibrator vibrator;
    private String currentAlarmId;

    @Override
    public void onCreate() {
        super.onCreate();
        createNotificationChannel();
        vibrator = (Vibrator) getSystemService(Context.VIBRATOR_SERVICE);
    }

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        if (intent != null) {
            String action = intent.getAction();
            if (ACTION_STOP_ALARM.equals(action)) {
                stopAlarmAndSelf();
                return START_NOT_STICKY;
            } else if (ACTION_SNOOZE_ALARM.equals(action)) {
                handleSnooze();
                return START_NOT_STICKY;
            }

            currentAlarmId = intent.getStringExtra(AlarmManagerHelper.EXTRA_ALARM_ID);
            String label = intent.getStringExtra(AlarmManagerHelper.EXTRA_ALARM_LABEL);
            int volume = intent.getIntExtra(AlarmManagerHelper.EXTRA_ALARM_VOLUME, 90);
            boolean vibrate = intent.getBooleanExtra(AlarmManagerHelper.EXTRA_ALARM_VIBRATE, true);
            String soundId = intent.getStringExtra(AlarmManagerHelper.EXTRA_ALARM_SOUND);

            if (label == null || label.isEmpty()) {
                label = "RiseUp Wake-up Alarm";
            }

            // Start foreground notification with full-screen intent
            Notification notification = buildAlarmNotification(label);
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                startForeground(NOTIFICATION_ID, notification, ServiceInfo.FOREGROUND_SERVICE_TYPE_MEDIA_PLAYBACK);
            } else {
                startForeground(NOTIFICATION_ID, notification);
            }

            // Start playing loud looping alarm audio
            startAlarmAudio(volume, soundId);

            // Start vibration pattern
            if (vibrate) {
                startVibration();
            }

            // Automatically reschedule next repetition for recurring alarms
            AlarmManagerHelper.rescheduleAllAlarms(getApplicationContext());
        }

        // Release the initial wake lock once foreground service is up
        AlarmReceiver.releaseWakeLock();

        return START_STICKY;
    }

    private void startAlarmAudio(int volume, String soundId) {
        stopAudio();
        try {
            Uri soundUri = RingtoneManager.getDefaultUri(RingtoneManager.TYPE_ALARM);
            if (soundUri == null) {
                soundUri = RingtoneManager.getDefaultUri(RingtoneManager.TYPE_NOTIFICATION);
            }

            mediaPlayer = new MediaPlayer();
            mediaPlayer.setDataSource(getApplicationContext(), soundUri);

            AudioAttributes attributes = new AudioAttributes.Builder()
                    .setUsage(AudioAttributes.USAGE_ALARM)
                    .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
                    .setFlags(AudioAttributes.FLAG_AUDIBILITY_ENFORCED)
                    .build();

            mediaPlayer.setAudioAttributes(attributes);
            mediaPlayer.setAudioStreamType(AudioManager.STREAM_ALARM);
            mediaPlayer.setLooping(true);

            float vol = Math.max(0.2f, volume / 100.0f);
            mediaPlayer.setVolume(vol, vol);

            mediaPlayer.setOnPreparedListener(mp -> {
                try {
                    mp.start();
                    Log.i(TAG, "Native MediaPlayer started looping alarm sound");
                } catch (Exception e) {
                    Log.e(TAG, "Error starting MediaPlayer onPrepared", e);
                }
            });

            mediaPlayer.prepareAsync();
        } catch (Exception e) {
            Log.e(TAG, "Error initializing MediaPlayer: " + e.getMessage(), e);
        }
    }

    private void startVibration() {
        if (vibrator == null || !vibrator.hasVibrator()) return;
        long[] pattern = new long[]{0, 800, 400, 800, 400, 1000};
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            vibrator.vibrate(VibrationEffect.createWaveform(pattern, 0));
        } else {
            vibrator.vibrate(pattern, 0);
        }
    }

    private Notification buildAlarmNotification(String label) {
        int flags = PendingIntent.FLAG_UPDATE_CURRENT;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
            flags |= PendingIntent.FLAG_IMMUTABLE;
        }

        // Full Screen Intent to wake screen and launch MainActivity immediately
        Intent fullScreenIntent = new Intent(this, MainActivity.class);
        fullScreenIntent.putExtra("trigger_alarm_id", currentAlarmId);
        fullScreenIntent.addFlags(
                Intent.FLAG_ACTIVITY_NEW_TASK |
                Intent.FLAG_ACTIVITY_CLEAR_TOP |
                Intent.FLAG_ACTIVITY_SINGLE_TOP
        );
        PendingIntent fullScreenPendingIntent = PendingIntent.getActivity(this, 1001, fullScreenIntent, flags);

        // Snooze action
        Intent snoozeIntent = new Intent(this, AlarmNotificationActionReceiver.class);
        snoozeIntent.setAction(ACTION_SNOOZE_ALARM);
        snoozeIntent.putExtra(AlarmManagerHelper.EXTRA_ALARM_ID, currentAlarmId);
        PendingIntent snoozePendingIntent = PendingIntent.getBroadcast(this, 1002, snoozeIntent, flags);

        // Stop / Solve Mission action
        Intent solveIntent = new Intent(this, MainActivity.class);
        solveIntent.putExtra("trigger_alarm_id", currentAlarmId);
        solveIntent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        PendingIntent solvePendingIntent = PendingIntent.getActivity(this, 1003, solveIntent, flags);

        return new NotificationCompat.Builder(this, CHANNEL_ID)
                .setSmallIcon(android.R.drawable.ic_lock_idle_alarm)
                .setContentTitle(label)
                .setContentText("অ্যালার্ম বাজছে! মিশন সম্পন্ন করতে ট্যাপ করুন।")
                .setPriority(NotificationCompat.PRIORITY_MAX)
                .setCategory(NotificationCompat.CATEGORY_ALARM)
                .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
                .setOngoing(true)
                .setAutoCancel(false)
                .setContentIntent(fullScreenPendingIntent)
                .setFullScreenIntent(fullScreenPendingIntent, true)
                .addAction(android.R.drawable.ic_media_pause, "Snooze (5 min)", snoozePendingIntent)
                .addAction(android.R.drawable.ic_input_add, "Solve Mission", solvePendingIntent)
                .build();
    }

    private void handleSnooze() {
        Log.i(TAG, "Snoozing alarm for 5 minutes");
        stopAudio();
        stopVibration();

        long snoozeTrigger = System.currentTimeMillis() + (5 * 60 * 1000);
        AlarmManagerHelper.scheduleExactAlarm(
                getApplicationContext(),
                currentAlarmId != null ? currentAlarmId : "snooze",
                snoozeTrigger,
                "Snoozed Alarm",
                "radar",
                90,
                true,
                "math"
        );

        stopForeground(true);
        stopSelf();
    }

    private void stopAlarmAndSelf() {
        Log.i(TAG, "Stopping alarm foreground service");
        stopAudio();
        stopVibration();
        stopForeground(true);
        stopSelf();
    }

    private void stopAudio() {
        if (mediaPlayer != null) {
            try {
                if (mediaPlayer.isPlaying()) {
                    mediaPlayer.stop();
                }
                mediaPlayer.release();
            } catch (Exception ignored) {}
            mediaPlayer = null;
        }
    }

    private void stopVibration() {
        if (vibrator != null) {
            try {
                vibrator.cancel();
            } catch (Exception ignored) {}
        }
    }

    private void createNotificationChannel() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            NotificationChannel channel = new NotificationChannel(
                    CHANNEL_ID,
                    "RiseUp High Priority Alarms",
                    NotificationManager.IMPORTANCE_HIGH
            );
            channel.setDescription("Critical wake-up alarm notifications and lock screen alerts");
            channel.setSound(null, null); // Handled by our dedicated MediaPlayer USAGE_ALARM stream
            channel.enableVibration(false); // Handled by our custom vibrator
            channel.setLockscreenVisibility(Notification.VISIBILITY_PUBLIC);

            NotificationManager nm = (NotificationManager) getSystemService(Context.NOTIFICATION_SERVICE);
            if (nm != null) {
                nm.createNotificationChannel(channel);
            }
        }
    }

    @Override
    public void onDestroy() {
        stopAudio();
        stopVibration();
        super.onDestroy();
    }

    @Nullable
    @Override
    public IBinder onBind(Intent intent) {
        return null;
    }
}
