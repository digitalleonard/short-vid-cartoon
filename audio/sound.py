"""Mix the soundtrack: voice on top, effects on their cues, music ducked underneath. Every sound is synthesised here (no
downloads, no licences); a file in the project's audio/ folder can replace any of them.

  python sound.py TIMELINE.json PROJECT_DIR OUT.wav        mix a short
  python sound.py --list                                   names of the built-in effects and music moods

Target: -14 LUFS integrated, true peak <= -1 dBTP, music at least 12 dB under the voice while someone speaks.
"""
import json, os, sys
import numpy as np
from scipy import signal
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from loudness import SR, integrated, momentary_max, stereo, true_peak, write_wav
from voice_prep import read
R = lambda seed: np.random.default_rng(seed)
T = lambda d: np.arange(int(d * SR)) / SR
def env(t, a, d): return np.minimum(1, t / max(a, 1e-4)) * np.exp(-np.maximum(0, t - a) / d)
def bp(x, lo, hi, o=2): return signal.sosfilt(signal.butter(o, [lo, hi], "bandpass", fs=SR, output="sos"), x)
def lp(x, f, o=2): return signal.sosfilt(signal.butter(o, f, fs=SR, output="sos"), x)
def noise(n, r): return r.standard_normal(n)
def sweep(t, f0, f1, d): return np.sin(2 * np.pi * np.cumsum(f0 * (f1 / f0) ** np.clip(t / d, 0, 1)) / SR)
def bell(f, d, parts=((1, 1), (2.76, 0.5), (5.4, 0.22))): t = T(d); return sum(a * np.sin(2 * np.pi * f * k * t) * np.exp(-t * k * 3.2 / d) for k, a in parts) * np.minimum(1, t / 0.002)
def step(r, f=110, g=0.12, lo=300, hi=2600): t = T(g); return 0.7 * np.sin(2 * np.pi * f * np.exp(-t * 9) * t) * env(t, 0.002, 0.03) + 0.35 * bp(noise(len(t), r), lo, hi) * env(t, 0.002, 0.025)
def seq(parts, d): y = np.zeros(int(d * SR)); [y.__setitem__(slice(int(o * SR), min(len(y), int(o * SR) + len(p))), y[int(o * SR) : int(o * SR) + len(p)] + p[: max(0, len(y) - int(o * SR))]) for o, p in parts if int(o * SR) < len(y)]; return y
def whoosh(r, d=0.45, lo=350, hi=3200): t = T(d); e = np.sin(np.pi * t / d) ** 2; n = noise(len(t), r); return bp(n, lo, hi * 0.5) * e * (1 - t / d) + bp(n, lo * 2.5, hi) * e * (t / d)
def crowd(r, d, up=True): t = T(d); y = np.zeros(len(t)); [y.__iadd__(sum(np.sin(2 * np.pi * (f := r.uniform(210, 520)) * k * t + 3 * np.sin(2 * np.pi * r.uniform(4, 6) * t)) / k**1.6 for k in (1, 2, 3)) * np.clip((t - r.uniform(0, 0.25)) * 6, 0, 1)) for _ in range(16)]; return (bp(y, 400, 3200) * 0.05 + 0.02 * bp(noise(len(t), r), 900, 4000)) * np.sin(np.pi * np.clip(t / d, 0, 1)) ** 0.5
def ambience(kind, d, r):
    t = T(d); n = noise(len(t), r); slow = 0.7 + 0.3 * np.sin(2 * np.pi * 0.13 * t + 1)
    if kind == "wind": return lp(n, 420) * slow
    if kind == "rain": return bp(n, 900, 7000) * 0.6 + lp(n, 300) * 0.3
    if kind == "waves": return bp(n, 120, 1500) * (0.25 + 0.75 * np.sin(2 * np.pi * 0.11 * t) ** 2)
    if kind == "birds":
        y = lp(n, 300) * 0.12
        for _ in range(int(d * 1.6)):
            o = r.uniform(0, max(0.1, d - 0.5)); f = r.uniform(2400, 4300); q = [(o + i * 0.09, sweep(T(0.07), f, f * r.uniform(1.1, 1.4), 0.07) * np.hanning(int(0.07 * SR)) * 0.16) for i in range(r.integers(2, 5))]; y += seq(q, d)[: len(y)]
        return y
    if kind == "crickets": return np.sin(2 * np.pi * 4300 * t) * (np.sin(2 * np.pi * 17 * t) > 0.3) * (np.sin(2 * np.pi * 0.9 * t) > -0.2) * 0.12 + lp(n, 250) * 0.15
    if kind == "city": return lp(n, 240) * 0.9 + bp(n, 300, 900) * 0.12 * slow
    if kind == "market": return lp(n, 260) * 0.3 + bp(n, 350, 1700) * 0.22 * (0.6 + 0.4 * np.abs(np.sin(2 * np.pi * 2.7 * t + np.sin(t)))) 
    if kind == "room": return lp(n, 180) * 0.5
    if kind == "machines": return lp(n, 200) * 0.5 + np.sin(2 * np.pi * 58 * t) * 0.3 + bp(n, 500, 1500) * 0.15 * (np.sin(2 * np.pi * 2.2 * t) > 0.6)
    return lp(n, 200) * 0.3
