"""Turn a transcription into everything the animation needs: words, sentences, suggested scenes, mouth shapes, loudness curve.

  python word_timing.py VOICE.wav TRANSCRIPT.json OUT.json

Mouth shapes: if Rhubarb Lip Sync is installed they come from the sound itself. Otherwise they are estimated from each
word's spelling, spread across the word's measured time and opened by the measured loudness: good cartoon speech, not
phoneme-perfect. The file says which one was used ("viseme_source").
"""
import json, os, re, shutil, subprocess, sys
import numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from voice_prep import read, SR
FPS = 60
# letter groups -> Rhubarb shapes: A closed (m b p), B teeth (s t k ee), C open (e), D wide open (a), E round (o er), F pucker (oo w), G f/v, H l
DIG = [("tch", "B"), ("sch", "B"), ("igh", "DB"), ("ough", "E"), ("oo", "F"), ("ou", "DF"), ("ow", "EF"), ("oa", "E"), ("oi", "EB"), ("oy", "EB"), ("ee", "B"), ("ea", "B"), ("ai", "CB"), ("ay", "CB"), ("au", "E"), ("aw", "E"), ("er", "E"), ("ir", "E"), ("ur", "E"), ("ar", "D"), ("or", "E"), ("th", "H"), ("sh", "F"), ("ch", "F"), ("ph", "G"), ("wh", "F"), ("qu", "BF"), ("ck", "B"), ("ng", "B")]
ONE = dict(a="D", e="C", i="C", o="E", u="C", y="B", m="A", b="A", p="A", f="G", v="G", l="H", w="F", r="E", j="F", h="C", s="B", z="B", t="B", d="B", n="B", k="B", g="B", c="B", x="B", q="B")
VOW = set("CDEF")

def shapes(w):
    w = re.sub(r"[^a-z]", "", w.lower().encode("ascii", "ignore").decode()); out = ""; i = 0
    if len(w) > 3 and w.endswith("e") and w[-2] not in "aeiou": w = w[:-1]
    while i < len(w):
        for k, v in DIG:
            if w.startswith(k, i): out += v; i += len(k); break
        else: out += ONE.get(w[i], "B"); i += 1
    r = ""
    for c in out:
        if not r or r[-1] != c: r += c
    return r or "C"

def rhubarb(voice):
    exe = shutil.which("rhubarb") or os.environ.get("RHUBARB")
    if not exe: return None
    r = subprocess.run([exe, "-f", "json", "-r", "phonetic", voice], capture_output=True, text=True)
    if r.returncode: print("Rhubarb failed, using the estimate:", r.stderr[-200:]); return None
    return [{"t": c["start"], "v": c["value"]} for c in json.loads(r.stdout)["mouthCues"]]

def main():
    if len(sys.argv) != 4: sys.exit(__doc__)
    voice, tr, out = sys.argv[1:]; T = json.load(open(tr)); x = read(voice).mean(axis=0); dur = len(x) / SR
    n = int(SR / FPS); k = len(x) // n; rms = np.sqrt(np.mean(x[: k * n].reshape(k, n) ** 2, axis=1)); db = 20 * np.log10(rms + 1e-6); hi = np.percentile(db, 95); loud = np.clip((db - (hi - 26)) / 26, 0, 1); loud = np.convolve(loud, [0.25, 0.5, 0.25], "same")
    W = [dict(w) for w in T["words"]]
    # whisper word edges drift by up to ~0.1 s: pull starts forward out of silence, and never let words overlap
    for i, w in enumerate(W):
        a = int(w["start"] * FPS); lim = min(a + int(0.22 * FPS), int((w["end"] - 0.06) * FPS))
        while a < lim and a < len(loud) and loud[a] < 0.12: a += 1
        w["start"] = round(max(w["start"], a / FPS), 3)
        b = int(w["end"] * FPS); lo = int((w["start"] + 0.08) * FPS)
        while b > lo and b < len(loud) and loud[min(b, len(loud) - 1)] < 0.08: b -= 1
        w["end"] = round(max(w["start"] + 0.05, min(dur, b / FPS if b > lo else w["end"])), 3)
        if i and w["start"] < W[i - 1]["end"]: W[i - 1]["end"] = max(W[i - 1]["start"] + 0.03, w["start"]); w["start"] = max(w["start"], W[i - 1]["end"])
        w["start"], w["end"] = round(w["start"], 3), round(max(w["end"], w["start"] + 0.03), 3)
    vis = rhubarb(voice); src = "rhubarb (measured from the sound)" if vis else "estimated from spelling, word times and loudness"
    if not vis:
        vis = [{"t": 0, "v": "X"}]
        for i, w in enumerate(W):
            s = shapes(w["w"]); d = w["end"] - w["start"]; m = max(1, int(d / 0.06))
            while len(s) > m: # too quick to see every sound: drop neutral consonants first, keep closures and vowels
                j = next((q for q in range(len(s)) if s[q] == "B"), None); j = next((q for q in range(1, len(s)) if s[q] in "CH"), len(s) - 1) if j is None else j; s = s[:j] + s[j + 1:]
            wt = [1.5 if c in VOW else 0.8 for c in s]; t = w["start"]
            for c, q in zip(s, wt): vis.append({"t": round(t, 3), "v": c}); t += d * q / sum(wt)
            nx = W[i + 1]["start"] if i + 1 < len(W) else dur + 1
            if nx - w["end"] > 0.07: vis.append({"t": w["end"], "v": "X"})
    sent = []; a = 0
    for i, w in enumerate(W):
        nx = W[i + 1]["start"] - w["end"] if i + 1 < len(W) else 9
        if re.search(r"[.!?…][\"”’']?$", w["w"]) or nx > 0.7: sent.append({"words": [a, i], "start": W[a]["start"], "end": w["end"], "text": " ".join(q["w"] for q in W[a : i + 1]), "pause_after": round(min(nx, 9), 2)}); a = i + 1
    seg = []
    for s in sent:
        if seg and seg[-1]["end"] - seg[-1]["start"] < 3.2 and s["end"] - seg[-1]["start"] < 7.5: q = seg[-1]; q["words"][1] = s["words"][1]; q["end"] = s["end"]; q["text"] += " " + s["text"]
        else: seg.append({"words": list(s["words"]), "start": s["start"], "end": s["end"], "text": s["text"]})
    json.dump({"duration": round(dur, 3), "words": W, "sentences": sent, "suggested_scenes": seg, "visemes": vis, "loud": [round(float(v), 3) for v in loud], "loudFps": FPS, "viseme_source": src, "uncertain": T.get("uncertain", []), "mismatches": T.get("mismatches", [])}, open(out, "w"), ensure_ascii=False)
    print(f"{len(W)} words, {len(sent)} sentences, {len(seg)} suggested scenes, {dur:.2f} s. Mouth shapes: {src}")

if __name__ == "__main__": main()
