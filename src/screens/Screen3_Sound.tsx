/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useRef, useState } from 'react';
import {
  Bird,
  Check,
  ChevronLeft,
  ChevronRight,
  Cloud,
  FolderPlus,
  Mic,
  Music,
  Pause,
  Play,
  Radio,
  Sliders,
  Sparkles,
  Trash2,
  Upload,
  Vibrate,
  Volume2,
} from 'lucide-react';
import { AVAILABLE_SOUNDS, soundEngine } from '../utils/audio';
import { CustomSound } from '../types';
import { deleteCustomSound, getStoredCustomSounds, saveCustomSound } from '../utils/storage';

interface Props {
  onBack: () => void;
  selectedSoundId: string;
  volume: number;
  fadeIn: boolean;
  vibration: boolean;
  speakTime: boolean;
  onSaveSoundSettings: (settings: {
    soundId: string;
    volume: number;
    fadeIn: boolean;
    vibration: boolean;
    speakTime: boolean;
  }) => void;
  onOpenCustomSettings?: () => void;
}

export const Screen3_Sound: React.FC<Props> = ({
  onBack,
  selectedSoundId,
  volume,
  fadeIn,
  vibration,
  speakTime,
  onSaveSoundSettings,
  onOpenCustomSettings,
}) => {
  const [activeTab, setActiveTab] = useState<'sounds' | 'voice' | 'music'>('sounds');
  const [currentSound, setCurrentSound] = useState(selectedSoundId || 'radar');
  const [currentVolume, setCurrentVolume] = useState(volume ?? 80);
  const [currentFadeIn, setCurrentFadeIn] = useState(fadeIn ?? true);
  const [currentVibration, setCurrentVibration] = useState(vibration ?? true);
  const [currentSpeakTime, setCurrentSpeakTime] = useState(speakTime ?? false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [playbackSeconds, setPlaybackSeconds] = useState(0);
  const [customSounds, setCustomSounds] = useState<CustomSound[]>(() => getStoredCustomSounds());
  const [isRecording, setIsRecording] = useState(false);
  const [recordSeconds, setRecordSeconds] = useState(0);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);

  // Keep custom sounds synced across screens
  useEffect(() => {
    const handleUpdate = () => {
      setCustomSounds(getStoredCustomSounds());
    };
    window.addEventListener('riseup_custom_sounds_updated', handleUpdate);
    return () => window.removeEventListener('riseup_custom_sounds_updated', handleUpdate);
  }, []);

  // Recording seconds ticker
  useEffect(() => {
    let timer: number | null = null;
    if (isRecording) {
      timer = window.setInterval(() => {
        setRecordSeconds((s) => s + 1);
      }, 1000);
    }
    return () => {
      if (timer) clearInterval(timer);
    };
  }, [isRecording]);

  const startRecordingVoice = async () => {
    try {
      setUploadError(null);
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      audioChunksRef.current = [];
      const recorder = new MediaRecorder(stream);
      mediaRecorderRef.current = recorder;

      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) {
          audioChunksRef.current.push(e.data);
        }
      };

      recorder.onstop = () => {
        const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
        const reader = new FileReader();
        reader.onload = () => {
          const dataUrl = reader.result as string;
          const newSound: CustomSound = {
            id: 'custom_' + Date.now(),
            name: `Voice Record (${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })})`,
            dataUrl,
            size: audioBlob.size,
            createdAt: Date.now(),
          };
          saveCustomSound(newSound);
          const updated = getStoredCustomSounds();
          setCustomSounds(updated);
          handleSelectSound(newSound.id);
        };
        reader.readAsDataURL(audioBlob);
        stream.getTracks().forEach((track) => track.stop());
      };

      recorder.start();
      setIsRecording(true);
      setRecordSeconds(0);
    } catch (err) {
      console.warn('Microphone permission error', err);
      setUploadError('মাইক্রোফোন পারমিশন প্রয়োজন ভয়েস রেকর্ড করতে');
    }
  };

  const stopRecordingVoice = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
    }
  };

  // Playback timer ticker for preview
  useEffect(() => {
    let timer: number | null = null;
    if (isPlaying) {
      timer = window.setInterval(() => {
        setPlaybackSeconds((prev) => {
          if (prev >= 30) {
            handleTogglePlay();
            return 0;
          }
          return prev + 1;
        });
      }, 1000);
    } else {
      setPlaybackSeconds(0);
    }
    return () => {
      if (timer) clearInterval(timer);
    };
  }, [isPlaying]);

  const handleTogglePlay = () => {
    if (isPlaying) {
      soundEngine.stopAlarm();
      setIsPlaying(false);
    } else {
      soundEngine.playTone(currentSound, currentVolume / 100, true);
      if (currentVibration) {
        soundEngine.vibrate([200, 100, 200]);
      }
      if (currentSpeakTime) {
        soundEngine.speak('RiseUp alarm preview. It is seven o clock.');
      }
      setIsPlaying(true);
    }
  };

  const handlePreviewTone = (id: string) => {
    if (isPlaying && currentSound === id) {
      soundEngine.stopAlarm();
      setIsPlaying(false);
    } else {
      setCurrentSound(id);
      soundEngine.stopAlarm();
      soundEngine.playTone(id, currentVolume / 100, true);
      if (currentVibration) {
        soundEngine.vibrate([200, 100, 200]);
      }
      setIsPlaying(true);
    }
  };

  // Deterministic mini-waveform per tone (decorative — shows the tone's shape)
  const toneWave = (id: string): number[] => {
    const base = [16, 30, 12, 36, 22, 40, 18, 28, 34, 14, 26, 20, 32, 10, 24, 18];
    const shift = id.split('').reduce((s, c) => s + c.charCodeAt(0), 0) % base.length;
    return [...base.slice(shift), ...base.slice(0, shift)];
  };

  const handleSelectSound = (id: string) => {
    setCurrentSound(id);
    if (isPlaying) {
      soundEngine.stopAlarm();
      soundEngine.playTone(id, currentVolume / 100, true);
    } else {
      // Short preview beep
      soundEngine.playTone(id, currentVolume / 100, false);
    }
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
      handleSelectSound(newSound.id);
    };
    reader.readAsDataURL(file);
    // Reset input
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleDeleteCustom = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    deleteCustomSound(id);
    const updated = getStoredCustomSounds();
    setCustomSounds(updated);
    if (currentSound === id) {
      handleSelectSound('radar');
    }
  };

  const handleSave = () => {
    soundEngine.stopAlarm();
    setIsPlaying(false);
    onSaveSoundSettings({
      soundId: currentSound,
      volume: currentVolume,
      fadeIn: currentFadeIn,
      vibration: currentVibration,
      speakTime: currentSpeakTime,
    });
    onBack();
  };

  const customMatch = customSounds.find((s) => s.id === currentSound);
  const activeSoundObj = customMatch
    ? { id: customMatch.id, name: customMatch.name, description: 'Custom Uploaded Ringtone', badge: 'CUSTOM' }
    : (AVAILABLE_SOUNDS.find((s) => s.id === currentSound) || AVAILABLE_SOUNDS[0]);

  return (
    <div className="flex flex-col pb-24 text-slate-100">
      {/* Top Header */}
      <div className="flex items-center justify-between px-5 pt-4 pb-3 border-b border-slate-800/80">
        <button
          onClick={() => {
            soundEngine.stopAlarm();
            onBack();
          }}
          className="p-2 -ml-2 rounded-xl text-slate-300 hover:text-white hover:bg-slate-800/60 transition"
        >
          <ChevronLeft className="w-6 h-6" />
        </button>
        <h2 className="text-base font-bold text-white">Alarm sound</h2>
        <div className="w-6" />
      </div>

      <div className="px-5 space-y-4 mt-3">
        {/* Category Pills (Exact layout from image) */}
        <div className="flex p-1 rounded-2xl bg-slate-900 border border-slate-800">
          {(['sounds', 'voice', 'music'] as const).map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`flex-1 py-2 rounded-xl text-xs font-bold capitalize transition ${
                activeTab === tab
                  ? 'bg-cyan-500 text-slate-950 shadow-md shadow-cyan-500/25'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>

        {/* Featured Sound Card with Real Waveform Visualizer */}
        <div className="dark-card relative overflow-hidden rounded-3xl p-5 border border-cyan-500/30 bg-gradient-to-br from-[#0c1f44] via-[#0f2858] to-[#0a1530] shadow-xl shadow-cyan-950/30">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <button
                onClick={handleTogglePlay}
                className="w-12 h-12 rounded-full bg-cyan-400 text-slate-950 flex items-center justify-center shadow-lg shadow-cyan-400/40 active:scale-95 transition"
              >
                {isPlaying ? (
                  <Pause className="w-5 h-5 fill-slate-950" />
                ) : (
                  <Play className="w-5 h-5 fill-slate-950 ml-0.5" />
                )}
              </button>
              <div>
                <div className="flex items-center gap-1.5">
                  <h3 className="font-bold text-sm text-white">{activeSoundObj.name}</h3>
                  <span className="text-[9px] font-black px-1.5 py-0.5 rounded-md bg-amber-400 text-slate-950">
                    AI HQ
                  </span>
                </div>
                <p className="text-[11px] text-cyan-200/80 mt-0.5">{activeSoundObj.description}</p>
              </div>
            </div>
          </div>

          {/* Animated sound equalizer waveform */}
          <div className="mt-4 pt-3 border-t border-white/10">
            <div className="flex items-center gap-1 h-8 justify-center">
              {[14, 28, 12, 35, 20, 42, 18, 30, 24, 16, 38, 22, 10, 32, 26, 18, 40, 14, 25, 30].map(
                (barHeight, idx) => {
                  const animHeight = isPlaying
                    ? Math.max(6, Math.min(32, (barHeight * (Math.sin(idx + playbackSeconds) + 1.5)) / 2))
                    : 6;
                  return (
                    <div
                      key={idx}
                      className={`w-1 rounded-full transition-all duration-150 ${
                        idx < (playbackSeconds / 30) * 20 ? 'bg-cyan-400' : 'bg-slate-700'
                      }`}
                      style={{ height: `${animHeight}px` }}
                    />
                  );
                }
              )}
            </div>

            <div className="flex justify-between text-[10px] text-slate-400 font-mono mt-1">
              <span>0:{playbackSeconds < 10 ? `0${playbackSeconds}` : playbackSeconds}</span>
              <span>0:30</span>
            </div>
          </div>
        </div>

        {/* Gentle Wake-up Preset Pills */}
        <div className="p-4 rounded-2xl bg-[#111a33] border border-slate-800">
          <div className="flex items-center justify-between mb-2">
            <div>
              <h4 className="text-xs font-bold text-white">Gentle wake-up</h4>
              <p className="text-[10px] text-slate-400">Soft and effective. Start your day smoothly.</p>
            </div>
          </div>

          <div className="flex items-center justify-between gap-2 mt-3">
            {[
              { id: 'breeze', icon: <Cloud className="w-4 h-4" />, label: 'Breeze' },
              { id: 'birds', icon: <Bird className="w-4 h-4" />, label: 'Birds' },
              { id: 'radar', icon: <Radio className="w-4 h-4" />, label: 'Radar' },
              { id: 'rooster', icon: <Sparkles className="w-4 h-4" />, label: 'Dawn' },
              { id: 'digital', icon: <Music className="w-4 h-4" />, label: 'Digital' },
            ].map((preset) => {
              const isSelected = currentSound === preset.id;
              return (
                <button
                  key={preset.id}
                  onClick={() => handleSelectSound(preset.id)}
                  className={`w-11 h-11 rounded-xl flex items-center justify-center transition ${
                    isSelected
                      ? 'bg-cyan-500 text-slate-950 shadow-md shadow-cyan-500/30'
                      : 'bg-slate-800/80 text-slate-400 hover:text-white'
                  }`}
                  title={preset.label}
                >
                  {preset.icon}
                </button>
              );
            })}
          </div>
        </div>

        {/* All Tones — listen before you pick (শুনে বাছুন) */}
        <div className="p-4 rounded-2xl bg-[#111a33] border border-slate-800 space-y-2">
          <div className="flex items-center justify-between">
            <h4 className="text-xs font-bold text-white">সব টোন — শুনে বাছুন 👂</h4>
            <span className="text-[10px] text-slate-400">ট্যাপ করে শুনুন, তারপর বাছুন</span>
          </div>
          <div className="space-y-1.5">
            {AVAILABLE_SOUNDS.map((snd) => {
              const isSelected = currentSound === snd.id;
              const isPreviewing = isSelected && isPlaying;
              return (
                <div
                  key={snd.id}
                  onClick={() => handleSelectSound(snd.id)}
                  className={`p-2.5 rounded-xl border flex items-center gap-2.5 cursor-pointer transition ${
                    isSelected
                      ? 'bg-cyan-500/15 border-cyan-400'
                      : 'bg-slate-900/60 border-slate-800 hover:bg-slate-800'
                  }`}
                >
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      handlePreviewTone(snd.id);
                    }}
                    title={isPreviewing ? 'থামান' : 'শুনুন'}
                    className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 active:scale-95 transition ${
                      isSelected ? 'bg-cyan-400 text-slate-950' : 'bg-slate-800 text-slate-300'
                    }`}
                  >
                    {isPreviewing ? (
                      <Pause className="w-4 h-4 fill-current" />
                    ) : (
                      <Play className="w-4 h-4 fill-current ml-0.5" />
                    )}
                  </button>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <span className="text-xs font-bold text-white truncate">{snd.name}</span>
                      {snd.badge && (
                        <span className="text-[9px] font-black px-1.5 py-0.5 rounded-md bg-amber-400 text-slate-950 shrink-0">
                          {snd.badge}
                        </span>
                      )}
                      {isSelected && (
                        <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-cyan-400 text-slate-950 shrink-0">
                          Selected
                        </span>
                      )}
                    </div>
                    <div className="text-[10px] text-slate-400 truncate">{snd.description}</div>
                  </div>
                  {/* Mini waveform */}
                  <div className="flex items-center gap-[3px] h-7 shrink-0" aria-hidden>
                    {toneWave(snd.id).map((hgt, idx) => (
                      <div
                        key={idx}
                        className={`w-[3px] rounded-full transition-all duration-150 ${
                          isPreviewing ? 'bg-cyan-400' : isSelected ? 'bg-cyan-500/60' : 'bg-slate-700'
                        }`}
                        style={{
                          height: `${isPreviewing ? Math.max(6, hgt * (0.6 + 0.4 * Math.sin(idx + playbackSeconds * 2))) : hgt * 0.7}px`,
                        }}
                      />
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Custom Audio Upload Section (User requested: অ্যালার্ম টোন অ্যাড করার অপশন) */}
        <div className="p-4 rounded-2xl bg-[#111a33] border border-cyan-500/20 space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <h4 className="text-xs font-bold text-white flex items-center gap-1.5">
                <Music className="w-3.5 h-3.5 text-cyan-400" />
                Custom Alarm Tones (কাস্টম রিংটোন)
              </h4>
              <p className="text-[10px] text-slate-400">Add songs, MP3s, or record your own voice</p>
            </div>
            <div className="flex items-center gap-2">
              {/* Record Mic Button */}
              {isRecording ? (
                <button
                  type="button"
                  onClick={stopRecordingVoice}
                  className="px-3 py-1.5 rounded-xl bg-rose-500 hover:bg-rose-400 text-white font-bold text-xs shadow-md shadow-rose-500/30 flex items-center gap-1.5 animate-pulse"
                >
                  <span className="w-2 h-2 rounded-full bg-white" />
                  <span>Stop ({recordSeconds}s)</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={startRecordingVoice}
                  className="px-2.5 py-1.5 rounded-xl bg-purple-600/30 hover:bg-purple-600/50 text-purple-200 border border-purple-500/40 font-bold text-xs flex items-center gap-1 active:scale-95 transition"
                  title="Record voice note as alarm"
                >
                  <Mic className="w-3.5 h-3.5 text-purple-300" />
                  <span>Record</span>
                </button>
              )}

              {/* Upload File Button */}
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="px-3 py-1.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-xs shadow-md shadow-cyan-500/20 flex items-center gap-1 active:scale-95 transition"
              >
                <Upload className="w-3.5 h-3.5 stroke-[2.5]" />
                <span>+ Upload</span>
              </button>
            </div>
          </div>

          <input
            type="file"
            ref={fileInputRef}
            accept="audio/*"
            onChange={handleFileUpload}
            className="hidden"
          />

          {uploadError && (
            <div className="p-2.5 rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-300 text-xs flex items-center justify-between">
              <span>{uploadError}</span>
              <button
                type="button"
                onClick={() => setUploadError(null)}
                className="text-rose-400 hover:text-white font-bold ml-2"
              >
                ✕
              </button>
            </div>
          )}

          {customSounds.length > 0 ? (
            <div className="space-y-1.5 max-h-40 overflow-y-auto pr-1">
              {customSounds.map((snd) => {
                const isSelected = currentSound === snd.id;
                return (
                  <div
                    key={snd.id}
                    onClick={() => handleSelectSound(snd.id)}
                    className={`p-2.5 rounded-xl border flex items-center justify-between cursor-pointer transition ${
                      isSelected
                        ? 'bg-cyan-500/15 border-cyan-400 text-white'
                        : 'bg-slate-900/60 border-slate-800 text-slate-300 hover:bg-slate-800'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0 flex-1">
                      <div
                        className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${
                          isSelected ? 'bg-cyan-400 text-slate-950' : 'bg-slate-800 text-slate-400'
                        }`}
                      >
                        {isSelected && isPlaying ? (
                          <Pause className="w-3.5 h-3.5 fill-current" />
                        ) : (
                          <Play className="w-3.5 h-3.5 fill-current ml-0.5" />
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="text-xs font-bold truncate">{snd.name}</div>
                        <div className="text-[10px] text-slate-400">
                          {snd.size ? `${(snd.size / (1024 * 1024)).toFixed(1)} MB` : 'Custom Audio'}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0 ml-2">
                      {isSelected && (
                        <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-cyan-400 text-slate-950">
                          Selected
                        </span>
                      )}
                      <button
                        type="button"
                        onClick={(e) => handleDeleteCustom(snd.id, e)}
                        className="p-1 rounded-lg text-slate-500 hover:text-rose-400 hover:bg-rose-500/10 transition"
                        title="Delete ringtone"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="p-3 rounded-xl bg-slate-900/40 border border-dashed border-slate-800 text-center text-[11px] text-slate-400">
              No custom ringtones yet. Tap <strong>Add Tone</strong> to upload an audio file from your mobile device!
            </div>
          )}
        </div>

        {/* Volume Slider with percentage */}
        <div className="p-4 rounded-2xl bg-[#111a33] border border-slate-800 space-y-2">
          <div className="flex items-center justify-between text-xs font-bold">
            <span className="flex items-center gap-1.5 text-slate-200">
              <Volume2 className="w-4 h-4 text-cyan-400" /> Volume
            </span>
            <span className="text-cyan-400 font-mono">{currentVolume}%</span>
          </div>

          <input
            type="range"
            min="10"
            max="100"
            value={currentVolume}
            onChange={(e) => {
              const val = parseInt(e.target.value, 10);
              setCurrentVolume(val);
              if (isPlaying) {
                soundEngine.playTone(currentSound, val / 100, true);
              }
            }}
            className="w-full accent-cyan-400 h-2 bg-slate-800 rounded-lg cursor-pointer"
          />
        </div>

        {/* Toggles: Fade In & Vibration */}
        <div className="p-4 rounded-2xl bg-[#111a33] border border-slate-800 space-y-3.5">
          {/* Fade in sound */}
          <div className="flex items-center justify-between">
            <div>
              <h4 className="text-xs font-bold text-white">Fade in sound</h4>
              <p className="text-[10px] text-slate-400">Gradually increase volume over 30s</p>
            </div>
            <button
              onClick={() => setCurrentFadeIn(!currentFadeIn)}
              className={`w-11 h-6 rounded-full p-0.5 transition-colors duration-200 relative ${
                currentFadeIn ? 'bg-cyan-400' : 'bg-slate-700'
              }`}
            >
              <div
                className={`w-5 h-5 rounded-full bg-slate-950 transition-transform duration-200 ${
                  currentFadeIn ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </button>
          </div>

          <div className="border-t border-slate-800" />

          {/* Vibration */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Vibrate className="w-4 h-4 text-slate-400" />
              <div>
                <h4 className="text-xs font-bold text-white">Vibration</h4>
                <p className="text-[10px] text-slate-400">Vibrate rhythmically with sound</p>
              </div>
            </div>
            <button
              onClick={() => setCurrentVibration(!currentVibration)}
              className={`w-11 h-6 rounded-full p-0.5 transition-colors duration-200 relative ${
                currentVibration ? 'bg-cyan-400' : 'bg-slate-700'
              }`}
            >
              <div
                className={`w-5 h-5 rounded-full bg-slate-950 transition-transform duration-200 ${
                  currentVibration ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </button>
          </div>

          <div className="border-t border-slate-800" />

          {/* Spoken time */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Mic className="w-4 h-4 text-indigo-400" />
              <div>
                <h4 className="text-xs font-bold text-white">Spoken Time Announcement</h4>
                <p className="text-[10px] text-slate-400">Voice synthesis announces current hour</p>
              </div>
            </div>
            <button
              onClick={() => setCurrentSpeakTime(!currentSpeakTime)}
              className={`w-11 h-6 rounded-full p-0.5 transition-colors duration-200 relative ${
                currentSpeakTime ? 'bg-cyan-400' : 'bg-slate-700'
              }`}
            >
              <div
                className={`w-5 h-5 rounded-full bg-slate-950 transition-transform duration-200 ${
                  currentSpeakTime ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </button>
          </div>
        </div>

        {/* Custom Setting Shortcut (Wallpaper from screenshot) */}
        {onOpenCustomSettings && (
          <div
            onClick={onOpenCustomSettings}
            className="p-3.5 rounded-2xl bg-[#111a33] hover:bg-[#152345] border border-slate-800 flex items-center justify-between cursor-pointer transition"
          >
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-cyan-500/10 text-cyan-400 flex items-center justify-center">
                <Sliders className="w-5 h-5" />
              </div>
              <div>
                <h4 className="text-xs font-bold text-white">Wallpaper & Display</h4>
                <p className="text-[10px] text-slate-400">Choose your alarm visual theme</p>
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-slate-500" />
          </div>
        )}

        {/* Save Button */}
        <div className="pt-2">
          <button
            onClick={handleSave}
            className="w-full py-3.5 rounded-2xl bg-cyan-400 hover:bg-cyan-300 text-slate-950 font-bold text-sm shadow-xl shadow-cyan-400/20 active:scale-[0.98] transition flex items-center justify-center gap-2"
          >
            <Check className="w-4 h-4 stroke-[3]" />
            Save
          </button>
        </div>
      </div>
    </div>
  );
};
