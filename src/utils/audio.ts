import { getStoredCustomSounds } from './storage';

// Web Audio API engine for 100% offline, zero-latency alarms and ambient soundscapes
class SoundEngine {
  private ctx: AudioContext | null = null;
  private isPlayingAlarm = false;
  private alarmInterval: number | null = null;
  private ambientSourceNode: AudioNode | null = null;
  private ambientGainNode: GainNode | null = null;
  private customAudioEl: HTMLAudioElement | null = null;
  private currentVolume = 0.8;
  private fadeStartMs: number | null = null;
  private fadeInEnabled = false;

  private silentAudioEl: HTMLAudioElement | null = null;

  private initContext() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
    return this.ctx;
  }

  // Pre-unlock audio on mobile touch or user interaction
  public unlockAudio() {
    try {
      const ctx = this.initContext();
      if (ctx.state === 'suspended') {
        ctx.resume();
      }
      // Play 1-frame inaudible buffer to unlock hardware audio pipeline
      const buffer = ctx.createBuffer(1, 1, 22050);
      const source = ctx.createBufferSource();
      source.buffer = buffer;
      source.connect(ctx.destination);
      source.start(0);
      this.startKeepAlive();
    } catch (e) {
      console.warn('AudioContext unlock note:', e);
    }
  }

  // Silent audio loop to keep mobile browser thread and media session alive
  public startKeepAlive() {
    if (this.silentAudioEl) return;
    try {
      // Standard valid 44-byte silent WAV header + 16 zero bytes
      const silentWav = 'data:audio/wav;base64,UklGRjIAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YRAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=';
      const audio = new Audio(silentWav);
      audio.loop = true;
      audio.volume = 0.001;
      audio.play().catch(() => {});
      this.silentAudioEl = audio;
    } catch (e) {
      console.warn('Keep-alive audio setup error', e);
    }
  }

  public stopKeepAlive() {
    if (this.silentAudioEl) {
      try {
        this.silentAudioEl.pause();
        this.silentAudioEl.src = '';
      } catch {}
      this.silentAudioEl = null;
    }
  }

  // Play realistic dual heartbeat pulse for Heart Cardio mission
  public playHeartbeat() {
    try {
      const ctx = this.initContext();
      if (!ctx) return;
      const now = ctx.currentTime;
      [0, 0.14].forEach((offset, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(idx === 0 ? 85 : 70, now + offset);
        osc.frequency.exponentialRampToValueAtTime(30, now + offset + 0.16);
        gain.gain.setValueAtTime(0.6, now + offset);
        gain.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.16);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + offset);
        osc.stop(now + offset + 0.17);
      });
      this.vibrate([60, 40, 90]);
    } catch (e) {
      console.warn('Heartbeat audio error', e);
    }
  }

  // Speak announcement using Web Speech API
  public speak(text: string) {
    if ('speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
        const utterance = new SpeechSynthesisUtterance(text);
        utterance.rate = 1.0;
        utterance.pitch = 1.1;
        window.speechSynthesis.speak(utterance);
      } catch (e) {
        console.warn('Speech synthesis error:', e);
      }
    }
  }

  // Trigger device vibration
  public vibrate(pattern: number[] = [400, 200, 400, 200, 600]) {
    if ('vibrate' in navigator) {
      try {
        navigator.vibrate(pattern);
      } catch (e) {
        console.warn('Vibration not supported or denied', e);
      }
    }
  }

  public stopVibrate() {
    if ('vibrate' in navigator) {
      try {
        navigator.vibrate(0);
      } catch {
        // ignore
      }
    }
  }

  // Play preview of tone or start continuous ringing.
  // fadeIn: start quiet and ramp to full volume over ~20s (matches the
  // native service fade-in). The setting existed before but was ignored.
  public playTone(soundId: string, volume = 0.8, loop = false, fadeIn = false) {
    this.currentVolume = Math.max(0.05, Math.min(1, volume));
    this.fadeInEnabled = fadeIn;
    this.fadeStartMs = fadeIn ? Date.now() : null;

    // Handle Custom uploaded sounds
    if (soundId.startsWith('custom_')) {
      const customSounds = getStoredCustomSounds();
      const custom = customSounds.find((s) => s.id === soundId);
      if (custom && custom.dataUrl) {
        this.stopAlarm();
        this.isPlayingAlarm = true;
        this.fadeStartMs = fadeIn ? Date.now() : null;
        try {
          const audio = new Audio(custom.dataUrl);
          audio.volume = fadeIn ? this.currentVolume * 0.15 : this.currentVolume;
          audio.loop = loop;
          audio.play().catch((err) => {
            console.warn('Custom audio playback failed, falling back to radar tone', err);
            this.playSynthesizedToneLoop('radar', loop);
          });
          this.customAudioEl = audio;
          // Fade-in for custom audio: raise volume gradually.
          if (fadeIn && loop) {
            const startVol = this.currentVolume * 0.15;
            const targetVol = this.currentVolume;
            const t0 = Date.now();
            const step = () => {
              if (!this.customAudioEl) return;
              const elapsed = (Date.now() - t0) / 20000;
              if (elapsed >= 1) {
                this.customAudioEl.volume = targetVol;
                return;
              }
              this.customAudioEl.volume = startVol + (targetVol - startVol) * elapsed;
              window.setTimeout(step, 1000);
            };
            window.setTimeout(step, 1000);
          }
          return;
        } catch (e) {
          console.warn('Failed to play custom sound, falling back', e);
        }
      }
    }

    // Default to synthesized tone
    this.playSynthesizedToneLoop(soundId, loop);
  }

  /** Current effective volume, applying the fade-in ramp when enabled. */
  private effectiveVolume(): number {
    if (!this.fadeInEnabled || this.fadeStartMs === null) return this.currentVolume;
    const elapsed = (Date.now() - this.fadeStartMs) / 20000;
    if (elapsed >= 1) return this.currentVolume;
    return this.currentVolume * (0.15 + 0.85 * elapsed);
  }

  private playSynthesizedToneLoop(soundId: string, loop: boolean) {
    this.initContext();
    if (loop) {
      this.stopAlarm();
      this.isPlayingAlarm = true;

      // Repeat tone in interval
      const beat = () => {
        if (!this.isPlayingAlarm) return;
        this.synthesizeTone(soundId, this.effectiveVolume());
      };

      beat();
      this.alarmInterval = window.setInterval(beat, 1800);
    } else {
      this.synthesizeTone(soundId, this.effectiveVolume());
    }
  }

  // Synthesize specific sound tone
  private synthesizeTone(soundId: string, volume: number) {
    const ctx = this.ctx;
    if (!ctx) return;

    const now = ctx.currentTime;
    const masterGain = ctx.createGain();
    masterGain.gain.setValueAtTime(volume * 0.8, now);
    masterGain.connect(ctx.destination);

    switch (soundId) {
      case 'radar': {
        // High-low alternating pulsing radar
        [0, 0.18, 0.36, 0.6].forEach((t, i) => {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(i % 2 === 0 ? 880 : 1320, now + t);
          gain.gain.setValueAtTime(0, now + t);
          gain.gain.linearRampToValueAtTime(0.7, now + t + 0.03);
          gain.gain.exponentialRampToValueAtTime(0.001, now + t + 0.15);
          osc.connect(gain);
          gain.connect(masterGain);
          osc.start(now + t);
          osc.stop(now + t + 0.16);
        });
        break;
      }

      case 'cyber': {
        // Sci-fi arpeggio beacon
        [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => {
          const t = i * 0.12;
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = 'sawtooth';
          osc.frequency.setValueAtTime(freq, now + t);
          gain.gain.setValueAtTime(0, now + t);
          gain.gain.linearRampToValueAtTime(0.3, now + t + 0.02);
          gain.gain.exponentialRampToValueAtTime(0.001, now + t + 0.25);
          osc.connect(gain);
          gain.connect(masterGain);
          osc.start(now + t);
          osc.stop(now + t + 0.26);
        });
        break;
      }

      case 'breeze': {
        // Gentle major chords (C - E - G - B - C)
        [261.63, 329.63, 392.0, 493.88, 523.25].forEach((freq, i) => {
          const t = i * 0.16;
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(freq, now + t);
          gain.gain.setValueAtTime(0, now + t);
          gain.gain.linearRampToValueAtTime(0.4, now + t + 0.05);
          gain.gain.exponentialRampToValueAtTime(0.001, now + t + 0.6);
          osc.connect(gain);
          gain.connect(masterGain);
          osc.start(now + t);
          osc.stop(now + t + 0.65);
        });
        break;
      }

      case 'birds': {
        // Melodic chirping bird sequence
        [1800, 2400, 2200, 2800, 3200].forEach((freq, i) => {
          const t = i * 0.1;
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(freq, now + t);
          osc.frequency.exponentialRampToValueAtTime(freq * 1.25, now + t + 0.08);
          gain.gain.setValueAtTime(0, now + t);
          gain.gain.linearRampToValueAtTime(0.35, now + t + 0.02);
          gain.gain.exponentialRampToValueAtTime(0.001, now + t + 0.09);
          osc.connect(gain);
          gain.connect(masterGain);
          osc.start(now + t);
          osc.stop(now + t + 0.1);
        });
        break;
      }

      case 'rooster': {
        // Energetic wake up trumpet fanfare
        [440, 554.37, 659.25, 880].forEach((freq, i) => {
          const t = i * 0.14;
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = 'square';
          osc.frequency.setValueAtTime(freq, now + t);
          gain.gain.setValueAtTime(0, now + t);
          gain.gain.linearRampToValueAtTime(0.25, now + t + 0.03);
          gain.gain.exponentialRampToValueAtTime(0.001, now + t + 0.35);
          osc.connect(gain);
          gain.connect(masterGain);
          osc.start(now + t);
          osc.stop(now + t + 0.36);
        });
        break;
      }

      case 'digital':
      default: {
        // Classic digital alarm triple beep: Beep-Beep-Beep
        [0, 0.14, 0.28, 0.42].forEach((t) => {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = 'square';
          osc.frequency.setValueAtTime(1046.5, now + t); // C6
          gain.gain.setValueAtTime(0, now + t);
          gain.gain.linearRampToValueAtTime(0.3, now + t + 0.02);
          gain.gain.exponentialRampToValueAtTime(0.001, now + t + 0.09);
          osc.connect(gain);
          gain.connect(masterGain);
          osc.start(now + t);
          osc.stop(now + t + 0.1);
        });
        break;
      }
    }
  }

  // Stop alarm playback
  public stopAlarm() {
    this.isPlayingAlarm = false;
    this.fadeStartMs = null;
    this.fadeInEnabled = false;
    if (this.alarmInterval !== null) {
      clearInterval(this.alarmInterval);
      this.alarmInterval = null;
    }
    if (this.customAudioEl) {
      try {
        this.customAudioEl.pause();
        this.customAudioEl.currentTime = 0;
      } catch {
        // ignore
      }
      this.customAudioEl = null;
    }
    this.stopVibrate();
  }

  // Ambient Sleep Sounds Engine (Ocean, Rain, Campfire, White Noise)
  public playAmbient(ambientType: string, volume = 0.5) {
    this.stopAmbient();
    const ctx = this.initContext();

    const bufferSize = 2 * ctx.sampleRate;
    const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const output = noiseBuffer.getChannelData(0);

    // Generate Pink/Brownian noise curve
    let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.99886 * b0 + white * 0.0555179;
      b1 = 0.99332 * b1 + white * 0.0750759;
      b2 = 0.96900 * b2 + white * 0.1538520;
      b3 = 0.86650 * b3 + white * 0.3104856;
      b4 = 0.55000 * b4 + white * 0.5329522;
      b5 = -0.7616 * b5 - white * 0.0168980;
      output[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.11;
      b6 = white * 0.115926;
    }

    const whiteNoise = ctx.createBufferSource();
    whiteNoise.buffer = noiseBuffer;
    whiteNoise.loop = true;

    // Filter depending on ambient type
    const filter = ctx.createBiquadFilter();
    if (ambientType === 'ocean') {
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(320, ctx.currentTime);
      // Gentle swell modulation via LFO
      const lfo = ctx.createOscillator();
      const lfoGain = ctx.createGain();
      lfo.frequency.setValueAtTime(0.12, ctx.currentTime); // 8 second wave cycle
      lfoGain.gain.setValueAtTime(240, ctx.currentTime);
      lfo.connect(lfoGain);
      lfoGain.connect(filter.frequency);
      lfo.start();
    } else if (ambientType === 'rain') {
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(950, ctx.currentTime);
      filter.Q.setValueAtTime(0.8, ctx.currentTime);
    } else if (ambientType === 'campfire') {
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(450, ctx.currentTime);
    } else {
      // White noise / general
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(1400, ctx.currentTime);
    }

    const gainNode = ctx.createGain();
    gainNode.gain.setValueAtTime(volume * 0.5, ctx.currentTime);

    whiteNoise.connect(filter);
    filter.connect(gainNode);
    gainNode.connect(ctx.destination);

    whiteNoise.start();
    this.ambientSourceNode = whiteNoise;
    this.ambientGainNode = gainNode;
  }

  public setAmbientVolume(vol: number) {
    if (this.ambientGainNode && this.ctx) {
      this.ambientGainNode.gain.setValueAtTime(vol * 0.5, this.ctx.currentTime);
    }
  }

  public stopAmbient() {
    if (this.ambientSourceNode) {
      try {
        (this.ambientSourceNode as AudioBufferSourceNode).stop();
        this.ambientSourceNode.disconnect();
      } catch {
        // ignore
      }
      this.ambientSourceNode = null;
    }
    this.ambientGainNode = null;
  }
}

