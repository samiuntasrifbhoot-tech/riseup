/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Alarm, AlarmLogEvent, AppSettings, CustomSound, SleepSettings } from '../types';

const ALARMS_KEY = 'riseup_alarms_v1';
const SLEEP_KEY = 'riseup_sleep_v1';
const STATS_KEY = 'riseup_stats_v1';
const SETTINGS_KEY = 'riseup_settings_v1';
const CUSTOM_SOUNDS_KEY = 'riseup_custom_sounds_v1';

const DEFAULT_ALARMS: Alarm[] = [
  {
    id: 'alarm_1',
    time: '05:07',
    label: 'Wake up early',
    enabled: true,
    repeatDays: [1, 2, 3, 4, 5, 6, 0], // Mon to Sun
    color: '#00f2fe',
    wallpaper: 'mountain',
    soundId: 'radar',
    volume: 85,
    fadeIn: true,
    vibration: true,
    speakTime: true,
    allowSnooze: true,
    snoozeDuration: 5,
    maxSnoozeCount: 3,
    currentSnoozeCount: 0,
    showTime: true,
    showDate: true,
    mission: {
      type: 'memory',
      difficulty: 'easy',
      memoryGridSize: 4,
    },
    createdAt: Date.now() - 86400000 * 7,
  },
  {
    id: 'alarm_2',
    time: '06:30',
    label: 'Morning Workout & Run',
    enabled: true,
    repeatDays: [1, 2, 3, 4, 5, 6, 0], // Mon-Sun (Every day)
    color: '#ff4757',
    wallpaper: 'dawn',
    soundId: 'cyber',
    volume: 90,
    fadeIn: false,
    vibration: true,
    speakTime: false,
    allowSnooze: false, // Demonstrate NO SNOOZE by default on workout
    snoozeDuration: 5,
    maxSnoozeCount: 0,
    currentSnoozeCount: 0,
    showTime: true,
    showDate: true,
    mission: {
      type: 'math',
      difficulty: 'medium',
      mathProblemsCount: 3,
    },
    createdAt: Date.now() - 86400000 * 5,
  },
  {
    id: 'alarm_3',
    time: '07:45',
    label: 'Daily Standup Call',
    enabled: false,
    repeatDays: [1, 2, 3, 4, 5, 6, 0],
    color: '#a855f7',
    wallpaper: 'nebula',
    soundId: 'digital',
    volume: 80,
    fadeIn: true,
    vibration: true,
    speakTime: false,
    allowSnooze: true,
    snoozeDuration: 10,
    maxSnoozeCount: 1,
    currentSnoozeCount: 0,
    showTime: true,
    showDate: true,
    mission: {
      type: 'typing',
      difficulty: 'easy',
      typingPhrase: 'I am energized and ready to conquer the day',
    },
    createdAt: Date.now() - 86400000 * 3,
  },
];

const DEFAULT_SLEEP: SleepSettings = {
  bedtime: '23:00',
  wakeTime: '07:00',
  sleepGoalMinutes: 480, // 8 hr
  sleepModeEnabled: false,
  activeAmbientSound: 'ocean',
  ambientTimerMinutes: 30,
  checklist: [
    { id: 'c1', title: 'Dim blue light & screens', description: 'Put phone into night mode 30m before bed', completed: true },
    { id: 'c2', title: 'Hydrate with a glass of water', description: 'Keeps metabolism balanced overnight', completed: true },
    { id: 'c3', title: 'Keep room cool and quiet', description: 'Target temperature around 18-20°C (65-68°F)', completed: false },
    { id: 'c4', title: 'Light reading or gratitude journal', description: 'Relaxes cortisol levels for deep sleep', completed: false },
    { id: 'c5', title: 'Check next day alarm is armed', description: 'Assures peaceful morning wake-up', completed: true },
  ],
};

