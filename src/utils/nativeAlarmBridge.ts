/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Capacitor, registerPlugin } from '@capacitor/core';
import { Alarm } from '../types';
import { getNextAlarmDate } from './alarmScheduler';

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
  }): Promise<{ success: boolean; scheduledTime: string }>;

  cancelAlarm(options: { alarmId: string }): Promise<{ success: boolean }>;

  cancelAllAlarms(): Promise<{ success: boolean }>;

  syncAllAlarms(options: { alarmsJson: string }): Promise<{ success: boolean; count: number }>;

  checkExactAlarmPermission(): Promise<{ canSchedule: boolean; apiLevel: number }>;

  requestExactAlarmSettings(): Promise<{ opened: boolean }>;

  requestIgnoreBatteryOptimizations(): Promise<{ opened: boolean }>;

  stopCurrentAlarm(): Promise<{ success: boolean }>;

  snoozeCurrentAlarm(options: { minutes: number }): Promise<{ success: boolean }>;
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
    stopCurrentAlarm: async () => ({ success: false }),
    snoozeCurrentAlarm: async () => ({ success: false }),
  },
});

export const isNativeAndroid = (): boolean => {
  return Capacitor.isNativePlatform() && Capacitor.getPlatform() === 'android';
};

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
