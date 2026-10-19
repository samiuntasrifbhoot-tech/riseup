# RiseUp: Play Store Publishing, AdSense Monetization & Anti-Alarmy Architecture Plan

This plan establishes the architecture and execution strategy to elevate **RiseUp** into a commercial-grade, Play Store-ready morning routine application superior to Alarmy. It incorporates Google AdSense / AdMob monetization, Android packaging via Trusted Web Activities (TWA) and Capacitor, and a signature **AI Voice Wake-up Alertness Verification** engine.

---

## 1. System Architecture & Component Diagram

```
┌────────────────────────────────────────────────────────────────────────┐
│                        RiseUp Mobile Client                            │
├────────────────────────────────────────────────────────────────────────┤
│  UI / Mobile Touch Layer (Tailwind CSS + Lucide + Audio Context)       │
│  ├── Screen 1: Dashboard & Next Alarm Hero                             │
│  ├── Screen 2: Missions & AI Challenge Hub (Squat, Steps, Photo, AI)   │
│  ├── Screen 3: Sound Engine & Custom IndexedDB Tone Library            │
│  ├── Screen 4: Alarm Creator (AM/PM, Repeat Days, Multi-Missions 1-5)  │
│  ├── Screen 5: Sleep & Bedtime Routine Soundscapes                     │
│  ├── Screen 6: Active Alarm Screen (Wake Lock + Audio Loop)            │
│  └── Screen 7: Ad & Monetization Hub + Play Store Settings             │
├────────────────────────────────────────────────────────────────────────┤
│  Signature Feature: AI Voice Wake-up Check (Gemini / Web Speech API)   │
│  ├── Morning Conversational Prompt Generator                           │
│  ├── Audio Speech Recognition & Logic Coherence Evaluator              │
│  └── Alertness Score & Anti-Snooze Disarm                              │
├────────────────────────────────────────────────────────────────────────┤
│  Monetization Layer (AdSense / AdMob Ready)                            │
│  ├── Responsive Banner Ad Slot (Non-disruptive bottom container)       │
│  ├── Mission-Completion Interstitial Ad Modal (Rewarded flow)          │
│  └── Ad Frequency Capper & Privacy / GDPR Consent Controller           │
├────────────────────────────────────────────────────────────────────────┤
│  Persistence & Background Resiliency Engine                            │
│  ├── IndexedDB (`RiseUpSoundDB` for high-fidelity ringtones & voice)   │
│  ├── Background Web Worker Ticker (Zero throttle during screen-off)    │
│  ├── Screen WakeLock Manager & Media Session Keep-Alive                │
│  └── Service Worker & PWA Manifest (TWA / Android APK Ready)           │
└────────────────────────────────────────────────────────────────────────┘
```

---

## 2. Key Pillars: Superiority Over Alarmy

| Capability | Alarmy (Standard) | RiseUp (Our App) |
| :--- | :--- | :--- |
| **Mission Chaining** | Paywalled behind subscription | Up to 5 chained challenges freely configurable (Squats, Steps, Photo, AI Object, Math) |
| **Voice & Alertness Verification** | Generic loud speech test | **Conversational AI Wake-up Check**: asks contextual morning questions requiring logical answers |
| **Photo Verification** | Easily fooled by dim lights | **Luminance & Color Variance Anti-Cheat**: blocks photos taken in bed/under blankets |
| **Custom Audio & Ringtones** | Restricted file imports | Full IndexedDB custom audio library (up to 25MB) + in-app voice note recording |
| **No-Snooze Enforcement** | Partial / Premium toggle | Hardcoded No-Snooze mode with emergency challenge override and volume lock |
| **Monetization Experience** | Aggressive paywalls & popups | Clean Banner + Post-Mission Interstitial (never interrupts an active alarm sound) |

---

## 3. Play Store Publication & Packaging Architecture

### A. Trusted Web Activity (TWA) & Capacitor Readiness
1. **PWA Compliance**:
   - `manifest.webmanifest` configured with `standalone` display, `id: "/"`, 192x192 & 512x512 icons, maskable icons, and landscape/portrait orientations.
   - Offline Service Worker caching all static assets, sound synthesis routines, and UI shell.
