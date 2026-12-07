/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Capacitor, registerPlugin } from '@capacitor/core';
import { Alarm } from '../types';
import { getNextAlarmDate } from './alarmScheduler';
import { getCustomSoundById } from './soundDb';

export interface NativeAlarmBridgePlugin {
  scheduleAlarm(options: {
    alarmId: string;
    triggerTimestamp: number;
    label: string;
    soundId: string;
    volume: number;
    vibration: boolean;
    repeatDays: number[];
    missionType: string;
    fadeIn: boolean;
  }): Promise<{ success: boolean; scheduledTime: string }>;

  cancelAlarm(options: { alarmId: string }): Promise<{ success: boolean }>;

  cancelAllAlarms(): Promise<{ success: boolean }>;

  syncAllAlarms(options: { alarmsJson: string }): Promise<{ success: boolean; count: number }>;

  checkExactAlarmPermission(): Promise<{ canSchedule: boolean; apiLevel: number }>;

  requestExactAlarmSettings(): Promise<{ opened: boolean }>;

  requestIgnoreBatteryOptimizations(): Promise<{ opened: boolean }>;

  /**
   * One-shot readiness check for the Phone Setup screen. On native Android
   * reports battery-optimization exemption, exact-alarm permission and
   * whether notifications are enabled.
   */
  checkPhoneSetup(): Promise<{
    batteryExempt: boolean;
    exactAlarm: boolean;
    notificationsEnabled: boolean;
    apiLevel: number;
  }>;

  /** Open the system notification settings page for this app. */
  openNotificationSettings(): Promise<{ opened: boolean }>;

  /** Open the system "App info" page for this app. */
  openAppDetailsSettings(): Promise<{ opened: boolean }>;

  stopCurrentAlarm(): Promise<{ success: boolean }>;

  snoozeCurrentAlarm(options: { minutes: number }): Promise<{ success: boolean }>;

  /**
   * Save a custom tone (base64 data URL) as a real file in native internal
   * storage so the foreground service can play it when the app is closed.
   */
  saveCustomSoundFile(options: { soundId: string; dataUrl: string }): Promise<{ success: boolean; path: string }>;

  /** Mute / unmute the tone that is currently ringing. */
  setAlarmMuted(options: { muted: boolean }): Promise<{ success: boolean }>;
}

// Register the custom Capacitor native plugin
export const NativeAlarm = registerPlugin<NativeAlarmBridgePlugin>('AlarmBridge', {
  web: {
    scheduleAlarm: async () => ({ success: false, scheduledTime: '' }),
    cancelAlarm: async () => ({ success: false }),
    cancelAllAlarms: async () => ({ success: false }),
    syncAllAlarms: async () => ({ success: false, count: 0 }),
    checkExactAlarmPermission: async () => ({ canSchedule: true, apiLevel: 0 }),
    requestExactAlarmSettings: async () => ({ opened: false }),
    requestIgnoreBatteryOptimizations: async () => ({ opened: false }),
    checkPhoneSetup: async () => ({
      batteryExempt: false,
      exactAlarm: true,
      notificationsEnabled: true,
      apiLevel: 0,
    }),
    openNotificationSettings: async () => ({ opened: false }),
    openAppDetailsSettings: async () => ({ opened: false }),
    stopCurrentAlarm: async () => ({ success: false }),
    snoozeCurrentAlarm: async () => ({ success: false }),
    saveCustomSoundFile: async () => ({ success: false, path: '' }),
    setAlarmMuted: async () => ({ success: false }),
  },
});

export const isNativeAndroid = (): boolean => {
  return Capacitor.isNativePlatform() && Capacitor.getPlatform() === 'android';
};

/**
 * Copy a custom tone into native internal storage so the foreground service
 * can play it when the app is closed. Built-in tones need nothing — they
 * are bundled as res/raw files. No-op on web and for built-in tones.
 */
export async function saveCustomToneToNative(soundId: string): Promise<boolean> {
  if (!isNativeAndroid() || !soundId.startsWith('custom_')) return true;
  try {
    const custom = getCustomSoundById(soundId);
    if (!custom || !custom.dataUrl) {
      console.warn('Custom tone not found in store:', soundId);
      return false;
    }
    const res = await NativeAlarm.saveCustomSoundFile({ soundId, dataUrl: custom.dataUrl });
    return res.success;
  } catch (err) {
    console.error('Failed to save custom tone to native storage:', err);
    return false;
  }
}

/** Mute / unmute the tone that is currently ringing (native service). */
export async function setNativeAlarmMuted(muted: boolean): Promise<boolean> {
  if (!isNativeAndroid()) return false;
  try {
    const res = await NativeAlarm.setAlarmMuted({ muted });
    return res.success;
  } catch {
    return false;
  }
}

/**
 * Sync an alarm to Android native AlarmManager.
 * Uses exact hardware AlarmClock scheduling (setAlarmClock).
 */
