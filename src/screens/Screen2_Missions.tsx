/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import {
  Activity,
  Calculator,
  Camera,
  ChevronLeft,
  ChevronRight,
  Flame,
  Footprints,
  Heart,
  HelpCircle,
  Keyboard,
  Mic,
  Palette,
  Play,
  QrCode,
  Smartphone,
  Sparkles,
  Target,
} from 'lucide-react';
import { MissionConfig, MissionDifficulty, MissionType } from '../types';

interface Props {
  onBack: () => void;
  onSelectMission?: (config: MissionConfig) => void;
  onTestMission: (config: MissionConfig) => void;
  currentMission?: MissionConfig;
}

export const Screen2_Missions: React.FC<Props> = ({
  onBack,
  onSelectMission,
  onTestMission,
  currentMission,
}) => {
  const [selectedType, setSelectedType] = useState<MissionType>(currentMission?.type || 'memory');
  const [difficulty, setDifficulty] = useState<MissionDifficulty>(currentMission?.difficulty || 'easy');
  const [mathCount, setMathCount] = useState<number>(currentMission?.mathProblemsCount || 3);
  const [shakeCount, setShakeCount] = useState<number>(currentMission?.shakeCount || 25);
  const [savedQr, setSavedQr] = useState<string>(currentMission?.savedQrCode || 'BATHROOM-SINK-101');
  const [showConfigModal, setShowConfigModal] = useState(false);
  const [showHelpModal, setShowHelpModal] = useState(false);

  const [photoPlaceName, setPhotoPlaceName] = useState<string>(
    currentMission?.photoTargetName || 'Bathroom Sink / বাথরুম বেসিন'
  );
  const [registeredPhoto, setRegisteredPhoto] = useState<string | undefined>(
    currentMission?.registeredPhotoUrl
  );
  const [targetObject, setTargetObject] = useState<
    'toothbrush' | 'mug' | 'bottle' | 'shoes' | 'laptop' | 'book'
  >(currentMission?.targetObject || 'toothbrush');
  const [voiceQuestionType, setVoiceQuestionType] = useState<
    'general' | 'math_logic' | 'morning_routine'
  >(currentMission?.voiceQuestionType || 'morning_routine');
  const [voiceLanguage, setVoiceLanguage] = useState<'bn' | 'en'>(
    currentMission?.voiceLanguage || 'bn'
  );
  const [pulseDuration, setPulseDuration] = useState<number>(
    currentMission?.pulseDurationSeconds || 12
  );

  const missionsList: {
    type: MissionType;
    category: 'brain' | 'body';
    title: string;
    description: string;
    icon: React.ReactNode;
    badge?: string;
    badgeColor?: string;
  }[] = [
    // Wake your brain
    {
      type: 'memory',
      category: 'brain',
      title: 'Find Color Tiles',
      description: 'Tap the correct flashing colors in order',
      icon: <Palette className="w-5 h-5 text-cyan-400" />,
    },
    {
      type: 'typing',
      category: 'brain',
      title: 'Typing',
      description: 'Type the given motivating sentence accurately',
      icon: <Keyboard className="w-5 h-5 text-indigo-400" />,
    },
    {
      type: 'math',
      category: 'brain',
      title: 'Math',
      description: 'Solve arithmetic calculations to awaken cognitive focus',
      icon: <Calculator className="w-5 h-5 text-emerald-400" />,
      badge: 'BEST',
      badgeColor: 'bg-amber-500 text-slate-950',
    },
    {
      type: 'voice',
      category: 'brain',
      title: 'AI Voice Wake-Up (কণ্ঠ ও বুদ্ধিমত্তা যাচাই)',
      description: 'সকালে ঘুম থেকে উঠে মৌখিক প্রশ্নের স্পষ্ট উত্তর দিয়ে অ্যালার্ম বন্ধ করুন',
      icon: <Mic className="w-5 h-5 text-purple-400" />,
      badge: 'SUPERIOR 🔥',
      badgeColor: 'bg-gradient-to-r from-purple-500 to-indigo-500 text-white',
    },

    // Wake your body
    {
      type: 'pulse',
      category: 'body',
      title: 'Heart Rate & Blood Pressure (হার্ট রেট ও রক্তচাপ)',
      description: 'ক্যামেরা লেন্সের ওপর আঙুল রেখে অপটিক্যাল PPG দিয়ে হৃদস্পন্দন ও রক্ত সঞ্চালন মাপুন (ট্যাপ বাইপাস বন্ধ)',
      icon: <Activity className="w-5 h-5 text-rose-500" />,
      badge: 'VITALITY 🔥',
      badgeColor: 'bg-rose-500 text-white',
    },
    {
      type: 'squat',
      category: 'body',
      title: 'Squats & Heart Cardio (উঠ-বস ও হার্ট)',
      description: 'ফোন ধরে উঠ-বস করুন, শরীরের ওঠানামা স্বয়ংক্রিয়ভাবে ট্র্যাক হবে',
      icon: <Heart className="w-5 h-5 text-rose-500 fill-rose-500/30" />,
      badge: 'POPULAR 🔥',
      badgeColor: 'bg-rose-500 text-white',
    },
    {
      type: 'steps',
      category: 'body',
      title: 'Step Counter (হাঁটা / স্টেপ চ্যালেঞ্জ)',
      description: 'বিছানা থেকে নেমে ফোন হাতে হেঁটে কদম পূরণ করুন',
      icon: <Footprints className="w-5 h-5 text-purple-400" />,
      badge: 'HOT',
      badgeColor: 'bg-purple-500 text-white',
    },
    {
      type: 'photo',
      category: 'body',
      title: 'Place Photo (নির্দিষ্ট স্থানের ছবি)',
      description: 'বিছানায় শুয়ে হবে না! বাথরুম বেসিন বা পড়ার টেবিলের সামনে দাঁড়িয়ে ছবি তুলুন',
      icon: <Camera className="w-5 h-5 text-violet-400" />,
      badge: 'ALARMY',
      badgeColor: 'bg-indigo-600 text-white',
    },
    {
      type: 'object',
      category: 'body',
      title: 'AI Object Detector (এআই বস্তু শনাক্তকরণ)',
      description: 'ক্যামেরা দিয়ে টুথব্রাশ, কফি মগ বা পানির বোতল স্ক্যান করুন',
      icon: <Sparkles className="w-5 h-5 text-amber-400" />,
      badge: 'AI VISION',
      badgeColor: 'bg-gradient-to-r from-amber-500 to-rose-500 text-white',
    },
    {
      type: 'shake',
      category: 'body',
      title: 'Shake (ফোন ঝাঁকানো)',
      description: 'ফোন জোরে জোরে ঝাঁকিয়ে ঘুম তাড়ান',
      icon: <Smartphone className="w-5 h-5 text-pink-400" />,
    },
    {
      type: 'qr',
      category: 'body',
      title: 'QR/Barcode',
      description: 'Scan code placed in your bathroom or kitchen',
      icon: <QrCode className="w-5 h-5 text-cyan-400" />,
    },
  ];

  const [stepTarget, setStepTarget] = useState<number>(currentMission?.stepsTarget || 20);
  const [squatTarget, setSquatTarget] = useState<number>(currentMission?.squatTarget || 10);

  const handleOpenConfigure = (type: MissionType) => {
    setSelectedType(type);
    setShowConfigModal(true);
  };

  const currentConfig: MissionConfig = {
    type: selectedType,
    difficulty,
    mathProblemsCount: mathCount,
    shakeCount,
    savedQrCode: savedQr,
    stepsTarget: stepTarget,
    squatTarget,
    photoTargetName: photoPlaceName,
    registeredPhotoUrl: registeredPhoto,
    targetObject,
    voiceQuestionType,
    voiceLanguage,
    pulseDurationSeconds: pulseDuration,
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
        <h2 className="text-base font-bold text-white">Mission</h2>
        <button
          onClick={() => setShowHelpModal(true)}
          className="p-2 -mr-2 rounded-xl text-slate-300 hover:text-cyan-400 transition"
        >
          <HelpCircle className="w-5 h-5" />
        </button>
      </div>

      <div className="px-5 space-y-4 mt-3">
        {/* Hero Wake Banner */}
        <div className="relative overflow-hidden rounded-3xl p-5 border border-cyan-500/30 bg-gradient-to-r from-[#0d214a] via-[#103166] to-[#0a1835] shadow-lg shadow-cyan-950/30">
          <div className="relative z-10 flex items-center justify-between">
            <div className="flex items-center gap-3.5">
              <div className="w-12 h-12 rounded-2xl bg-cyan-500/20 border border-cyan-400/40 flex items-center justify-center text-cyan-300 shrink-0">
                <Target className="w-7 h-7" />
              </div>
              <div>
                <h3 className="font-bold text-sm text-white">Wake up early</h3>
                <p className="text-xs text-cyan-200/90 mt-0.5">Small steps. Big changes.</p>
              </div>
            </div>
            <button
              onClick={() => handleOpenConfigure(selectedType)}
              className="p-2 rounded-full bg-cyan-500/20 text-cyan-300 hover:bg-cyan-500/30 transition"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Section 1: Wake your brain */}
        <div>
          <div className="flex items-center gap-2 mb-2 px-1">
            <Sparkles className="w-4 h-4 text-cyan-400" />
            <span className="text-xs font-bold text-slate-300 tracking-wide uppercase">
              Wake Your Brain
            </span>
          </div>

          <div className="space-y-2">
            {missionsList
              .filter((m) => m.category === 'brain')
              .map((mission) => {
                const isSelected = selectedType === mission.type;
                return (
                  <div
                    key={mission.type}
                    onClick={() => handleOpenConfigure(mission.type)}
                    className={`p-3.5 rounded-2xl border transition-all cursor-pointer flex items-center justify-between ${
                      isSelected
                        ? 'bg-[#142347] border-cyan-400/40 shadow-sm'
                        : 'bg-[#111a33] hover:bg-[#152345] border-slate-800'
                    }`}
                  >
                    <div className="flex items-center gap-3.5">
                      <div className="w-10 h-10 rounded-xl bg-slate-800/80 flex items-center justify-center shrink-0">
                        {mission.icon}
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <h4 className="font-bold text-sm text-white">{mission.title}</h4>
                          {mission.badge && (
                            <span
                              className={`text-[9px] font-black px-1.5 py-0.5 rounded-md ${
                                mission.badgeColor || 'bg-cyan-500 text-black'
                              }`}
                            >
                              {mission.badge}
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-slate-400 mt-0.5">{mission.description}</p>
                      </div>
                    </div>
                    <ChevronRight className="w-4 h-4 text-slate-500 shrink-0" />
                  </div>
                );
              })}
          </div>
        </div>

        {/* Section 2: Wake your body */}
        <div>
          <div className="flex items-center gap-2 mb-2 px-1">
            <Flame className="w-4 h-4 text-rose-400" />
            <span className="text-xs font-bold text-slate-300 tracking-wide uppercase">
              Wake Your Body
            </span>
          </div>

          <div className="space-y-2">
            {missionsList
              .filter((m) => m.category === 'body')
              .map((mission) => {
                const isSelected = selectedType === mission.type;
                return (
                  <div
                    key={mission.type}
                    onClick={() => handleOpenConfigure(mission.type)}
                    className={`p-3.5 rounded-2xl border transition-all cursor-pointer flex items-center justify-between ${
                      isSelected
                        ? 'bg-[#142347] border-cyan-400/40 shadow-sm'
                        : 'bg-[#111a33] hover:bg-[#152345] border-slate-800'
                    }`}
                  >
                    <div className="flex items-center gap-3.5">
                      <div className="w-10 h-10 rounded-xl bg-slate-800/80 flex items-center justify-center shrink-0">
                        {mission.icon}
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <h4 className="font-bold text-sm text-white">{mission.title}</h4>
                          {mission.badge && (
                            <span
                              className={`text-[9px] font-black px-1.5 py-0.5 rounded-md ${
                                mission.badgeColor || 'bg-cyan-500 text-black'
                              }`}
                            >
                              {mission.badge}
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-slate-400 mt-0.5">{mission.description}</p>
                      </div>
                    </div>
                    <ChevronRight className="w-4 h-4 text-slate-500 shrink-0" />
                  </div>
                );
              })}
          </div>
        </div>
      </div>

      {/* Mission Configuration & Preview Sheet */}
      {showConfigModal && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/80 backdrop-blur-sm p-4 animate-in fade-in">
          <div className="w-full max-w-sm bg-[#0e162e] border border-cyan-500/30 rounded-3xl p-5 shadow-2xl text-slate-100 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div>
                <h3 className="font-bold text-base text-white capitalize">
                  Configure {selectedType} Mission
                </h3>
                <p className="text-xs text-cyan-400">Set difficulty and test before saving</p>
              </div>
              <button
                onClick={() => setShowConfigModal(false)}
                className="p-1 rounded-full bg-slate-800 text-slate-400 hover:text-white"
              >
                ✕
              </button>
            </div>

            {/* Difficulty Tabs */}
            <div>
              <label className="text-xs font-semibold text-slate-300 block mb-1.5">
                Difficulty Level
              </label>
              <div className="grid grid-cols-3 gap-2">
                {(['easy', 'medium', 'hard'] as MissionDifficulty[]).map((d) => (
                  <button
                    key={d}
                    onClick={() => setDifficulty(d)}
                    className={`py-2 rounded-xl text-xs font-bold capitalize transition ${
                      difficulty === d
                        ? 'bg-cyan-500 text-slate-950 shadow-md shadow-cyan-500/30'
                        : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                    }`}
                  >
                    {d}
                  </button>
                ))}
              </div>
            </div>

            {/* Custom parameters based on mission */}
            {selectedType === 'math' && (
              <div>
                <label className="text-xs font-semibold text-slate-300 block mb-1">
                  Problems to solve: {mathCount}
                </label>
                <div className="flex gap-2">
                  {[2, 3, 5].map((num) => (
                    <button
                      key={num}
                      onClick={() => setMathCount(num)}
                      className={`flex-1 py-1.5 rounded-xl text-xs font-bold ${
                        mathCount === num ? 'bg-indigo-600 text-white' : 'bg-slate-800 text-slate-400'
                      }`}
                    >
                      {num} problems
                    </button>
                  ))}
                </div>
              </div>
            )}

            {selectedType === 'shake' && (
              <div>
                <label className="text-xs font-semibold text-slate-300 block mb-1">
                  Required shakes: {shakeCount}
                </label>
                <div className="flex gap-2">
                  {[15, 25, 40].map((num) => (
                    <button
                      key={num}
                      onClick={() => setShakeCount(num)}
                      className={`flex-1 py-1.5 rounded-xl text-xs font-bold ${
                        shakeCount === num ? 'bg-pink-600 text-white' : 'bg-slate-800 text-slate-400'
                      }`}
                    >
                      {num} shakes
                    </button>
                  ))}
                </div>
              </div>
            )}

            {selectedType === 'steps' && (
              <div>
                <label className="text-xs font-semibold text-slate-300 block mb-1">
                  Required Steps: {stepTarget}
                </label>
                <div className="flex gap-2">
                  {[10, 20, 30].map((num) => (
                    <button
                      key={num}
                      onClick={() => setStepTarget(num)}
                      className={`flex-1 py-1.5 rounded-xl text-xs font-bold ${
                        stepTarget === num ? 'bg-purple-600 text-white' : 'bg-slate-800 text-slate-400'
                      }`}
                    >
                      {num} steps
                    </button>
                  ))}
                </div>
              </div>
            )}

            {selectedType === 'pulse' && (
              <div className="space-y-3">
                <div>
                  <label className="text-xs font-semibold text-slate-300 block mb-1">
                    পালস ও রক্ত সঞ্চালন পরিমাপের সময় (Measurement Duration): {pulseDuration}s
                  </label>
                  <div className="flex gap-2">
                    {[10, 12, 15].map((sec) => (
                      <button
                        key={sec}
                        type="button"
                        onClick={() => setPulseDuration(sec)}
                        className={`flex-1 py-1.5 rounded-xl text-xs font-bold transition ${
                          pulseDuration === sec
                            ? 'bg-rose-600 text-white shadow-md shadow-rose-600/30'
                            : 'bg-slate-800 text-slate-400 hover:bg-slate-700'
                        }`}
                      >
                        {sec} সেকেন্ড
                      </button>
                    ))}
                  </div>
                </div>

                <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/20 text-[11px] text-rose-200/90 leading-relaxed space-y-1">
                  <div className="font-bold flex items-center gap-1.5 text-rose-300">
                    <Activity className="w-4 h-4 text-rose-400" />
                    <span>প্রকৃত অপটিক্যাল PPG সেন্সর (ট্যাপ বাইপাস অসম্ভব)</span>
                  </div>
                  <p>
                    মোবাইলের ক্যামেরা লেন্সের ওপর তর্জনী আঙুল চেপে ধরতে হবে। অপটিক্যাল রক্তপ্রবাহ ও হার্ট রেট সঠিকভাবে রেকর্ড না হওয়া পর্যন্ত অ্যালার্ম বন্ধ হবে না। স্ক্রিনে ট্যাপ করে এটি এড়ানো যায় না।
                  </p>
                </div>
              </div>
            )}

            {selectedType === 'squat' && (
              <div>
                <label className="text-xs font-semibold text-slate-300 block mb-1">
                  Required Squats: {squatTarget}
                </label>
                <div className="flex gap-2">
                  {[6, 10, 15].map((num) => (
                    <button
                      key={num}
                      onClick={() => setSquatTarget(num)}
                      className={`flex-1 py-1.5 rounded-xl text-xs font-bold ${
                        squatTarget === num ? 'bg-rose-600 text-white' : 'bg-slate-800 text-slate-400'
                      }`}
                    >
                      {num} squats
                    </button>
                  ))}
                </div>
              </div>
            )}

            {selectedType === 'qr' && (
              <div>
                <label className="text-xs font-semibold text-slate-300 block mb-1">
                  Target QR Label or Code
                </label>
                <input
                  type="text"
                  value={savedQr}
                  onChange={(e) => setSavedQr(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-800 rounded-xl text-xs border border-slate-700 text-white"
                  placeholder="e.g. BATHROOM-SINK"
                />
              </div>
            )}

            {selectedType === 'photo' && (
              <div className="space-y-3">
                <div>
                  <label className="text-xs font-semibold text-slate-300 block mb-1">
                    নিবন্ধিত স্থান নির্বাচন করুন (Registered Place):
                  </label>
                  <div className="grid grid-cols-2 gap-1.5 mb-2">
                    {[
                      'Bathroom Sink / বেসিন',
                      'Study Desk / পড়ার টেবিল',
                      'Kitchen / রান্নাঘর',
                      'Front Door / দরজা',
                    ].map((place) => (
                      <button
                        key={place}
                        onClick={() => setPhotoPlaceName(place)}
                        className={`py-1.5 px-2 rounded-xl text-[11px] font-semibold text-left truncate transition ${
                          photoPlaceName === place
                            ? 'bg-violet-600 text-white'
                            : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                        }`}
                      >
                        {place}
                      </button>
                    ))}
                  </div>
                  <input
                    type="text"
                    value={photoPlaceName}
                    onChange={(e) => setPhotoPlaceName(e.target.value)}
                    placeholder="অথবা নিজের মতো স্থানের নাম লিখুন..."
                    className="w-full px-3 py-2 bg-slate-800 rounded-xl text-xs border border-slate-700 text-white"
                  />
                </div>

                <div className="p-3 rounded-2xl bg-slate-800/80 border border-slate-700">
                  <span className="text-[11px] font-bold text-violet-300 block mb-1.5">
                    📸 স্থানের ছবি রেজিস্টার করুন (Reference Photo):
                  </span>
                  <p className="text-[10px] text-slate-400 mb-2">
                    অ্যালার্ম বাজলে বিছানায় শুয়ে ছবি তুললে হবে না! ওই স্থানে দাঁড়িয়ে হুবহু একই ছবি তুলে অ্যালার্ম বন্ধ করতে হবে।
                  </p>
                  {registeredPhoto ? (
                    <div className="space-y-2">
                      <div className="relative w-full h-28 rounded-xl overflow-hidden border border-emerald-500/40">
                        <img
                          src={registeredPhoto}
                          alt="Registered Spot"
                          className="w-full h-full object-cover"
                        />
                        <span className="absolute bottom-1 right-2 text-[10px] bg-emerald-600/90 text-white font-bold px-2 py-0.5 rounded-md shadow">
                          ✓ সংরক্ষিত
                        </span>
                      </div>
                      <label className="block text-center py-1.5 rounded-xl bg-slate-700 text-slate-200 text-xs font-semibold cursor-pointer hover:bg-slate-600 transition">
                        নতুন ছবি দিয়ে পরিবর্তন করুন
                        <input
                          type="file"
                          accept="image/*"
                          capture="environment"
                          className="hidden"
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            if (file) {
                              const r = new FileReader();
                              r.onload = () => setRegisteredPhoto(r.result as string);
                              r.readAsDataURL(file);
                            }
                          }}
                        />
                      </label>
                    </div>
                  ) : (
                    <label className="flex items-center justify-center gap-2 py-2.5 rounded-xl bg-violet-600/20 hover:bg-violet-600/30 border border-violet-500/40 text-violet-300 text-xs font-bold cursor-pointer transition">
                      <Camera className="w-4 h-4 text-violet-400" />
                      রেজিস্টার করতে ছবি তুলুন / আপলোড করুন
                      <input
                        type="file"
                        accept="image/*"
                        capture="environment"
                        className="hidden"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) {
                            const r = new FileReader();
                            r.onload = () => setRegisteredPhoto(r.result as string);
                            r.readAsDataURL(file);
                          }
                        }}
                      />
                    </label>
                  )}
                </div>
              </div>
            )}

            {selectedType === 'object' && (
              <div className="space-y-3">
                <div>
                  <label className="text-xs font-semibold text-slate-300 block mb-1">
                    শনাক্ত করার জন্য বস্তু নির্বাচন করুন (Target Morning Object):
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    {[
                      { id: 'toothbrush', label: 'Toothbrush (টুথব্রাশ)', icon: '🪥' },
                      { id: 'mug', label: 'Coffee Mug (চায়ের মগ)', icon: '☕' },
                      { id: 'bottle', label: 'Water Bottle (পানির বোতল)', icon: '🚰' },
                      { id: 'shoes', label: 'Shoes / Slippers (জুতা)', icon: '👟' },
                      { id: 'book', label: 'Book / Notebook (বই)', icon: '📖' },
                      { id: 'laptop', label: 'Laptop (ল্যাপটপ)', icon: '💻' },
                    ].map((item) => (
                      <button
                        key={item.id}
                        onClick={() =>
                          setTargetObject(
                            item.id as 'toothbrush' | 'mug' | 'bottle' | 'shoes' | 'laptop' | 'book'
                          )
                        }
                        className={`p-2.5 rounded-xl border text-left flex items-center gap-2 transition ${
                          targetObject === item.id
                            ? 'bg-amber-500/20 border-amber-400 text-amber-200'
                            : 'bg-slate-800 border-slate-700/60 text-slate-300 hover:bg-slate-700'
                        }`}
                      >
                        <span className="text-base">{item.icon}</span>
                        <span className="text-xs font-bold leading-tight">{item.label}</span>
                      </button>
                    ))}
                  </div>
                </div>
                <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/20 text-[11px] text-amber-200/90 leading-relaxed">
                  💡 <strong>অ্যালার্মি এআই প্রযুক্তি:</strong> অ্যালার্ম বাজার পর ঘুম থেকে উঠে ক্যামেরা দিয়ে আপনার নির্বাচিত বস্তুর ছবি তুলতে হবে। এআই ডিটেক্টর বস্তু শনাক্ত না করা পর্যন্ত অ্যালার্ম বন্ধ হবে না!
                </div>
              </div>
            )}

            {selectedType === 'voice' && (
              <div className="space-y-3.5">
                <div>
                  <label className="text-xs font-semibold text-slate-300 block mb-1.5">
                    মৌখিক প্রশ্নের ধরন (Voice Challenge Topic):
                  </label>
                  <div className="space-y-1.5">
                    {[
                      {
                        id: 'morning_routine',
                        title: 'Morning Routine & Goals (সকালের পরিকল্পনা)',
                        desc: 'আজকের দিন ও দুপুরে কী করবেন তার স্পষ্ট বর্ণনা',
                      },
                      {
                        id: 'math_logic',
                        title: 'Mental Math & Brain Twister (মানসিক হিসাব ও যুক্তি)',
                        desc: 'সহজ হিসাব ও যুক্তিপূর্ণ বাক্য বলে উত্তর দিন',
                      },
                      {
                        id: 'general',
                        title: 'Daily Alertness Check (সচেতনতা ও তারিখ)',
                        desc: 'আজ সপ্তাহের কোন দিন, মাস ও আপনার অবস্থা বলুন',
                      },
                    ].map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() =>
                          setVoiceQuestionType(
                            item.id as 'general' | 'math_logic' | 'morning_routine'
                          )
                        }
                        className={`w-full p-2.5 rounded-xl border text-left transition ${
                          voiceQuestionType === item.id
                            ? 'bg-purple-500/20 border-purple-400 text-white'
                            : 'bg-slate-800 border-slate-700/60 text-slate-300 hover:bg-slate-700'
                        }`}
                      >
                        <div className="text-xs font-bold">{item.title}</div>
                        <div className="text-[10px] text-slate-400 mt-0.5">{item.desc}</div>
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="text-xs font-semibold text-slate-300 block mb-1">
                    কথোপকথনের ভাষা (Response Language):
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setVoiceLanguage('bn')}
                      className={`p-2 rounded-xl text-xs font-bold border transition ${
                        voiceLanguage === 'bn'
                          ? 'bg-cyan-500 text-slate-950 border-cyan-400 shadow-md shadow-cyan-500/20'
                          : 'bg-slate-800 text-slate-300 border-slate-700 hover:bg-slate-700'
                      }`}
                    >
                      বাংলা (Bengali)
                    </button>
                    <button
                      type="button"
                      onClick={() => setVoiceLanguage('en')}
                      className={`p-2 rounded-xl text-xs font-bold border transition ${
                        voiceLanguage === 'en'
                          ? 'bg-cyan-500 text-slate-950 border-cyan-400 shadow-md shadow-cyan-500/20'
                          : 'bg-slate-800 text-slate-300 border-slate-700 hover:bg-slate-700'
                      }`}
                    >
                      English
                    </button>
                  </div>
                </div>

                <div className="p-3 rounded-xl bg-purple-500/10 border border-purple-500/30 text-[11px] text-purple-200 leading-relaxed">
                  🎙️ <strong>অ্যালার্মির চেয়ে উন্নত এআই ফিচার:</strong> ঘুমিয়ে শুয়ে অস্পষ্ট শব্দ করলে অ্যালার্ম থামবে না! এআই আপনার কণ্ঠের স্বচ্ছতা ও বক্তব্যের যৌক্তিকতা যাচাই করে শতভাগ জাগ্রত অবস্থা নিশ্চিত করবে।
                </div>
              </div>
            )}

            {/* Action Buttons */}
            <div className="pt-2 flex gap-2.5">
              <button
                onClick={() => onTestMission(currentConfig)}
                className="flex-1 py-3 rounded-2xl bg-slate-800 hover:bg-slate-700 text-cyan-300 border border-cyan-500/30 text-xs font-bold flex items-center justify-center gap-1.5 active:scale-95 transition"
              >
                <Play className="w-3.5 h-3.5 fill-cyan-400" />
                Preview & Test
              </button>

              <button
                onClick={() => {
                  if (onSelectMission) {
                    onSelectMission(currentConfig);
                  }
                  setShowConfigModal(false);
                  onBack();
                }}
                className="flex-1 py-3 rounded-2xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-xs font-bold shadow-lg shadow-cyan-500/25 active:scale-95 transition"
              >
                Select Mission
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Help Modal */}
      {showHelpModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4">
          <div className="w-full max-w-xs bg-slate-900 border border-slate-700 rounded-2xl p-5 text-slate-200">
            <h4 className="font-bold text-sm text-white mb-2">How Missions Work</h4>
            <p className="text-xs text-slate-300 leading-relaxed">
              When your alarm rings, the Stop button requires you to solve the selected challenge
              before turning off the sound. This forces blood circulation and mental alertness,
              banishing morning grogginess and sleep inertia!
            </p>
            <button
              onClick={() => setShowHelpModal(false)}
              className="mt-4 w-full py-2 bg-slate-800 text-white rounded-xl text-xs font-semibold"
            >
              Got it
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