export const soundEngine = new SoundEngine();

export const AVAILABLE_SOUNDS: { id: string; name: string; category: 'tone' | 'voice' | 'ambient'; description: string; badge?: string }[] = [
  { id: 'radar', name: 'Wake Up Radar', category: 'tone', description: 'Clear sonar acoustic pulses', badge: 'POPULAR' },
  { id: 'cyber', name: 'Cyber Beacon', category: 'tone', description: 'Energetic modern electronic rise', badge: 'NEW' },
  { id: 'breeze', name: 'Morning Breeze', category: 'tone', description: 'Soft melodic harmonic chord cascade' },
  { id: 'birds', name: 'Forest Birds', category: 'tone', description: 'Realistic dawn chorus frequency chirp' },
  { id: 'rooster', name: 'Dawn Fanfare', category: 'tone', description: 'Crisp brass wakeup sequence' },
  { id: 'digital', name: 'Digital Alarm', category: 'tone', description: 'Classic urgent bedside clock beep', badge: 'LOUD' },
];

export const AVAILABLE_AMBIENT_SOUNDS: { id: string; name: string; icon: string; description: string }[] = [
  { id: 'ocean', name: 'Ocean Waves', icon: 'Waves', description: 'Rhythmic tidal surge' },
  { id: 'rain', name: 'Gentle Rain', icon: 'CloudRain', description: 'Soft raindrops on windowsill' },
  { id: 'campfire', name: 'Campfire', icon: 'Flame', description: 'Warm crackling embers' },
  { id: 'whitenoise', name: 'White Noise', icon: 'Wind', description: 'Continuous steady relaxation noise' },
];
