/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useRef, useState } from 'react';
import {
  Activity,
  Calendar,
  Camera,
  Check,
  ChevronLeft,
  Clock,
  Edit2,
  Footprints,
  Heart,
  Image as ImageIcon,
  Mic,
  Moon,
  Music,
  Palette,
  Pause,
  Play,
  Plus,
  Shield,
  Smartphone,
  Sparkles,
  Tag,
  Trash2,
  Upload,
  Volume2,
} from 'lucide-react';
import { Alarm, CustomSound, MissionConfig } from '../types';
import { AVAILABLE_SOUNDS, soundEngine } from '../utils/audio';
import { formatTime, getTimeUntilAlarm } from '../utils/alarmScheduler';
import { deleteCustomSound, getStoredCustomSounds, saveCustomSound } from '../utils/storage';

interface Props {
  alarm?: Alarm; // if undefined, creating new
  onBack: () => void;
  onSaveAlarm: (alarm: Alarm) => void;
  onDeleteAlarm?: (id: string) => void;
  onOpenMissionPicker: () => void;
  onOpenSoundTab?: () => void;
  onTestAlarm?: (alarm: Alarm) => void;
}

export const Screen4_Customization: React.FC<Props> = ({
  alarm,
  onBack,
  onSaveAlarm,
  onDeleteAlarm,
  onOpenMissionPicker,
  onOpenSoundTab,
  onTestAlarm,
}) => {
  const isEditing = !!alarm;

  const [time, setTime] = useState(alarm?.time || '07:00');
  const [label, setLabel] = useState(alarm?.label || 'Wake up early');
  const [color, setColor] = useState(alarm?.color || '#00f2fe');
  const [wallpaper, setWallpaper] = useState<'mountain' | 'dawn' | 'nebula' | 'sunset' | 'forest'>(
    alarm?.wallpaper || 'mountain'
  );
  const [soundId, setSoundId] = useState<string>(alarm?.soundId || 'radar');
  const [repeatDays, setRepeatDays] = useState<number[]>(
    alarm?.repeatDays && alarm.repeatDays.length > 0 ? alarm.repeatDays : [1, 2, 3, 4, 5, 6, 0]
  );
  const [showTime, setShowTime] = useState(alarm?.showTime ?? true);
  const [showDate, setShowDate] = useState(alarm?.showDate ?? true);
  const [allowSnooze, setAllowSnooze] = useState<boolean>(alarm ? alarm.allowSnooze !== false : true);
  const [snoozeDuration, setSnoozeDuration] = useState(alarm?.snoozeDuration || 5);
  const [maxSnoozeCount, setMaxSnoozeCount] = useState(alarm?.maxSnoozeCount || 3);

  // Multi-challenge missions chain (1 to 5 like Alarmy)
  const [missions, setMissions] = useState<MissionConfig[]>(() => {
    if (alarm?.missions && alarm.missions.length > 0) return alarm.missions;
    if (alarm?.mission) return [alarm.mission];
    return [{ type: 'squat', difficulty: 'easy', squatTarget: 10 }];
  });

  const [showAddChallengeDrawer, setShowAddChallengeDrawer] = useState(false);
  const [customSounds, setCustomSounds] = useState<CustomSound[]>(() => getStoredCustomSounds());
  const [playingPreviewId, setPlayingPreviewId] = useState<string | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Sync mission from parent picker
  useEffect(() => {
    if (alarm?.missions && alarm.missions.length > 0) {
      setMissions(alarm.missions);
    } else if (alarm?.mission) {
      setMissions([alarm.mission]);
    }
  }, [alarm?.mission, alarm?.missions]);

  const [testCountdown, setTestCountdown] = useState<number | null>(null);

  // Sync custom sounds when updated in DB
  useEffect(() => {
    const handleUpdate = () => {
      setCustomSounds(getStoredCustomSounds());
    };
    window.addEventListener('riseup_custom_sounds_updated', handleUpdate);
    return () => window.removeEventListener('riseup_custom_sounds_updated', handleUpdate);
  }, []);

  // 5-second test countdown ticker
  useEffect(() => {
    if (testCountdown === null) return;
    if (testCountdown <= 0) {
      setTestCountdown(null);
      handleTestNow();
      return;
    }
    const timer = setTimeout(() => {
      setTestCountdown((c) => (c !== null ? c - 1 : null));
    }, 1000);
    return () => clearTimeout(timer);
  }, [testCountdown]);

  const adjustMinutes = (offset: number) => {
    const now = new Date();
    if (offset === 0) {
      // Set to current time + 1 minute (instant test alarm)
      now.setMinutes(now.getMinutes() + 1);
      const hh = now.getHours() < 10 ? `0${now.getHours()}` : `${now.getHours()}`;
      const mm = now.getMinutes() < 10 ? `0${now.getMinutes()}` : `${now.getMinutes()}`;
      setTime(`${hh}:${mm}`);
      return;
    }
    const [h, m] = time.split(':').map(Number);
    let total = h * 60 + m + offset;
    if (total < 0) total += 24 * 60;
    total = total % (24 * 60);
    const newH = Math.floor(total / 60);
    const newM = total % 60;
    const hh = newH < 10 ? `0${newH}` : `${newH}`;
    const mm = newM < 10 ? `0${newM}` : `${newM}`;
    setTime(`${hh}:${mm}`);
  };

  const setAmPm = (targetPeriod: 'AM' | 'PM') => {
    const [h, m] = time.split(':').map(Number);
    const mm = m < 10 ? `0${m}` : `${m}`;
    if (targetPeriod === 'AM' && h >= 12) {
      const newH = (h - 12) < 10 ? `0${h - 12}` : `${h - 12}`;
      setTime(`${newH}:${mm}`);
    } else if (targetPeriod === 'PM' && h < 12) {
      const newH = (h + 12) < 10 ? `0${h + 12}` : `${h + 12}`;
      setTime(`${newH}:${mm}`);
    }
  };

  const handleAddChallenge = (type: MissionConfig['type']) => {
    if (missions.length >= 5) return;
    const newChallenge: MissionConfig = {
      type,
      difficulty: 'easy',
      squatTarget: 10,
      stepsTarget: 20,
      targetObject: 'toothbrush',
      photoTargetName: 'Bathroom Sink / বেসিন',
      shakeCount: 20,
      mathProblemsCount: 3,
      memoryGridSize: 4,
      voiceQuestionType: 'morning_routine',
      voiceLanguage: 'bn',
      pulseDurationSeconds: 12,
    };
    setMissions((prev) => [...prev, newChallenge]);
    setShowAddChallengeDrawer(false);
  };

  const handleRemoveChallenge = (index: number) => {
    if (missions.length <= 1) return;
    setMissions((prev) => prev.filter((_, i) => i !== index));
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadError(null);
    if (file.size > 25 * 1024 * 1024) {
      setUploadError('অনুগ্রহ করে ২৫ মেগাবাইটের নিচে অডিও ফাইল নির্বাচন করুন');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = reader.result as string;
      const newSound: CustomSound = {
        id: 'custom_' + Date.now(),
        name: file.name.replace(/\.[^/.]+$/, ''),
        dataUrl,
        size: file.size,
        createdAt: Date.now(),
      };
      saveCustomSound(newSound);
      const updated = getStoredCustomSounds();
      setCustomSounds(updated);
      setSoundId(newSound.id);
      soundEngine.playTone(newSound.id, 0.8, false);
    };
    reader.onerror = () => {
      setUploadError('অডিও ফাইল রিড করতে সমস্যা হয়েছে');
    };
    reader.readAsDataURL(file);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleTogglePreview = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (playingPreviewId === id) {
      soundEngine.stopAlarm();
      setPlayingPreviewId(null);
    } else {
      soundEngine.stopAlarm();
      soundEngine.playTone(id, 0.8, false);
      setPlayingPreviewId(id);
      setTimeout(() => setPlayingPreviewId((prev) => (prev === id ? null : prev)), 4000);
    }
  };

  const handleDeleteSound = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    deleteCustomSound(id);
    const updated = getStoredCustomSounds();
    setCustomSounds(updated);
    if (soundId === id) {
      setSoundId('radar');
    }
  };

  const colors = [
    '#00f2fe', // Cyan
    '#3b82f6', // Blue
    '#a855f7', // Purple
    '#ec4899', // Pink
    '#ff4757', // Coral
    '#f59e0b', // Amber
    '#10b981', // Emerald
  ];

  const wallpapers: { id: 'mountain' | 'dawn' | 'nebula' | 'sunset' | 'forest'; title: string; gradient: string }[] = [
    { id: 'mountain', title: 'Mountain Peak', gradient: 'from-[#0b1b3a] via-[#103060] to-[#071329]' },
    { id: 'dawn', title: 'Purple Dawn', gradient: 'from-[#1f1035] via-[#331c59] to-[#0e122b]' },
    { id: 'nebula', title: 'Deep Nebula', gradient: 'from-[#0d163a] via-[#1c184c] to-[#090e24]' },
    { id: 'sunset', title: 'Sunset Glow', gradient: 'from-[#331221] via-[#4d1933] to-[#121630]' },
  ];

  const toggleDay = (dayIndex: number) => {
    if (repeatDays.includes(dayIndex)) {
      setRepeatDays(repeatDays.filter((d) => d !== dayIndex));
    } else {
      setRepeatDays([...repeatDays, dayIndex]);
    }
  };

  const handleTestNow = () => {
    soundEngine.unlockAudio();
    const testAlarmObj: Alarm = {
      id: alarm?.id || 'alarm_test_' + Date.now(),
      time,
      label: label.trim() || 'Test Alarm',
      enabled: true,
      repeatDays,
      color,
      wallpaper,
      soundId,
      volume: alarm?.volume ?? 85,
      fadeIn: false,
      vibration: alarm?.vibration ?? true,
      speakTime: alarm?.speakTime ?? false,
      allowSnooze,
      snoozeDuration,
      maxSnoozeCount,
      currentSnoozeCount: 0,
      showTime,
      showDate,
      mission: missions[0] || { type: 'squat', difficulty: 'easy', squatTarget: 10 },
      missions: missions,
      createdAt: Date.now(),
    };
    if (onTestAlarm) {
      onTestAlarm(testAlarmObj);
    }
  };

  const handleSave = () => {
    const newAlarm: Alarm = {
      id: alarm?.id || 'alarm_' + Date.now(),
      time,
      label: label.trim() || 'Morning Alarm',
      enabled: true,
      repeatDays,
      color,
      wallpaper,
      soundId,
      volume: alarm?.volume ?? 85,
      fadeIn: alarm?.fadeIn ?? true,
      vibration: alarm?.vibration ?? true,
      speakTime: alarm?.speakTime ?? false,
      allowSnooze,
      snoozeDuration,
      maxSnoozeCount,
      currentSnoozeCount: 0,
      showTime,
      showDate,
      mission: missions[0] || { type: 'squat', difficulty: 'easy', squatTarget: 10 },
      missions: missions,
      createdAt: alarm?.createdAt || Date.now(),
    };

    onSaveAlarm(newAlarm);
    onBack();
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
        <h2 className="text-base font-bold text-white">
          {isEditing ? 'Custom setting' : 'New Alarm'}
        </h2>
        {isEditing && onDeleteAlarm ? (
          <button
            onClick={() => {
              if (window.confirm('Delete this alarm?')) {
                onDeleteAlarm(alarm.id);
                onBack();
              }
            }}
            className="p-2 -mr-2 rounded-xl text-rose-400 hover:bg-rose-500/10 transition"
          >
            <Trash2 className="w-5 h-5" />
          </button>
        ) : (
          <div className="w-6" />
        )}
      </div>

      <div className="px-5 space-y-4 mt-3">
        {/* Time Input Selector with AM/PM & Live Countdown */}
        <div className="p-4 rounded-3xl bg-[#111a33] border border-cyan-500/25 text-center space-y-3">
          <div className="flex items-center justify-between px-1">
            <label className="text-xs font-bold text-slate-300">Alarm Time (অ্যালার্মের সময়)</label>
            {/* Live countdown pill */}
            <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-cyan-500/15 text-cyan-300 border border-cyan-500/30">
              🔔 {getTimeUntilAlarm(time).textBn}
            </span>
          </div>

          <div className="flex items-center justify-center gap-3 py-1">
            <input
              type="time"
              value={time}
              onChange={(e) => setTime(e.target.value)}
              className="text-4xl font-black text-cyan-300 bg-slate-900/80 px-4 py-2 rounded-2xl border border-cyan-500/30 text-center focus:outline-none tracking-wider cursor-pointer shadow-inner"
            />

            {/* AM / PM Toggles */}
            <div className="flex flex-col gap-1.5">
              <button
                type="button"
                onClick={() => setAmPm('AM')}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition ${
                  formatTime(time).period === 'AM'
                    ? 'bg-cyan-500 text-slate-950 shadow-md shadow-cyan-500/30'
                    : 'bg-slate-800 text-slate-400 hover:text-white'
                }`}
              >
                AM <span className="text-[10px] opacity-80">(সকাল)</span>
              </button>
              <button
                type="button"
                onClick={() => setAmPm('PM')}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition ${
                  formatTime(time).period === 'PM'
                    ? 'bg-cyan-500 text-slate-950 shadow-md shadow-cyan-500/30'
                    : 'bg-slate-800 text-slate-400 hover:text-white'
                }`}
              >
                PM <span className="text-[10px] opacity-80">(সন্ধ্যা)</span>
              </button>
            </div>
          </div>

          {/* Quick Time Adjustment Buttons for Rapid Testing */}
          <div className="flex items-center justify-center gap-2 pt-1 border-t border-slate-800/80">
            <button
              type="button"
              onClick={() => adjustMinutes(0)}
              className="px-2.5 py-1 rounded-xl bg-purple-500/20 hover:bg-purple-500/30 text-purple-300 text-[11px] font-bold border border-purple-400/30 active:scale-95 transition"
              title="Set to 1 minute from now for instant test"
            >
              ⚡ পরবর্তী ১ মিনিট পর (টেস্ট)
            </button>
            <button
              type="button"
              onClick={() => adjustMinutes(5)}
              className="px-2 py-1 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-[11px] font-semibold active:scale-95 transition"
            >
              +5m
            </button>
            <button
              type="button"
              onClick={() => adjustMinutes(-5)}
              className="px-2 py-1 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-[11px] font-semibold active:scale-95 transition"
            >
              -5m
            </button>
            <button
              type="button"
              onClick={() => adjustMinutes(60)}
              className="px-2 py-1 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-[11px] font-semibold active:scale-95 transition"
            >
              +1h
            </button>
          </div>
        </div>

        {/* Wallpaper Section */}
        <div className="space-y-2">
          <div className="flex items-center gap-1.5 px-1">
            <ImageIcon className="w-4 h-4 text-cyan-400" />
            <span className="text-xs font-bold text-slate-300">Wallpaper</span>
          </div>

          {/* Hero Wallpaper Preview Banner */}
          <div
            className={`relative h-32 rounded-3xl overflow-hidden p-4 bg-gradient-to-br ${
              wallpapers.find((w) => w.id === wallpaper)?.gradient
            } border border-cyan-500/30 flex items-end justify-between shadow-lg shadow-cyan-950/20`}
          >
            <svg
              className="absolute right-0 bottom-0 w-48 h-24 opacity-30 pointer-events-none"
              viewBox="0 0 200 100"
              preserveAspectRatio="none"
            >
              <polygon points="0,100 60,35 110,80 160,20 200,100" fill="#00f2fe" />
              <polygon points="40,100 100,50 140,85 180,45 200,100" fill="#ff4757" opacity="0.4" />
            </svg>
            <div className="relative z-10">
              <span className="text-[10px] font-bold uppercase tracking-wider text-cyan-300">
                Selected Theme
              </span>
              <h4 className="text-sm font-bold text-white capitalize">{wallpaper}</h4>
            </div>
            <div className="w-7 h-7 rounded-full bg-black/40 backdrop-blur-sm flex items-center justify-center text-white/80">
              <Edit2 className="w-3.5 h-3.5" />
            </div>
          </div>

          {/* Wallpaper Thumbnails Carousel */}
          <div className="flex gap-2.5 pt-1 overflow-x-auto pb-1">
            {wallpapers.map((wp) => {
              const isSelected = wallpaper === wp.id;
              return (
                <button
                  key={wp.id}
                  onClick={() => setWallpaper(wp.id)}
                  className={`w-16 h-20 rounded-2xl shrink-0 p-1 bg-gradient-to-b ${wp.gradient} border-2 transition transform active:scale-95 relative overflow-hidden ${
                    isSelected ? 'border-cyan-400 ring-2 ring-cyan-400/40' : 'border-slate-800'
                  }`}
                >
                  {isSelected && (
                    <div className="absolute top-1 right-1 w-4 h-4 rounded-full bg-cyan-400 flex items-center justify-center text-slate-950">
                      <Check className="w-2.5 h-2.5 stroke-[3]" />
                    </div>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Alarm Label Input */}
        <div className="p-4 rounded-2xl bg-[#111a33] border border-slate-800 space-y-1.5">
          <div className="flex items-center justify-between text-xs">
            <span className="font-bold text-slate-300 flex items-center gap-1.5">
              <Tag className="w-3.5 h-3.5 text-cyan-400" /> Alarm label
            </span>
            <span className="text-slate-400 font-mono text-[11px]">{label.length}/20</span>
          </div>

          <input
            type="text"
            value={label}
            maxLength={20}
            onChange={(e) => setLabel(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-700/80 text-white font-medium text-xs focus:outline-none focus:ring-1 focus:ring-cyan-400"
            placeholder="e.g. Wake up early"
          />
        </div>

        {/* Label Color Selector */}
        <div className="p-4 rounded-2xl bg-[#111a33] border border-slate-800 space-y-2">
          <div className="flex items-center justify-between text-xs font-bold text-slate-300">
            <span className="flex items-center gap-1.5">
              <Palette className="w-3.5 h-3.5 text-cyan-400" /> Label color
            </span>
          </div>

          <div className="flex items-center justify-between gap-2 pt-1">
            {colors.map((c) => {
              const isSelected = color === c;
              return (
                <button
                  key={c}
                  onClick={() => setColor(c)}
                  className={`w-8 h-8 rounded-full transition transform active:scale-90 flex items-center justify-center ${
                    isSelected ? 'ring-2 ring-white ring-offset-2 ring-offset-slate-950 scale-110' : ''
                  }`}
                  style={{ backgroundColor: c }}
                >
                  {isSelected && <Check className="w-3.5 h-3.5 text-slate-950 stroke-[3]" />}
                </button>
              );
            })}
          </div>
        </div>

        {/* Repeat Days Picker with Quick Presets */}
        <div className="p-4 rounded-2xl bg-[#111a33] border border-slate-800 space-y-2.5">
          <div className="flex items-center justify-between text-xs font-bold text-slate-300">
            <span className="flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5 text-cyan-400" /> Repeat Days (অ্যালার্ম পুনরাবৃত্তি)
            </span>
            <span className="text-[10px] text-cyan-300 font-medium">
              {repeatDays.length === 7
                ? 'প্রতিদিন (Every day)'
                : repeatDays.length === 0
                ? 'একবার মাত্র (One-time)'
                : `${repeatDays.length} দিন নির্বাচিত`}
            </span>
          </div>

          {/* Quick preset chips */}
          <div className="flex gap-1.5 overflow-x-auto pb-1">
            <button
              type="button"
              onClick={() => setRepeatDays([1, 2, 3, 4, 5, 6, 0])}
              className={`px-2.5 py-1 rounded-lg text-[10px] font-bold shrink-0 transition ${
                repeatDays.length === 7
                  ? 'bg-cyan-500 text-slate-950'
                  : 'bg-slate-800 text-slate-400 hover:text-white'
              }`}
            >
              প্রতিদিন (All 7 Days)
            </button>
            <button
              type="button"
              onClick={() => setRepeatDays([1, 2, 3, 4, 5])}
              className={`px-2.5 py-1 rounded-lg text-[10px] font-bold shrink-0 transition ${
                repeatDays.length === 5 && !repeatDays.includes(0) && !repeatDays.includes(6)
                  ? 'bg-cyan-500 text-slate-950'
                  : 'bg-slate-800 text-slate-400 hover:text-white'
              }`}
            >
              সোম-শুক্র (Weekdays)
            </button>
            <button
              type="button"
              onClick={() => setRepeatDays([6, 0])}
              className={`px-2.5 py-1 rounded-lg text-[10px] font-bold shrink-0 transition ${
                repeatDays.length === 2 && repeatDays.includes(6) && repeatDays.includes(0)
                  ? 'bg-cyan-500 text-slate-950'
                  : 'bg-slate-800 text-slate-400 hover:text-white'
              }`}
            >
              শনি-রবি (Weekends)
            </button>
            <button
              type="button"
              onClick={() => setRepeatDays([])}
              className={`px-2.5 py-1 rounded-lg text-[10px] font-bold shrink-0 transition ${
                repeatDays.length === 0
                  ? 'bg-cyan-500 text-slate-950'
                  : 'bg-slate-800 text-slate-400 hover:text-white'
              }`}
            >
              একবার (One-time)
            </button>
          </div>

          <div className="flex justify-between gap-1 pt-0.5">
            {[
              { day: 1, label: 'Mon', bn: 'সোম' },
              { day: 2, label: 'Tue', bn: 'মঙ্গল' },
              { day: 3, label: 'Wed', bn: 'বুধ' },
              { day: 4, label: 'Thu', bn: 'বৃহ' },
              { day: 5, label: 'Fri', bn: 'শুক্র' },
              { day: 6, label: 'Sat', bn: 'শনি' },
              { day: 0, label: 'Sun', bn: 'রবি' },
            ].map(({ day, label: dayName, bn }) => {
              const isActive = repeatDays.includes(day);
              return (
                <button
                  key={day}
                  type="button"
                  onClick={() => toggleDay(day)}
                  className={`flex-1 py-1.5 rounded-xl font-bold flex flex-col items-center justify-center transition ${
                    isActive
                      ? 'bg-cyan-500 text-slate-950 shadow-md shadow-cyan-500/20'
                      : 'bg-slate-800 text-slate-400 hover:text-white'
                  }`}
                >
                  <span className="text-[11px] leading-none">{dayName}</span>
                  <span className="text-[9px] opacity-75 leading-none mt-0.5">{bn}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Multi-Mission Chaining (1 to 5 Challenges like Alarmy) */}
        <div className="p-4 rounded-2xl bg-[#111a33] border border-cyan-500/30 space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-cyan-400" />
                <h4 className="text-xs font-bold text-white">
                  Wake-Up Challenges (১ থেকে ৫টি চ্যালেঞ্জ)
                </h4>
              </div>
              <p className="text-[10px] text-slate-400 mt-0.5">
                অ্যালার্ম বন্ধ করতে ক্রমানুসারে এই চ্যালেঞ্জগুলো পূরণ করতে হবে।
              </p>
            </div>
            <span className="text-[11px] font-black px-2 py-0.5 rounded-full bg-cyan-500/20 text-cyan-300 border border-cyan-500/30">
              {missions.length} / 5
            </span>
          </div>

          {/* Active Missions List */}
          <div className="space-y-2">
            {missions.map((m, idx) => {
              const getMissionInfo = (cfg: MissionConfig) => {
                switch (cfg.type) {
                  case 'pulse':
                    return {
                      title: `Heart Rate & Blood Pressure (${cfg.pulseDurationSeconds || 12}s পালস)`,
                      icon: <Activity className="w-4 h-4 text-rose-400" />,
                      color: 'border-rose-500/30 bg-rose-950/20',
                    };
                  case 'squat':
                    return {
                      title: `Squats & Cardio (${cfg.squatTarget || 10} বার উঠ-বস)`,
                      icon: <Heart className="w-4 h-4 text-rose-400 fill-rose-500/30" />,
                      color: 'border-rose-500/30 bg-rose-950/20',
                    };
                  case 'steps':
                    return {
                      title: `Step Counter (${cfg.stepsTarget || 20} কদম হাঁটা)`,
                      icon: <Footprints className="w-4 h-4 text-purple-400" />,
                      color: 'border-purple-500/30 bg-purple-950/20',
                    };
                  case 'photo':
                    return {
                      title: `Place Photo (${cfg.photoTargetName || 'Bathroom Sink'})`,
                      icon: <Camera className="w-4 h-4 text-violet-400" />,
                      color: 'border-indigo-500/30 bg-indigo-950/20',
                    };
                  case 'object':
                    return {
                      title: `AI Object (${cfg.targetObject || 'toothbrush'} স্ক্যান)`,
                      icon: <Sparkles className="w-4 h-4 text-amber-400" />,
                      color: 'border-amber-500/30 bg-amber-950/20',
                    };
                  case 'math':
                    return {
                      title: `Math Problems (${cfg.mathProblemsCount || 3}টি অঙ্ক)`,
                      icon: <Edit2 className="w-4 h-4 text-emerald-400" />,
                      color: 'border-emerald-500/30 bg-emerald-950/20',
                    };
                  case 'memory':
                    return {
                      title: 'Memory Tiles (কালার টাইলস)',
                      icon: <Palette className="w-4 h-4 text-cyan-400" />,
                      color: 'border-cyan-500/30 bg-cyan-950/20',
                    };
                  case 'shake':
                    return {
                      title: `Shake Device (${cfg.shakeCount || 25} বার ঝাঁকানো)`,
                      icon: <Smartphone className="w-4 h-4 text-pink-400" />,
                      color: 'border-pink-500/30 bg-pink-950/20',
                    };
                  case 'voice':
                    return {
                      title: `AI Voice Wake-Up (${cfg.voiceLanguage === 'en' ? 'English' : 'বাংলা'})`,
                      icon: <Mic className="w-4 h-4 text-purple-400" />,
                      color: 'border-purple-500/30 bg-purple-950/20',
                    };
                  default:
                    return {
                      title: cfg.type,
                      icon: <Sparkles className="w-4 h-4 text-slate-400" />,
                      color: 'border-slate-800 bg-slate-900',
                    };
                }
              };

              const info = getMissionInfo(m);

              return (
                <div
                  key={idx}
                  className={`p-2.5 rounded-xl border flex items-center justify-between transition ${info.color}`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="w-5 h-5 rounded-md bg-slate-800 text-[10px] font-black flex items-center justify-center text-slate-300 shrink-0">
                      {idx + 1}
                    </span>
                    <div className="shrink-0">{info.icon}</div>
                    <span className="text-xs font-bold text-white truncate">{info.title}</span>
                  </div>

                  <div className="flex items-center gap-1 shrink-0 ml-2">
                    {missions.length > 1 && (
                      <button
                        type="button"
                        onClick={() => handleRemoveChallenge(idx)}
                        className="p-1 rounded text-slate-500 hover:text-rose-400 transition"
                        title="রিমুভ করুন"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Add Another Challenge Action */}
          {missions.length < 5 && (
            <div className="pt-1">
              {showAddChallengeDrawer ? (
                <div className="p-3 rounded-xl bg-slate-900/90 border border-slate-700 space-y-2 animate-in fade-in">
                  <span className="text-[11px] font-bold text-cyan-300 block">
                    কোন চ্যালেঞ্জটি যুক্ত করতে চান?
                  </span>
                  <div className="grid grid-cols-2 gap-1.5">
                    {[
                      { type: 'pulse', label: '💓 Heart & BP (পালস ও রক্তচাপ)', icon: '🩸' },
                      { type: 'squat', label: '🏃 Squats (উঠ-বস)', icon: '❤️' },
                      { type: 'steps', label: '👣 Steps (হাঁটা)', icon: '🦶' },
                      { type: 'photo', label: '📸 Place Photo (স্থান)', icon: '📷' },
                      { type: 'object', label: '✨ AI Scan (টুথব্রাশ)', icon: '🪥' },
                      { type: 'math', label: '➗ Math (অঙ্ক)', icon: '🧮' },
                      { type: 'memory', label: '🎨 Memory (টাইলস)', icon: '🎨' },
                      { type: 'shake', label: '📱 Shake (ঝাঁকানো)', icon: '📱' },
                      { type: 'voice', label: '🎙️ AI Voice (কণ্ঠ পরীক্ষা)', icon: '🎙️' },
                    ].map((item) => (
                      <button
                        key={item.type}
                        type="button"
                        onClick={() => handleAddChallenge(item.type as MissionConfig['type'])}
                        className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-left text-xs font-semibold text-slate-200 flex items-center gap-1.5 transition active:scale-95"
                      >
                        <span>{item.icon}</span>
                        <span className="truncate">{item.label}</span>
                      </button>
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowAddChallengeDrawer(false)}
                    className="w-full py-1 text-center text-[10px] text-slate-400 hover:text-slate-200"
                  >
                    বন্ধ করুন
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setShowAddChallengeDrawer(true)}
                  className="w-full py-2.5 rounded-xl border border-dashed border-cyan-500/40 text-cyan-300 hover:bg-cyan-500/10 text-xs font-bold flex items-center justify-center gap-1.5 transition active:scale-98"
                >
                  <Plus className="w-3.5 h-3.5" />
                  + আরেকটি চ্যালেঞ্জ যোগ করুন (সর্বোচ্চ ৫টি)
                </button>
              )}
            </div>
          )}

          <div className="flex justify-end pt-0.5">
            <button
              type="button"
              onClick={onOpenMissionPicker}
              className="text-[11px] font-semibold text-cyan-400 hover:underline"
            >
              বিস্তারিত মিশন সেটিং পরিবর্তন করুন &gt;
            </button>
          </div>
        </div>

        {/* Display Options Toggles */}
        <div className="p-4 rounded-2xl bg-[#111a33] border border-slate-800 space-y-3">
          <span className="text-xs font-bold text-slate-300 block">Display options</span>

          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Clock className="w-4 h-4 text-slate-400" />
              <span className="text-xs text-slate-200">Show time</span>
            </div>
            <button
              onClick={() => setShowTime(!showTime)}
              className={`w-11 h-6 rounded-full p-0.5 transition-colors relative ${
                showTime ? 'bg-cyan-400' : 'bg-slate-700'
              }`}
            >
              <div
                className={`w-5 h-5 rounded-full bg-slate-950 transition-transform ${
                  showTime ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </button>
          </div>

          <div className="border-t border-slate-800" />

          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Calendar className="w-4 h-4 text-slate-400" />
              <span className="text-xs text-slate-200">Show date</span>
            </div>
            <button
              onClick={() => setShowDate(!showDate)}
              className={`w-11 h-6 rounded-full p-0.5 transition-colors relative ${
                showDate ? 'bg-cyan-400' : 'bg-slate-700'
              }`}
            >
              <div
                className={`w-5 h-5 rounded-full bg-slate-950 transition-transform ${
                  showDate ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </button>
          </div>
        </div>

        {/* Alarm Ringtone & Sound Selector with Direct File Upload */}
        <div className="p-4 rounded-2xl bg-[#111a33] border border-cyan-500/20 space-y-3">
          <div className="flex items-center justify-between text-xs">
            <span className="font-bold text-slate-200 flex items-center gap-1.5">
              <Music className="w-4 h-4 text-cyan-400" /> Alarm Sound (অ্যালার্ম টোন)
            </span>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="px-2.5 py-1 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-[11px] shadow-sm flex items-center gap-1 active:scale-95 transition"
            >
              <Upload className="w-3 h-3 stroke-[2.5]" />
              <span>+ Add Tone (টোন আপলোড)</span>
            </button>
          </div>

          <input
            type="file"
            ref={fileInputRef}
            accept="audio/*"
            onChange={handleFileUpload}
            className="hidden"
          />

          <div className="grid grid-cols-2 gap-2 max-h-44 overflow-y-auto pr-1">
            {AVAILABLE_SOUNDS.map((snd) => {
              const isSelected = soundId === snd.id;
              const isPlaying = playingPreviewId === snd.id;
              return (
                <div
                  key={snd.id}
                  onClick={() => setSoundId(snd.id)}
                  className={`p-2.5 rounded-xl border transition text-xs flex items-center justify-between cursor-pointer ${
                    isSelected
                      ? 'bg-cyan-500/20 border-cyan-400 text-white font-bold'
                      : 'bg-slate-900/60 border-slate-800 text-slate-300 hover:bg-slate-800'
                  }`}
                >
                  <div className="flex items-center gap-1.5 min-w-0">
                    <button
                      type="button"
                      onClick={(e) => handleTogglePreview(snd.id, e)}
                      className="p-1 rounded-md text-cyan-400 hover:bg-cyan-500/20 shrink-0"
                      title="Preview sound"
                    >
                      {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                    </button>
                    <span className="truncate">{snd.name}</span>
                  </div>
                  {isSelected && <Check className="w-3.5 h-3.5 text-cyan-400 shrink-0 ml-1" />}
                </div>
              );
            })}

            {/* Custom uploaded tones */}
            {customSounds.map((snd) => {
              const isSelected = soundId === snd.id;
              const isPlaying = playingPreviewId === snd.id;
              return (
                <div
                  key={snd.id}
                  onClick={() => setSoundId(snd.id)}
                  className={`p-2.5 rounded-xl border transition text-xs flex items-center justify-between cursor-pointer ${
                    isSelected
                      ? 'bg-purple-500/25 border-purple-400 text-white font-bold'
                      : 'bg-purple-950/20 border-purple-800/40 text-purple-200 hover:bg-purple-900/40'
                  }`}
                >
                  <div className="flex items-center gap-1.5 min-w-0 flex-1">
                    <button
                      type="button"
                      onClick={(e) => handleTogglePreview(snd.id, e)}
                      className="p-1 rounded-md text-purple-300 hover:bg-purple-500/20 shrink-0"
                      title="Preview custom sound"
                    >
                      {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                    </button>
                    <span className="truncate">🎵 {snd.name}</span>
                  </div>
                  <div className="flex items-center gap-1 shrink-0 ml-1">
                    {isSelected && <Check className="w-3.5 h-3.5 text-purple-400 shrink-0" />}
                    <button
                      type="button"
                      onClick={(e) => handleDeleteSound(snd.id, e)}
                      className="p-1 text-slate-500 hover:text-rose-400"
                      title="Delete tone"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Snooze configuration with ON/OFF Toggle (User explicit request) */}
        <div className="p-4 rounded-2xl bg-[#111a33] border border-slate-800 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className={`w-8 h-8 rounded-xl flex items-center justify-center ${
                allowSnooze ? 'bg-cyan-500/20 text-cyan-400' : 'bg-amber-500/20 text-amber-400'
              }`}>
                {allowSnooze ? <Moon className="w-4 h-4" /> : <Shield className="w-4 h-4" />}
              </div>
              <div>
                <span className="font-bold text-xs text-slate-200">
                  Allow Snooze (স্নুজ অপশন অন বা অফ)
                </span>
                <p className="text-[10px] text-slate-400">
                  {allowSnooze ? 'স্নুজ অন: বাজলে পরে স্নুজ করা যাবে' : 'স্নুজ অফ: স্নুজ বাটন আসবে না, মিশন করতেই হবে!'}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setAllowSnooze(!allowSnooze)}
              className={`w-12 h-6.5 rounded-full p-1 transition-colors relative ${
                allowSnooze ? 'bg-cyan-400' : 'bg-slate-700'
              }`}
            >
              <div
                className={`w-4.5 h-4.5 rounded-full bg-slate-950 transition-transform ${
                  allowSnooze ? 'translate-x-5.5' : 'translate-x-0'
                }`}
              />
            </button>
          </div>

          {allowSnooze ? (
            <div className="pt-2 border-t border-slate-800 space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-300 font-medium">Snooze Duration (স্নুজ সময়)</span>
                <span className="text-cyan-400 font-bold">{snoozeDuration} min</span>
              </div>
              <div className="grid grid-cols-4 gap-2">
                {[3, 5, 10, 15].map((mins) => (
                  <button
                    type="button"
                    key={mins}
                    onClick={() => setSnoozeDuration(mins)}
                    className={`py-1.5 rounded-xl text-xs font-bold transition ${
                      snoozeDuration === mins
                        ? 'bg-cyan-500 text-slate-950 shadow-md shadow-cyan-500/30'
                        : 'bg-slate-800 text-slate-400 hover:text-white'
                    }`}
                  >
                    {mins}m
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-200 text-xs leading-relaxed flex items-start gap-2">
              <span className="text-sm">🛡️</span>
              <div>
                <strong>নো স্নুজ মোড সক্রিয়:</strong> এই অ্যালার্মটি যখন বাজবে তখন স্ক্রিনে কোন স্নুজ বাটন প্রদর্শিত হবে না। ঘুম থেকে উঠে মিশন সম্পূর্ণ করেই অ্যালার্ম বন্ধ করতে হবে!
              </div>
            </div>
          )}
        </div>

        {/* Save and Test Buttons */}
        <div className="pt-2 space-y-2.5">
          <button
            type="button"
            onClick={handleSave}
            className="w-full py-3.5 rounded-2xl bg-cyan-400 hover:bg-cyan-300 text-slate-950 font-bold text-sm shadow-xl shadow-cyan-400/25 active:scale-[0.98] transition flex items-center justify-center gap-2"
          >
            <Check className="w-4 h-4 stroke-[3]" />
            Save Alarm (অ্যালার্ম সংরক্ষণ করুন)
          </button>

          {onTestAlarm && (
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setTestCountdown(5)}
                disabled={testCountdown !== null}
                className="py-3 px-2 rounded-2xl bg-purple-600/30 hover:bg-purple-600/40 text-purple-200 font-bold text-xs border border-purple-500/40 active:scale-[0.98] transition flex items-center justify-center gap-1.5 shadow-sm"
              >
                <span>{testCountdown !== null ? `⏱️ বাজছে ${testCountdown}s এ...` : '⏱️ ৫ সেকেন্ড পর টেস্ট'}</span>
              </button>

              <button
                type="button"
                onClick={handleTestNow}
                className="py-3 px-2 rounded-2xl bg-slate-800/90 hover:bg-slate-750 text-cyan-300 font-bold text-xs border border-cyan-500/30 active:scale-[0.98] transition flex items-center justify-center gap-1.5 shadow-sm"
              >
                <Play className="w-3.5 h-3.5 fill-cyan-400 text-cyan-400" />
                <span>🔔 এখনই বাজান</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
