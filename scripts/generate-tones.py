#!/usr/bin/env python3
"""
Generate the 6 built-in RiseUp alarm tones as loopable audio files.

Why this file exists
--------------------
The app's built-in tones (radar, cyber, breeze, birds, rooster, digital)
were previously synthesized ONLY inside the WebView with the Web Audio API
(src/utils/audio.ts). The native Android alarm service
(AlarmForegroundService) runs when the app is closed / phone locked, so it
has no WebView and no access to those tones — it fell back to the phone's
system default alarm tone. That is the tone bug: the tone you pick never
rings in the morning.

Fix: render the SAME tone patterns as real audio files, bundle them in
android/app/src/main/res/raw/, and let the native service play them with
MediaPlayer (see AlarmForegroundService.resolveToneUri).

Each file is one 1.8 second loop — the Web Audio engine repeats its tone
every 1800 ms too, so the rhythm matches the in-app preview.

Usage:
    python3 scripts/generate-tones.py          # writes WAV + MP3 into res/raw
    python3 scripts/generate-tones.py --wav-only
"""
import argparse
import math
import os
import struct
import subprocess
import wave

SR = 22050          # sample rate (Hz), mono — plenty for alarm tones
LOOP_SECONDS = 1.8  # one loop, matches the 1800 ms Web Audio repeat
OUT_DIR = os.path.join(os.path.dirname(os.path.abspath(__file__)),
                       "..", "android", "app", "src", "main", "res", "raw")

# (waveform, frequency, start_time, duration, peak_gain)
# Waveforms mirror src/utils/audio.ts synthesizeTone().
TONES = {
    "radar": [  # high-low alternating pulsing radar (sine)
        ("sine", 880, 0.00, 0.15, 0.70),
        ("sine", 1320, 0.18, 0.15, 0.70),
        ("sine", 880, 0.36, 0.15, 0.70),
        ("sine", 1320, 0.60, 0.15, 0.70),
    ],
    "digital": [  # classic triple beep (square, C6)
        ("square", 1046.5, 0.00, 0.09, 0.30),
        ("square", 1046.5, 0.14, 0.09, 0.30),
        ("square", 1046.5, 0.28, 0.09, 0.30),
        ("square", 1046.5, 0.42, 0.09, 0.30),
    ],
    "cyber": [  # sci-fi arpeggio beacon (sawtooth)
        ("sawtooth", 523.25, 0.00, 0.25, 0.30),
        ("sawtooth", 659.25, 0.12, 0.25, 0.30),
        ("sawtooth", 783.99, 0.24, 0.25, 0.30),
        ("sawtooth", 1046.50, 0.36, 0.25, 0.30),
    ],
    "breeze": [  # gentle major chords (triangle)
        ("triangle", 261.63, 0.00, 0.60, 0.40),
        ("triangle", 329.63, 0.16, 0.60, 0.40),
        ("triangle", 392.00, 0.32, 0.60, 0.40),
        ("triangle", 493.88, 0.48, 0.60, 0.40),
        ("triangle", 523.25, 0.64, 0.60, 0.40),
    ],
    "birds": [  # dawn chorus chirps (sine, glides up x1.25)
        ("chirp", 1800, 0.00, 0.09, 0.35),
        ("chirp", 2400, 0.10, 0.09, 0.35),
        ("chirp", 2200, 0.20, 0.09, 0.35),
        ("chirp", 2800, 0.30, 0.09, 0.35),
        ("chirp", 3200, 0.40, 0.09, 0.35),
    ],
    "rooster": [  # trumpet fanfare (square)
        ("square", 440.00, 0.00, 0.35, 0.25),
        ("square", 554.37, 0.14, 0.35, 0.25),
        ("square", 659.25, 0.28, 0.35, 0.25),
        ("square", 880.00, 0.42, 0.35, 0.25),
    ],
}


def wave_sample(kind: str, freq: float, t: float) -> float:
    """One oscillator sample at time t (seconds into the note)."""
    phase = 2.0 * math.pi * freq * t
    if kind == "sine":
        return math.sin(phase)
    if kind == "square":
        return 0.8 if math.sin(phase) >= 0 else -0.8
    if kind == "sawtooth":
        return 2.0 * ((freq * t) % 1.0) - 1.0
    if kind == "triangle":
        return (2.0 / math.pi) * math.asin(math.sin(phase))
    if kind == "chirp":  # sine gliding up x1.25 across the note
        f = freq * (1.0 + 0.25 * (t / 0.09))
        return math.sin(2.0 * math.pi * f * t)
    return 0.0


def envelope(t: float, dur: float) -> float:
    """Fast attack (20 ms) then exponential decay, like audio.ts."""
    if t < 0.02:
        return t / 0.02
    return math.exp(-6.0 * (t - 0.02) / max(dur - 0.02, 0.01))


def render_tone(notes) -> list:
    total = int(SR * LOOP_SECONDS)
    out = [0.0] * total
    for kind, freq, start, dur, gain in notes:
        start_i = int(start * SR)
        end_i = min(total, int((start + dur) * SR))
        for i in range(start_i, end_i):
            t = (i - start_i) / SR
            out[i] += gain * envelope(t, dur) * wave_sample(kind, freq, t)
    # Normalize peak to 0.85 so every tone is loud but never clips.
    peak = max(abs(v) for v in out) or 1.0
    scale = 0.85 / peak
    return [max(-1.0, min(1.0, v * scale)) for v in out]


def write_wav(path: str, samples: list) -> None:
    with wave.open(path, "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(SR)
        frames = b"".join(struct.pack("<h", int(v * 32767)) for v in samples)
        w.writeframes(frames)


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--wav-only", action="store_true",
                    help="Keep WAV files instead of converting to MP3")
    args = ap.parse_args()

    os.makedirs(OUT_DIR, exist_ok=True)
    for name, notes in TONES.items():
        samples = render_tone(notes)
        wav_path = os.path.join(OUT_DIR, name + ".wav")
        write_wav(wav_path, samples)
        peak = max(abs(v) for v in samples)
        print(f"{name}: {LOOP_SECONDS}s, peak {peak:.2f}, {os.path.getsize(wav_path)} bytes WAV")
        if args.wav_only:
            continue
        mp3_path = os.path.join(OUT_DIR, name + ".mp3")
        subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", wav_path,
                        "-codec:a", "libmp3lame", "-b:a", "128k", mp3_path],
                       check=True)
        os.remove(wav_path)
        print(f"   -> {name}.mp3 ({os.path.getsize(mp3_path)} bytes)")


if __name__ == "__main__":
    main()