2. **Android Package Assets**:
   - Digital Asset Links configuration (`.well-known/assetlinks.json`) template for seamless zero-address-bar full-screen experience on Google Play.
   - Bubblewrap CLI / Capacitor wrapper configuration (`capacitor.config.ts`) ready for compiling to `.aab` (Android App Bundle).
3. **Android Permissions Checklist**:
   - `WAKE_LOCK`: keeps device awake during active ringing.
   - `CAMERA`: for Place Photo & AI Object scanning.
   - `RECORD_AUDIO`: for AI Voice Wake-up & personalized voice tones.
   - `POST_NOTIFICATIONS`: for Android 13+ background alarm heads-up notifications.
   - `ACTIVITY_RECOGNITION`: for step counting & squat motion sensors.

---

## 4. Monetization & AdSense / AdMob Implementation

### A. Ad Placement Strategy (User-Friendly & High-Yield)
1. **Persistent Bottom Banner Ad**:
   - Fixed, non-intrusive 320x50 / 728x90 adaptive banner container placed above the bottom navigation tabs.
   - Auto-hides on active ringing screen (`Screen 6`) and inside camera viewports to guarantee 100% emergency alarm reliability.
2. **Post-Mission Completion Interstitial Ad**:
   - Displays **only after** all wake-up missions are successfully solved.
   - Gives users a congratulatory morning summary card with an optional 5-second skippable sponsor interstitial.
   - Never blocks the user during an active alarm trigger.
3. **Consent & Regulatory Controls**:
   - GDPR / CCPA cookie & personalized ads consent dialogue.
   - Easy test ad mode (`data-ad-client="ca-pub-test"`) toggle for development and Play Store review verification.

---

## 5. Signature Feature: AI Voice Wake-Up Alertness Check

### Architecture & User Flow
1. **Activation**: Configurable as a standalone mission or as the final step in a 5-challenge chain.
2. **The Prompt**: The engine presents a dynamic mental question (e.g., *"What is today's day, and name two things you plan to accomplish before noon?"* or *"Multiply 7 by 8, then state the color of the morning sky"*).
3. **Speech Capture**: Captures speech using the Web Speech API (`webkitSpeechRecognition`) with fallback to Gemini-evaluated audio transcription.
4. **Coherence Evaluation**:
   - Evaluates whether the user's speech demonstrates full cognitive alertness (sentence structure, response latency, logical coherence).
   - If drowsy slurring or random noise is detected, prompts the user to repeat clearly.
   - Once validated, triggers morning congratulations and disarms the alarm.

---

## 6. Implementation Phases & Milestones

### Phase 1: Core Monetization & Ad Slots
- Build reusable `AdBanner` and `InterstitialAdModal` components.
- Integrate banner slot into `Screen1_Dashboard` and `Screen5_Sleep`.
- Hook interstitial modal to mission dismissal flow in `App.tsx` and `Screen6_ActiveAlarm`.
- Add Settings toggle for ad preview, consent management, and AdMob test IDs.

### Phase 2: AI Voice Wake-Up Alertness Verification
- Add `'voice'` mission type to `types.ts` and `Screen2_Missions`.
- Implement conversational prompt generator with multilingual support (English & Bengali).
- Build the interactive voice recording & speech recognition analyzer in `MissionSolverModal.tsx`.
- Connect to Gemini API for smart alertness scoring when online, with robust offline heuristics fallback.

### Phase 3: Android TWA & Play Store Release Package
- Generate `.well-known/assetlinks.json` helper and export script.
- Ensure all Google Play Store requirements (Privacy Policy modal, Contact & Terms, App Description, Icon & Graphic Assets manifest) are accessible in the UI.
- Verify touch targets ($\ge 48\text{px}$) and dark mode contrast standards.

### Phase 4: Verification & Stress Testing
- Test alarm reliability under background lock and simulated Play Store environment.
- Test 5-mission chains with ad trigger upon completion.
- Validate build compilation and linting.
