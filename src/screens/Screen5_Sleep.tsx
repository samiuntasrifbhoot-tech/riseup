/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState } from 'react';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Flame,
  Info,
  Moon,
  Pause,
  Play,
  Volume2,
  Waves,
  Wind,
} from 'lucide-react';
import { SleepSettings } from '../types';
import { AVAILABLE_AMBIENT_SOUNDS, soundEngine } from '../utils/audio';

interface Props {
  onBack: () => void;
  sleepSettings: SleepSettings;
  onUpdateSleepSettings: (settings: SleepSettings) => void;
}

export const Screen5_Sleep: React.FC<Props> = ({
  onBack,
  sleepSettings,
  onUpdateSleepSettings,
}) => {
  const [bedtime, setBedtime] = useState(sleepSettings.bedtime || '23:00');
  const [wakeTime, setWakeTime] = useState(sleepSettings.wakeTime || '07:00');
  const [sleepGoalHours, setSleepGoalHours] = useState(Math.floor(sleepSettings.sleepGoalMinutes / 60) || 8);
  const [sleepGoalMins, setSleepGoalMins] = useState(sleepSettings.sleepGoalMinutes % 60 || 0);
  const [sleepMode, setSleepMode] = useState(sleepSettings.sleepModeEnabled || false);
  const [activeAmbient, setActiveAmbient] = useState(sleepSettings.activeAmbientSound || 'ocean');
  const [timerMinutes, setTimerMinutes] = useState(sleepSettings.ambientTimerMinutes || 30);
  const [isPlayingAmbient, setIsPlayingAmbient] = useState(false);
  const [checklist, setChecklist] = useState(sleepSettings.checklist || []);
  const [showGoalModal, setShowGoalModal] = useState(false);

  // Sync ambient sound when sleep mode or active ambient changes
  const toggleAmbientPlaying = () => {
    if (isPlayingAmbient) {
      soundEngine.stopAmbient();
      setIsPlayingAmbient(false);
    } else {
      soundEngine.playAmbient(activeAmbient, 0.6);
      setIsPlayingAmbient(true);
    }
  };

  const handleSelectAmbient = (soundId: string) => {
    setActiveAmbient(soundId);
    if (isPlayingAmbient) {
      soundEngine.playAmbient(soundId, 0.6);
    }
    persistChanges({ activeAmbientSound: soundId });
  };

  const toggleChecklistItem = (id: string) => {
    const nextList = checklist.map((item) =>
      item.id === id ? { ...item, completed: !item.completed } : item
    );
    setChecklist(nextList);
    persistChanges({ checklist: nextList });
  };

  const persistChanges = (partial: Partial<SleepSettings>) => {
    const updated: SleepSettings = {
      bedtime,
      wakeTime,
      sleepGoalMinutes: sleepGoalHours * 60 + sleepGoalMins,
      sleepModeEnabled: sleepMode,
      activeAmbientSound: activeAmbient,
      ambientTimerMinutes: timerMinutes,
      checklist,
      ...partial,
    };
    onUpdateSleepSettings(updated);
  };

  return (
    <div className="flex flex-col pb-24 text-slate-100">
      {/* Top Header */}
      <div className="flex items-center justify-between px-5 pt-4 pb-3 border-b border-slate-800/80">
        <button
          onClick={onBack}
          className="p-2 -ml-2 rounded-xl text-slate-300 hover:text-white hover:bg-slate-800/60 transition"
        >
          <ChevronLeft className="w-6 h-6" />
        </button>
        <h2 className="text-base font-bold text-white">Sleep</h2>
        <div className="w-6" />
      </div>

      <div className="px-5 space-y-4 mt-3">
        {/* Title Tagline with Moon Artwork */}
        <div className="relative overflow-hidden rounded-3xl p-5 border border-purple-500/25 bg-gradient-to-br from-[#12163b] via-[#1b1c4c] to-[#0a0f26] shadow-xl shadow-purple-950/20">
          <div className="relative z-10 flex items-center justify-between">
            <div>
              <h3 className="text-lg font-black text-white">Better sleep. Better you.</h3>
              <p className="text-xs text-purple-200/80 mt-1">
                Establish restorative evening habits and wake naturally.
              </p>
            </div>
            {/* Glowing Crescent Moon */}
            <div className="relative w-12 h-12 flex items-center justify-center shrink-0">
              <div className="absolute inset-0 rounded-full bg-purple-500/30 blur-md" />
              <Moon className="w-8 h-8 text-purple-300 fill-purple-400/30 relative z-10" />
            </div>
          </div>
        </div>

        {/* Sleep Goal Card (Exact visual from image) */}
        <div
          onClick={() => setShowGoalModal(true)}
          className="p-4 rounded-3xl bg-[#111a33] hover:bg-[#152345] border border-cyan-500/20 flex items-center justify-between cursor-pointer transition"
        >
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-2xl bg-purple-500/20 text-purple-400 flex items-center justify-center shrink-0">
              <Moon className="w-6 h-6 fill-purple-400/20" />
            </div>
            <div>
              <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider block">
                Sleep goal
              </span>
              <div className="text-base font-bold text-white mt-0.5">
                {sleepGoalHours} hr {sleepGoalMins} min
              </div>
            </div>
          </div>
          <ChevronRight className="w-5 h-5 text-slate-500" />
        </div>

        {/* Sleep Mode Toggle */}
        <div className="p-4 rounded-3xl bg-[#111a33] border border-slate-800 space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <h4 className="text-xs font-bold text-white">Sleep mode</h4>
              <p className="text-[10px] text-slate-400">Relaxing offline sounds to help you sleep</p>
            </div>
            <button
              onClick={() => {
                const nextState = !sleepMode;
                setSleepMode(nextState);
                if (nextState) {
                  soundEngine.playAmbient(activeAmbient, 0.6);
                  setIsPlayingAmbient(true);
                } else {
                  soundEngine.stopAmbient();
                  setIsPlayingAmbient(false);
                }
                persistChanges({ sleepModeEnabled: nextState });
              }}
              className={`w-12 h-6.5 rounded-full p-1 transition-colors duration-200 relative ${
                sleepMode ? 'bg-cyan-400' : 'bg-slate-700'
              }`}
            >
              <div
                className={`w-4.5 h-4.5 rounded-full bg-slate-950 transition-transform duration-200 ${
                  sleepMode ? 'translate-x-5.5' : 'translate-x-0'
                }`}
              />
            </button>
          </div>

          {/* Sleep Sound Selector Card */}
          <div className="p-3 rounded-2xl bg-slate-900/90 border border-slate-800/80 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <button
                onClick={toggleAmbientPlaying}
                className="w-10 h-10 rounded-xl bg-cyan-500/20 text-cyan-400 flex items-center justify-center hover:bg-cyan-500/30 transition"
              >
                {isPlayingAmbient ? (
                  <Pause className="w-4 h-4 fill-cyan-400" />
                ) : (
                  <Play className="w-4 h-4 fill-cyan-400 ml-0.5" />
                )}
              </button>
              <div>
                <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wide block">
                  Sleep sound
                </span>
                <div className="text-xs font-bold text-white capitalize">
                  {AVAILABLE_AMBIENT_SOUNDS.find((a) => a.id === activeAmbient)?.name || activeAmbient}
                </div>
                <div className="text-[10px] text-cyan-400 font-mono mt-0.5">
                  Timer: {timerMinutes} min
                </div>
              </div>
            </div>

            {/* Ambient Sound Pills */}
            <div className="flex gap-1.5">
              {AVAILABLE_AMBIENT_SOUNDS.map((sound) => {
                const isSelected = activeAmbient === sound.id;
                return (
                  <button
                    key={sound.id}
                    onClick={() => handleSelectAmbient(sound.id)}
                    className={`w-8 h-8 rounded-lg flex items-center justify-center transition text-xs ${
                      isSelected
                        ? 'bg-cyan-500 text-slate-950 font-bold'
                        : 'bg-slate-800 text-slate-400 hover:text-white'
                    }`}
                    title={sound.name}
                  >
                    {sound.id === 'ocean' ? (
                      <Waves className="w-3.5 h-3.5" />
                    ) : sound.id === 'rain' ? (
                      <CloudRainIcon className="w-3.5 h-3.5" />
                    ) : sound.id === 'campfire' ? (
                      <Flame className="w-3.5 h-3.5" />
                    ) : (
                      <Wind className="w-3.5 h-3.5" />
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Bedtime Routine Checklist */}
        <div className="p-4 rounded-3xl bg-[#111a33] border border-slate-800 space-y-2.5">
          <div className="flex items-center justify-between mb-1">
            <span className="text-xs font-bold text-slate-300">Bedtime Wind-down Routine</span>
            <span className="text-[11px] text-cyan-400 font-semibold">
              {checklist.filter((c) => c.completed).length}/{checklist.length} done
            </span>
          </div>

          <div className="space-y-2">
            {checklist.map((item) => (
              <div
                key={item.id}
                onClick={() => toggleChecklistItem(item.id)}
                className={`p-3 rounded-2xl border transition-all cursor-pointer flex items-center gap-3 ${
                  item.completed
                    ? 'bg-slate-900/60 border-slate-800 text-slate-400'
                    : 'bg-[#142040] border-cyan-500/20 text-slate-200'
                }`}
              >
                <div
                  className={`w-5 h-5 rounded-lg flex items-center justify-center transition shrink-0 ${
                    item.completed
                      ? 'bg-cyan-500 text-slate-950 font-bold'
                      : 'border-2 border-slate-600'
                  }`}
                >
                  {item.completed && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                </div>
                <div className="flex-1">
                  <h4
                    className={`text-xs font-semibold ${
                      item.completed ? 'line-through text-slate-400' : 'text-white'
                    }`}
                  >
                    {item.title}
                  </h4>
                  <p className="text-[10px] text-slate-400 mt-0.5">{item.description}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Honest Sensor Disclaimer */}
        <div className="p-3.5 rounded-2xl bg-slate-900/80 border border-slate-800 flex items-start gap-2.5 text-[11px] text-slate-400 leading-relaxed">
          <Info className="w-4 h-4 text-cyan-400 shrink-0 mt-0.5" />
          <p>
            <strong className="text-slate-300">Sleep Tracking Transparency:</strong> RiseUp tracks your intended sleep interval and wake-up timeliness. We do not claim to measure EEG brain waves or REM cycles without clinical medical hardware.
          </p>
        </div>
      </div>

      {/* Goal Configure Modal */}
      {showGoalModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
          <div className="w-full max-w-xs bg-slate-900 border border-cyan-500/30 rounded-3xl p-5 text-slate-100 space-y-4">
            <h3 className="font-bold text-sm text-white">Configure Sleep Schedule</h3>

            <div>
              <label className="text-xs text-slate-400 block mb-1">Target Bedtime</label>
              <input
                type="time"
                value={bedtime}
                onChange={(e) => setBedtime(e.target.value)}
                className="w-full p-2.5 rounded-xl bg-slate-800 text-white font-bold text-center border border-slate-700"
              />
            </div>

            <div>
              <label className="text-xs text-slate-400 block mb-1">Target Wake Time</label>
              <input
                type="time"
                value={wakeTime}
                onChange={(e) => setWakeTime(e.target.value)}
                className="w-full p-2.5 rounded-xl bg-slate-800 text-white font-bold text-center border border-slate-700"
              />
            </div>

            <div>
              <label className="text-xs text-slate-400 block mb-1">
                Sleep Goal Duration: {sleepGoalHours}h {sleepGoalMins}m
              </label>
              <div className="flex gap-2">
                {[7, 7.5, 8, 8.5, 9].map((hrs) => (
                  <button
                    key={hrs}
                    onClick={() => {
                      setSleepGoalHours(Math.floor(hrs));
                      setSleepGoalMins(hrs % 1 === 0.5 ? 30 : 0);
                    }}
                    className={`flex-1 py-1.5 rounded-lg text-xs font-bold ${
                      sleepGoalHours === Math.floor(hrs) && sleepGoalMins === (hrs % 1 === 0.5 ? 30 : 0)
                        ? 'bg-cyan-500 text-slate-950'
                        : 'bg-slate-800 text-slate-300'
                    }`}
                  >
                    {hrs}h
                  </button>
                ))}
              </div>
            </div>

            <button
              onClick={() => {
                persistChanges({ bedtime, wakeTime });
                setShowGoalModal(false);
              }}
              className="w-full py-2.5 rounded-xl bg-cyan-500 text-slate-950 font-bold text-xs"
            >
              Save Schedule
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

function CloudRainIcon(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      {...props}
    >
      <path d="M4 14.899A7 7 0 1 1 15.71 8h1.79a4.5 4.5 0 0 1 2.5 8.242" />
      <path d="M16 14v6" />
      <path d="M8 14v6" />
      <path d="M12 16v6" />
    </svg>
  );
}