const DEFAULT_STATS: AlarmLogEvent[] = [
  // 17 successful, 3 missed/snoozed (85% success rate matching the screenshot)
  { id: 's1', alarmId: 'alarm_1', label: 'Wake up early', scheduledTime: '05:07', actualWakeTime: '05:08', date: '2026-10-05', status: 'successful', missionType: 'memory', timeToDismissSeconds: 32 },
  { id: 's2', alarmId: 'alarm_1', label: 'Wake up early', scheduledTime: '05:07', actualWakeTime: '05:09', date: '2026-10-06', status: 'successful', missionType: 'memory', timeToDismissSeconds: 45 },
  { id: 's3', alarmId: 'alarm_1', label: 'Wake up early', scheduledTime: '05:07', actualWakeTime: '05:22', date: '2026-10-07', status: 'snoozed', missionType: 'memory', timeToDismissSeconds: 120 },
  { id: 's4', alarmId: 'alarm_1', label: 'Wake up early', scheduledTime: '05:07', actualWakeTime: '05:07', date: '2026-10-08', status: 'successful', missionType: 'memory', timeToDismissSeconds: 28 },
  { id: 's5', alarmId: 'alarm_1', label: 'Wake up early', scheduledTime: '05:07', actualWakeTime: '05:08', date: '2026-10-09', status: 'successful', missionType: 'memory', timeToDismissSeconds: 35 },
  { id: 's6', alarmId: 'alarm_1', label: 'Wake up early', scheduledTime: '05:07', actualWakeTime: '05:08', date: '2026-10-10', status: 'successful', missionType: 'memory', timeToDismissSeconds: 40 },
  { id: 's7', alarmId: 'alarm_1', label: 'Wake up early', scheduledTime: '05:07', actualWakeTime: '05:10', date: '2026-10-11', status: 'successful', missionType: 'memory', timeToDismissSeconds: 52 },
  { id: 's8', alarmId: 'alarm_2', label: 'Morning Workout', scheduledTime: '06:30', actualWakeTime: '06:31', date: '2026-10-05', status: 'successful', missionType: 'math', timeToDismissSeconds: 48 },
  { id: 's9', alarmId: 'alarm_2', label: 'Morning Workout', scheduledTime: '06:30', actualWakeTime: '06:31', date: '2026-10-06', status: 'successful', missionType: 'math', timeToDismissSeconds: 42 },
  { id: 's10', alarmId: 'alarm_2', label: 'Morning Workout', scheduledTime: '06:30', actualWakeTime: '06:45', date: '2026-10-07', status: 'snoozed', missionType: 'math', timeToDismissSeconds: 140 },
  { id: 's11', alarmId: 'alarm_2', label: 'Morning Workout', scheduledTime: '06:30', actualWakeTime: '06:32', date: '2026-10-08', status: 'successful', missionType: 'math', timeToDismissSeconds: 39 },
  { id: 's12', alarmId: 'alarm_2', label: 'Morning Workout', scheduledTime: '06:30', actualWakeTime: '06:31', date: '2026-10-09', status: 'successful', missionType: 'math', timeToDismissSeconds: 30 },
  { id: 's13', alarmId: 'alarm_1', label: 'Wake up early', scheduledTime: '05:07', actualWakeTime: '05:08', date: '2026-09-28', status: 'successful', missionType: 'memory', timeToDismissSeconds: 33 },
  { id: 's14', alarmId: 'alarm_1', label: 'Wake up early', scheduledTime: '05:07', actualWakeTime: '05:07', date: '2026-09-29', status: 'successful', missionType: 'memory', timeToDismissSeconds: 25 },
  { id: 's15', alarmId: 'alarm_1', label: 'Wake up early', scheduledTime: '05:07', actualWakeTime: '05:08', date: '2026-09-30', status: 'successful', missionType: 'memory', timeToDismissSeconds: 36 },
  { id: 's16', alarmId: 'alarm_1', label: 'Wake up early', scheduledTime: '05:07', actualWakeTime: '05:40', date: '2026-10-01', status: 'missed', missionType: 'memory', timeToDismissSeconds: 240 },
  { id: 's17', alarmId: 'alarm_1', label: 'Wake up early', scheduledTime: '05:07', actualWakeTime: '05:09', date: '2026-10-02', status: 'successful', missionType: 'memory', timeToDismissSeconds: 44 },
  { id: 's18', alarmId: 'alarm_1', label: 'Wake up early', scheduledTime: '05:07', actualWakeTime: '05:08', date: '2026-10-03', status: 'successful', missionType: 'memory', timeToDismissSeconds: 38 },
  { id: 's19', alarmId: 'alarm_1', label: 'Wake up early', scheduledTime: '05:07', actualWakeTime: '05:08', date: '2026-10-04', status: 'successful', missionType: 'memory', timeToDismissSeconds: 31 },
  { id: 's20', alarmId: 'alarm_1', label: 'Wake up early', scheduledTime: '05:07', actualWakeTime: '05:07', date: '2026-10-12', status: 'successful', missionType: 'memory', timeToDismissSeconds: 22 },
];

