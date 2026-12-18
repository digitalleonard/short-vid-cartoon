"""Is the sound in the finished video where the timeline says? Compares the MP4's own audio with the mix it should contain,
and the words with the recorded voice. Usage: audio_sync.py VIDEO.mp4 PROJECT_DIR  -> JSON"""
import json, os, sys
import numpy as np
from scipy import signal
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "audio"))
from loudness import SR, integrated, true_peak
from voice_prep import read

def lag(a, b):
    e = lambda x: signal.resample_poly(np.abs(x.mean(0)), 1, 48); p, q = e(a), e(b); n = min(len(p), len(q)); p, q = p[:n] - p[:n].mean(), q[:n] - q[:n].mean()
    c = signal.correlate(p, q, "full", "fft"); m = 1000; mid = n - 1; w = c[max(0, mid - m) : mid + m + 1]; k = int(np.argmax(w)) - min(m, mid); return k, float(w.max() / (np.linalg.norm(p) * np.linalg.norm(q) + 1e-9))

def main():
    vid, d = sys.argv[1:3]; out = []; mixp = os.path.join(d, "audio", "mix.wav"); tl = json.load(open(os.path.join(d, "checks", "timeline.json"))); fr = 1000 / tl["fps"]
    add = lambda i, t, s, m, h="": out.append({"id": i, "title": t, "status": s, "measured": m, "hint": h})
    try: a = read(vid)
    except (Exception, SystemExit): a = None
    if a is None or not np.any(a): add("audio_sync", "Audio sync", "fail", "the video has no sound", "run npm run mix, then render again"); print(json.dumps(out)); return
    b = read(mixp); k, r = lag(a, b); ok = abs(k) <= fr * 1.5 and r > 0.9; add("audio_sync", "Audio sync", "pass" if ok else "fail", f"soundtrack offset {k} ms (one frame is {fr:.0f} ms), match {r:.2f}", "render again; do not edit the MP4's audio by hand")
    v = read(os.path.join(d, "audio", "voice.wav")).mean(0); hop = SR // 100; e = np.sqrt(np.mean(v[: len(v) // hop * hop].reshape(-1, hop) ** 2, 1)); gate = np.percentile(e, 95) * 0.06; W = tl["words"]; hit = [np.max(e[int(w["start"] * 100) : max(int(w["start"] * 100) + 2, int(w["end"] * 100) + 1)], initial=0) > gate for w in W]; share = np.mean(hit) if hit else 0; add("word_sync", "Words line up with the recording", "pass" if share >= 0.95 else "fail", f"{sum(hit)} of {len(hit)} timed words fall on speech", "run npm run analyze again with a larger model: -- --model medium")
    L, tp = integrated(a), true_peak(a); add("loudness", "Loudness", "pass" if -16 <= L <= -12.5 and tp <= -0.3 else "fail", f"{L:.1f} LUFS, true peak {tp:.1f} dBTP (target -14, at most -0.3 after encoding)", "run npm run mix, then render again")
    m = json.load(open(os.path.join(d, "audio", "mix_report.json"))); add("music_balance", "Music stays under the voice", "pass" if m["voice_over_bed_db"] >= 11.9 else "fail", f"voice is {m['voice_over_bed_db']} dB above music and ambience", "lower music.gain_db"); print(json.dumps(out))
main()
