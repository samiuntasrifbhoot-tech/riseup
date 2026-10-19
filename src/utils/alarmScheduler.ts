/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Alarm } from '../types';

export interface NextAlarmInfo {
  alarm: Alarm | null;
  countdownText: string;
  targetDate: Date | null;
  hoursLeft: number;
  minutesLeft: number;
}

export function formatTime(timeStr: string, format24: boolean = false): { time: string; period: string } {
  const [hStr, mStr] = timeStr.split(':');
  const h = parseInt(hStr, 10);
  const m = parseInt(mStr, 10);
  const mm = m < 10 ? `0${m}` : `${m}`;

  if (format24) {
    const hh = h < 10 ? `0${h}` : `${h}`;
    return { time: `${hh}:${mm}`, period: '' };
  }

  const period = h >= 12 ? 'PM' : 'AM';
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return { time: `${h12}:${mm}`, period };
}

export function getRepeatDaysLabel(days: number[]): string {
  if (days.length === 0) return 'One-time';
  if (days.length === 7) return 'Mon, Tue, Wed, Thu, Fri, Sat, Sun';
  if (days.length === 5 && !days.includes(0) && !days.includes(6)) return 'Weekdays';
  if (days.length === 2 && days.includes(0) && days.includes(6)) return 'Weekends';

  const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  // Sort starting from Mon (1) to Sun (0)
  const sorted = [...days].sort((a, b) => {
    const orderA = a === 0 ? 7 : a;
    const orderB = b === 0 ? 7 : b;
    return orderA - orderB;
  });

  return sorted.map((d) => dayNames[d]).join(', ');
}

// Find next trigger timestamp for an alarm
export function getNextAlarmDate(alarm: Alarm, fromDate: Date = new Date()): Date {
  const [alarmH, alarmM] = alarm.time.split(':').map(Number);
  const now = new Date(fromDate);
  const currentDay = now.getDay(); // 0 is Sun

  // If one-time alarm (no repeat days)
  if (alarm.repeatDays.length === 0) {
    const target = new Date(now);
    target.setHours(alarmH, alarmM, 0, 0);
    // If target has passed today by more than 1 minute, schedule for tomorrow
    if (target.getTime() < now.getTime() - 60000) {
      target.setDate(target.getDate() + 1);
    }
    return target;
  }

  // Repeating alarm: check next 7 days
  for (let offset = 0; offset <= 7; offset++) {
    const checkDate = new Date(now);
    checkDate.setDate(now.getDate() + offset);
    const dayOfWeek = checkDate.getDay();

    if (alarm.repeatDays.includes(dayOfWeek)) {
      const target = new Date(checkDate);
      target.setHours(alarmH, alarmM, 0, 0);
      // If today and within current minute or in future
      if (offset === 0) {
        if (target.getTime() >= now.getTime() - 60000) {
          return target;
        }
      } else {
        return target;
      }
    }
  }

  // Fallback next occurrence
  const fallback = new Date(now);
  fallback.setDate(fallback.getDate() + 1);
  fallback.setHours(alarmH, alarmM, 0, 0);
  return fallback;
}

// Calculate human-friendly time until alarm
export function getTimeUntilAlarm(timeStr: string): { hours: number; minutes: number; text: string; textBn: string } {
  const [targetH, targetM] = timeStr.split(':').map(Number);
  const now = new Date();
  const currentTotal = now.getHours() * 60 + now.getMinutes();
  const targetTotal = targetH * 60 + targetM;

  let diff = targetTotal - currentTotal;
  if (diff <= 0) {
    diff += 24 * 60; // Next day
  }

  const hours = Math.floor(diff / 60);
  const minutes = diff % 60;

  let text = '';
  let textBn = '';

  if (hours > 0 && minutes > 0) {
    text = `Rings in ${hours}h ${minutes}m`;
    textBn = `আর ${hours} ঘণ্টা ${minutes} মিনিট পর বাজবে`;
  } else if (hours > 0) {
    text = `Rings in ${hours} hour${hours > 1 ? 's' : ''}`;
    textBn = `আর ${hours} ঘণ্টা পর বাজবে`;
  } else {
    text = `Rings in ${minutes} minute${minutes > 1 ? 's' : ''}`;
    textBn = `আর মাত্র ${minutes} মিনিট পর বাজবে`;
  }

  return { hours, minutes, text, textBn };
}

// Compute the soonest active alarm across all enabled alarms
export function getNextScheduledAlarm(alarms: Alarm[], now: Date = new Date()): NextAlarmInfo {
  const enabledAlarms = alarms.filter((a) => a.enabled);
  if (enabledAlarms.length === 0) {
    return {
      alarm: null,
      countdownText: 'No alarms set',
      targetDate: null,
      hoursLeft: 0,
      minutesLeft: 0,
    };
  }

  let soonestAlarm: Alarm | null = null;
  let soonestDate: Date | null = null;

  for (const alarm of enabledAlarms) {
    const nextDate = getNextAlarmDate(alarm, now);
    if (!soonestDate || nextDate < soonestDate) {
      soonestDate = nextDate;
      soonestAlarm = alarm;
    }
  }

  if (!soonestAlarm || !soonestDate) {
    return {
      alarm: null,
      countdownText: 'No alarms set',
      targetDate: null,
      hoursLeft: 0,
      minutesLeft: 0,
    };
  }

  const diffMs = soonestDate.getTime() - now.getTime();
  const totalMinutes = Math.max(1, Math.floor(diffMs / (1000 * 60)));
  const hoursLeft = Math.floor(totalMinutes / 60);
  const minutesLeft = totalMinutes % 60;

  let countdownText = '';
  if (hoursLeft > 0) {
    countdownText = `Ring in ${hoursLeft} hr. ${minutesLeft} min`;
  } else {
    countdownText = `Ring in ${minutesLeft} min`;
  }

  return {
    alarm: soonestAlarm,
    countdownText,
    targetDate: soonestDate,
    hoursLeft,
    minutesLeft,
  };
}

// Wake Lock manager for keeping display on during ringing
class ScreenWakeLock {
  private sentinel: unknown = null;

  public async acquire() {
    if ('wakeLock' in navigator) {
      try {
        const nav = navigator as unknown as { wakeLock: { request: (type: string) => Promise<unknown> } };
        this.sentinel = await nav.wakeLock.request('screen');
      } catch (err) {
        console.warn('WakeLock acquire failed', err);
      }
    }
  }

  public release() {
    if (this.sentinel && typeof (this.sentinel as { release?: () => void }).release === 'function') {
      try {
        (this.sentinel as { release: () => void }).release();
      } catch {
        // ignore
      }
      this.sentinel = null;
    }
  }
}

export const wakeLockManager = new ScreenWakeLock();