const DEFAULT_SETTINGS: AppSettings = {
  theme: 'dark',
  timeFormat: '12',
  defaultSound: 'radar',
  defaultVolume: 80,
  defaultVibration: true,
  defaultSnooze: 5,
  fadeDurationSeconds: 20,
  notificationsEnabled: false,
  batteryNoticeSeen: false,
  enableAds: true,
  adSenseClientId: 'ca-pub-test',
  adsConsentGranted: true,
  adFreePremium: false,
};

export const getStoredAlarms = (): Alarm[] => {
  try {
    const raw = localStorage.getItem(ALARMS_KEY);
    if (!raw) {
      localStorage.setItem(ALARMS_KEY, JSON.stringify(DEFAULT_ALARMS));
      return DEFAULT_ALARMS;
    }
    const parsed: Alarm[] = JSON.parse(raw);
    return parsed.map((a) => {
      let days = a.repeatDays;
      // If repeatDays was missing or was default weekdays [1,2,3,4,5], upgrade to all 7 days so it rings today!
      if (!days || (Array.isArray(days) && days.length === 5 && !days.includes(0))) {
        days = [1, 2, 3, 4, 5, 6, 0];
      }
      return {
        ...a,
        repeatDays: days,
        allowSnooze: a.allowSnooze !== false, // Default to true if not set
      };
    });
  } catch {
    return DEFAULT_ALARMS;
  }
};

export const saveAlarms = (alarms: Alarm[]): void => {
  try {
    localStorage.setItem(ALARMS_KEY, JSON.stringify(alarms));
  } catch (e) {
    console.error('Failed to save alarms to localStorage', e);
  }
};

export {
  getCustomSounds as getStoredCustomSounds,
  storeCustomSound as saveCustomSound,
  removeCustomSound as deleteCustomSound,
  getCustomSoundById,
} from './soundDb';

export const getStoredSleep = (): SleepSettings => {
  try {
    const raw = localStorage.getItem(SLEEP_KEY);
    if (!raw) {
      localStorage.setItem(SLEEP_KEY, JSON.stringify(DEFAULT_SLEEP));
      return DEFAULT_SLEEP;
    }
    return JSON.parse(raw);
  } catch {
    return DEFAULT_SLEEP;
  }
};

export const saveSleep = (sleep: SleepSettings): void => {
  try {
    localStorage.setItem(SLEEP_KEY, JSON.stringify(sleep));
  } catch (e) {
    console.error('Failed to save sleep settings', e);
  }
};

export const getStoredStats = (): AlarmLogEvent[] => {
  try {
    const raw = localStorage.getItem(STATS_KEY);
    if (!raw) {
      localStorage.setItem(STATS_KEY, JSON.stringify(DEFAULT_STATS));
      return DEFAULT_STATS;
    }
    return JSON.parse(raw);
  } catch {
    return DEFAULT_STATS;
  }
};

export const logAlarmEvent = (event: Omit<AlarmLogEvent, 'id'>): void => {
  try {
    const events = getStoredStats();
    const newEvent: AlarmLogEvent = {
      ...event,
      id: 'stat_' + Date.now(),
    };
    events.unshift(newEvent);
    // Keep max 200 events for low-RAM performance
    if (events.length > 200) events.pop();
    localStorage.setItem(STATS_KEY, JSON.stringify(events));
  } catch (e) {
    console.error('Failed to log alarm event', e);
  }
};

export const getStoredSettings = (): AppSettings => {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) {
      localStorage.setItem(SETTINGS_KEY, JSON.stringify(DEFAULT_SETTINGS));
      return DEFAULT_SETTINGS;
    }
    return { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_SETTINGS;
  }
};

export const saveSettings = (settings: AppSettings): void => {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch (e) {
    console.error('Failed to save settings', e);
  }
};

export const resetAllData = (): void => {
  localStorage.removeItem(ALARMS_KEY);
  localStorage.removeItem(SLEEP_KEY);
  localStorage.removeItem(STATS_KEY);
  localStorage.removeItem(SETTINGS_KEY);
  localStorage.removeItem(CUSTOM_SOUNDS_KEY);
};
