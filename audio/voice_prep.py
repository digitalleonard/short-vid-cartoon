"""Inspect and prepare a voiceover. The recording is the timing source of truth: nothing is cut, stretched or re-ordered.

  python voice_prep.py IN.(mp3|wav|m4a) OUT_DIR

Writes OUT_DIR/voice.wav (48 kHz, rumble removed, evenly loud) and OUT_DIR/voice_report.json with the original's
duration, loudness, noise floor, clipping and pauses, plus plain-language notes about problems worth knowing.
"""
import json, os, sys
import numpy as np
from scipy import signal
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from loudness import SR, integrated, read_audio, stereo, true_peak, write_wav

TARGET = -16.0

def envelope(m, hop=0.01):
    n = int(SR * hop); k = len(m) // n
    return np.sqrt(np.mean(m[: k * n].reshape(k, n) ** 2, axis=1) + 1e-12), hop

def read(path):
    r = read_audio(path, SR)
    x = r[0] if isinstance(r, tuple) else r
    return stereo(x)

def main():
    if len(sys.argv) != 3: sys.exit(__doc__)
    src, out = sys.argv[1:]
    if not os.path.exists(src): sys.exit(f"No audio file at {src}. Give the path to an MP3 or WAV.")
    try: x = read(src)
    except (Exception, SystemExit) as e: sys.exit(f"Could not read {src} as audio ({e}). Export it again as WAV or MP3.")
    m = x.mean(axis=0); dur = len(m) / SR
    if dur < 1: sys.exit(f"The recording is only {dur:.2f} s long.")
    env, hop = envelope(m); e = 20 * np.log10(env); speech = np.percentile(e, 90); floor = np.percentile(e, 5)
    if speech < -60: sys.exit("The recording is silent or almost silent. Check the export.")
    clipped = float(np.mean(np.abs(x) >= 0.999)); lufs = float(integrated(x)); gate = max(floor + 8, speech - 32)
    quiet = e < gate; pauses = []; i = 0
    while i < len(quiet):
        if quiet[i]:
            j = i
            while j < len(quiet) and quiet[j]: j += 1
            if (j - i) * hop >= 0.35: pauses.append([round(i * hop, 2), round(j * hop, 2)])
            i = j
        else: i += 1
    notes = []
    if clipped > 2e-5: notes.append(f"Clipped peaks in {clipped * 100:.3f}% of samples: may sound harsh. A cleaner take would help.")
    if speech - floor < 22: notes.append(f"Noisy background: speech is only {speech - floor:.0f} dB above the noise floor.")
    if lufs < -30: notes.append("Recorded very quietly; raising the level also raises the noise.")
    for a, b in pauses:
        if b - a > 1.5 and a > 0.05 and b < dur - 0.05: notes.append(f"Long pause {a}-{b} s. Kept as recorded: the storyboard should give it visual action.")
    sos = signal.butter(2, 70, "highpass", fs=SR, output="sos"); y = signal.sosfiltfilt(sos, x, axis=1)
    g = 10 ** ((TARGET - integrated(y)) / 20); y = y * g
    # gentle peak limiter, zero latency so words stay where they were
    pk = np.max(np.abs(y), axis=0); n = int(0.004 * SR); pk = np.maximum.reduce([np.roll(pk, s) for s in range(-n, n + 1, 24)]); gr = np.minimum(1, 0.79 / np.maximum(pk, 1e-9)); gr = signal.sosfiltfilt(signal.butter(1, 60, fs=SR, output="sos"), gr); y = np.clip(y * np.minimum(gr, 1), -0.89, 0.89)
    os.makedirs(out, exist_ok=True); write_wav(os.path.join(out, "voice.wav"), y)
    rep = {"source": os.path.basename(src), "duration": round(dur, 3), "input_lufs": round(lufs, 1), "output_lufs": round(float(integrated(y)), 1), "true_peak_db": round(float(true_peak(y)), 1), "noise_floor_db": round(float(floor), 1), "speech_to_noise_db": round(float(speech - floor), 1), "clipped_share": clipped, "pauses": pauses, "notes": notes, "timing_changed": False}
    json.dump(rep, open(os.path.join(out, "voice_report.json"), "w"), indent=1); print(json.dumps(rep, indent=1))

if __name__ == "__main__": main()
