/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { CheckCircle2, Flame, Moon, Sunrise, Timer } from 'lucide-react';
import { AlarmLogEvent } from '../types';

interface Props {
  stats: AlarmLogEvent[];
  /** Compact version for the dashboard (hides the header row). */
  compact?: boolean;
}

function todayStr(d: Date = new Date()): string {
  return d.toISOString().split('T')[0];
}

/**
 * Morning "জাগরণ রিপোর্ট" — built ONLY from real logged wake-ups.
 * Shows today's latest successful wake-up: what time the user actually
 * got up, how long the mission took, and the current streak. When there
 * is no wake-up logged yet today it says so plainly — never fake stats.
 */
export const WakeReportCard: React.FC<Props> = ({ stats, compact = false }) => {
  const today = todayStr();
  const todays = stats.filter((s) => s.date === today && s.status === 'successful');
  const latest = todays.length > 0 ? todays[todays.length - 1] : null;

  // Real streak: consecutive days with a successful wake-up, counting back
  // from today (or yesterday if today has no event yet).
  const successfulDates = new Set(
    stats.filter((s) => s.status === 'successful').map((s) => s.date)
  );
  let streakDays = 0;
  {
    const d = new Date();
    if (!successfulDates.has(todayStr(d))) d.setDate(d.getDate() - 1);
    while (successfulDates.has(todayStr(d))) {
      streakDays++;
      d.setDate(d.getDate() - 1);
    }
  }

  const formatWakeTime = (hhmm: string) => {
    const [h, m] = hhmm.split(':').map(Number);
    const period = h >= 12 ? 'PM' : 'AM';
    const h12 = h % 12 === 0 ? 12 : h % 12;
    return `${String(h12).padStart(2, '0')}:${String(m).padStart(2, '0')} ${period}`;
  };

  if (!latest) {
    return (
      <div className="p-4 rounded-3xl bg-[#111a33] border border-slate-800 flex items-center gap-3">
        <div className="w-11 h-11 rounded-2xl bg-amber-500/15 text-amber-400 flex items-center justify-center shrink-0">
          <Moon className="w-5 h-5" />
        </div>
        <div>
          <h3 className="text-sm font-bold text-white">আজকের জাগরণ রিপোর্ট</h3>
          <p className="text-[11px] text-slate-400 mt-0.5 leading-relaxed">
            আজ এখনো অ্যালার্ম বাজেনি। প্রথম অ্যালার্ম বাজলেই এখানে তোমার ওঠার রিপোর্ট আসবে।
            {streakDays > 0 ? ` 🔥 Streak: ${streakDays} দিন` : ''}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="dark-card relative overflow-hidden rounded-3xl p-5 border border-emerald-500/30 bg-gradient-to-br from-[#0c2b26] via-[#0f2a33] to-[#0a1530] shadow-xl shadow-emerald-950/30">
      <div className="absolute right-6 top-4 w-14 h-14 rounded-full bg-gradient-to-tr from-amber-400 to-rose-400 opacity-50 blur-md pointer-events-none" />
      <div className="relative z-10">
        <div className="flex items-center gap-2">
          <Sunrise className="w-5 h-5 text-amber-400" />
          <h3 className="text-sm font-bold text-white">আজকের জাগরণ রিপোর্ট</h3>
          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
            ✅ উঠেছো
          </span>
        </div>

        <div className="mt-3 flex items-baseline gap-2">
          <span className="text-4xl font-black tracking-tight text-white">
            {formatWakeTime(latest.actualWakeTime)}
          </span>
          <span className="text-xs text-slate-300 font-medium">
            {latest.label} • নির্ধারিত ছিল {formatWakeTime(latest.scheduledTime)}
          </span>
        </div>

        <div className="mt-3 flex flex-wrap gap-2">
          <span className="px-2.5 py-1 rounded-full bg-cyan-500/15 border border-cyan-500/30 text-[11px] font-bold text-cyan-300 flex items-center gap-1">
            <Timer className="w-3 h-3" />
            মিশন শেষ করতে {latest.timeToDismissSeconds} সেকেন্ড
          </span>
          <span className="px-2.5 py-1 rounded-full bg-amber-500/15 border border-amber-500/30 text-[11px] font-bold text-amber-300 flex items-center gap-1">
            <Flame className="w-3 h-3" />
            Streak: {streakDays} দিন
          </span>
          <span className="px-2.5 py-1 rounded-full bg-slate-800/80 border border-slate-700 text-[11px] font-semibold text-slate-300 flex items-center gap-1">
            <CheckCircle2 className="w-3 h-3 text-emerald-400" />
            {latest.missionType === 'none' ? 'সাধারণ অ্যালার্ম' : `${latest.missionType} মিশন`}
          </span>
        </div>

        {!compact && (
          <p className="text-[11px] text-slate-400 mt-3 leading-relaxed">
            প্রতিদিন সময়মতো উঠলে streak বাড়বে — ছোট জয়, প্রতিদিন। 💪
          </p>
        )}
      </div>
    </div>
  );
};
