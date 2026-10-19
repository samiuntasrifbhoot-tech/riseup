/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useRef, useState } from 'react';
import { BarChart2, Bell, Moon, Settings as SettingsIcon } from 'lucide-react';
import {
  Alarm,
  AlarmLogEvent,
  AppSettings,
  MissionConfig,
  NavigationTab,
  SleepSettings,
} from './types';
import {
  getStoredAlarms,
  getStoredSettings,
  getStoredSleep,
  getStoredStats,
  logAlarmEvent,
  resetAllData,
  saveAlarms,
  saveSettings,
  saveSleep,
} from './utils/storage';
import { Screen1_Dashboard } from './screens/Screen1_Dashboard';
import { Screen2_Missions } from './screens/Screen2_Missions';
import { Screen3_Sound } from './screens/Screen3_Sound';
import { Screen4_Customization } from './screens/Screen4_Customization';
import { Screen5_Sleep } from './screens/Screen5_Sleep';
import { Screen6_ActiveAlarm } from './screens/Screen6_ActiveAlarm';
import { Screen7_Stats } from './screens/Screen7_Stats';
import { Screen8_Settings } from './screens/Screen8_Settings';
import { MissionSolverModal } from './components/MissionSolverModal';
import { OfflineIndicator } from './components/OfflineIndicator';
import { AndroidLimitationModal } from './components/AndroidLimitationModal';
import { BedsideNightstandModal } from './components/BedsideNightstandModal';
import { soundEngine } from './utils/audio';
import {
  isNativeAndroid,
  syncAllAlarmsToNative,
  cancelAlarmOnNative,
  NativeAlarm,
  checkExactAlarmPermission,
} from './utils/nativeAlarmBridge';

