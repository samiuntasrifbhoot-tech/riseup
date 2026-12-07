/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState } from 'react';
import {
  Bell,
  ChevronLeft,
  ChevronRight,
  Flame,
  Moon,
  Sparkles,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { Alarm } from '../types';
import { MissionSolverModal } from '../components/MissionSolverModal';
import { soundEngine } from '../utils/audio';
import { wakeLockManager } from '../utils/alarmScheduler';
import { isNativeAndroid, setNativeAlarmMuted } from '../utils/nativeAlarmBridge';

interface Props {
  alarm: Alarm;
  onDismiss: () => void;
  onSnooze?: () => void;
}

export const Screen6_ActiveAlarm: React.FC<Props> = ({
  alarm,
  onDismiss,
  onSnooze,
}) => {
  const [currentTimeStr, setCurrentTimeStr] = useState(() => {
    const d = new Date();
    return {
      hours: d.getHours() % 12 === 0 ? '12' : `${d.getHours() % 12 < 10 ? '0' : ''}${d.getHours() % 12}`,
      minutes: `${d.getMinutes() < 10 ? '0' : ''}${d.getMinutes()}`,
      period: d.getHours() >= 12 ? 'PM' : 'AM',
      seconds: d.getSeconds(),
    };
  });

  const [showMissionModal, setShowMissionModal] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [ringTimeSeconds, setRingTimeSeconds] = useState(0);

  // Keep screen awake during alarm and play audio.
  // On native Android the foreground service already plays the chosen tone —
  // playing the Web Audio tone here too would ring BOTH tones at once.
  // So Web Audio only plays on web/PWA.
  useEffect(() => {
    wakeLockManager.acquire();

    if (!isNativeAndroid()) {
      soundEngine.playTone(alarm.soundId, alarm.volume / 100, true, alarm.fadeIn !== false);

      if (alarm.vibration) {
        soundEngine.vibrate([400, 200, 400, 200, 800]);
      }
    }

    if (alarm.speakTime) {
      soundEngine.speak(`Rise and shine! The time is ${alarm.time}. Time to complete your wake-up mission.`);
    }

    // Tick seconds
    const interval = window.setInterval(() => {
      setRingTimeSeconds((prev) => prev + 1);
      const d = new Date();
      setCurrentTimeStr({
        hours: d.getHours() % 12 === 0 ? '12' : `${d.getHours() % 12 < 10 ? '0' : ''}${d.getHours() % 12}`,
        minutes: `${d.getMinutes() < 10 ? '0' : ''}${d.getMinutes()}`,
        period: d.getHours() >= 12 ? 'PM' : 'AM',
        seconds: d.getSeconds(),
      });
    }, 1000);

    return () => {
      clearInterval(interval);
      soundEngine.stopAlarm();
      wakeLockManager.release();
    };
  }, [alarm]);

  const handleStopClicked = () => {
    const hasMissions =
      (alarm.missions && alarm.missions.length > 0 && alarm.missions.some((m) => m.type !== 'none')) ||
      (alarm.mission && alarm.mission.type !== 'none');

    if (hasMissions) {
      setShowMissionModal(true);
    } else {
      soundEngine.stopAlarm();
      onDismiss();
    }
  };

  const handleMissionCompleted = () => {
    setShowMissionModal(false);
    soundEngine.stopAlarm();
    onDismiss();
  };

  const toggleMute = () => {
    const nextMuted = !isMuted;
    setIsMuted(nextMuted);
    if (isNativeAndroid()) {
      // Mute the native service audio (the Web Audio tone is not playing
      // on native — muting it alone did nothing before, the default tone
      // kept ringing). Unmute restores the service volume.
      setNativeAlarmMuted(nextMuted);
    } else if (nextMuted) {
      soundEngine.stopAlarm();
    } else {
      soundEngine.playTone(alarm.soundId, alarm.volume / 100, true, alarm.fadeIn !== false);
    }
  };

  return (
    <div className="ring-screen dark-card fixed inset-0 z-50 flex flex-col justify-between bg-[#070b18] text-slate-100 p-6 select-none animate-in fade-in duration-300">
      {/* Background ambient aura */}
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-80 h-80 rounded-full bg-cyan-500/10 blur-3xl pointer-events-none" />
      <div className="absolute top-1/3 left-1/2 -translate-x-1/2 -translate-y-1/2 w-64 h-64 rounded-full bg-rose-500/10 blur-3xl pointer-events-none" />

      {/* Top Header */}
      <div className="relative z-10 flex items-center justify-between">
        <button
          onClick={handleStopClicked}
          className="p-2 -ml-2 rounded-xl text-slate-400 hover:text-white"
        >
          <ChevronLeft className="w-6 h-6" />
        </button>
        <div className="text-center">
          <h2 className="text-sm font-bold text-slate-300 tracking-wide uppercase">Wake-up alarm</h2>
          <span className="text-[11px] text-cyan-400 font-medium">{alarm.label}</span>
        </div>
        <button
          onClick={toggleMute}
          title={isMuted ? 'Unmute' : 'Mute tone'}
          className={`p-2 rounded-xl border transition ${
            isMuted
              ? 'bg-rose-500/20 border-rose-500/40 text-rose-300'
              : 'bg-slate-800/80 border-slate-700 text-slate-300'
          }`}
        >
          {isMuted ? <VolumeX className="w-5 h-5" /> : <Volume2 className="w-5 h-5 text-cyan-400" />}
        </button>
      </div>

      {/* Mascot Avatar and Live Clock Pods */}
      <div className="relative z-10 flex flex-col items-center justify-center my-auto space-y-6">
        {/* Smiling Morning Mascot Avatar with Sun Rays (From Image) */}
        <div className="relative w-32 h-32 flex items-center justify-center">
          {/* Animated sun aura */}
          <div className="absolute inset-0 rounded-full bg-amber-400/20 blur-xl animate-pulse" />

          {/* Radiating sun spark rays */}
          <div className="absolute inset-0 flex items-center justify-center animate-spin" style={{ animationDuration: '24s' }}>
            {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => (
              <div
                key={deg}
                className="absolute w-1.5 h-6 rounded-full bg-amber-400/70"
                style={{ transform: `rotate(${deg}deg) translateY(-54px)` }}
              />
            ))}
          </div>

          {/* Cute Yellow Bird / Chick Avatar */}
          <div className="w-24 h-24 rounded-full bg-gradient-to-tr from-amber-400 to-yellow-300 flex flex-col items-center justify-center shadow-2xl shadow-amber-400/30 border-4 border-yellow-200 relative z-10 animate-alarm-shake">
            {/* Eyes */}
            <div className="flex gap-4 mt-2">
              <div className="w-2.5 h-2.5 rounded-full bg-slate-900" />
              <div className="w-2.5 h-2.5 rounded-full bg-slate-900" />
            </div>
            {/* Cute beak */}
            <div className="w-3.5 h-2 bg-orange-500 rounded-b-md -mt-0.5" />
            {/* Rosy cheeks */}
            <div className="flex gap-7 -mt-2">
              <div className="w-2.5 h-1.5 rounded-full bg-rose-400/80" />
              <div className="w-2.5 h-1.5 rounded-full bg-rose-400/80" />
            </div>
          </div>
        </div>

        {/* Ringing status */}
        <div className="text-center">
          <div className="text-xs font-semibold text-cyan-300 uppercase tracking-widest flex items-center justify-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-cyan-400 animate-ping" />
            Alarm Ringing ({ringTimeSeconds}s)
          </div>
        </div>

        {/* High-Contrast Large Time Display Pods (Exact match with reference image) */}
        <div className="flex items-center gap-3">
          {/* Hour Pod */}
          <div className="w-24 h-20 rounded-2xl bg-[#111a33] border border-cyan-500/30 flex items-center justify-center shadow-lg shadow-cyan-950/40">
            <span className="text-4xl font-black tracking-tight text-white font-mono">
              {currentTimeStr.hours}
            </span>
          </div>

          <span className="text-3xl font-black text-cyan-400 font-mono animate-pulse">:</span>

          {/* Minute Pod */}
          <div className="w-24 h-20 rounded-2xl bg-[#111a33] border border-cyan-500/30 flex items-center justify-center shadow-lg shadow-cyan-950/40">
            <span className="text-4xl font-black tracking-tight text-white font-mono">
              {currentTimeStr.minutes}
            </span>
          </div>

          {/* AM / PM Badge Pod */}
          <div className="w-16 h-20 rounded-2xl bg-cyan-500/15 border border-cyan-400/40 flex items-center justify-center">
            <span className="text-xl font-black text-cyan-300 font-mono">
              {currentTimeStr.period}
            </span>
          </div>
        </div>

        {/* Mission Requirement Badge Card */}
        {((alarm.missions && alarm.missions.length > 0) || (alarm.mission && alarm.mission.type !== 'none')) ? (
          <div
            onClick={() => setShowMissionModal(true)}
            className="w-full max-w-xs p-3.5 rounded-2xl bg-[#111a33]/90 border border-cyan-500/30 flex items-center justify-between cursor-pointer hover:bg-[#152345] transition shadow-md"
          >
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-cyan-500/20 text-cyan-400 flex items-center justify-center">
                <Sparkles className="w-5 h-5" />
              </div>
              <div className="text-left">
                <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wide block">
                  Wake-Up Challenges ({alarm.missions?.length || 1}টি চ্যালেঞ্জ)
                </span>
                <span className="text-xs font-bold text-white capitalize">
                  {alarm.missions && alarm.missions.length > 1
                    ? `${alarm.missions.length}টি ধারাবাহিক চ্যালেঞ্জ`
                    : alarm.mission?.type === 'pulse'
                    ? 'Heart Rate & Blood Pressure (হার্ট রেট ও রক্তচাপ)'
                    : alarm.mission?.type === 'squat'
                    ? 'Heart Cardio & Squats (হার্ট ও স্কোয়াট)'
                    : alarm.mission?.type === 'steps'
                    ? 'Step Counter (হাঁটা)'
                    : alarm.mission?.type === 'object'
                    ? 'AI Object Scan (বস্তু স্ক্যান)'
                    : alarm.mission?.type === 'photo'
                    ? 'Place Photo (নিবন্ধিত স্থান)'
                    : alarm.mission?.type === 'memory'
                    ? 'Find Color Tiles'
                    : alarm.mission?.type || 'Mission'}
                </span>
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-slate-400" />
          </div>
        ) : (
          <div className="text-xs text-slate-400">Standard alarm (no mission)</div>
        )}
      </div>

      {/* Bottom Controls */}
      <div className="relative z-10 space-y-3 pt-4">
        {/* Mission warning — big and clear so a half-asleep tap doesn't stop the alarm by accident */}
        {((alarm.missions && alarm.missions.length > 0) || (alarm.mission && alarm.mission.type !== 'none')) && (
          <div className="py-2.5 px-4 rounded-2xl bg-amber-500/15 border border-amber-500/40 text-center text-sm text-amber-200 font-bold flex items-center justify-center gap-2">
            <span>🔒</span>
            <span>মিশন শেষ করলেই অ্যালার্ম বন্ধ হবে — Stop চাপলে মিশন আসবে!</span>
          </div>
        )}

        {/* Prominent Stop Alarm Button — extra large so a sleepy hand can hit it, hard to mis-tap Snooze */}
        <button
          onClick={handleStopClicked}
          className="w-full min-h-[68px] py-5 rounded-3xl bg-gradient-to-r from-rose-500 via-rose-600 to-pink-600 hover:brightness-110 active:scale-[0.97] text-white font-black text-xl shadow-2xl shadow-rose-600/40 transition flex items-center justify-center gap-2.5"
        >
          <Flame className="w-6 h-6 fill-white" />
          Stop alarm
        </button>

        {/* Snooze Button (Only if allowSnooze is enabled) — clearly separated below Stop */}
        {alarm.allowSnooze !== false && onSnooze ? (
          <button
            onClick={() => {
              soundEngine.stopAlarm();
              onSnooze();
            }}
            className="w-full py-3.5 rounded-2xl bg-slate-800/80 hover:bg-slate-700 text-slate-300 font-semibold text-sm border border-slate-700/60 active:scale-[0.98] transition flex items-center justify-center gap-2"
          >
            <Moon className="w-4 h-4 text-indigo-400" />
            Snooze {alarm.snoozeDuration || 5} min
          </button>
        ) : (
          <div className="py-3 px-4 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-center text-xs text-amber-200 font-semibold flex items-center justify-center gap-2 shadow-sm">
            <span>🔒</span>
            <span>নো স্নুজ মোড সক্রিয়: অ্যালার্ম বন্ধ করতে হলে মিশন সম্পূর্ণ করুন!</span>
          </div>
        )}
      </div>

      {/* Interactive Mission Solver Modal */}
      {showMissionModal && (
        <MissionSolverModal
          mission={alarm.mission}
          missions={
            alarm.missions && alarm.missions.length > 0 ? alarm.missions : [alarm.mission]
          }
          isOpen={showMissionModal}
          onSuccess={handleMissionCompleted}
          onCancel={() => setShowMissionModal(false)}
        />
      )}
    </div>
  );
};
