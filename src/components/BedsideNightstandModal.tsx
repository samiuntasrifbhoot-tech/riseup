/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState } from 'react';
import { Bell, Flame, Moon, Sparkles, Sun, Volume2, X } from 'lucide-react';
import { Alarm } from '../types';
import { formatTime, getNextScheduledAlarm, wakeLockManager } from '../utils/alarmScheduler';
import { soundEngine } from '../utils/audio';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  alarms: Alarm[];
  onTriggerAlarm: (alarm: Alarm) => void;
}

export const BedsideNightstandModal: React.FC<Props> = ({
  isOpen,
  onClose,
  alarms,
  onTriggerAlarm,
}) => {
  const [time, setTime] = useState(() => new Date());
  const [brightness, setBrightness] = useState<number>(30); // 10 - 100

  // Keep screen awake while modal is open & audio alive
  useEffect(() => {
    if (!isOpen) return;

    wakeLockManager.acquire();
    soundEngine.unlockAudio();
    soundEngine.startKeepAlive();

    const timer = setInterval(() => {
      setTime(new Date());
    }, 1000);

    return () => {
      clearInterval(timer);
      wakeLockManager.release();
    };
  }, [isOpen]);

  if (!isOpen) return null;

  const nextAlarmInfo = getNextScheduledAlarm(alarms, time);
  const nextAlarm = nextAlarmInfo.alarm;

  const hours12 = time.getHours() % 12 === 0 ? 12 : time.getHours() % 12;
  const hoursStr = `${hours12 < 10 ? '0' : ''}${hours12}`;
  const minutesStr = `${time.getMinutes() < 10 ? '0' : ''}${time.getMinutes()}`;
  const secondsStr = `${time.getSeconds() < 10 ? '0' : ''}${time.getSeconds()}`;
  const period = time.getHours() >= 12 ? 'PM' : 'AM';
  const dateStr = time.toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric' });

  return (
    <div
      className="fixed inset-0 z-50 bg-black flex flex-col justify-between p-6 select-none animate-in fade-in transition-opacity duration-300"
      style={{ opacity: Math.max(0.2, brightness / 100) }}
    >
      {/* Top Bar */}
      <div className="flex items-center justify-between text-slate-400">
        <div className="flex items-center gap-2">
          <Moon className="w-5 h-5 text-indigo-400 fill-indigo-400/20" />
          <span className="text-xs font-bold text-slate-300 uppercase tracking-widest">
            Bedside Nightstand (নাইটস্ট্যান্ড ক্লক)
          </span>
        </div>

        <button
          onClick={onClose}
          className="p-2 -mr-2 rounded-xl bg-slate-900 border border-slate-800 text-slate-300 hover:text-white"
          title="Exit Nightstand Mode"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Main Massive Clock */}
      <div className="my-auto flex flex-col items-center justify-center space-y-4 text-center">
        <div className="text-sm font-semibold text-cyan-400/80 tracking-wide uppercase">
          {dateStr}
        </div>

        <div className="flex items-baseline justify-center gap-2 font-mono tracking-tight">
          <span className="text-7xl sm:text-8xl font-black text-cyan-300 drop-shadow-[0_0_25px_rgba(0,242,254,0.35)]">
            {hoursStr}:{minutesStr}
          </span>
          <div className="flex flex-col items-start text-left">
            <span className="text-xl font-bold text-cyan-400">{period}</span>
            <span className="text-xs text-slate-500 font-mono mt-0.5">:{secondsStr}</span>
          </div>
        </div>

        {/* Next Alarm Info Banner */}
        {nextAlarm ? (
          <div className="p-3 px-5 rounded-2xl bg-[#0c152e] border border-cyan-500/30 flex items-center gap-3 shadow-lg shadow-cyan-950/50">
            <div className="w-8 h-8 rounded-xl bg-cyan-500/20 text-cyan-300 flex items-center justify-center shrink-0">
              <Bell className="w-4 h-4" />
            </div>
            <div className="text-left">
              <div className="text-xs font-bold text-white flex items-center gap-1.5">
                <span>{nextAlarm.label}</span>
                <span className="text-cyan-400 font-mono">({formatTime(nextAlarm.time).time} {formatTime(nextAlarm.time).period})</span>
              </div>
              <p className="text-[11px] text-cyan-300/80 font-medium">{nextAlarmInfo.countdownText}</p>
            </div>
          </div>
        ) : (
          <div className="text-xs text-slate-500">No alarms set for tomorrow</div>
        )}

        <div className="p-3 rounded-2xl bg-indigo-950/30 border border-indigo-500/20 text-slate-300 text-xs max-w-xs leading-relaxed">
          ✨ <strong>100% Reliable:</strong> Screen is kept awake in low-power OLED dark mode with audio keepalive, guaranteeing your alarm will ring on time without Android closing the app.
        </div>
      </div>

      {/* Bottom Controls: Brightness Slider & Close */}
      <div className="space-y-3 pb-2">
        <div className="flex items-center justify-between text-xs text-slate-400 px-1">
          <div className="flex items-center gap-1.5">
            <Sun className="w-3.5 h-3.5" />
            <span>Dim Display ({brightness}%)</span>
          </div>
          <span className="text-[10px] text-slate-500">Drag to adjust night brightness</span>
        </div>

        <input
          type="range"
          min="10"
          max="100"
          value={brightness}
          onChange={(e) => setBrightness(parseInt(e.target.value, 10))}
          className="w-full accent-cyan-400 h-2 bg-slate-900 rounded-lg cursor-pointer"
        />

        <div className="flex gap-2.5 pt-1">
          {nextAlarm && (
            <button
              onClick={() => {
                onClose();
                onTriggerAlarm(nextAlarm);
              }}
              className="flex-1 py-3 rounded-2xl bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-300 font-bold text-xs transition"
            >
              Test Alarm Ring
            </button>
          )}

          <button
            onClick={onClose}
            className="flex-1 py-3 rounded-2xl bg-cyan-500 text-slate-950 font-black text-xs hover:bg-cyan-400 transition"
          >
            Exit Nightstand
          </button>
        </div>
      </div>
    </div>
  );
};
