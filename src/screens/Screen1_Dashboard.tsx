/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState } from 'react';
import {
  AlarmCheck,
  Bell,
  Clock,
  Crown,
  Grid2X2,
  Info,
  Layers,
  Moon,
  Music,
  Plus,
  Settings as SettingsIcon,
  ShieldAlert,
  Sliders,
  Sparkles,
  Volume2,
} from 'lucide-react';
import { Alarm, AlarmLogEvent, NavigationTab } from '../types';
import { formatTime, getNextScheduledAlarm, getRepeatDaysLabel } from '../utils/alarmScheduler';
import { WakeReportCard } from '../components/WakeReportCard';

interface Props {
  alarms: Alarm[];
  stats?: AlarmLogEvent[];
  phoneSetupReady?: boolean | null;
  onToggleAlarm: (id: string) => void;
  onOpenAlarmEditor: (alarm?: Alarm) => void;
  onNavigateTab: (tab: NavigationTab) => void;
  onTriggerAlarmNow: (alarm: Alarm) => void;
  onOpenInfoModal: () => void;
  onOpenPhoneSetup?: () => void;
  onToggleNightstand?: () => void;
}

const BN_DAYS = ['রবিবার', 'সোমবার', 'মঙ্গলবার', 'বুধবার', 'বৃহস্পতিবার', 'শুক্রবার', 'শনিবার'];

