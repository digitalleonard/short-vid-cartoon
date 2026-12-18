"""Transcribe a voiceover with a time for every word (faster-whisper, runs on this computer, no API key).

  python transcription.py VOICE.wav OUT.json [--model small] [--lang en] [--script script.txt]

With --script the approved words are used and whisper only supplies the times; every difference is listed under
"mismatches" so nobody has to guess. Without it, low-confidence words are listed under "uncertain" for the user to confirm.
The model is downloaded once on first use.
"""
import argparse, difflib, json, os, re, sys
import numpy as np
from scipy.signal import resample_poly
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from voice_prep import read
norm = lambda s: re.sub(r"[^\w]", "", s.lower())

def main():
    ap = argparse.ArgumentParser(); ap.add_argument("voice"); ap.add_argument("out"); ap.add_argument("--model", default="small"); ap.add_argument("--lang"); ap.add_argument("--script"); a = ap.parse_args()
    try: from faster_whisper import WhisperModel
    except ImportError: sys.exit("faster-whisper is not installed. Run: npm run setup")
    script = re.sub(r"\s+", " ", open(a.script, encoding="utf8").read()).strip() if a.script else None
    model = WhisperModel(a.model, device="cpu", compute_type="int8")
    segs, info = model.transcribe(resample_poly(read(a.voice).mean(axis=0), 1, 3).astype(np.float32), language=a.lang, word_timestamps=True, beam_size=5, condition_on_previous_text=False, initial_prompt=script[:600] if script else None)
    heard = [{"w": w.word.strip(), "start": round(w.start, 3), "end": round(w.end, 3), "conf": round(w.probability, 3)} for s in segs for w in (s.words or []) if norm(w.word)]
    if not heard: sys.exit("No speech was recognised in this recording.")
    out = {"language": info.language, "model": a.model, "uncertain": [], "mismatches": []}
    if script:
        W = [w for w in script.split(" ") if norm(w)]; words = []; mis = []
        for tag, i0, i1, j0, j1 in difflib.SequenceMatcher(None, [norm(w) for w in W], [norm(h["w"]) for h in heard], autojunk=False).get_opcodes():
            if tag == "equal": words += [{**heard[j], "w": W[i], "ok": True} for i, j in zip(range(i0, i1), range(j0, j1))]; continue
            mis.append({"script": " ".join(W[i0:i1]), "heard": " ".join(h["w"] for h in heard[j0:j1]), "time": heard[min(j0, len(heard) - 1)]["start"]})
            if i1 == i0: continue
            t0 = heard[j0]["start"] if j1 > j0 else (words[-1]["end"] if words else 0); t1 = heard[j1 - 1]["end"] if j1 > j0 else (heard[j0]["start"] if j0 < len(heard) else t0 + 0.2 * (i1 - i0)); L = [max(1, len(norm(w))) for w in W[i0:i1]]; s = t0
            for w, l in zip(W[i0:i1], L): e = s + (t1 - t0) * l / sum(L); words.append({"w": w, "start": round(s, 3), "end": round(e, 3), "conf": 0.5 if j1 > j0 else 0.0}); s = e
        out["mismatches"] = mis; out["missing_words"] = [w["w"] for w in words if w["conf"] == 0]
    else: words = heard
    out["uncertain"] = [{"i": i, **w} for i, w in enumerate(words) if w["conf"] < 0.55 and not w.get("ok")]; out["words"] = words
    json.dump(out, open(a.out, "w"), indent=1, ensure_ascii=False); print(f"{len(words)} words, language {info.language}, {len(out['uncertain'])} uncertain, {len(out['mismatches'])} differences from the script")

if __name__ == "__main__": main()
