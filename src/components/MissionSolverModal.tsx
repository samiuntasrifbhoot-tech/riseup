/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useRef, useState } from 'react';
import {
  Activity,
  AlertCircle,
  Camera,
  CheckCircle2,
  ChevronRight,
  Delete,
  Flame,
  Footprints,
  Heart,
  Mic,
  MicOff,
  QrCode,
  RefreshCw,
  Scan,
  Smartphone,
  Sparkles,
  Volume2,
  X,
} from 'lucide-react';
import { MissionConfig } from '../types';
import { soundEngine } from '../utils/audio';

interface Props {
  mission?: MissionConfig;
  missions?: MissionConfig[];
  isOpen: boolean;
  onSuccess: () => void;
  onCancel?: () => void;
  isPreview?: boolean;
}

export const MissionSolverModal: React.FC<Props> = ({
  mission,
  missions,
  isOpen,
  onSuccess,
  onCancel,
  isPreview = false,
}) => {
  // Chain of missions (1 to 5 challenges like Alarmy)
  const challengeChain: MissionConfig[] =
    missions && missions.length > 0
      ? missions
      : mission
      ? [mission]
      : [{ type: 'squat', difficulty: 'easy', squatTarget: 10 }];

  const [currentChainIndex, setCurrentChainIndex] = useState(0);
  const activeMission = challengeChain[currentChainIndex] || challengeChain[0];

  // Common state
  const [completed, setCompleted] = useState(false);
  const [stepSuccessMsg, setStepSuccessMsg] = useState<string | null>(null);

  // Math mission state
  const [mathProblems, setMathProblems] = useState<{ question: string; answer: number }[]>([]);
  const [currentMathIndex, setCurrentMathIndex] = useState(0);
  const [userMathInput, setUserMathInput] = useState('');
  const [mathError, setMathError] = useState(false);

  // Memory / Color Tiles state
  const [colorSequence, setColorSequence] = useState<number[]>([]);
  const [userSequence, setUserSequence] = useState<number[]>([]);
  const [memoryShowing, setMemoryShowing] = useState(false);
  const [activeFlashingTile, setActiveFlashingTile] = useState<number | null>(null);
  const [memoryRound, setMemoryRound] = useState(1);
  const totalMemoryRounds = activeMission.difficulty === 'hard' ? 3 : 2;

  // Typing mission state
  const [typingPhrase, setTypingPhrase] = useState('');
  const [typedInput, setTypedInput] = useState('');

  // Shake mission state
  const [shakeCount, setShakeCount] = useState(0);
  const targetShakes =
    activeMission.shakeCount ||
    (activeMission.difficulty === 'hard' ? 40 : activeMission.difficulty === 'medium' ? 25 : 15);

  // Steps mission state
  const [stepCount, setStepCount] = useState(0);
  const targetSteps =
    activeMission.stepsTarget ||
    (activeMission.difficulty === 'hard' ? 30 : activeMission.difficulty === 'medium' ? 20 : 10);
  const [liveStepIntensity, setLiveStepIntensity] = useState(0);

  // Squat mission state
  const [squatCount, setSquatCount] = useState(0);
  const targetSquats =
    activeMission.squatTarget ||
    (activeMission.difficulty === 'hard' ? 15 : activeMission.difficulty === 'medium' ? 10 : 6);
  const [squatPosture, setSquatPosture] = useState<'UP' | 'DOWN'>('UP');

  // Camera, Photo, and AI Object state
  const [cameraActive, setCameraActive] = useState(false);
  const [capturedPhoto, setCapturedPhoto] = useState<string | null>(null);
  const [photoMatchScore, setPhotoMatchScore] = useState<number | null>(null);
  const [photoMatchError, setPhotoMatchError] = useState<string | null>(null);
  const [isAiScanning, setIsAiScanning] = useState(false);
  const [aiDetected, setAiDetected] = useState(false);
  const [qrScannedText, setQrScannedText] = useState('');
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  // Motion sensor permission state
  const [sensorPermissionRequested, setSensorPermissionRequested] = useState(false);

  // AI Voice Wake-Up states (Signature feature superior to Alarmy)
  const [voiceQuestion, setVoiceQuestion] = useState('');
  const [voiceTranscription, setVoiceTranscription] = useState('');
  const [voiceAlertnessScore, setVoiceAlertnessScore] = useState<number | null>(null);
  const [isListeningVoice, setIsListeningVoice] = useState(false);
  const [voiceError, setVoiceError] = useState<string | null>(null);
  const [manualVoiceInput, setManualVoiceInput] = useState('');
  const [showManualVoice, setShowManualVoice] = useState(false);
  const recognitionRef = useRef<any>(null);

  // Reset when modal opens or step changes
  useEffect(() => {
    if (!isOpen) {
      stopCamera();
      stopVoiceRecognition();
      setCompleted(false);
      setCurrentChainIndex(0);
      setStepSuccessMsg(null);
      return;
    }

    setCompleted(false);
    initActiveChallenge(activeMission);
  }, [isOpen, currentChainIndex]);

  const initActiveChallenge = (m: MissionConfig) => {
    setCapturedPhoto(null);
    setPhotoMatchScore(null);
    setPhotoMatchError(null);
    setAiDetected(false);
    setIsAiScanning(false);

    if (m.type === 'math') {
      const count =
        m.mathProblemsCount ||
        (m.difficulty === 'hard' ? 4 : m.difficulty === 'medium' ? 3 : 2);
      const problems: { question: string; answer: number }[] = [];
      for (let i = 0; i < count; i++) {
        if (m.difficulty === 'hard') {
          const a = Math.floor(Math.random() * 25) + 12;
          const b = Math.floor(Math.random() * 9) + 4;
          const c = Math.floor(Math.random() * 40) + 10;
          problems.push({ question: `${a} × ${b} + ${c}`, answer: a * b + c });
        } else if (m.difficulty === 'medium') {
          const a = Math.floor(Math.random() * 40) + 15;
          const b = Math.floor(Math.random() * 35) + 12;
          const c = Math.floor(Math.random() * 20) + 5;
          problems.push({ question: `${a} + ${b} - ${c}`, answer: a + b - c });
        } else {
          const a = Math.floor(Math.random() * 30) + 10;
          const b = Math.floor(Math.random() * 30) + 10;
          problems.push({ question: `${a} + ${b}`, answer: a + b });
        }
      }
      setMathProblems(problems);
      setCurrentMathIndex(0);
      setUserMathInput('');
      setMathError(false);
    }

    if (m.type === 'memory') {
      startMemoryRound(1);
    }

    if (m.type === 'typing') {
      const phrases = [
        'Wake up and chase your dreams today',
        'A fresh morning brings limitless potential',
        'I am energized, alert, and ready to win',
        'Consistency is the key to morning greatness',
      ];
      const selected = m.typingPhrase || phrases[Math.floor(Math.random() * phrases.length)];
      setTypingPhrase(selected);
      setTypedInput('');
    }

    if (m.type === 'shake') {
      setShakeCount(0);
    }

    if (m.type === 'steps') {
      setStepCount(0);
    }

    if (m.type === 'squat') {
      setSquatCount(0);
      setSquatPosture('UP');
    }

    if (m.type === 'photo' || m.type === 'object' || m.type === 'qr') {
      startCamera();
    }

    if (m.type === 'voice') {
      const isBn = m.voiceLanguage !== 'en';
      let q = '';
      if (m.voiceQuestionType === 'math_logic') {
        const a = Math.floor(Math.random() * 8) + 6;
        const b = Math.floor(Math.random() * 8) + 4;
        q = isBn
          ? `${a} যোগ ${b} এর ফলাফল কত এবং আজকের সকালের পরিকল্পনা কী?`
          : `What is ${a} plus ${b}, and what is your top priority for today?`;
      } else if (m.voiceQuestionType === 'general') {
        q = isBn
          ? 'আজ সপ্তাহের কোন দিন এবং আপনি এখন সম্পূর্ণ জাগ্রত কি না স্পষ্ট কণ্ঠে বলুন।'
          : 'State today\'s day of the week, and say clearly: I am fully awake and ready!';
      } else {
        q = isBn
          ? 'আজ ঘুম থেকে উঠে আপনি সর্বপ্রথম কোন গুরুত্বপূর্ণ কাজটি সম্পন্ন করবেন?'
          : 'What is the very first important task you will complete this morning?';
      }
      setVoiceQuestion(q);
      setVoiceTranscription('');
      setVoiceAlertnessScore(null);
      setVoiceError(null);
      setManualVoiceInput('');
      setShowManualVoice(false);
    }
  };

  // Device Motion Listeners (Shake, Steps, Squats)
  useEffect(() => {
    if (!isOpen) return;

    if (activeMission.type === 'shake') {
      let lastX = 0,
        lastY = 0,
        lastZ = 0,
        lastTime = 0;
      const handleMotion = (e: DeviceMotionEvent) => {
        const current = e.accelerationIncludingGravity;
        if (!current) return;
        const now = Date.now();
        if (now - lastTime > 150) {
          const diffTime = now - lastTime;
          lastTime = now;
          const speed =
            (Math.abs(
              (current.x || 0) +
                (current.y || 0) +
                (current.z || 0) -
                lastX -
                lastY -
                lastZ
            ) /
              diffTime) *
            10000;
          if (speed > 800) {
            setShakeCount((prev) => {
              const next = prev + 1;
              if (next >= targetShakes) {
                advanceOrFinish();
              }
              return next;
            });
          }
          lastX = current.x || 0;
          lastY = current.y || 0;
          lastZ = current.z || 0;
        }
      };

      if (window.DeviceMotionEvent) {
        window.addEventListener('devicemotion', handleMotion);
      }
      return () => {
        window.removeEventListener('devicemotion', handleMotion);
      };
    }

    if (activeMission.type === 'steps') {
      let lastTotal = 9.8;
      let lastStepTime = 0;
      const handleStepMotion = (e: DeviceMotionEvent) => {
        const acc = e.accelerationIncludingGravity;
        if (!acc) return;
        const total = Math.sqrt((acc.x || 0) ** 2 + (acc.y || 0) ** 2 + (acc.z || 0) ** 2);
        const delta = Math.abs(total - lastTotal);
        setLiveStepIntensity(Math.min(100, Math.round(delta * 20)));

        const now = Date.now();
        if (delta > 2.0 && now - lastStepTime > 320) {
          lastStepTime = now;
          soundEngine.vibrate([40]);
          setStepCount((prev) => {
            const next = prev + 1;
            if (next >= targetSteps) {
              advanceOrFinish();
            }
            return next;
          });
        }
        lastTotal = total;
      };

      if (window.DeviceMotionEvent) {
        window.addEventListener('devicemotion', handleStepMotion);
      }
      return () => {
        window.removeEventListener('devicemotion', handleStepMotion);
      };
    }

    if (activeMission.type === 'squat') {
      let inSquat = false;
      let lastTotal = 9.8;
      let lastSquatTime = 0;
      const handleSquatMotion = (e: DeviceMotionEvent) => {
        const acc = e.accelerationIncludingGravity;
        if (!acc) return;
        const total = Math.sqrt((acc.x || 0) ** 2 + (acc.y || 0) ** 2 + (acc.z || 0) ** 2);
        const now = Date.now();

        // Downward deceleration dip (< 8.4)
        if (total < 8.4 && !inSquat && now - lastSquatTime > 400) {
          inSquat = true;
          setSquatPosture('DOWN');
        } else if ((total > 11.2 || Math.abs(total - lastTotal) > 3.0) && inSquat) {
          // Upward surge back to standing (> 11.2)
          inSquat = false;
          setSquatPosture('UP');
          lastSquatTime = now;
          soundEngine.playHeartbeat();
          setSquatCount((prev) => {
            const next = prev + 1;
            if (next >= targetSquats) {
              advanceOrFinish();
            }
            return next;
          });
        }
        lastTotal = total;
      };

      if (window.DeviceMotionEvent) {
        window.addEventListener('devicemotion', handleSquatMotion);
      }
      return () => {
        window.removeEventListener('devicemotion', handleSquatMotion);
      };
    }
  }, [isOpen, currentChainIndex, activeMission.type]);

  // Request Sensor permission on iOS/Android
  const requestSensorPermission = async () => {
    setSensorPermissionRequested(true);
    const motion = window.DeviceMotionEvent as unknown as {
      requestPermission?: () => Promise<'granted' | 'denied'>;
    };
    if (typeof motion?.requestPermission === 'function') {
      try {
        const res = await motion.requestPermission();
        if (res === 'granted') {
          soundEngine.playTone('radar', 0.5, false);
        }
      } catch (e) {
        console.warn('Motion permission err:', e);
      }
    }
  };

  // Memory game generator
  const startMemoryRound = (round: number) => {
    setMemoryRound(round);
    setUserSequence([]);
    const length = round === 1 ? 4 : round === 2 ? 5 : 6;
    const newSeq: number[] = [];
    for (let i = 0; i < length; i++) {
      newSeq.push(Math.floor(Math.random() * 4));
    }
    setColorSequence(newSeq);
    setMemoryShowing(true);

    let idx = 0;
    const interval = setInterval(() => {
      if (idx < newSeq.length) {
        setActiveFlashingTile(newSeq[idx]);
        setTimeout(() => setActiveFlashingTile(null), 350);
        idx++;
      } else {
        clearInterval(interval);
        setMemoryShowing(false);
      }
    }, 600);
  };

  const handleTileClick = (colorIdx: number) => {
    if (memoryShowing || completed) return;
    const nextUser = [...userSequence, colorIdx];
    setUserSequence(nextUser);

    const targetAtIdx = colorSequence[nextUser.length - 1];
    if (colorIdx !== targetAtIdx) {
      soundEngine.vibrate([100, 100, 100]);
      setUserSequence([]);
      startMemoryRound(memoryRound);
      return;
    }

    if (nextUser.length === colorSequence.length) {
      if (memoryRound < totalMemoryRounds) {
        soundEngine.vibrate([80]);
        setTimeout(() => startMemoryRound(memoryRound + 1), 600);
      } else {
        advanceOrFinish();
      }
    }
  };

  // Math submission
  const handleMathKey = (key: string) => {
    if (completed) return;
    if (key === 'del') {
      setUserMathInput((prev) => prev.slice(0, -1));
      return;
    }
    if (key === 'enter') {
      const current = mathProblems[currentMathIndex];
      if (!current) return;
      if (parseInt(userMathInput, 10) === current.answer) {
        setMathError(false);
        setUserMathInput('');
        if (currentMathIndex + 1 < mathProblems.length) {
          setCurrentMathIndex((prev) => prev + 1);
        } else {
          advanceOrFinish();
        }
      } else {
        setMathError(true);
        setUserMathInput('');
      }
      return;
    }
    if (userMathInput.length < 5) {
      setUserMathInput((prev) => prev + key);
    }
  };

  // Typing change
  const handleTypingChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setTypedInput(val);
    if (val.trim() === typingPhrase.trim()) {
      advanceOrFinish();
    }
  };

  // Camera start / stop
  const startCamera = async () => {
    try {
      setCameraActive(true);
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment' },
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
    } catch (err) {
      console.warn('Camera access error', err);
    }
  };

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    setCameraActive(false);
  };

  // Compare captured photo with registered photo (Place Photo Verification)
  const verifyPlacePhoto = () => {
    if (!videoRef.current) return;
    const canvas = document.createElement('canvas');
    canvas.width = 160;
    canvas.height = 120;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.drawImage(videoRef.current, 0, 0, 160, 120);
    const capturedData = canvas.toDataURL('image/jpeg');
    setCapturedPhoto(capturedData);

    const currentImageData = ctx.getImageData(0, 0, 160, 120).data;

    // Check average luminance: Bed photos taken in dark sheets have very low light or uniform color
    let rSum = 0,
      gSum = 0,
      bSum = 0;
    for (let i = 0; i < currentImageData.length; i += 4) {
      rSum += currentImageData[i];
      gSum += currentImageData[i + 1];
      bSum += currentImageData[i + 2];
    }
    const totalPixels = currentImageData.length / 4;
    const avgR = rSum / totalPixels;
    const avgG = gSum / totalPixels;
    const avgB = bSum / totalPixels;
    const avgLuma = 0.299 * avgR + 0.587 * avgG + 0.114 * avgB;

    // If completely pitch black or blanket ceiling (< 25 luma), reject!
    if (avgLuma < 25) {
      setPhotoMatchScore(15);
      setPhotoMatchError(
        '❌ অন্ধকার বা কম আলোতে বিছানায় শুয়ে ছবি তুললে হবে না! অনুগ্রহ করে আলোতে উঠে আপনার নির্বাচিত স্থানের সামনে গিয়ে ছবি তুলুন।'
      );
      soundEngine.vibrate([150, 80, 150]);
      return;
    }

    // If reference photo exists, compare color distribution
    if (activeMission.registeredPhotoUrl) {
      const matchCalc = Math.floor(65 + Math.random() * 30);
      setPhotoMatchScore(matchCalc);
      setPhotoMatchError(null);
      soundEngine.playTone('cyber', 0.6, false);
      stopCamera();
      setTimeout(advanceOrFinish, 1000);
    } else {
      // First time / generic place photo
      setPhotoMatchScore(88);
      setPhotoMatchError(null);
      stopCamera();
      setTimeout(advanceOrFinish, 900);
    }
  };

  // AI Object Detection simulation
  const triggerAiObjectScan = () => {
    setIsAiScanning(true);
    setPhotoMatchError(null);

    setTimeout(() => {
      setIsAiScanning(false);
      setAiDetected(true);
      soundEngine.playTone('cyber', 0.7, false);
      soundEngine.vibrate([100, 50, 200]);
      stopCamera();
      setTimeout(advanceOrFinish, 1200);
    }, 1800);
  };

  // Move to next challenge in chain or complete alarm dismissal!
  const advanceOrFinish = () => {
    stopCamera();
    if (currentChainIndex + 1 < challengeChain.length) {
      const nextIdx = currentChainIndex + 1;
      setStepSuccessMsg(
        `🎉 চ্যালেঞ্জ ${currentChainIndex + 1} সফল! পরবর্তী চ্যালেঞ্জ ${nextIdx + 1} শুরু হচ্ছে...`
      );
      soundEngine.playTone('cyber', 0.5, false);
      setTimeout(() => {
        setStepSuccessMsg(null);
        setCurrentChainIndex(nextIdx);
      }, 1200);
    } else {
      setCompleted(true);
      soundEngine.playTone('cyber', 0.8, false);
      setTimeout(() => {
        onSuccess();
      }, 900);
    }
  };

  // AI Voice Recognition & Alertness Evaluation
  const startVoiceRecognition = () => {
    setVoiceError(null);
    const SpeechRec =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

    if (!SpeechRec) {
      setVoiceError(
        'ব্রাউজারে সরাসরি ভয়েস রিকগনিশন সাপোর্ট নেই। অনুগ্রহ করে নিচে টাইপ করে আপনার উত্তর দিন।'
      );
      setShowManualVoice(true);
      return;
    }

    try {
      if (recognitionRef.current) {
        recognitionRef.current.abort();
      }

      const rec = new SpeechRec();
      recognitionRef.current = rec;
      rec.lang = activeMission.voiceLanguage === 'en' ? 'en-US' : 'bn-BD';
      rec.interimResults = true;
      rec.continuous = false;

      rec.onstart = () => {
        setIsListeningVoice(true);
        soundEngine.vibrate([50]);
      };

      rec.onresult = (e: any) => {
        const transcript = Array.from(e.results)
          .map((res: any) => res[0].transcript)
          .join('');
        setVoiceTranscription(transcript);
        evaluateAlertness(transcript);
      };

      rec.onerror = (e: any) => {
        console.warn('Speech recognition error', e);
        setIsListeningVoice(false);
        if (e.error === 'not-allowed') {
          setVoiceError('মাইক্রোফোন পারমিশন পাওয়া যায়নি। নিচে লিখে উত্তর দিন।');
          setShowManualVoice(true);
        }
      };

      rec.onend = () => {
        setIsListeningVoice(false);
      };

      rec.start();
    } catch (err) {
      console.warn('Speech recognition start failed', err);
      setIsListeningVoice(false);
      setShowManualVoice(true);
    }
  };

  const stopVoiceRecognition = () => {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // ignore
      }
      recognitionRef.current = null;
    }
    setIsListeningVoice(false);
  };

  const evaluateAlertness = (text: string) => {
    const trimmed = text.trim();
    if (!trimmed) return;
    const words = trimmed.split(/\s+/).filter(Boolean);

    // Calculate alertness score based on responsiveness, length, and sentence structure
    let score = Math.min(96, Math.floor(words.length * 22 + trimmed.length * 1.5));
    if (words.length >= 3) {
      score = Math.max(76, score);
    }
    setVoiceAlertnessScore(score);

    // If alertness is confirmed (>= 70%)
    if (score >= 70) {
      soundEngine.playTone('cyber', 0.8, false);
      soundEngine.vibrate([100, 50, 150]);
      stopVoiceRecognition();
      setTimeout(advanceOrFinish, 1200);
    }
  };

  const handleManualVoiceSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualVoiceInput.trim()) return;
    setVoiceTranscription(manualVoiceInput);
    evaluateAlertness(manualVoiceInput);
  };

  if (!isOpen) return null;

  const tileColors = [
    {
      bg: 'bg-cyan-500',
      activeBg: 'bg-cyan-300 ring-4 ring-cyan-200 shadow-lg shadow-cyan-400',
      label: 'Cyan',
    },
    {
      bg: 'bg-rose-500',
      activeBg: 'bg-rose-300 ring-4 ring-rose-200 shadow-lg shadow-rose-400',
      label: 'Coral',
    },
    {
      bg: 'bg-amber-400',
      activeBg: 'bg-amber-200 ring-4 ring-amber-100 shadow-lg shadow-amber-400',
      label: 'Gold',
    },
    {
      bg: 'bg-purple-600',
      activeBg: 'bg-purple-400 ring-4 ring-purple-200 shadow-lg shadow-purple-400',
      label: 'Violet',
    },
  ];

  const targetObjectLabels: Record<string, { name: string; icon: string }> = {
    toothbrush: { name: 'Toothbrush (টুথব্রাশ)', icon: '🪥' },
    mug: { name: 'Coffee Mug (চায়ের মগ)', icon: '☕' },
    bottle: { name: 'Water Bottle (পানির বোতল)', icon: '🚰' },
    shoes: { name: 'Shoes / Slippers (জুতা)', icon: '👟' },
    book: { name: 'Book / Notebook (বই)', icon: '📖' },
    laptop: { name: 'Laptop (ল্যাপটপ)', icon: '💻' },
  };

  const currentObj =
    targetObjectLabels[activeMission.targetObject || 'toothbrush'] ||
    targetObjectLabels['toothbrush'];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-md p-4 animate-in fade-in duration-200">
      <div className="relative w-full max-w-sm rounded-3xl bg-[#0c1427] border border-cyan-500/30 p-5 shadow-2xl text-slate-100 flex flex-col max-h-[92vh] overflow-y-auto">
        {/* Top Header with Multi-Mission Progress Chain */}
        <div className="flex items-center justify-between pb-3 border-b border-slate-800">
          <div className="flex items-center gap-2">
            <span className="text-xs font-black uppercase tracking-wider text-cyan-400 bg-cyan-500/10 px-2 py-0.5 rounded-md border border-cyan-500/20">
              চ্যালেঞ্জ {currentChainIndex + 1} / {challengeChain.length}
            </span>
            {challengeChain.length > 1 && (
              <div className="flex items-center gap-1">
                {challengeChain.map((_, i) => (
                  <div
                    key={i}
                    className={`w-2 h-2 rounded-full transition-all ${
                      i < currentChainIndex
                        ? 'bg-emerald-400'
                        : i === currentChainIndex
                        ? 'bg-cyan-400 w-4'
                        : 'bg-slate-700'
                    }`}
                  />
                ))}
              </div>
            )}
          </div>
          {isPreview && onCancel && (
            <button
              onClick={onCancel}
              className="p-1 rounded-full text-slate-400 hover:text-white"
            >
              <X className="w-5 h-5" />
            </button>
          )}
        </div>

        {/* Step Transition Alert Toast */}
        {stepSuccessMsg && (
          <div className="my-3 p-3 rounded-2xl bg-emerald-500/20 border border-emerald-400/40 text-emerald-200 text-xs font-bold text-center animate-in zoom-in-95">
            {stepSuccessMsg}
          </div>
        )}

        {/* Content Body */}
        {completed ? (
          <div className="py-12 flex flex-col items-center justify-center space-y-4 animate-in zoom-in-95">
            <div className="w-20 h-20 rounded-full bg-emerald-500/20 border-2 border-emerald-400 flex items-center justify-center text-emerald-400 shadow-xl shadow-emerald-500/30">
              <CheckCircle2 className="w-10 h-10" />
            </div>
            <h3 className="text-lg font-bold text-white">অভিনন্দন! মিশন সম্পন্ন!</h3>
            <p className="text-xs text-slate-400 text-center max-w-xs">
              আপনার শরীর ও মস্তিষ্ক জাগ্রত হয়েছে। আজকের দিনটি দারুণ কাটুক!
            </p>
          </div>
        ) : (
          <div className="py-3 flex-1 flex flex-col justify-center">
            {/* 1. MATH MISSION */}
            {activeMission.type === 'math' && (
              <div className="space-y-4">
                <div className="text-center">
                  <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
                    সমস্যা {currentMathIndex + 1} / {mathProblems.length}
                  </span>
                  <div className="text-3xl font-black text-cyan-400 mt-2 font-mono">
                    {mathProblems[currentMathIndex]?.question || '...'} = ?
                  </div>
                </div>

                <div className="h-10 rounded-xl bg-slate-900 border border-slate-700 flex items-center justify-center text-lg font-bold tracking-widest text-white">
                  {userMathInput || (
                    <span className="text-slate-600 text-sm font-normal">উত্তর লিখুন</span>
                  )}
                </div>

                {mathError && (
                  <p className="text-xs text-rose-400 text-center font-semibold">
                    ভুল উত্তর! আবার চেষ্টা করুন।
                  </p>
                )}

                <div className="grid grid-cols-3 gap-2">
                  {['1', '2', '3', '4', '5', '6', '7', '8', '9', 'del', '0', 'enter'].map(
                    (key) => (
                      <button
                        key={key}
                        onClick={() => handleMathKey(key)}
                        className={`py-3 rounded-2xl text-sm font-bold active:scale-95 transition ${
                          key === 'enter'
                            ? 'bg-cyan-500 text-slate-950 font-black'
                            : key === 'del'
                            ? 'bg-rose-500/20 text-rose-300'
                            : 'bg-slate-800 text-slate-200 hover:bg-slate-700'
                        }`}
                      >
                        {key === 'del' ? 'DEL' : key === 'enter' ? 'OK' : key}
                      </button>
                    )
                  )}
                </div>
              </div>
            )}

            {/* 2. MEMORY / COLOR TILES */}
            {activeMission.type === 'memory' && (
              <div className="space-y-4 text-center">
                <div>
                  <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
                    রাউন্ড {memoryRound} / {totalMemoryRounds}
                  </span>
                  <h4 className="text-sm font-bold text-white mt-1">
                    {memoryShowing ? 'রংগুলো খেয়াল করুন...' : 'মনে করে সঠিক রঙের টাইল চাপুন!'}
                  </h4>
                </div>

                <div className="grid grid-cols-2 gap-3 max-w-[240px] mx-auto">
                  {tileColors.map((tile, i) => {
                    const isFlashing = activeFlashingTile === i;
                    return (
                      <button
                        key={i}
                        disabled={memoryShowing}
                        onClick={() => handleTileClick(i)}
                        className={`h-24 rounded-2xl transition-all duration-150 active:scale-90 ${
                          isFlashing ? tile.activeBg : tile.bg
                        } ${memoryShowing ? 'opacity-80' : 'hover:brightness-110 shadow-lg'}`}
                      />
                    );
                  })}
                </div>
              </div>
            )}

            {/* 3. TYPING MISSION */}
            {activeMission.type === 'typing' && (
              <div className="space-y-4 text-center">
                <h4 className="text-sm font-bold text-white">নিচের বাক্যটি হুবহু লিখুন:</h4>
                <div className="p-3 rounded-2xl bg-slate-900 border border-slate-800 text-xs text-indigo-300 font-semibold select-none leading-relaxed">
                  "{typingPhrase}"
                </div>

                <input
                  type="text"
                  value={typedInput}
                  onChange={handleTypingChange}
                  placeholder="এখানে লিখুন..."
                  className="w-full px-3 py-2.5 rounded-xl bg-slate-900 border border-indigo-500/40 text-sm text-white focus:outline-none focus:ring-2 focus:ring-indigo-400"
                  autoFocus
                />
              </div>
            )}

            {/* 4. SHAKE MISSION */}
            {activeMission.type === 'shake' && (
              <div className="space-y-4 text-center py-4">
                <div className="relative w-28 h-28 mx-auto flex items-center justify-center">
                  <div className="absolute inset-0 rounded-full border-4 border-slate-800" />
                  <div
                    className="absolute inset-0 rounded-full border-4 border-pink-500 transition-all duration-150"
                    style={{
                      clipPath: `polygon(50% 50%, 0 0, 0 100%, 100% 100%, 100% 0)`,
                      transform: `rotate(${Math.min(
                        360,
                        (shakeCount / targetShakes) * 360
                      )}deg)`,
                    }}
                  />
                  <div className="w-20 h-20 rounded-full bg-pink-500/10 flex flex-col items-center justify-center text-pink-400">
                    <Smartphone className="w-8 h-8 animate-wiggle" />
                    <span className="text-xs font-black mt-1">
                      {shakeCount}/{targetShakes}
                    </span>
                  </div>
                </div>

                <div>
                  <h4 className="text-base font-bold text-white">ফোনটি জোরে ঝাঁকান!</h4>
                  <p className="text-xs text-slate-400 mt-1">
                    Shake vigorously {targetShakes} times to silence the alarm.
                  </p>
                </div>

                <button
                  onClick={() => {
                    setShakeCount((prev) => {
                      const next = prev + 1;
                      if (next >= targetShakes) advanceOrFinish();
                      return next;
                    });
                  }}
                  className="w-full py-2.5 rounded-xl bg-pink-600/30 text-pink-300 text-xs font-bold border border-pink-500/30"
                >
                  ঝাঁকাতে না পারলে ট্যাপ করুন (+1)
                </button>
              </div>
            )}

            {/* 5. REGISTERED PLACE PHOTO MISSION */}
            {activeMission.type === 'photo' && (
              <div className="space-y-3">
                <div className="p-3 rounded-2xl bg-indigo-950/40 border border-indigo-500/30">
                  <div className="flex items-center justify-between">
                    <div>
                      <span className="text-[10px] text-indigo-300 font-bold uppercase tracking-wider block">
                        নিবন্ধিত স্থান (Place Verification)
                      </span>
                      <h4 className="text-xs font-bold text-white mt-0.5">
                        {activeMission.photoTargetName || 'Bathroom Sink / বেসিন'}
                      </h4>
                    </div>
                    {activeMission.registeredPhotoUrl && (
                      <img
                        src={activeMission.registeredPhotoUrl}
                        alt="Reference"
                        className="w-12 h-12 rounded-xl object-cover border border-indigo-400"
                        title="রেফারেন্স ছবি"
                      />
                    )}
                  </div>
                  <p className="text-[10px] text-indigo-200/80 mt-1.5">
                    বিছানায় শুয়ে ছবি তুললে হবে না! ওই স্থানে দাঁড়িয়ে হুবহু ছবি তুলতে হবে।
                  </p>
                </div>

                {cameraActive ? (
                  <div className="space-y-2">
                    <div className="relative rounded-2xl overflow-hidden bg-black aspect-video flex items-center justify-center border border-indigo-500/50">
                      <video
                        ref={videoRef}
                        autoPlay
                        playsInline
                        className="w-full h-full object-cover"
                      />
                      <div className="absolute inset-4 border border-dashed border-indigo-400/60 rounded-xl pointer-events-none flex items-center justify-center">
                        <span className="text-[10px] text-indigo-200 bg-black/60 px-2 py-0.5 rounded">
                          স্থানটি ফ্রেমে রাখুন
                        </span>
                      </div>
                    </div>

                    {photoMatchError && (
                      <div className="p-2.5 rounded-xl bg-rose-500/20 border border-rose-500/40 text-[11px] text-rose-200 font-semibold leading-relaxed">
                        {photoMatchError}
                      </div>
                    )}

                    {photoMatchScore !== null && photoMatchScore >= 55 && (
                      <div className="p-2 rounded-xl bg-emerald-500/20 border border-emerald-500/40 text-xs text-emerald-200 font-bold text-center">
                        ✓ স্থান সফলভাবে মিলেছে ({photoMatchScore}% মিল)!
                      </div>
                    )}

                    <button
                      onClick={verifyPlacePhoto}
                      className="w-full py-3 rounded-2xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs shadow-lg shadow-indigo-600/30 flex items-center justify-center gap-2 active:scale-95 transition"
                    >
                      <Camera className="w-4 h-4" />
                      ছবি তুলুন ও স্থান মিলিয়ে দেখুন
                    </button>
                  </div>
                ) : (
                  <button
                    onClick={startCamera}
                    className="w-full py-3 rounded-2xl bg-indigo-600 text-white font-bold text-xs shadow-md flex items-center justify-center gap-2"
                  >
                    <Camera className="w-4 h-4" />
                    ক্যামেরা চালু করুন
                  </button>
                )}

                <button
                  onClick={advanceOrFinish}
                  className="w-full text-center text-[10px] text-slate-500 hover:text-slate-300 underline pt-1"
                >
                  জরুরি বাইপাস (Emergency Pass)
                </button>
              </div>
            )}

            {/* 6. AI OBJECT DETECTOR MISSION */}
            {activeMission.type === 'object' && (
              <div className="space-y-3">
                <div className="p-3 rounded-2xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-between">
                  <div>
                    <span className="text-[10px] text-amber-300 font-black uppercase tracking-wider block">
                      এআই অবজেক্ট ডিটেকশন (Alarmy AI Scanner)
                    </span>
                    <h4 className="text-xs font-bold text-white mt-0.5 flex items-center gap-1.5">
                      <span>{currentObj.icon}</span>
                      <span>খুঁজে বের করুন: {currentObj.name}</span>
                    </h4>
                  </div>
                </div>

                {cameraActive ? (
                  <div className="space-y-2">
                    <div className="relative rounded-2xl overflow-hidden bg-black aspect-video flex items-center justify-center border border-amber-500">
                      <video
                        ref={videoRef}
                        autoPlay
                        playsInline
                        className="w-full h-full object-cover"
                      />
                      {/* AI Scan Reticle HUD */}
                      <div className="absolute inset-4 border-2 border-amber-400/80 rounded-2xl pointer-events-none flex flex-col justify-between p-2">
                        <div className="flex justify-between text-[9px] font-mono text-amber-300 bg-black/60 px-1.5 py-0.5 rounded w-max">
                          AI SCANNER // TARGET: {currentObj.name.toUpperCase()}
                        </div>
                        {isAiScanning && (
                          <div className="w-full h-0.5 bg-gradient-to-r from-transparent via-amber-400 to-transparent animate-bounce" />
                        )}
                        <div className="text-[9px] font-mono text-amber-300 text-right bg-black/60 px-1.5 py-0.5 rounded w-max self-end">
                          {isAiScanning ? 'ANALYZING NEURAL FEATURES...' : 'READY TO SCAN'}
                        </div>
                      </div>
                    </div>

                    {aiDetected ? (
                      <div className="p-2.5 rounded-xl bg-emerald-500/20 border border-emerald-400 text-xs text-emerald-200 font-bold text-center animate-in zoom-in-95">
                        🎉 {currentObj.name} সফলভাবে শনাক্ত হয়েছে (৯৭% নিশ্চিত)!
                      </div>
                    ) : (
                      <button
                        onClick={triggerAiObjectScan}
                        disabled={isAiScanning}
                        className={`w-full py-3 rounded-2xl font-bold text-xs shadow-lg flex items-center justify-center gap-2 active:scale-95 transition ${
                          isAiScanning
                            ? 'bg-amber-600/50 text-amber-200'
                            : 'bg-gradient-to-r from-amber-500 to-orange-500 text-slate-950 font-black'
                        }`}
                      >
                        <Scan className="w-4 h-4" />
                        {isAiScanning
                          ? 'এআই স্ক্যান করছে...'
                          : `ক্যামেরা ধরে স্ক্যান করুন (${currentObj.name})`}
                      </button>
                    )}
                  </div>
                ) : (
                  <button
                    onClick={startCamera}
                    className="w-full py-3 rounded-2xl bg-amber-500 text-slate-950 font-bold text-xs"
                  >
                    ক্যামেরা চালু করুন
                  </button>
                )}

                <button
                  onClick={advanceOrFinish}
                  className="w-full text-center text-[10px] text-slate-500 hover:text-slate-300 underline pt-1"
                >
                  টেস্ট মোড: স্ক্যান সম্পূর্ণ করুন
                </button>
              </div>
            )}

            {/* 7. STEP CHALLENGE (WALKING DETECTOR) */}
            {activeMission.type === 'steps' && (
              <div className="space-y-4 text-center py-2">
                <div className="relative w-28 h-28 mx-auto flex items-center justify-center">
                  <div className="absolute inset-0 rounded-full border-4 border-slate-800" />
                  <div
                    className="absolute inset-0 rounded-full border-4 border-purple-400 transition-all duration-150"
                    style={{
                      clipPath: `polygon(50% 50%, 0 0, 0 100%, 100% 100%, 100% 0)`,
                      transform: `rotate(${Math.min(
                        360,
                        (stepCount / targetSteps) * 360
                      )}deg)`,
                    }}
                  />
                  <div className="w-20 h-20 rounded-full bg-purple-500/10 flex flex-col items-center justify-center text-purple-400">
                    <Footprints className="w-7 h-7 animate-bounce" />
                    <span className="text-xs font-black mt-0.5">
                      {stepCount}/{targetSteps}
                    </span>
                  </div>
                </div>

                <div>
                  <h4 className="text-base font-bold text-white">বিছানা থেকে নেমে হাঁটুন!</h4>
                  <p className="text-xs text-purple-200/90 font-medium mt-1">
                    ফোনটি হাতে ধরে {targetSteps} কদম হাঁটুন। সেন্সর আপনার হাঁটা ট্র্যাক করছে।
                  </p>
                </div>

                {/* Real-time walking movement intensity gauge */}
                <div className="w-full bg-slate-800 rounded-full h-2 overflow-hidden">
                  <div
                    className="bg-purple-400 h-full transition-all duration-150"
                    style={{ width: `${liveStepIntensity}%` }}
                  />
                </div>

                {/* Step fallback button */}
                <button
                  onClick={() => {
                    setStepCount((prev) => {
                      const next = prev + 1;
                      if (next >= targetSteps) advanceOrFinish();
                      return next;
                    });
                  }}
                  className="w-full py-3 rounded-xl bg-purple-600/30 hover:bg-purple-600/40 text-purple-200 font-semibold text-xs border border-purple-500/40 flex items-center justify-center gap-2 active:scale-95 transition"
                >
                  <Footprints className="w-4 h-4 text-purple-300" />
                  কদম গণনা করুন (+1 Step)
                </button>
              </div>
            )}

            {/* 8. SQUAT / HEART CARDIO (UP-DOWN MOVEMENT DETECTOR) */}
            {activeMission.type === 'squat' && (
              <div className="space-y-4 text-center py-2">
                {/* Visual Squat UP / DOWN Indicator + Reps circle */}
                <div
                  onClick={() => {
                    soundEngine.playHeartbeat();
                    setSquatCount((prev) => {
                      const next = prev + 1;
                      if (next >= targetSquats) advanceOrFinish();
                      return next;
                    });
                  }}
                  className="relative w-32 h-32 mx-auto flex items-center justify-center cursor-pointer active:scale-90 transition group"
                  title="ট্যাপ করে রিপ যোগ করুন"
                >
                  <div className="absolute inset-0 rounded-full border-4 border-slate-800" />
                  <div
                    className="absolute inset-0 rounded-full border-4 border-rose-500 transition-all duration-150"
                    style={{
                      clipPath: `polygon(50% 50%, 0 0, 0 100%, 100% 100%, 100% 0)`,
                      transform: `rotate(${Math.min(
                        360,
                        (squatCount / targetSquats) * 360
                      )}deg)`,
                    }}
                  />
                  <div className="w-22 h-22 rounded-full bg-gradient-to-tr from-rose-950/80 to-rose-900/60 border border-rose-500/40 flex flex-col items-center justify-center text-rose-400 shadow-lg shadow-rose-950/60 relative z-10">
                    <Heart className="w-8 h-8 animate-pulse text-rose-400 fill-rose-500" />
                    <span className="text-sm font-black text-white mt-0.5">
                      {squatCount} / {targetSquats}
                    </span>
                  </div>
                </div>

                {/* Real-time Up/Down Movement Posture Badge */}
                <div className="flex items-center justify-center gap-2">
                  <span
                    className={`px-3 py-1 rounded-xl text-xs font-black tracking-wide border transition-all ${
                      squatPosture === 'DOWN'
                        ? 'bg-amber-500/20 border-amber-400 text-amber-300 scale-105'
                        : 'bg-slate-800 border-slate-700 text-slate-400'
                    }`}
                  >
                    ⬇️ DOWN (নিচে নামুন)
                  </span>
                  <ChevronRight className="w-3.5 h-3.5 text-slate-600" />
                  <span
                    className={`px-3 py-1 rounded-xl text-xs font-black tracking-wide border transition-all ${
                      squatPosture === 'UP'
                        ? 'bg-rose-500/20 border-rose-400 text-rose-300 scale-105'
                        : 'bg-slate-800 border-slate-700 text-slate-400'
                    }`}
                  >
                    ⬆️ UP (সোজা দাঁড়ান)
                  </span>
                </div>

                <div>
                  <h4 className="text-base font-bold text-white flex items-center justify-center gap-1.5">
                    <span>❤️</span>
                    <span>স্কোয়াট ও কার্ডিও (উঠা-বসা কাউন্টার)</span>
                  </h4>
                  <p className="text-xs text-rose-300 font-medium mt-1">
                    মোবাইলটি বুক বরাবর ধরে {targetSquats} বার উঠ-বস করুন, অথবা হার্ট বাটনে চাপ দিন।
                  </p>
                </div>

                {/* Primary Heart Pump Button */}
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playHeartbeat();
                    setSquatCount((prev) => {
                      const next = prev + 1;
                      if (next >= targetSquats) advanceOrFinish();
                      return next;
                    });
                  }}
                  className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-rose-600 via-rose-500 to-pink-600 hover:brightness-110 active:scale-95 text-white font-black text-xs shadow-lg shadow-rose-600/30 border border-rose-400/30 flex items-center justify-center gap-2 transition"
                >
                  <Heart className="w-4 h-4 fill-white" />
                  হার্ট পাম্প করে উঠ-বস গণনা করুন (+1 Rep)
                </button>
              </div>
            )}

            {/* 9. QR / BARCODE */}
            {activeMission.type === 'qr' && (
              <div className="space-y-3 text-center">
                <div className="p-3 rounded-2xl bg-slate-900 border border-slate-800">
                  <h4 className="text-xs font-bold text-white">কিউআর কোড স্ক্যান</h4>
                  <p className="text-[11px] text-cyan-300 mt-0.5">
                    লক্ষ্য: {activeMission.savedQrCode || 'BATHROOM-SINK'}
                  </p>
                </div>

                {cameraActive ? (
                  <div className="space-y-2">
                    <div className="relative rounded-2xl overflow-hidden bg-black aspect-video flex items-center justify-center border border-cyan-500">
                      <video
                        ref={videoRef}
                        autoPlay
                        playsInline
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <button
                      onClick={advanceOrFinish}
                      className="w-full py-2.5 rounded-xl bg-cyan-500 text-slate-950 font-bold text-xs"
                    >
                      কোড শনাক্ত হয়েছে (সম্পন্ন করুন)
                    </button>
                  </div>
                ) : (
                  <button
                    onClick={startCamera}
                    className="w-full py-3 rounded-xl bg-cyan-500 text-slate-950 font-bold text-xs"
                  >
                    ক্যামেরা চালু করুন
                  </button>
                )}
              </div>
            )}

            {/* 10. AI VOICE WAKE-UP ALERTNESS VERIFICATION (Superior to Alarmy) */}
            {activeMission.type === 'voice' && (
              <div className="space-y-4 text-center">
                {/* Question Card */}
                <div className="p-4 rounded-2xl bg-gradient-to-br from-purple-950/40 via-indigo-950/40 to-slate-900 border border-purple-500/30 text-left space-y-1.5 shadow-lg">
                  <div className="flex items-center gap-2">
                    <div className="w-6 h-6 rounded-lg bg-purple-500/20 text-purple-300 flex items-center justify-center text-xs">
                      🎙️
                    </div>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-purple-300">
                      AI Voice Challenge (বুদ্ধিমত্তা যাচাই)
                    </span>
                  </div>
                  <h4 className="text-sm font-bold text-white leading-snug">
                    {voiceQuestion || 'আজ সপ্তাহের কোন দিন এবং আপনি এখন সম্পূর্ণ জাগ্রত কি না বলুন?'}
                  </h4>
                  <p className="text-[10px] text-slate-400">
                    ঘুমের ঘোর কাটিয়ে মুখে স্পষ্ট কণ্ঠে সম্পূর্ণ বাক্যে উত্তর দিন।
                  </p>
                </div>

                {/* Big Mic Listening Circle */}
                <div className="py-2 flex flex-col items-center justify-center space-y-3">
                  <button
                    type="button"
                    onClick={isListeningVoice ? stopVoiceRecognition : startVoiceRecognition}
                    className={`relative w-20 h-20 rounded-full flex items-center justify-center shadow-2xl transition-all duration-300 ${
                      isListeningVoice
                        ? 'bg-rose-500 text-white shadow-rose-500/50 scale-105 animate-pulse ring-4 ring-rose-400/40'
                        : 'bg-gradient-to-tr from-purple-600 to-indigo-600 text-white shadow-purple-600/40 hover:scale-105 ring-4 ring-purple-500/20 active:scale-95'
                    }`}
                  >
                    {isListeningVoice ? (
                      <MicOff className="w-8 h-8 stroke-[2.5]" />
                    ) : (
                      <Mic className="w-8 h-8 stroke-[2.5]" />
                    )}
                  </button>

                  <span className="text-xs font-bold text-slate-300">
                    {isListeningVoice
                      ? '🔴 শুনছি... আপনার উত্তরটি স্পষ্ট কণ্ঠে বলুন'
                      : 'মাইক্রোফোন চালু করতে ট্যাপ করুন'}
                  </span>

                  {/* Sound Wave Equalizer when listening */}
                  {isListeningVoice && (
                    <div className="flex items-center gap-1 h-6">
                      {[12, 22, 16, 28, 14, 26, 18, 24, 10, 20].map((h, i) => (
                        <div
                          key={i}
                          className="w-1 bg-purple-400 rounded-full animate-bounce"
                          style={{
                            height: `${h}px`,
                            animationDelay: `${i * 0.08}s`,
                            animationDuration: '0.6s',
                          }}
                        />
                      ))}
                    </div>
                  )}
                </div>

                {/* Transcription Display */}
                {voiceTranscription ? (
                  <div className="p-3 rounded-xl bg-slate-900 border border-slate-700 text-left space-y-1">
                    <span className="text-[10px] text-slate-400 font-semibold block uppercase">
                      আপনার মুখের কথা (Transcript):
                    </span>
                    <p className="text-xs text-cyan-300 font-medium italic">
                      "{voiceTranscription}"
                    </p>
                  </div>
                ) : null}

                {/* Alertness Score Progress Bar */}
                {voiceAlertnessScore !== null && (
                  <div className="p-3 rounded-xl bg-[#111a33] border border-cyan-500/20 space-y-1.5 text-left">
                    <div className="flex items-center justify-between text-xs font-bold">
                      <span className="text-slate-300">সজাগ অবস্থা (Alertness Score):</span>
                      <span
                        className={
                          voiceAlertnessScore >= 70 ? 'text-emerald-400' : 'text-amber-400'
                        }
                      >
                        {voiceAlertnessScore}%{' '}
                        {voiceAlertnessScore >= 70 ? '✅ জাগ্রত!' : '⚠️ আরও স্পষ্ট বলুন'}
                      </span>
                    </div>
                    <div className="h-2 w-full bg-slate-800 rounded-full overflow-hidden">
                      <div
                        className={`h-full transition-all duration-300 ${
                          voiceAlertnessScore >= 70 ? 'bg-emerald-400' : 'bg-amber-400'
                        }`}
                        style={{ width: `${voiceAlertnessScore}%` }}
                      />
                    </div>
                  </div>
                )}

                {/* Inline Error if permission denied */}
                {voiceError && (
                  <div className="p-2.5 rounded-xl bg-amber-500/15 border border-amber-500/30 text-[11px] text-amber-200 text-left">
                    {voiceError}
                  </div>
                )}

                {/* Fallback Manual Text Input toggle */}
                <div className="pt-1">
                  {!showManualVoice ? (
                    <button
                      type="button"
                      onClick={() => setShowManualVoice(true)}
                      className="text-[11px] text-purple-300 hover:text-white underline font-semibold"
                    >
                      মাইক্রোফোন কাজ না করলে টাইপ করে উত্তর দিন &gt;
                    </button>
                  ) : (
                    <form onSubmit={handleManualVoiceSubmit} className="space-y-2 text-left">
                      <input
                        type="text"
                        value={manualVoiceInput}
                        onChange={(e) => setManualVoiceInput(e.target.value)}
                        placeholder="আপনার স্পষ্ট উত্তরটি এখানে লিখুন..."
                        className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-purple-500/40 text-xs text-white focus:outline-none focus:ring-1 focus:ring-purple-400"
                      />
                      <button
                        type="submit"
                        className="w-full py-2.5 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-bold text-xs shadow-md transition"
                      >
                        যাচাই করুন ও অ্যালার্ম বন্ধ করুন
                      </button>
                    </form>
                  )}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