AMB = ["wind", "rain", "waves", "birds", "crickets", "city", "market", "room", "machines"]
SFX = {
 "whoosh": lambda r: whoosh(r), "whip": lambda r: whoosh(r, 0.28, 600, 6000), "pop": lambda r: sweep(T(0.09), 320, 950, 0.07) * env(T(0.09), 0.002, 0.025), "bubble": lambda r: seq([(i * 0.07, sweep(T(0.08), 300 + 90 * i, 700 + 160 * i, 0.07) * env(T(0.08), 0.004, 0.025)) for i in range(4)], 0.45),
 "ding": lambda r: bell(1320, 1.1), "chime": lambda r: seq([(i * 0.075, bell(f, 1.1) * 0.6) for i, f in enumerate((1047, 1319, 1568, 2093))], 1.5), "sparkle": lambda r: seq([(i * 0.05, bell(r.uniform(1900, 4200), 0.5) * 0.35) for i in range(11)], 1.1), "tada": lambda r: seq([(0, sum(np.sign(np.sin(2 * np.pi * f * T(0.14))) for f in (523, 659, 784)) * 0.12), (0.17, sum(lp(np.sign(np.sin(2 * np.pi * f * T(0.8))), 2600) for f in (523, 659, 784, 1047)) * 0.14 * np.exp(-T(0.8) * 3.2))], 1.0),
 "coin": lambda r: seq([(0, bell(1976, 0.12) * 0.6), (0.07, bell(2637, 0.6) * 0.8)], 0.7), "cash_register": lambda r: seq([(0, step(r, 160, 0.1, 800, 5000)), (0.1, bell(2093, 0.9)), (0.14, bell(2637, 0.8) * 0.6)], 1.1), "thud": lambda r: step(r, 85, 0.35, 80, 600) * 1.5, "impact": lambda r: seq([(0, step(r, 60, 0.6, 60, 900) * 1.8), (0, bp(noise(int(0.2 * SR), r), 1000, 6000) * env(T(0.2), 0.001, 0.04) * 0.5)], 0.7), "bonk": lambda r: np.sin(2 * np.pi * 420 * T(0.3) * np.exp(-T(0.3) * 1.2)) * env(T(0.3), 0.001, 0.06) + step(r, 200, 0.3) * 0.5, "boing": lambda r: np.sin(2 * np.pi * np.cumsum(190 + 120 * T(0.7) + 70 * np.sin(2 * np.pi * 13 * T(0.7)) * np.exp(-T(0.7) * 3)) / SR) * env(T(0.7), 0.004, 0.22),
 "footstep": lambda r: step(r, r.uniform(95, 130)), "jump": lambda r: sweep(T(0.22), 260, 720, 0.2) * env(T(0.22), 0.01, 0.1) * 0.7, "land": lambda r: step(r, 80, 0.2, 100, 900) * 1.2, "slide_up": lambda r: sweep(T(0.5), 300, 1250, 0.45) * np.hanning(int(0.5 * SR)) * 0.6, "slide_down": lambda r: sweep(T(0.6), 1100, 220, 0.55) * np.hanning(int(0.6 * SR)) * 0.6, "wah_wah": lambda r: seq([(i * 0.28, lp(np.sign(np.sin(2 * np.pi * np.cumsum(np.full(int((0.55 if i == 3 else 0.25) * SR), f) * (1 + 0.02 * np.sin(2 * np.pi * 6 * T(0.55 if i == 3 else 0.25)))) / SR)), 900) * np.hanning(int((0.55 if i == 3 else 0.25) * SR)) * 0.5) for i, f in enumerate((311, 294, 277, 247))], 1.45),
 "gasp": lambda r: bp(noise(int(0.4 * SR), r), 900, 4500) * np.linspace(0, 1, int(0.4 * SR)) ** 1.5 * np.exp(-np.maximum(0, T(0.4) - 0.33) * 60), "cheer": lambda r: crowd(r, 2.0), "applause": lambda r: seq([(r.uniform(0, 1.8), bp(noise(int(0.03 * SR), r), 900, 5000) * env(T(0.03), 0.001, 0.007) * r.uniform(0.2, 0.6)) for _ in range(170)], 2.0), "laugh": lambda r: seq([(i * 0.17, lp(signal.sawtooth(2 * np.pi * np.cumsum(np.linspace(300 - i * 9, 230 - i * 9, int(0.12 * SR))) / SR), 1600) * np.hanning(int(0.12 * SR)) * 0.5) for i in range(6)], 1.1),
 "bite": lambda r: seq([(i * 0.05, bp(noise(int(0.04 * SR), r), 1200, 7000) * env(T(0.04), 0.001, 0.012) * r.uniform(0.5, 1)) for i in range(5)], 0.4), "chew": lambda r: seq([(i * 0.2, bp(noise(int(0.08 * SR), r), 500, 2500) * np.hanning(int(0.08 * SR)) * 0.5) for i in range(5)], 1.0), "pour": lambda r: bp(noise(int(1.2 * SR), r), 700, 4200) * np.hanning(int(1.2 * SR)) * (0.7 + 0.3 * np.sin(2 * np.pi * 23 * T(1.2))), "splash": lambda r: bp(noise(int(0.8 * SR), r), 500, 6000) * env(T(0.8), 0.01, 0.18), "dig": lambda r: seq([(0, bp(noise(int(0.2 * SR), r), 500, 3500) * np.hanning(int(0.2 * SR))), (0.22, step(r, 90, 0.15))], 0.45), "pat": lambda r: step(r, 140, 0.1, 200, 1200),
 "door": lambda r: seq([(0, signal.sawtooth(2 * np.pi * np.cumsum(90 + 60 * np.sin(9 * T(0.45))) / SR) * np.hanning(int(0.45 * SR)) * 0.2), (0.45, step(r, 75, 0.25, 100, 1500) * 1.4)], 0.75), "knock": lambda r: seq([(i * 0.17, step(r, 210, 0.1, 400, 2200)) for i in range(3)], 0.6), "bell": lambda r: bell(880, 1.8), "alarm": lambda r: np.sign(np.sin(2 * np.pi * 980 * T(1.0))) * (np.sin(2 * np.pi * 9 * T(1.0)) > 0) * 0.3, "phone": lambda r: (np.sin(2 * np.pi * 1200 * T(0.9)) + np.sin(2 * np.pi * 1500 * T(0.9))) * (np.sin(2 * np.pi * 14 * T(0.9)) > -0.3) * 0.3, "typing": lambda r: seq([(i * 0.09 + r.uniform(0, 0.03), bp(noise(int(0.02 * SR), r), 1500, 7000) * env(T(0.02), 0.001, 0.005) * r.uniform(0.4, 0.9)) for i in range(12)], 1.2), "heartbeat": lambda r: seq([(o, step(r, 55, 0.2, 40, 160) * g * 1.4) for o, g in ((0, 1), (0.2, 0.7), (0.85, 1), (1.05, 0.7))], 1.4), "thunder": lambda r: lp(noise(int(2.4 * SR), r), 190) * env(T(2.4), 0.03, 0.7) * (0.8 + 0.2 * np.sin(2 * np.pi * 7 * T(2.4))) * 2, "car": lambda r: lp(signal.sawtooth(2 * np.pi * np.cumsum(70 + 45 * np.sin(np.pi * T(1.6) / 1.6)) / SR) + 0.6 * noise(int(1.6 * SR), r), 700) * np.sin(np.pi * T(1.6) / 1.6) ** 2 * 0.7, "horn": lambda r: lp(np.sign(np.sin(2 * np.pi * 392 * T(0.45))) + np.sign(np.sin(2 * np.pi * 494 * T(0.45))), 2200) * np.minimum(1, (0.45 - T(0.45)) * 30) * 0.3, "cluck": lambda r: seq([(i * 0.16, sweep(T(0.09), 520, 900, 0.05) * np.hanning(int(0.09 * SR)) * 0.6) for i in range(4)], 0.75), "moo": lambda r: lp(signal.sawtooth(2 * np.pi * np.cumsum(150 + 35 * np.sin(np.pi * T(1.1) / 1.1)) / SR), 800) * np.sin(np.pi * T(1.1) / 1.1) ** 0.6 * 0.5, "grow": lambda r: seq([(0, sweep(T(1.1), 220, 880, 1.05) * np.hanning(int(1.1 * SR)) * 0.35)] + [(0.1 + i * 0.1, bell(700 * 1.12**i, 0.5) * 0.3) for i in range(9)], 1.5), "riser": lambda r: (bp(noise(int(1.2 * SR), r), 500, 5000) * 0.5 + sweep(T(1.2), 150, 900, 1.2) * 0.3) * (T(1.2) / 1.2) ** 2,
}
MOODS = {"warm": (92, 60, [[0, 4, 7], [9, 12, 16], [5, 9, 12], [7, 11, 14]]), "playful": (116, 60, [[0, 4, 7], [5, 9, 12], [0, 4, 7], [7, 11, 14]]), "sad": (70, 57, [[0, 3, 7], [8, 12, 15], [3, 7, 10], [10, 14, 17]]), "tense": (100, 52, [[0, 3, 7], [1, 5, 8], [0, 3, 7], [11, 14, 17]]), "epic": (96, 50, [[0, 3, 7], [8, 12, 15], [3, 7, 10], [10, 14, 17]]), "mystery": (80, 55, [[0, 3, 6], [0, 3, 7], [8, 11, 15], [7, 11, 14]]), "afro": (104, 62, [[0, 4, 7], [5, 9, 12], [7, 11, 14], [5, 9, 12]])}
def music(mood, d, seed):
    bpm, root, ch = MOODS[mood]; r = R(seed); b = 60 / bpm; y = np.zeros(int((d + 3) * SR)); f = lambda n: 440 * 2 ** ((n - 69) / 12)
    def put(x, t, g=1.0): i = int(t * SR); j = min(len(y), i + len(x)); y[i:j] += x[: j - i] * g if j > i else 0
    pluck = lambda n, l=0.9: sum(np.sin(2 * np.pi * f(n) * k * T(l)) / k**2.1 for k in (1, 2, 3, 4)) * env(T(l), 0.004, l * 0.22); bars = int(d / (4 * b)) + 1; scale = [0, 2, 4, 7, 9] if mood in ("warm", "playful", "afro") else [0, 3, 5, 7, 10]
    for k in range(bars):
        c = ch[k % 4]; t0 = k * 4 * b; t = T(4 * b + 0.4); e = np.minimum(1, t / 0.25) * np.minimum(1, (t[-1] - t) / 0.4)
        put(sum(np.sin(2 * np.pi * f(root + n) * t + 0.3 * np.sin(2 * np.pi * 4.6 * t)) + 0.35 * np.sin(2 * np.pi * f(root + n) * 2.003 * t) for n in c) * e, t0, 0.055)
        for q in ([0, 2] if mood in ("warm", "sad", "mystery") else [0, 1.5, 2, 3]): put(sum(np.sin(2 * np.pi * f(root - 12 + c[0] % 12) * h * T(0.7)) / h**1.8 for h in (1, 2)) * env(T(0.7), 0.01, 0.25), t0 + q * b, 0.2)
        for q in range(8):
            if mood in ("tense", "epic") or r.random() < 0.72: put(pluck(root + 12 + (c[q % 3] if q % 2 == 0 or r.random() < 0.5 else scale[r.integers(5)])), t0 + q * b / 2 + (0.02 if q % 2 else 0), 0.13 if q % 2 == 0 else 0.09)
        if mood in ("playful", "afro", "epic", "tense"):
            for q, v in {"afro": [(0, 1), (0.75, 0.5), (1.5, 0.8), (2.5, 0.6), (3, 1), (3.5, 0.5)], "playful": [(0, 1), (2, 1)], "epic": [(0, 1.3), (1.5, 0.7), (2, 1.1), (3.5, 0.8)], "tense": [(i / 2, 0.55) for i in range(8)]}[mood]: put(np.sin(2 * np.pi * 95 * np.exp(-T(0.25) * 8) * T(0.25)) * env(T(0.25), 0.002, 0.07), t0 + q * b, 0.26 * v)
            for q in range(8): put(signal.sosfilt(signal.butter(2, 6000, "highpass", fs=SR, output="sos"), noise(int(0.05 * SR), r)) * env(T(0.05), 0.001, 0.012), t0 + q * b / 2, 0.05 if q % 2 else 0.025)
    y = y[: int(d * SR)]; n = int(0.04 * SR); wet = np.zeros_like(y); [wet.__iadd__(np.concatenate([np.zeros(int(o * SR)), y])[: len(y)] * g) for o, g in ((0.11, 0.22), (0.23, 0.14), (0.37, 0.08))]; L, Rr = y + wet, y + np.roll(wet, n); fade = np.minimum(1, np.minimum(T(d)[: len(y)] / 0.4, (d - T(d)[: len(y)]) / 0.7)); return np.stack([L, Rr]) * np.clip(fade, 0, 1)