export async function scheduleAlarmOnNative(alarm: Alarm): Promise<boolean> {
  if (!isNativeAndroid()) return false;

  try {
    if (!alarm.enabled) {
      await NativeAlarm.cancelAlarm({ alarmId: alarm.id });
      return true;
    }

    // Custom tones must exist as native files BEFORE the alarm is scheduled,
    // otherwise the service cannot find them at ring time.
    await saveCustomToneToNative(alarm.soundId);

    const nextDate = getNextAlarmDate(alarm);
    const triggerTimestamp = nextDate.getTime();

    const result = await NativeAlarm.scheduleAlarm({
      alarmId: alarm.id,
      triggerTimestamp,
      label: alarm.label || 'RiseUp Wake Alarm',
      soundId: alarm.soundId || 'radar',
      volume: alarm.volume ?? 85,
      vibration: alarm.vibration !== false,
      repeatDays: alarm.repeatDays || [1, 2, 3, 4, 5, 6, 0],
      missionType: alarm.mission?.type || 'none',
      fadeIn: alarm.fadeIn !== false,
    });

    return result.success;
  } catch (err) {
    console.error('Failed to schedule native alarm:', err);
    return false;
  }
}

/**
 * Cancel a native alarm.
 */
export async function cancelAlarmOnNative(alarmId: string): Promise<boolean> {
  if (!isNativeAndroid()) return false;

  try {
    const res = await NativeAlarm.cancelAlarm({ alarmId });
    return res.success;
  } catch (err) {
    console.error('Failed to cancel native alarm:', err);
    return false;
  }
}

/**
 * Bulk sync all alarms to native SharedPreferences and schedule next triggers with AlarmManager.
 */
export async function syncAllAlarmsToNative(alarms: Alarm[]): Promise<boolean> {
  if (!isNativeAndroid()) return false;

  try {
    // Save every custom tone used by an enabled alarm as a native file first.
    const customIds = [...new Set(alarms.filter((a) => a.enabled).map((a) => a.soundId))].filter((id) =>
      id.startsWith('custom_')
    );
    for (const id of customIds) {
      await saveCustomToneToNative(id);
    }

    const res = await NativeAlarm.syncAllAlarms({
      alarmsJson: JSON.stringify(alarms),
    });
    return res.success;
  } catch (err) {
    console.error('Failed to sync all alarms to native:', err);
    return false;
  }
}

/**
 * Check if the device allows exact alarms (Android 12+ SCHEDULE_EXACT_ALARM).
 */
export async function checkExactAlarmPermission(): Promise<boolean> {
  if (!isNativeAndroid()) return true;

  try {
    const res = await NativeAlarm.checkExactAlarmPermission();
    return res.canSchedule;
  } catch {
    return true;
  }
}

/**
 * Open Android system settings to grant SCHEDULE_EXACT_ALARM permission.
 */
export async function openExactAlarmSettings(): Promise<void> {
  if (!isNativeAndroid()) return;

  try {
    await NativeAlarm.requestExactAlarmSettings();
  } catch (e) {
    console.warn('Could not open exact alarm settings', e);
  }
}

/**
 * Prompt user to disable battery optimization (REQUEST_IGNORE_BATTERY_OPTIMIZATIONS).
 */
export async function openBatteryOptimizationSettings(): Promise<void> {
  if (!isNativeAndroid()) return;

  try {
    await NativeAlarm.requestIgnoreBatteryOptimizations();
  } catch (e) {
    console.warn('Could not open battery optimization settings', e);
  }
}

export interface PhoneSetupStatus {
  /** Battery optimization is OFF for RiseUp (exempt) — the big one. */
  batteryExempt: boolean;
  /** SCHEDULE_EXACT_ALARM granted (Android 12+). */
  exactAlarm: boolean;
  /** App notifications enabled. */
  notificationsEnabled: boolean;
  apiLevel: number;
  /** True when every check passed. */
  allReady: boolean;
}

/**
 * One-shot readiness check for the Phone Setup screen. On web/PWA there is
 * no native state to read, so everything reports "unknown" (false) and the
 * screen shows manual steps instead of live ticks.
 */
export async function checkPhoneSetup(): Promise<PhoneSetupStatus | null> {
  if (!isNativeAndroid()) return null;
  try {
    const res = await NativeAlarm.checkPhoneSetup();
    return {
      batteryExempt: res.batteryExempt,
      exactAlarm: res.exactAlarm,
      notificationsEnabled: res.notificationsEnabled,
      apiLevel: res.apiLevel,
      allReady: res.batteryExempt && res.exactAlarm && res.notificationsEnabled,
    };
  } catch {
    return null;
  }
}

/** Open the system notification settings page for this app. */
export async function openNotificationSettings(): Promise<void> {
  if (!isNativeAndroid()) return;
  try {
    await NativeAlarm.openNotificationSettings();
  } catch (e) {
    console.warn('Could not open notification settings', e);
  }
}

/** Open the system "App info" page for this app. */
export async function openAppDetailsSettings(): Promise<void> {
  if (!isNativeAndroid()) return;
  try {
    await NativeAlarm.openAppDetailsSettings();
  } catch (e) {
    console.warn('Could not open app details settings', e);
  }
}