export default function App() {
  // Persistent data state
  const [alarms, setAlarms] = useState<Alarm[]>(() => getStoredAlarms());
  const [sleepSettings, setSleepSettings] = useState<SleepSettings>(() => getStoredSleep());
  const [stats, setStats] = useState<AlarmLogEvent[]>(() => getStoredStats());
  const [settings, setSettings] = useState<AppSettings>(() => getStoredSettings());

  // Navigation state
  const [activeTab, setActiveTab] = useState<NavigationTab>('alarm');
  const [editingAlarm, setEditingAlarm] = useState<Alarm | undefined>(undefined);

  // Active Ringing Alarm state (Screen 6)
  const [ringingAlarm, setRingingAlarm] = useState<Alarm | null>(null);

  // Active Snoozed Alarm target timestamp
  const [snoozeTarget, setSnoozeTarget] = useState<{ alarm: Alarm; triggerAt: number } | null>(null);

  // Preview mission modal state
  const [previewMission, setPreviewMission] = useState<MissionConfig | null>(null);

  // Android limitation modal state
  const [showAndroidModal, setShowAndroidModal] = useState(false);

  // Bedside Nightstand mode modal state
  const [showNightstand, setShowNightstand] = useState(false);

  // Set of triggered alarm keys to avoid duplicate rings while allowing new edits
  const triggeredAlarmsSetRef = useRef<Set<string>>(new Set());

  // Unlock audio pipeline on ANY user interaction anywhere on the screen
  useEffect(() => {
    const handleUserGesture = () => {
      soundEngine.unlockAudio();
    };
    window.addEventListener('touchstart', handleUserGesture, { passive: true });
    window.addEventListener('click', handleUserGesture, { passive: true });
    window.addEventListener('pointerdown', handleUserGesture, { passive: true });
    return () => {
      window.removeEventListener('touchstart', handleUserGesture);
      window.removeEventListener('click', handleUserGesture);
      window.removeEventListener('pointerdown', handleUserGesture);
    };
  }, []);

  // Save alarms when updated & keep audio background alive & sync with Native Android AlarmManager
  useEffect(() => {
    saveAlarms(alarms);
    const hasActiveAlarm = alarms.some((a) => a.enabled);
    if (hasActiveAlarm) {
      soundEngine.startKeepAlive();
    }
    // Automatically register/update alarms in Android's hardware RTC AlarmManager
    syncAllAlarmsToNative(alarms).catch((err) => console.warn('Native sync:', err));
  }, [alarms]);

  // Listen for Native Android AlarmManager launch event
  useEffect(() => {
    const handleNativeAlarmFired = (event: any) => {
      const alarmId = event?.detail?.alarmId || event?.alarmId;
      if (alarmId) {
        const target =
          alarms.find((a) => a.id === alarmId) ||
          getStoredAlarms().find((a) => a.id === alarmId);
        if (target) {
          triggerAlarm(target);
        }
      }
    };

    window.addEventListener('riseup_native_alarm_fired', handleNativeAlarmFired as EventListener);
    return () => {
      window.removeEventListener('riseup_native_alarm_fired', handleNativeAlarmFired as EventListener);
    };
  }, [alarms]);

  // Main alarm clock ticker with missed-window catchup, Web Worker background ticks & visibility wake-up
  useEffect(() => {
    const checkAlarms = () => {
      const now = new Date();
      const currentH = now.getHours();
      const currentM = now.getMinutes();
      const timeStr = `${currentH < 10 ? '0' : ''}${currentH}:${currentM < 10 ? '0' : ''}${currentM}`;
      const currentDay = now.getDay();

      // Check if a snoozed alarm is due
      if (snoozeTarget && Date.now() >= snoozeTarget.triggerAt && !ringingAlarm) {
        const snoozedAlarm = snoozeTarget.alarm;
        setSnoozeTarget(null);
        triggerAlarm(snoozedAlarm);
        return;
      }

      // Check all enabled alarms
      for (const alarm of alarms) {
        if (!alarm.enabled) continue;

        // Check day match (or one-time)
        const isTodayScheduled =
          alarm.repeatDays.length === 0 || alarm.repeatDays.includes(currentDay);
        if (!isTodayScheduled) continue;

        const [alarmH, alarmM] = alarm.time.split(':').map(Number);
        const alarmTotalMin = alarmH * 60 + alarmM;
        const currentTotalMin = currentH * 60 + currentM;
        const diff = currentTotalMin - alarmTotalMin;

        // Matches current minute, or up to 180 min (3 hours) delay in case mobile OS slept deeply
        const isDue = alarm.time === timeStr || (diff >= 0 && diff <= 180);
        const triggerKey = `${now.toDateString()}_${alarm.id}_${alarm.time}`;

        if (isDue && !ringingAlarm && !triggeredAlarmsSetRef.current.has(triggerKey)) {
          triggeredAlarmsSetRef.current.add(triggerKey);
          triggerAlarm(alarm);

          // If one-time, disable after trigger
          if (alarm.repeatDays.length === 0) {
            setAlarms((prev) =>
              prev.map((a) => (a.id === alarm.id ? { ...a, enabled: false } : a))
            );
          }
          break;
        }
      }
    };

    // Standard interval
    const interval = setInterval(checkAlarms, 1000);

    // Background Web Worker to prevent mobile browser throttling
    let worker: Worker | null = null;
    try {
      const blob = new Blob([`setInterval(() => postMessage('tick'), 1000);`], {
        type: 'application/javascript',
      });
      const workerUrl = URL.createObjectURL(blob);
      worker = new Worker(workerUrl);
      worker.onmessage = () => {
        checkAlarms();
      };
    } catch {
      // Worker fallback
    }

    // Immediate check whenever user unlocks phone or switches back to tab
    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        soundEngine.unlockAudio();
        checkAlarms();
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      clearInterval(interval);
      if (worker) worker.terminate();
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [alarms, ringingAlarm, snoozeTarget]);

  // Trigger ringing alarm
  const triggerAlarm = (alarm: Alarm) => {
    soundEngine.unlockAudio();
    soundEngine.startKeepAlive();
    soundEngine.playTone(alarm.soundId, (alarm.volume || 85) / 100, true);
    setRingingAlarm(alarm);

    // Browser Notification & Vibration
    if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
      try {
        new Notification(`⏰ ${alarm.label || 'RiseUp Alarm'}`, {
          body: `Time to wake up! Complete your mission to dismiss.`,
          icon: '/pwa-192x192.png',
        });
      } catch (err) {
        console.warn('Notification failed', err);
      }
    }
  };

  // Factory for default alarm with Heart Cardio mission default (Every day Mon-Sun)
  const createDefaultAlarm = (): Alarm => ({
    id: 'alarm_' + Date.now(),
    time: '07:00',
    label: 'Morning Alarm',
    enabled: true,
    repeatDays: [1, 2, 3, 4, 5, 6, 0], // Every day by default
    color: '#00f2fe',
    wallpaper: 'mountain',
    soundId: settings.defaultSound || 'radar',
    volume: settings.defaultVolume || 85,
    fadeIn: true,
    vibration: settings.defaultVibration !== false,
    speakTime: false,
    allowSnooze: true,
    snoozeDuration: settings.defaultSnooze || 5,
    maxSnoozeCount: 3,
    currentSnoozeCount: 0,
    showTime: true,
    showDate: true,
    mission: { type: 'squat', difficulty: 'easy', squatTarget: 10 },
    missions: [{ type: 'squat', difficulty: 'easy', squatTarget: 10 }],
    createdAt: Date.now(),
  });

  // Toggle alarm enabled/disabled with audio unlock
  const handleToggleAlarm = (id: string) => {
    soundEngine.unlockAudio();
    soundEngine.startKeepAlive();
    // Clear trigger key for this alarm so it can ring when re-enabled
    for (const key of triggeredAlarmsSetRef.current) {
      if (key.includes(id)) {
        triggeredAlarmsSetRef.current.delete(key);
      }
    }
    setAlarms((prev) =>
      prev.map((a) => (a.id === id ? { ...a, enabled: !a.enabled } : a))
    );
  };

  // Open alarm creator / editor
  const handleOpenAlarmEditor = (alarm?: Alarm) => {
    soundEngine.unlockAudio();
    setEditingAlarm(alarm ? { ...alarm } : createDefaultAlarm());
    setActiveTab('custom');
  };

  // Save alarm from custom screen
  const handleSaveAlarm = (savedAlarm: Alarm) => {
    soundEngine.unlockAudio();
    soundEngine.startKeepAlive();
    // Clear trigger key for this alarm so it can ring at the new time
    for (const key of triggeredAlarmsSetRef.current) {
      if (key.includes(savedAlarm.id)) {
        triggeredAlarmsSetRef.current.delete(key);
      }
    }

    setAlarms((prev) => {
      const exists = prev.some((a) => a.id === savedAlarm.id);
      if (exists) {
        return prev.map((a) => (a.id === savedAlarm.id ? savedAlarm : a));
      }
      return [savedAlarm, ...prev];
    });
    setEditingAlarm(undefined);
    setActiveTab('alarm');
  };

  // Delete alarm
  const handleDeleteAlarm = (id: string) => {
    cancelAlarmOnNative(id).catch(() => {});
    setAlarms((prev) => prev.filter((a) => a.id !== id));
    setEditingAlarm(undefined);
    setActiveTab('alarm');
  };

  // Dismiss ringing alarm (Screen 6)
  const handleDismissRingingAlarm = () => {
    if (ringingAlarm) {
      const now = new Date();
      const currentH = now.getHours();
      const currentM = now.getMinutes();
      const actualTime = `${currentH < 10 ? '0' : ''}${currentH}:${currentM < 10 ? '0' : ''}${currentM}`;
      const dateStr = now.toISOString().split('T')[0];

      logAlarmEvent({
        alarmId: ringingAlarm.id,
        label: ringingAlarm.label,
        scheduledTime: ringingAlarm.time,
        actualWakeTime: actualTime,
        date: dateStr,
        status: 'successful',
        missionType: ringingAlarm.mission.type,
        timeToDismissSeconds: 35,
      });

      setStats(getStoredStats());

      // Stop native background audio/vibrator service if on Android
      if (isNativeAndroid()) {
        NativeAlarm.stopCurrentAlarm().catch(() => {});
      }
    }
    setRingingAlarm(null);
  };

  // Snooze ringing alarm — reschedule to ring after snoozeDuration minutes
  const handleSnoozeRingingAlarm = () => {
    if (ringingAlarm) {
      const now = new Date();
      const dateStr = now.toISOString().split('T')[0];
      const snoozeMinutes = ringingAlarm.snoozeDuration || 5;
      const targetTimeMs = Date.now() + snoozeMinutes * 60 * 1000;

      // Reschedule snoozed alarm
      setSnoozeTarget({
        alarm: {
          ...ringingAlarm,
          currentSnoozeCount: (ringingAlarm.currentSnoozeCount || 0) + 1,
        },
        triggerAt: targetTimeMs,
      });

      // Snooze native service if on Android
      if (isNativeAndroid()) {
        NativeAlarm.snoozeCurrentAlarm({ minutes: snoozeMinutes }).catch(() => {});
      }

      logAlarmEvent({
        alarmId: ringingAlarm.id,
        label: ringingAlarm.label,
        scheduledTime: ringingAlarm.time,
        actualWakeTime: ringingAlarm.time,
        date: dateStr,
        status: 'snoozed',
        missionType: ringingAlarm.mission.type,
        timeToDismissSeconds: 120,
      });
      setStats(getStoredStats());
    }
    setRingingAlarm(null);
  };

  // Simulate logging a wake event for testing stats
  const handleSimulateAlarmLog = () => {
    const now = new Date();
    const dateStr = now.toISOString().split('T')[0];
    logAlarmEvent({
      alarmId: 'alarm_test',
      label: 'Morning Test Wakeup',
      scheduledTime: '06:00',
      actualWakeTime: '06:01',
      date: dateStr,
      status: 'successful',
      missionType: 'math',
      timeToDismissSeconds: 28,
    });
    setStats(getStoredStats());
  };

  // Reset all application data
  const handleResetData = () => {
    resetAllData();
    setAlarms(getStoredAlarms());
    setSleepSettings(getStoredSleep());
    setStats(getStoredStats());
    setSettings(getStoredSettings());
    setActiveTab('alarm');
  };

  // Is one of the primary bottom navigation screens active?
  const isPrimaryTab = ['alarm', 'sleep', 'stats', 'settings'].includes(activeTab);

  return (
    <div className="min-h-screen bg-[#070b18] text-slate-100 flex flex-col font-sans selection:bg-cyan-500 selection:text-black">
      {/* Offline PWA Indicator */}
      <OfflineIndicator />

      {/* Main Container - Optimized for Mobile & Low-RAM devices */}
      <main className="w-full max-w-md mx-auto flex-1 flex flex-col relative bg-[#0a0f1d] min-h-screen shadow-2xl border-x border-slate-900">
        {/* Active Ringing Alarm Screen (Screen 6) */}
        {ringingAlarm && (
          <Screen6_ActiveAlarm
            alarm={ringingAlarm}
            onDismiss={handleDismissRingingAlarm}
            onSnooze={handleSnoozeRingingAlarm}
          />
        )}

        {/* Screen 1: Dashboard */}
        {activeTab === 'alarm' && (
          <Screen1_Dashboard
            alarms={alarms}
            onToggleAlarm={handleToggleAlarm}
            onOpenAlarmEditor={handleOpenAlarmEditor}
            onNavigateTab={(tab) => setActiveTab(tab)}
            onTriggerAlarmNow={(alarm) => triggerAlarm(alarm)}
            onOpenInfoModal={() => setShowAndroidModal(true)}
            onToggleNightstand={() => setShowNightstand(true)}
          />
        )}

        {/* Screen 2: Wake-up Missions */}
        {activeTab === 'missions' && (
          <Screen2_Missions
            onBack={() => setActiveTab(editingAlarm ? 'custom' : 'alarm')}
            onSelectMission={(missionConfig) => {
              setEditingAlarm((prev) => {
                const base = prev || createDefaultAlarm();
                return {
                  ...base,
                  mission: missionConfig,
                  missions: [missionConfig, ...(base.missions?.slice(1) || [])],
                };
              });
              setActiveTab('custom');
            }}
            onTestMission={(missionConfig) => setPreviewMission(missionConfig)}
            currentMission={editingAlarm?.mission}
          />
        )}

        {/* Screen 3: Alarm Sound */}
        {activeTab === 'sound' && (
          <Screen3_Sound
            onBack={() => setActiveTab(editingAlarm ? 'custom' : 'alarm')}
            selectedSoundId={editingAlarm?.soundId || settings.defaultSound}
            volume={editingAlarm?.volume ?? settings.defaultVolume}
            fadeIn={editingAlarm?.fadeIn ?? true}
            vibration={editingAlarm?.vibration ?? settings.defaultVibration}
            speakTime={editingAlarm?.speakTime ?? false}
            onSaveSoundSettings={(soundSettings) => {
              if (editingAlarm) {
                setEditingAlarm({
                  ...editingAlarm,
                  ...soundSettings,
                });
              } else {
                setSettings({
                  ...settings,
                  defaultSound: soundSettings.soundId,
                  defaultVolume: soundSettings.volume,
                  defaultVibration: soundSettings.vibration,
                });
                saveSettings({
                  ...settings,
                  defaultSound: soundSettings.soundId,
                  defaultVolume: soundSettings.volume,
                  defaultVibration: soundSettings.vibration,
                });
              }
            }}
            onOpenCustomSettings={() => setActiveTab('custom')}
          />
        )}

        {/* Screen 4: Alarm Customization */}
        {activeTab === 'custom' && (
          <Screen4_Customization
            alarm={editingAlarm}
            onBack={() => {
              setEditingAlarm(undefined);
              setActiveTab('alarm');
            }}
            onSaveAlarm={handleSaveAlarm}
            onDeleteAlarm={handleDeleteAlarm}
            onOpenMissionPicker={() => setActiveTab('missions')}
            onOpenSoundTab={() => setActiveTab('sound')}
            onTestAlarm={(alarm) => triggerAlarm(alarm)}
          />
        )}

        {/* Screen 5: Sleep */}
        {activeTab === 'sleep' && (
          <Screen5_Sleep
            onBack={() => setActiveTab('alarm')}
            sleepSettings={sleepSettings}
            onUpdateSleepSettings={(newSleep) => {
              setSleepSettings(newSleep);
              saveSleep(newSleep);
            }}
          />
        )}

        {/* Screen 7: Statistics */}
        {activeTab === 'stats' && (
          <Screen7_Stats
            stats={stats}
            onSimulateAlarmLog={handleSimulateAlarmLog}
            onClearStats={() => {
              localStorage.removeItem('riseup_stats_v1');
              setStats([]);
            }}
          />
        )}

        {/* Screen 8: Settings */}
        {activeTab === 'settings' && (
          <Screen8_Settings
            settings={settings}
            onUpdateSettings={(newSettings) => {
              setSettings(newSettings);
              saveSettings(newSettings);
            }}
            onOpenSoundTab={() => setActiveTab('sound')}
            onOpenInfoModal={() => setShowAndroidModal(true)}
            onResetData={handleResetData}
          />
        )}

        {/* Primary Bottom Navigation Bar (Exact match with reference image) */}
        {isPrimaryTab && (
          <nav
            aria-label="Main application navigation"
            className="fixed bottom-0 left-0 right-0 max-w-md mx-auto bg-[#0c1429]/95 backdrop-blur-md border-t border-cyan-500/15 px-4 py-2 flex items-center justify-around z-40"
          >
            {/* Tab 1: Alarms */}
            <button
              onClick={() => setActiveTab('alarm')}
              className={`flex flex-col items-center gap-1 py-1 px-3 rounded-2xl transition duration-150 ${
                activeTab === 'alarm'
                  ? 'text-cyan-400 font-bold'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <div
                className={`p-1 rounded-xl transition ${
                  activeTab === 'alarm' ? 'bg-cyan-500/20 text-cyan-300' : ''
                }`}
              >
                <Bell className="w-5 h-5" />
              </div>
              <span className="text-[10px] tracking-wide">Alarm</span>
            </button>

            {/* Tab 2: Sleep */}
            <button
              onClick={() => setActiveTab('sleep')}
              className={`flex flex-col items-center gap-1 py-1 px-3 rounded-2xl transition duration-150 ${
                activeTab === 'sleep'
                  ? 'text-cyan-400 font-bold'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <div
                className={`p-1 rounded-xl transition ${
                  activeTab === 'sleep' ? 'bg-cyan-500/20 text-cyan-300' : ''
                }`}
              >
                <Moon className="w-5 h-5" />
              </div>
              <span className="text-[10px] tracking-wide">Sleep</span>
            </button>

            {/* Tab 3: Stats */}
            <button
              onClick={() => setActiveTab('stats')}
              className={`flex flex-col items-center gap-1 py-1 px-3 rounded-2xl transition duration-150 ${
                activeTab === 'stats'
                  ? 'text-cyan-400 font-bold'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <div
                className={`p-1 rounded-xl transition ${
                  activeTab === 'stats' ? 'bg-cyan-500/20 text-cyan-300' : ''
                }`}
              >
                <BarChart2 className="w-5 h-5" />
              </div>
              <span className="text-[10px] tracking-wide">Stats</span>
            </button>

            {/* Tab 4: Settings */}
            <button
              onClick={() => setActiveTab('settings')}
              className={`flex flex-col items-center gap-1 py-1 px-3 rounded-2xl transition duration-150 ${
                activeTab === 'settings'
                  ? 'text-cyan-400 font-bold'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <div
                className={`p-1 rounded-xl transition ${
                  activeTab === 'settings' ? 'bg-cyan-500/20 text-cyan-300' : ''
                }`}
              >
                <SettingsIcon className="w-5 h-5" />
              </div>
              <span className="text-[10px] tracking-wide">Settings</span>
            </button>
          </nav>
        )}

        {/* Mission Preview Modal */}
        {previewMission && (
          <MissionSolverModal
            mission={previewMission}
            isOpen={!!previewMission}
            isPreview={true}
            onSuccess={() => setPreviewMission(null)}
            onCancel={() => setPreviewMission(null)}
          />
        )}

        {/* Android & Browser OS Limitation Modal */}
        <AndroidLimitationModal
          isOpen={showAndroidModal}
          onClose={() => setShowAndroidModal(false)}
        />

        {/* Bedside Nightstand Screen (Screen WakeLock & OLED Dim Clock for 100% Reliable Overnight Alarm) */}
        <BedsideNightstandModal
          isOpen={showNightstand}
          onClose={() => setShowNightstand(false)}
          alarms={alarms}
          onTriggerAlarm={(alarm) => triggerAlarm(alarm)}
        />
      </main>
    </div>
  );
}