def fit(x, lufs): return x * 10 ** ((lufs - momentary_max(stereo(x))) / 20)
def load(name, seed, base, dur=None):
    for e in (".wav", ".mp3"):
        for p in (os.path.join(base, name + e), os.path.join(base, name) if name.endswith(e) else ""):
            if p and os.path.exists(p): return read(p)
    if name in SFX: return stereo(SFX[name](R(seed)))
    if name in AMB: return stereo(ambience(name, dur or 4, R(seed)))
    sys.exit(f'Unknown sound "{name}". Built in: {", ".join(list(SFX) + AMB)}. Or put {name}.wav in the project\'s audio/ folder.')

def main():
    if "--list" in sys.argv: print("effects:", ", ".join(SFX)); print("ambience:", ", ".join(AMB)); print("music moods:", ", ".join(MOODS)); return
    if len(sys.argv) != 4: sys.exit(__doc__)
    tl = json.load(open(sys.argv[1])); base = os.path.join(sys.argv[2], "audio"); P = json.load(open(os.path.join(sys.argv[2], "project.json"))); d = tl["duration"]; N = int(round(d * SR)); voice = np.zeros((2, N)); vp = os.path.join(base, "voice.wav")
    if os.path.exists(vp): v = read(vp)[:, :N]; voice[:, : v.shape[1]] = v
    speak = np.zeros(N)
    for w in tl["words"]: speak[int(max(0, w["start"] - 0.12) * SR) : int((w["end"] + 0.22) * SR)] = 1
    k = int(0.18 * SR); speak = signal.fftconvolve(speak, np.hanning(k) / np.hanning(k).sum(), "same").clip(0, 1)
    fx = np.zeros((2, N)); amb = np.zeros((2, N)); log = []
    for s in tl["scenes"]:
        for i, c in enumerate(s["sfx"]):
            isamb = c["sound"] in AMB; dur = c.get("dur") or (s["end"] - c["t"] if isamb else None); x = load(c["sound"], int(tl["seed"]) * 100 + s["index"] * 17 + i, base, dur); x = fit(x, (-36 if isamb else -21) + c.get("gain", 0)); j = int(c["t"] * SR)
            if isamb: f = min(int(0.3 * SR), x.shape[1] // 2); x[:, :f] *= np.linspace(0, 1, f); x[:, -f:] *= np.linspace(1, 0, f)
            m = min(N - j, x.shape[1])
            if m > 0 and j >= 0: (amb if isamb else fx)[:, j : j + m] += x[:, :m]
            log.append({"t": round(c["t"], 2), "sound": c["sound"], "scene": s["id"]})
    mus = np.zeros((2, N)); M = P.get("music")
    if M:
        if M.get("file"): x = read(os.path.join(base, M["file"])); reps = int(np.ceil(N / x.shape[1])); mus = np.tile(x, reps)[:, :N]
        elif M.get("mood") not in MOODS: sys.exit(f'Unknown music mood "{M.get("mood")}". Known: {", ".join(MOODS)}')
        else: m = music(M["mood"], d, tl["seed"]); mus[:, : m.shape[1]] = m[:, :N]
        mus = mus * 10 ** ((-25 + M.get("gain_db", 0) - integrated(mus)) / 20)
    fxd = fx * (1 - 0.45 * speak); bed = (mus * (1 - 0.55 * speak)) + amb * (1 - 0.3 * speak); rms = lambda x, w: 10 * np.log10(np.sum(np.mean(x, 0) ** 2 * w) / max(1, w.sum()) + 1e-12); on = (speak > 0.9).astype(float); margin = rms(voice, on) - rms(bed, on) if on.any() and np.any(voice) else 99.0
    if margin < 12: bed *= 10 ** ((margin - 12) / 20); margin = 12.0
    mix = voice + fxd + bed; 
    if np.any(mix): mix *= 10 ** ((-14 - integrated(mix)) / 20)
    for _ in range(3): # look-ahead limiter, then make up the loudness it cost
        pk = np.max(np.abs(mix), 0); n = int(0.003 * SR); pk = np.maximum.reduce([np.roll(pk, s) for s in range(-n, n + 1, 16)]); g = np.minimum(1, 0.82 / np.maximum(pk, 1e-9)); g = np.minimum(signal.sosfiltfilt(signal.butter(1, 90, fs=SR, output="sos"), g), 1); mix = np.clip(mix * g, -0.84, 0.84); L = integrated(mix)
        if abs(L + 14) < 0.3: break
        mix *= 10 ** ((-14 - L) / 20)
    mix = np.clip(mix, -0.86, 0.86); write_wav(sys.argv[3], mix); rep = {"lufs": round(float(integrated(mix)), 2), "true_peak_db": round(float(true_peak(mix)), 2), "voice_over_bed_db": round(float(margin), 1), "duration": round(d, 3), "cues": log}; json.dump(rep, open(os.path.join(base, "mix_report.json"), "w"), indent=1); print(json.dumps({k: v for k, v in rep.items() if k != "cues"}), f"{len(log)} sound cues")

if __name__ == "__main__": main()