export const Screen1_Dashboard: React.FC<Props> = ({
  alarms,
  stats,
  phoneSetupReady,
  onToggleAlarm,
  onOpenAlarmEditor,
  onNavigateTab,
  onTriggerAlarmNow,
  onOpenInfoModal,
  onOpenPhoneSetup,
  onToggleNightstand,
}) => {
  const [testCountdown, setTestCountdown] = useState<number | null>(null);
  const [countdownAlarm, setCountdownAlarm] = useState<Alarm | null>(null);
  // Live ticking clock so the hero countdown counts down every second.
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    const timer = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  const nextInfo = getNextScheduledAlarm(alarms, new Date(nowMs));
  const nextAlarm = nextInfo.alarm;

  // Live remaining time until the next alarm, recomputed every second.
  const liveCountdown = (() => {
    if (!nextAlarm || !nextInfo.targetDate) return null;
    const diffMs = Math.max(0, nextInfo.targetDate.getTime() - nowMs);
    const totalSec = Math.floor(diffMs / 1000);
    const h = Math.floor(totalSec / 3600);
    const m = Math.floor((totalSec % 3600) / 60);
    const s = totalSec % 60;
    const pad = (n: number) => String(n).padStart(2, '0');
    const target = nextInfo.targetDate;
    const today = new Date(nowMs);
    const tomorrow = new Date(nowMs);
    tomorrow.setDate(tomorrow.getDate() + 1);
    const isToday = target.toDateString() === today.toDateString();
    const isTomorrow = target.toDateString() === tomorrow.toDateString();
    const dayLabel = isToday ? 'আজ' : isTomorrow ? 'আগামীকাল' : BN_DAYS[target.getDay()];
    const bn =
      h > 0
        ? `আর ${h} ঘণ্টা ${m} মিনিট ${pad(s)} সেকেন্ড পর বাজবে`
        : `আর ${m} মিনিট ${pad(s)} সেকেন্ড পর বাজবে`;
    return { h, m, s, bn, dayLabel, clock: `${pad(h)}:${pad(m)}:${pad(s)}` };
  })();

  React.useEffect(() => {
    if (testCountdown === null || !countdownAlarm) return;
    if (testCountdown <= 0) {
      onTriggerAlarmNow(countdownAlarm);
      setTestCountdown(null);
      setCountdownAlarm(null);
      return;
    }
    const timer = setTimeout(() => {
      setTestCountdown((c: number | null) => (c !== null ? c - 1 : null));
    }, 1000);
    return () => clearTimeout(timer);
  }, [testCountdown, countdownAlarm, onTriggerAlarmNow]);

  const startCountdownTest = (alarm: Alarm) => {
    setCountdownAlarm(alarm);
    setTestCountdown(5);
  };

  const getWallpaperBackground = (wp?: string) => {
    switch (wp) {
      case 'dawn':
        return 'from-[#1a1235] via-[#2d1b4e] to-[#0e162e]';
      case 'nebula':
        return 'from-[#0b1b3a] via-[#1b1544] to-[#0c1024]';
      case 'sunset':
        return 'from-[#2e1423] via-[#3d182b] to-[#12162e]';
      case 'mountain':
      default:
        return 'from-[#091b3e] via-[#0d2a54] to-[#081329]';
    }
  };

  return (
    <div className="flex flex-col pb-24 text-slate-100">
      {/* Top App Header */}
      <div className="flex items-center justify-between px-5 pt-4 pb-3">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-2xl bg-gradient-to-tr from-cyan-500 to-blue-600 flex items-center justify-center shadow-lg shadow-cyan-500/20 text-slate-950 font-black">
            <Clock className="w-5 h-5 text-white" />
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <h1 className="text-xl font-black tracking-tight text-white font-sans">RiseUp</h1>
              <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-cyan-500/20 text-cyan-300 border border-cyan-500/30">
                Smart Alarm
              </span>
            </div>
            <p className="text-[11px] text-slate-400 font-medium">Wake up. Be better.</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => onNavigateTab('stats')}
            title="Premium Consistency Score"
            className="w-9 h-9 rounded-2xl bg-[#131e38] border border-cyan-500/20 flex items-center justify-center text-amber-400 hover:text-amber-300 hover:border-amber-400/30 transition shadow-sm"
          >
            <Crown className="w-4 h-4 fill-amber-400/20" />
          </button>
          <button
            onClick={onOpenInfoModal}
            title="Platform & Battery Guide"
            className="w-9 h-9 rounded-2xl bg-[#131e38] border border-cyan-500/20 flex items-center justify-center text-slate-300 hover:text-cyan-400 hover:border-cyan-400/40 transition"
          >
            <Info className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div className="px-5 space-y-4 mt-1">
        {/* Next Scheduled Alarm Banner (Hero Card with Mountain silhouette) */}
        {nextAlarm ? (
          <div
            className={`dark-card relative overflow-hidden rounded-3xl p-5 border border-cyan-500/30 bg-gradient-to-br ${getWallpaperBackground(
              nextAlarm.wallpaper
            )} shadow-xl shadow-cyan-950/40`}
          >
            {/* Mountain silhouette background drawing */}
            <svg
              className="absolute right-0 bottom-0 w-56 h-28 opacity-25 pointer-events-none"
              viewBox="0 0 200 100"
              preserveAspectRatio="none"
            >
              <polygon points="0,100 60,35 110,80 160,20 200,100" fill="#00f2fe" />
              <polygon points="40,100 100,50 140,85 180,45 200,100" fill="#ff4757" opacity="0.4" />
            </svg>

            {/* Glowing morning sun in distance */}
            <div className="absolute right-10 top-6 w-14 h-14 rounded-full bg-gradient-to-tr from-amber-400 to-rose-400 opacity-60 blur-md pointer-events-none" />

            <div className="relative z-10">
              <div className="flex items-center justify-between">
                <div>
                  <span className="text-[11px] font-bold uppercase tracking-wider text-cyan-300">
                    পরের অ্যালার্ম • {liveCountdown?.dayLabel}
                  </span>
                  <div className="text-[12px] text-cyan-200 font-semibold mt-0.5">
                    {liveCountdown ? liveCountdown.bn : nextInfo.countdownText}
                  </div>
                  {liveCountdown && (
                    <div className="text-[11px] text-cyan-300/70 font-mono mt-0.5">
                      ⏱ {liveCountdown.clock}
                    </div>
                  )}
                </div>

                {/* Enable toggle */}
                <button
                  onClick={() => onToggleAlarm(nextAlarm.id)}
                  aria-label="Toggle next alarm"
                  className={`w-13 h-7 rounded-full p-1 transition-colors duration-200 ease-in-out relative ${
                    nextAlarm.enabled ? 'bg-cyan-400 shadow-md shadow-cyan-400/40' : 'bg-slate-700'
                  }`}
                >
                  <div
                    className={`w-5 h-5 rounded-full bg-slate-950 transition-transform duration-200 ease-in-out ${
                      nextAlarm.enabled ? 'translate-x-6' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>

              {/* Time display */}
              <div
                onClick={() => onOpenAlarmEditor(nextAlarm)}
                className="mt-3 cursor-pointer group inline-block"
              >
                <div className="flex items-baseline gap-2">
                  <span className="text-6xl font-black tracking-tight text-white group-hover:text-cyan-300 transition">
                    {formatTime(nextAlarm.time).time}
                  </span>
                  <span className="text-xl font-bold text-cyan-400">
                    {formatTime(nextAlarm.time).period}
                  </span>
                </div>
                <div className="text-xs text-slate-300 font-medium mt-1">
                  {getRepeatDaysLabel(nextAlarm.repeatDays)}
                </div>
              </div>

              {/* Label & Mission Badge */}
              <div className="mt-4 pt-3 border-t border-white/10 flex items-center justify-between text-xs">
                <div
                  onClick={() => onOpenAlarmEditor(nextAlarm)}
                  className="flex items-center gap-2 cursor-pointer text-slate-200 hover:text-white"
                >
                  <span className="text-sm">🐣</span>
                  <span className="font-semibold text-slate-100">{nextAlarm.label}</span>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    onClick={() => startCountdownTest(nextAlarm)}
                    title="Start 5-second countdown test"
                    className="px-2.5 py-1 rounded-xl bg-purple-500/20 hover:bg-purple-500/30 text-purple-300 text-[11px] font-semibold border border-purple-400/30 active:scale-95 transition flex items-center gap-1"
                  >
                    <span>⏱️ 5s Test</span>
                  </button>

                  <button
                    onClick={() => onTriggerAlarmNow(nextAlarm)}
                    title="Test Ring Now"
                    className="px-2.5 py-1 rounded-xl bg-cyan-500/20 hover:bg-cyan-500/30 text-cyan-300 text-[11px] font-semibold border border-cyan-400/30 active:scale-95 transition flex items-center gap-1"
                  >
                    <Bell className="w-3 h-3" />
                    <span>Test Ring</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="rounded-3xl p-6 border border-slate-800 bg-[#111a33] text-center">
            <div className="w-12 h-12 mx-auto rounded-2xl bg-cyan-500/10 text-cyan-400 flex items-center justify-center mb-3">
              <AlarmCheck className="w-6 h-6" />
            </div>
            <h3 className="text-sm font-bold text-white">No Alarms Active</h3>
            <p className="text-xs text-slate-400 mt-1 max-w-xs mx-auto">
              Enable an alarm below or tap Add New Alarm to establish your morning wake routine.
            </p>
          </div>
        )}

        {/* Phone Setup Banner — shown until battery / exact-alarm / notifications are ready */}
        {phoneSetupReady === false && onOpenPhoneSetup && (
          <button
            onClick={onOpenPhoneSetup}
            className="w-full p-3.5 rounded-2xl bg-amber-500/15 border border-amber-500/40 flex items-center gap-3 text-left active:scale-[0.99] transition"
          >
            <ShieldAlert className="w-5 h-5 text-amber-400 shrink-0" />
            <span className="flex-1">
              <span className="text-xs font-bold text-amber-200 block">
                অ্যালার্ম যাতে মিস না হয় — ফোন সেটআপ করুন
              </span>
              <span className="text-[11px] text-amber-100/80 block mt-0.5">
                এই ফোনে ব্যাটারি সেভার অ্যালার্ম অ্যাপ বন্ধ করে দেয় — ১ মিনিটে ঠিক করুন
              </span>
            </span>
            <span className="text-amber-300 font-bold text-sm">&gt;</span>
          </button>
        )}

        {/* Morning Wake Report (real data only) */}
        {stats && stats.length > 0 && <WakeReportCard stats={stats} compact />}

        {/* Quick Access Grid (Exact match with reference image) */}
        <div>
          <div className="flex items-center justify-between mb-2 px-1">
            <span className="text-xs font-bold text-slate-300 tracking-wide">Quick Access</span>
            <button
              onClick={() => onNavigateTab('missions')}
              className="text-[11px] font-semibold text-cyan-400 hover:text-cyan-300"
            >
              See all &gt;
            </button>
          </div>

          <div className="grid grid-cols-3 gap-2.5">
            {/* Quick 1: Mission */}
            <button
              onClick={() => onNavigateTab('missions')}
              className="p-3.5 rounded-2xl bg-[#111a33] hover:bg-[#152345] border border-cyan-500/15 text-left transition group active:scale-[0.98]"
            >
              <div className="w-9 h-9 rounded-xl bg-cyan-500/15 text-cyan-400 flex items-center justify-center mb-2 group-hover:scale-105 transition">
                <Grid2X2 className="w-5 h-5" />
              </div>
              <div className="font-bold text-xs text-white">Mission</div>
              <div className="text-[10px] text-slate-400 leading-tight mt-0.5 line-clamp-2">
                Complete tasks to turn off alarm
              </div>
            </button>

            {/* Quick 2: Sound */}
            <button
              onClick={() => onNavigateTab('sound')}
              className="p-3.5 rounded-2xl bg-[#111a33] hover:bg-[#152345] border border-cyan-500/15 text-left transition group active:scale-[0.98]"
            >
              <div className="w-9 h-9 rounded-xl bg-purple-500/15 text-purple-400 flex items-center justify-center mb-2 group-hover:scale-105 transition">
                <Volume2 className="w-5 h-5" />
              </div>
              <div className="font-bold text-xs text-white">Sound</div>
              <div className="text-[10px] text-slate-400 leading-tight mt-0.5 line-clamp-2">
                Choose your favorite sound
              </div>
            </button>

            {/* Quick 3: Custom */}
            <button
              onClick={() => onNavigateTab('custom')}
              className="p-3.5 rounded-2xl bg-[#111a33] hover:bg-[#152345] border border-cyan-500/15 text-left transition group active:scale-[0.98]"
            >
              <div className="w-9 h-9 rounded-xl bg-rose-500/15 text-rose-400 flex items-center justify-center mb-2 group-hover:scale-105 transition">
                <Sliders className="w-5 h-5" />
              </div>
              <div className="font-bold text-xs text-white">Custom</div>
              <div className="text-[10px] text-slate-400 leading-tight mt-0.5 line-clamp-2">
                Wallpaper, label, more options
              </div>
            </button>
          </div>
        </div>


        {/* Add New Alarm Button */}
        <button
          onClick={() => onOpenAlarmEditor()}
          className="w-full py-3.5 px-4 rounded-2xl bg-[#13203f] hover:bg-[#17274f] border border-cyan-500/25 flex items-center justify-between text-white font-semibold text-xs active:scale-[0.99] transition shadow-md group"
        >
          <div className="flex items-center gap-2.5">
            <div className="w-6 h-6 rounded-lg bg-cyan-400 text-slate-950 flex items-center justify-center font-bold">
              <Plus className="w-4 h-4 stroke-[3]" />
            </div>
            <span className="text-sm font-bold text-cyan-100">Add New Alarm</span>
          </div>
          <span className="text-slate-400 group-hover:text-cyan-400 transition">&gt;</span>
        </button>

        {/* Active Test Countdown Banner */}
        {testCountdown !== null && countdownAlarm && (
          <div className="p-3.5 rounded-2xl bg-gradient-to-r from-purple-900/90 to-indigo-900/90 border border-purple-400/50 flex items-center justify-between shadow-xl animate-pulse">
            <div className="flex items-center gap-2.5">
              <span className="text-xl">⏱️</span>
              <div>
                <h4 className="text-xs font-bold text-white">
                  Alarm Test: Ringing in {testCountdown}s! (টেস্ট অ্যালার্ম বাজবে)
                </h4>
                <p className="text-[10px] text-purple-200">
                  Testing sound, vibration, and {countdownAlarm.mission.type} mission
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                setTestCountdown(null);
                setCountdownAlarm(null);
              }}
              className="text-xs font-bold text-purple-300 hover:text-white px-2.5 py-1 rounded-lg bg-slate-900/80 border border-purple-400/30"
            >
              Cancel
            </button>
          </div>
        )}

        {/* All Scheduled Alarms List */}
        <div className="space-y-2.5 pt-1">
          <div className="flex items-center justify-between px-1">
            <span className="text-xs font-bold text-slate-300">Your Alarms ({alarms.length})</span>
            <span className="text-[11px] text-slate-400">Tap to edit</span>
          </div>

          {alarms.map((alarm) => {
            const timeObj = formatTime(alarm.time);
            return (
              <div
                key={alarm.id}
                className={`relative overflow-hidden p-4 pl-5 rounded-2xl border transition-all duration-200 ${
                  alarm.enabled
                    ? 'bg-[#121c38] border-cyan-500/25 shadow-sm'
                    : 'bg-[#0f172d]/70 border-slate-800/80 opacity-75'
                }`}
              >
                {/* Coloured accent bar — the alarm's own colour, at a glance */}
                <div
                  className="absolute left-0 top-0 bottom-0 w-1.5"
                  style={{ backgroundColor: alarm.enabled ? alarm.color || '#00f2fe' : '#475569' }}
                />
                <div className="flex items-center justify-between">
                  {/* Click time or info to edit */}
                  <div
                    onClick={() => onOpenAlarmEditor(alarm)}
                    className="cursor-pointer flex-1"
                  >
                    <div className="flex items-baseline gap-2">
                      <span className="text-2xl font-black text-white">{timeObj.time}</span>
                      <span className="text-xs font-bold text-cyan-400">{timeObj.period}</span>
                      <span className="text-xs text-slate-300 font-medium ml-2">{alarm.label}</span>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 mt-2">
                      <span className="text-[11px] text-slate-400">
                        {getRepeatDaysLabel(alarm.repeatDays)}
                      </span>
                      {alarm.missions && alarm.missions.length > 1 ? (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/20 border border-amber-500/40 text-amber-300 flex items-center gap-1">
                          <Sparkles className="w-2.5 h-2.5" />
                          {alarm.missions.length}টি চ্যালেঞ্জ
                        </span>
                      ) : alarm.mission && alarm.mission.type !== 'none' ? (
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold capitalize flex items-center gap-1 ${
                          alarm.mission.type === 'squat'
                            ? 'bg-rose-500/20 border border-rose-500/40 text-rose-300'
                            : alarm.mission.type === 'steps'
                            ? 'bg-purple-500/20 border border-purple-500/40 text-purple-300'
                            : alarm.mission.type === 'object'
                            ? 'bg-amber-500/20 border border-amber-500/40 text-amber-300'
                            : alarm.mission.type === 'photo'
                            ? 'bg-indigo-500/20 border border-indigo-500/40 text-indigo-300'
                            : 'bg-cyan-500/15 border border-cyan-500/30 text-cyan-300'
                        }`}>
                          {alarm.mission.type === 'squat'
                            ? `❤️ উঠ-বস ×${alarm.mission.squatTarget || 10}`
                            : alarm.mission.type === 'steps'
                            ? `👟 হাঁটা ×${alarm.mission.stepsTarget || 20}`
                            : alarm.mission.type === 'object'
                            ? '🔍 AI স্ক্যান'
                            : alarm.mission.type === 'photo'
                            ? '📷 স্থান যাচাই'
                            : alarm.mission.type === 'memory'
                            ? `🎨 রঙ মেলানো ${alarm.mission.memoryGridSize || 4}×${alarm.mission.memoryGridSize || 4}`
                            : alarm.mission.type === 'math'
                            ? `🧮 গণিত ×${alarm.mission.mathProblemsCount || 3}`
                            : alarm.mission.type === 'shake'
                            ? `📳 ঝাঁকি ×${alarm.mission.shakeCount || 25}`
                            : alarm.mission.type === 'typing'
                            ? '⌨️ টাইপিং'
                            : alarm.mission.type === 'voice'
                            ? '🎙️ ভয়েস প্রশ্ন'
                            : alarm.mission.type === 'pulse'
                            ? '💓 হার্ট রেট'
                            : alarm.mission.type === 'qr'
                            ? '🔳 QR স্ক্যান'
                            : alarm.mission.type}
                        </span>
                      ) : null}
                      {alarm.allowSnooze === false ? (
                        <span className="px-2 py-0.5 rounded-full bg-rose-500/20 border border-rose-500/40 text-[10px] font-bold text-rose-300">
                          🔒 নো স্নুজ (No Snooze)
                        </span>
                      ) : (
                        <span className="px-2 py-0.5 rounded-full bg-indigo-500/15 border border-indigo-500/30 text-[10px] text-indigo-300">
                          💤 স্নুজ: {alarm.snoozeDuration || 5}m
                        </span>
                      )}
                      <span className="px-2 py-0.5 rounded-full bg-slate-800 text-[10px] text-slate-400 flex items-center gap-1">
                        <Music className="w-2.5 h-2.5 text-slate-400" />
                        {alarm.soundId.startsWith('custom_') ? 'Custom Tone' : alarm.soundId}
                      </span>
                    </div>
                  </div>

                  {/* Toggle and Test */}
                  <div className="flex items-center gap-3 shrink-0 ml-3">
                    <button
                      onClick={() => onTriggerAlarmNow(alarm)}
                      title="Test alarm now"
                      className="p-2 rounded-xl bg-slate-800/80 hover:bg-slate-700 text-slate-300 hover:text-cyan-400 transition"
                    >
                      <Bell className="w-4 h-4" />
                    </button>

                    <button
                      onClick={() => onToggleAlarm(alarm.id)}
                      aria-label="Toggle alarm status"
                      className={`w-12 h-6.5 rounded-full p-1 transition-colors duration-200 ease-in-out relative ${
                        alarm.enabled ? 'bg-cyan-400' : 'bg-slate-700'
                      }`}
                    >
                      <div
                        className={`w-4.5 h-4.5 rounded-full bg-slate-950 transition-transform duration-200 ease-in-out ${
                          alarm.enabled ? 'translate-x-5.5' : 'translate-x-0'
                        }`}
                      />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
