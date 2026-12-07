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

/**
 * First-install defaults.
 *
 * NOTE: there are deliberately NO demo alarms and NO demo stats here.
 * Previously the app shipped with 3 enabled demo alarms (05:07, 06:30,
 * 07:45) and 20 fake wake-up records showing "85% success" — those demo
 * alarms would REALLY ring on a fresh install, and the fake stats lied
 * about the user's sleep. A fresh install now starts empty: the user
 * creates their first alarm, and stats only ever show real wake-ups.
 */
const DEFAULT_ALARMS: Alarm[] = [];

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

const DEFAULT_STATS: AlarmLogEvent[] = [];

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
  phoneSetupSeen: false,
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
    return parsed.map((a) => ({
      ...a,
      // Never silently rewrite the user's repeat days. (Previously a
      // 5-day weekday alarm was force-upgraded to all 7 days on load.)
      allowSnooze: a.allowSnooze !== false, // Default to true if not set
    }));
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
