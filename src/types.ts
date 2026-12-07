/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type MissionType =
  | 'none'
  | 'math'
  | 'memory'
  | 'typing'
  | 'shake'
  | 'qr'
  | 'photo'
  | 'steps'
  | 'squat'
  | 'object'
  | 'voice'
  | 'pulse';

export type MissionDifficulty = 'easy' | 'medium' | 'hard';

export interface MissionConfig {
  type: MissionType;
  difficulty: MissionDifficulty;
  mathProblemsCount?: number; // e.g. 3
  memoryGridSize?: number; // e.g. 4
  shakeCount?: number; // e.g. 25
  typingPhrase?: string;
  savedQrCode?: string; // QR string to match
  // 1. Registered Place Photo Mission (বাথরুম বেসিন, পড়ার টেবিল ইত্যাদি নির্দিষ্ট স্থানের ছবি)
  photoTargetName?: string; // e.g. "Bathroom Sink / বেসিন", "Reading Desk"
  registeredPhotoUrl?: string; // Pre-saved photo taken by user of the place
  // 2. AI Object Detector Mission (টুথব্রাশ, কফি মগ, জুতা ইত্যাদি)
  targetObject?: 'toothbrush' | 'mug' | 'bottle' | 'shoes' | 'laptop' | 'book';
  // 3. Physical movement counters
  stepsTarget?: number; // e.g. 20 steps
  squatTarget?: number; // e.g. 10 squats
  // 4. Optical PPG Heart Rate & Capillary Blood Flow Sensor (ক্যামেরা লেন্সের ওপর আঙুল রাখা)
  pulseDurationSeconds?: number; // e.g. 15
  // 5. AI Voice Wake-Up Alertness Verification (সকালের মৌখিক প্রশ্ন ও বুদ্ধিমত্তা যাচাই)
  voiceQuestionType?: 'general' | 'math_logic' | 'morning_routine';
  voiceLanguage?: 'bn' | 'en';
}

export interface CustomSound {
  id: string;
  name: string;
  dataUrl: string; // base64 or audio blob url
  size?: number;
  createdAt: number;
}

export interface Alarm {
  id: string;
  time: string; // "HH:MM" 24h format, e.g. "05:07"
  label: string; // e.g. "Wake up early"
  enabled: boolean;
  repeatDays: number[]; // 0=Sun, 1=Mon, ..., 6=Sat. Empty means one-time
  color: string; // hex accent, e.g. "#00f2fe"
  wallpaper: 'mountain' | 'dawn' | 'nebula' | 'sunset' | 'forest';
  soundId: string; // id of sound or custom sound
  volume: number; // 0-100
  fadeIn: boolean; // gradual volume
  vibration: boolean;
  speakTime: boolean; // voice announcement
  allowSnooze: boolean; // whether snooze is permitted
  snoozeDuration: number; // in minutes (e.g. 5)
  maxSnoozeCount: number; // max times allowed
  currentSnoozeCount: number;
  showTime: boolean;
  showDate: boolean;
  mission: MissionConfig; // Primary mission
  missions?: MissionConfig[]; // Chained challenges sequence (up to 5 like Alarmy!)
  lastTriggeredDate?: string; // "YYYY-MM-DD" when it last rang
  createdAt: number;
}

export type SoundCategory = 'tone' | 'voice' | 'ambient';

export interface SoundItem {
  id: string;
  name: string;
  category: SoundCategory;
  description: string;
  badge?: string;
}

export interface SleepRoutineItem {
  id: string;
  title: string;
  description: string;
  completed: boolean;
}

export interface SleepSettings {
  bedtime: string; // "23:00"
  wakeTime: string; // "07:00"
  sleepGoalMinutes: number; // 480 = 8h
  sleepModeEnabled: boolean;
  activeAmbientSound: string; // 'ocean' | 'rain' | 'campfire' | 'whitenoise' | 'crickets'
  ambientTimerMinutes: number; // 15, 30, 60 or 0 for continuous
  ambientTimerRemaining?: number;
  checklist: SleepRoutineItem[];
}

export interface AlarmLogEvent {
  id: string;
  alarmId: string;
  label: string;
  scheduledTime: string;
  actualWakeTime: string;
  date: string; // "YYYY-MM-DD"
  status: 'successful' | 'snoozed' | 'missed';
  missionType: MissionType;
  timeToDismissSeconds: number;
}

export interface AppSettings {
  theme: 'dark' | 'light' | 'system';
  timeFormat: '12' | '24';
  defaultSound: string;
  defaultVolume: number;
  defaultVibration: boolean;
  defaultSnooze: number;
  fadeDurationSeconds: number;
  notificationsEnabled: boolean;
  batteryNoticeSeen: boolean;
  /** Phone Setup checklist (battery / exact alarm / notifications) was shown. */
  phoneSetupSeen: boolean;
  // Monetization & Play Store Ads
  enableAds: boolean;
  adSenseClientId?: string;
  adsConsentGranted?: boolean;
  adFreePremium?: boolean;
}

export type NavigationTab = 'alarm' | 'missions' | 'sound' | 'custom' | 'sleep' | 'stats' | 'settings' | 'phonesetup';
