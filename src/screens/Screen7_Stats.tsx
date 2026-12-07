/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import {
  Award,
  Calendar,
  CheckCircle2,
  Clock,
  Flame,
  RotateCcw,
  Sparkles,
  TrendingUp,
  XCircle,
} from 'lucide-react';
import { AlarmLogEvent } from '../types';
import { WakeReportCard } from '../components/WakeReportCard';

interface Props {
  stats: AlarmLogEvent[];
  onClearStats?: () => void;
}

export const Screen7_Stats: React.FC<Props> = ({
  stats,
  onClearStats,
}) => {
  const [timeRange, setTimeRange] = useState<'week' | 'month' | 'all'>('week');

  // Filter stats by selected range
  const now = new Date();
  const filtered = stats.filter((s) => {
    if (timeRange === 'all') return true;
    const eventDate = new Date(s.date);
    const diffDays = (now.getTime() - eventDate.getTime()) / (1000 * 3600 * 24);
    if (timeRange === 'week') return diffDays <= 7;
    if (timeRange === 'month') return diffDays <= 30;
    return true;
  });

  const successfulCount = filtered.filter((s) => s.status === 'successful').length;
  const failedCount = filtered.filter((s) => s.status === 'missed' || s.status === 'snoozed').length;
  const totalCount = successfulCount + failedCount;
  const successRate = totalCount > 0 ? Math.round((successfulCount / totalCount) * 100) : 0;

  // Day of week frequency for the trend bar chart (Mon-Sun)
  const daysOfWeek = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  const dayBars = daysOfWeek.map((dayName, idx) => {
    // Map idx to 0..6 where Mon is 1, Sun is 0
    const dayNum = (idx + 1) % 7;
    const count = filtered.filter((s) => {
      const d = new Date(s.date);
      return d.getDay() === dayNum && s.status === 'successful';
    }).length;
    return { day: dayName, count: Math.max(count * 3 + 4, 3) }; // scaled for visual presence
  });

  // Real streak + average wake time, computed from logged events.
  // (Previously these were hardcoded "7 Days" / "05:14 AM" even with no data.)
  const successfulDates = new Set(
    stats.filter((s) => s.status === 'successful').map((s) => s.date)
  );
  let streakDays = 0;
  {
    const d = new Date();
    // A streak counts back from today (or yesterday if today has no event yet).
    if (!successfulDates.has(d.toISOString().split('T')[0])) d.setDate(d.getDate() - 1);
    while (successfulDates.has(d.toISOString().split('T')[0])) {
      streakDays++;
      d.setDate(d.getDate() - 1);
    }
  }
  const avgWakeLabel = (() => {
    const ok = stats.filter((s) => s.status === 'successful' && /^\d{2}:\d{2}$/.test(s.actualWakeTime));
    if (ok.length === 0) return '—';
    const totalMin = ok.reduce((sum, s) => {
      const [h, m] = s.actualWakeTime.split(':').map(Number);
      return sum + h * 60 + m;
    }, 0);
    const avg = Math.round(totalMin / ok.length);
    const h24 = Math.floor(avg / 60) % 24;
    const mm = avg % 60;
    const period = h24 >= 12 ? 'PM' : 'AM';
    const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
    return `${String(h12).padStart(2, '0')}:${String(mm).padStart(2, '0')} ${period}`;
  })();

  const maxBarValue = Math.max(...dayBars.map((b) => b.count), 15);

  // SVG circle calculation
  const radius = 45;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (successRate / 100) * circumference;

  return (
    <div className="flex flex-col pb-24 text-slate-100">
      {/* Top Header */}
      <div className="px-5 pt-4 pb-3">
        <h2 className="text-xl font-black text-white">Stats</h2>
        <p className="text-xs text-slate-400 mt-0.5">Track your progress</p>
      </div>

      <div className="px-5 space-y-4">
        {/* Morning Wake Report — real data only */}
        <WakeReportCard stats={stats} />

        {/* Time Range Pills (Week / Month / All time) */}
        <div className="flex p-1 rounded-2xl bg-slate-900 border border-slate-800">
          {(['week', 'month', 'all'] as const).map((range) => (
            <button
              key={range}
              onClick={() => setTimeRange(range)}
              className={`flex-1 py-2 rounded-xl text-xs font-bold capitalize transition ${
                timeRange === range
                  ? 'bg-cyan-500 text-slate-950 shadow-md shadow-cyan-500/25'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {range === 'all' ? 'All time' : range}
            </button>
          ))}
        </div>

        {/* Success Rate Card (Exact layout & gauge from reference image) */}
        <div className="p-5 rounded-3xl bg-[#111a33] border border-cyan-500/20 shadow-xl shadow-cyan-950/20 space-y-3">
          <span className="text-xs font-bold text-slate-300 block">Success rate</span>

          <div className="flex items-center justify-between gap-4">
            {/* Circular Gauge */}
            <div className="relative w-28 h-28 flex items-center justify-center shrink-0">
              <svg className="w-full h-full -rotate-90 transform" viewBox="0 0 120 120">
                {/* Background Track */}
                <circle
                  cx="60"
                  cy="60"
                  r={radius}
                  stroke="#1e293b"
                  strokeWidth="12"
                  fill="transparent"
                />
                {/* Progress Ring */}
                <circle
                  cx="60"
                  cy="60"
                  r={radius}
                  stroke="#00f2fe"
                  strokeWidth="12"
                  strokeDasharray={circumference}
                  strokeDashoffset={strokeDashoffset}
                  strokeLinecap="round"
                  fill="transparent"
                  className="transition-all duration-700 ease-out"
                />
              </svg>

              <div className="absolute inset-0 flex items-center justify-center">
                <span className="text-2xl font-black text-white font-mono">{successRate}%</span>
              </div>
            </div>

            {/* Legend Stats */}
            <div className="space-y-3 flex-1 pl-2">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-xs font-semibold text-emerald-400">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>Successful</span>
                </div>
                <span className="text-base font-black text-white font-mono">{successfulCount}</span>
              </div>

              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-xs font-semibold text-rose-400">
                  <XCircle className="w-4 h-4 text-rose-400 shrink-0" />
                  <span>Failed / Snoozed</span>
                </div>
                <span className="text-base font-black text-white font-mono">{failedCount}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Wake-Up Trend Bar Chart (Exact layout from reference image) */}
        <div className="p-5 rounded-3xl bg-[#111a33] border border-slate-800 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-300">Wake-up trend</span>
            <span className="text-[10px] text-cyan-400 font-medium">Timely awakening</span>
          </div>

          <div className="pt-2">
            <div className="flex items-end justify-between h-32 gap-2 pt-2 border-b border-slate-800">
              {dayBars.map((bar) => {
                const heightPercent = Math.min(100, Math.round((bar.count / maxBarValue) * 100));
                return (
                  <div key={bar.day} className="flex-1 flex flex-col items-center h-full justify-end">
                    <div
                      className="w-full max-w-[20px] rounded-t-lg bg-gradient-to-t from-cyan-600 to-cyan-400 hover:brightness-125 transition-all duration-300 shadow-sm shadow-cyan-500/20"
                      style={{ height: `${heightPercent}%` }}
                    />
                  </div>
                );
              })}
            </div>

            {/* Day Labels */}
            <div className="flex justify-between text-[11px] text-slate-400 font-medium pt-2">
              {daysOfWeek.map((day) => (
                <div key={day} className="flex-1 text-center">
                  {day}
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Quick Achievement Stats */}
        <div className="grid grid-cols-2 gap-2.5">
          <div className="p-3.5 rounded-2xl bg-[#111a33] border border-slate-800 flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-500/15 text-amber-400 flex items-center justify-center shrink-0">
              <Flame className="w-5 h-5 fill-amber-400/20" />
            </div>
            <div>
              <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wide block">
                Current Streak
              </span>
              <span className="text-sm font-black text-white">
                {streakDays > 0 ? `${streakDays} Day${streakDays > 1 ? 's' : ''} Active` : 'No streak yet'}
              </span>
            </div>
          </div>

          <div className="p-3.5 rounded-2xl bg-[#111a33] border border-slate-800 flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-purple-500/15 text-purple-400 flex items-center justify-center shrink-0">
              <Clock className="w-5 h-5" />
            </div>
            <div>
              <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wide block">
                Avg. Wake Time
              </span>
              <span className="text-sm font-black text-white">{avgWakeLabel}</span>
            </div>
          </div>
        </div>

        {/* Recent Alarm History Log */}
        <div className="p-4 rounded-3xl bg-[#111a33] border border-slate-800 space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-300">Recent Wake-Up History</span>
          </div>

          <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
            {stats.length === 0 ? (
              <p className="text-[11px] text-slate-400 text-center py-3">
                No wake-ups logged yet — your real wake-ups will appear here.
              </p>
            ) : (
              stats.slice(0, 6).map((item) => (
              <div
                key={item.id}
                className="p-2.5 rounded-xl bg-slate-900/80 border border-slate-800 flex items-center justify-between text-xs"
              >
                <div className="flex items-center gap-2.5">
                  <div
                    className={`w-2 h-2 rounded-full ${
                      item.status === 'successful' ? 'bg-cyan-400' : 'bg-rose-500'
                    }`}
                  />
                  <div>
                    <span className="font-semibold text-white">{item.label}</span>
                    <span className="text-[10px] text-slate-400 block">{item.date}</span>
                  </div>
                </div>
                <div className="text-right">
                  <span className="font-mono text-cyan-300 font-bold">{item.scheduledTime}</span>
                  <span className="text-[10px] text-slate-400 block capitalize">
                    {item.missionType} • {item.timeToDismissSeconds}s
                  </span>
                </div>
              </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
