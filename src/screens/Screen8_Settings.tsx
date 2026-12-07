/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import {
  Bell,
  ChevronRight,
  Clock,
  Crown,
  Download,
  Info,
  Lock,
  Moon,
  RefreshCw,
  Shield,
  Smartphone,
  Sun,
  Volume2,
} from 'lucide-react';
import { AppSettings } from '../types';
import { PWAInstallButton } from '../components/PWAInstallButton';
import {
  isNativeAndroid,
  checkExactAlarmPermission,
  openExactAlarmSettings,
  openBatteryOptimizationSettings,
} from '../utils/nativeAlarmBridge';

interface Props {
  settings: AppSettings;
  onUpdateSettings: (settings: AppSettings) => void;
  onOpenSoundTab: () => void;
  onOpenInfoModal: () => void;
  onOpenPhoneSetup: () => void;
  onResetData: () => void;
}

export const Screen8_Settings: React.FC<Props> = ({
  settings,
  onUpdateSettings,
  onOpenSoundTab,
  onOpenInfoModal,
  onOpenPhoneSetup,
  onResetData,
}) => {
  const [notificationStatus, setNotificationStatus] = useState<NotificationPermission>(
    typeof Notification !== 'undefined' ? Notification.permission : 'default'
  );
  const [showResetConfirm, setShowResetConfirm] = useState(false);
  const [isNative] = useState(() => isNativeAndroid());
  const [exactAlarmAllowed, setExactAlarmAllowed] = useState(true);

  React.useEffect(() => {
    if (isNative) {
      checkExactAlarmPermission().then(setExactAlarmAllowed);
    }
  }, [isNative]);

  const requestNotifications = async () => {
    if (typeof Notification !== 'undefined') {
      try {
        const permission = await Notification.requestPermission();
        setNotificationStatus(permission);
        onUpdateSettings({ ...settings, notificationsEnabled: permission === 'granted' });
      } catch (e) {
        console.warn('Failed to request notification permission', e);
      }
    }
  };

  const handleToggleTimeFormat = () => {
    const nextFormat = settings.timeFormat === '12' ? '24' : '12';
    onUpdateSettings({ ...settings, timeFormat: nextFormat });
  };

  const handleToggleTheme = () => {
    const nextTheme = settings.theme === 'dark' ? 'light' : 'dark';
    onUpdateSettings({ ...settings, theme: nextTheme });
    if (nextTheme === 'light') {
      document.documentElement.classList.add('light');
    } else {
      document.documentElement.classList.remove('light');
    }
  };

  return (
    <div className="flex flex-col pb-24 text-slate-100">
      {/* Top Header */}
      <div className="px-5 pt-4 pb-3">
        <h2 className="text-xl font-black text-white">Settings</h2>
      </div>

      <div className="px-5 space-y-4">
        {/* App Version Header Card (Exact match with reference image) */}
        <div className="p-4 rounded-3xl bg-[#111a33] border border-cyan-500/25 flex items-center justify-between shadow-lg shadow-cyan-950/20">
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-2xl bg-cyan-500/20 border border-cyan-400/30 flex items-center justify-center text-cyan-300">
              <Clock className="w-6 h-6" />
            </div>
            <div>
              <h3 className="font-bold text-sm text-white flex items-center gap-1.5">
                RiseUp Alarm <span className="text-cyan-400 text-xs font-semibold">Pro</span>
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">v2.1.0 • Lightweight PWA</p>
            </div>
          </div>
          <span className="text-[10px] font-bold px-2 py-1 rounded-full bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
            Optimal RAM
          </span>
        </div>

        {/* PWA Install Banner */}
        <PWAInstallButton />

        {/* Setting Items Group 1 */}
        <div className="p-2 rounded-3xl bg-[#111a33] border border-slate-800 space-y-1">
          {/* 1. Notification */}
          <div
            onClick={requestNotifications}
            className="p-3.5 rounded-2xl hover:bg-slate-800/60 flex items-center justify-between cursor-pointer transition"
          >
            <div className="flex items-center gap-3.5">
              <div className="w-9 h-9 rounded-xl bg-cyan-500/15 text-cyan-400 flex items-center justify-center">
                <Bell className="w-4 h-4" />
              </div>
              <div>
                <h4 className="text-xs font-bold text-white">Notification</h4>
                <p className="text-[11px] text-slate-400">Alarm, reminder, mission</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <span
                className={`text-[10px] font-bold px-2 py-0.5 rounded-md ${
                  notificationStatus === 'granted'
                    ? 'bg-emerald-500/20 text-emerald-300'
                    : 'bg-amber-500/20 text-amber-300'
                }`}
              >
                {notificationStatus === 'granted' ? 'Allowed' : 'Enable'}
              </span>
              <ChevronRight className="w-4 h-4 text-slate-500" />
            </div>
          </div>

          {/* 2. Sound & Vibration */}
          <div
            onClick={onOpenSoundTab}
            className="p-3.5 rounded-2xl hover:bg-slate-800/60 flex items-center justify-between cursor-pointer transition"
          >
            <div className="flex items-center gap-3.5">
              <div className="w-9 h-9 rounded-xl bg-purple-500/15 text-purple-400 flex items-center justify-center">
                <Volume2 className="w-4 h-4" />
              </div>
              <div>
                <h4 className="text-xs font-bold text-white">Sound & Vibration</h4>
                <p className="text-[11px] text-slate-400">Alarm sound, volume, gradual fade</p>
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-slate-500" />
          </div>

          {/* 3. Display & Theme */}
          <div
            onClick={handleToggleTheme}
            className="p-3.5 rounded-2xl hover:bg-slate-800/60 flex items-center justify-between cursor-pointer transition"
          >
            <div className="flex items-center gap-3.5">
              <div className="w-9 h-9 rounded-xl bg-amber-500/15 text-amber-400 flex items-center justify-center">
                {settings.theme === 'light' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
              </div>
              <div>
                <h4 className="text-xs font-bold text-white">Display Theme</h4>
                <p className="text-[11px] text-slate-400">
                  {settings.theme === 'light' ? 'Light mode' : 'Midnight Dark (OLED)'}
                </p>
              </div>
            </div>
            <span className="text-xs font-semibold text-cyan-400 capitalize">
              {settings.theme}
            </span>
          </div>

          {/* 4. Time Format (12h vs 24h) */}
          <div
            onClick={handleToggleTimeFormat}
            className="p-3.5 rounded-2xl hover:bg-slate-800/60 flex items-center justify-between cursor-pointer transition"
          >
            <div className="flex items-center gap-3.5">
              <div className="w-9 h-9 rounded-xl bg-blue-500/15 text-blue-400 flex items-center justify-center">
                <Clock className="w-4 h-4" />
              </div>
              <div>
                <h4 className="text-xs font-bold text-white">Time Format</h4>
                <p className="text-[11px] text-slate-400">12-Hour (AM/PM) or 24-Hour Military</p>
              </div>
            </div>
            <span className="text-xs font-semibold text-cyan-400 font-mono">
              {settings.timeFormat}-Hour
            </span>
          </div>
        </div>

        {/* Setting Items Group 2: Android Native & Security */}
        <div className="p-2 rounded-3xl bg-[#111a33] border border-slate-800 space-y-1">
          {/* Phone Setup — battery / exact alarm / notifications checklist */}
          <div
            onClick={onOpenPhoneSetup}
            className="p-3.5 rounded-2xl hover:bg-slate-800/60 flex items-center justify-between cursor-pointer transition"
          >
            <div className="flex items-center gap-3.5">
              <div className="w-9 h-9 rounded-xl bg-amber-500/15 text-amber-400 flex items-center justify-center">
                <Shield className="w-4 h-4" />
              </div>
              <div>
                <h4 className="text-xs font-bold text-white flex items-center gap-1.5">
                  ফোন সেটআপ (অ্যালার্ম নিশ্চিত করুন)
                  <span className="text-[9px] font-bold px-1.5 py-0.2 rounded-md bg-amber-500/20 text-amber-300 border border-amber-500/30">
                    জরুরি
                  </span>
                </h4>
                <p className="text-[11px] text-slate-400">
                  ব্যাটারি, সঠিক সময়, নোটিফিকেশন — একবারে যাচাই করুন
                </p>
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-slate-500" />
          </div>

          {/* Android Native Status / Guide */}
          <div
            onClick={isNative ? openExactAlarmSettings : onOpenInfoModal}
            className="p-3.5 rounded-2xl hover:bg-slate-800/60 flex items-center justify-between cursor-pointer transition"
          >
            <div className="flex items-center gap-3.5">
              <div className="w-9 h-9 rounded-xl bg-cyan-500/15 text-cyan-400 flex items-center justify-center">
                <Smartphone className="w-4 h-4" />
              </div>
              <div>
                <h4 className="text-xs font-bold text-white flex items-center gap-1.5">
                  Platform Engine
                  <span
                    className={`text-[9px] font-bold px-1.5 py-0.2 rounded-md ${
                      isNative
                        ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                        : 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                    }`}
                  >
                    {isNative ? 'Native AlarmClock' : 'PWA Web'}
                  </span>
                </h4>
                <p className="text-[11px] text-slate-400">
                  {isNative
                    ? exactAlarmAllowed
                      ? 'Hardware RTC exact alarm enabled'
                      : 'Permission needed: Tap to allow'
                    : 'PWA mode: Tap for 100% background wake guide'}
                </p>
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-slate-500" />
          </div>

          {/* If native Android, show battery optimization button */}
          {isNative && (
            <div
              onClick={openBatteryOptimizationSettings}
              className="p-3.5 rounded-2xl hover:bg-slate-800/60 flex items-center justify-between cursor-pointer transition"
            >
              <div className="flex items-center gap-3.5">
                <div className="w-9 h-9 rounded-xl bg-purple-500/15 text-purple-400 flex items-center justify-center">
                  <Shield className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="text-xs font-bold text-white">Battery Optimization</h4>
                  <p className="text-[11px] text-slate-400">Set to "Unrestricted" for zero misses</p>
                </div>
              </div>
              <ChevronRight className="w-4 h-4 text-slate-500" />
            </div>
          )}

          {/* Security & OS Limitation */}
          <div
            onClick={onOpenInfoModal}
            className="p-3.5 rounded-2xl hover:bg-slate-800/60 flex items-center justify-between cursor-pointer transition"
          >
            <div className="flex items-center gap-3.5">
              <div className="w-9 h-9 rounded-xl bg-rose-500/15 text-rose-400 flex items-center justify-center">
                <Shield className="w-4 h-4" />
              </div>
              <div>
                <h4 className="text-xs font-bold text-white">Security & Background Operation</h4>
                <p className="text-[11px] text-slate-400">Battery optimization & OS limitations</p>
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-slate-500" />
          </div>

          {/* Privacy & Zero-tracking */}
          <div className="p-3.5 rounded-2xl flex items-center justify-between text-xs">
            <div className="flex items-center gap-3.5">
              <div className="w-9 h-9 rounded-xl bg-emerald-500/15 text-emerald-400 flex items-center justify-center">
                <Lock className="w-4 h-4" />
              </div>
              <div>
                <h4 className="font-bold text-white">100% On-Device Privacy</h4>
                <p className="text-[11px] text-slate-400">Zero cloud trackers or telemetry stored</p>
              </div>
            </div>
            <span className="text-emerald-400 font-bold">Secure</span>
          </div>
        </div>

        {/* Upgrade / Pro Perks Banner (Exact match with reference image) */}
        <div className="dark-card relative overflow-hidden rounded-3xl p-5 border border-purple-500/30 bg-gradient-to-r from-[#201040] via-[#351254] to-[#1a0a38] shadow-lg shadow-purple-950/30">
          <div className="flex items-center gap-3 mb-1">
            <Crown className="w-5 h-5 text-amber-400 fill-amber-400/30" />
            <h4 className="font-bold text-sm text-white">Upgrade to Pro</h4>
          </div>
          <p className="text-xs text-purple-200/90 leading-relaxed">
            All missions unlocked • Custom sound synth • Offline mode • Ad-free forever
          </p>
          <div className="mt-3 flex items-center justify-between">
            <span className="text-[11px] text-emerald-300 font-bold">Included in RiseUp</span>
            <span className="text-xs font-bold px-3 py-1 rounded-xl bg-amber-400 text-slate-950">
              Active
            </span>
          </div>
        </div>

        {/* Reset Data Button */}
        <div className="pt-1">
          <button
            onClick={() => setShowResetConfirm(true)}
            className="w-full py-3 rounded-2xl bg-rose-500/10 hover:bg-rose-500/20 text-rose-300 border border-rose-500/30 text-xs font-bold transition flex items-center justify-center gap-2"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Reset All Application Data
          </button>
        </div>
      </div>

      {/* Reset Confirmation Modal */}
      {showResetConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
          <div className="w-full max-w-xs bg-slate-900 border border-rose-500/40 rounded-3xl p-5 text-slate-100 space-y-3">
            <h4 className="font-bold text-sm text-white">Reset Application Data?</h4>
            <p className="text-xs text-slate-300 leading-relaxed">
              This will restore default alarms, sleep routines, and wipe wake-up statistics.
            </p>
            <div className="flex gap-2 pt-2">
              <button
                onClick={() => setShowResetConfirm(false)}
                className="flex-1 py-2 rounded-xl bg-slate-800 text-xs font-semibold text-slate-300"
              >
                Cancel
              </button>
              <button
                onClick={() => {
                  onResetData();
                  setShowResetConfirm(false);
                }}
                className="flex-1 py-2 rounded-xl bg-rose-600 text-xs font-bold text-white"
              >
                Reset Everything
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
