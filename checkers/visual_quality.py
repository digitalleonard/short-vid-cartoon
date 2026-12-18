"""Look at the rendered file itself, every frame. Usage: visual_quality.py VIDEO.mp4 PROJECT_DIR [--test]  -> JSON
Format, frame count, black frames, one-frame flicker, sudden light changes inside a shot, frozen picture, render errors."""
import json, os, re, subprocess, sys
import numpy as np

def main():
    vid, d = sys.argv[1:3]; test = "--test" in sys.argv; tl = json.load(open(os.path.join(d, "checks", "timeline.json"))); out = []; fps = tl["fps"]
    add = lambda i, t, s, m, h="": out.append({"id": i, "title": t, "status": s, "measured": m, "hint": h})
    p = json.loads(subprocess.run(["ffprobe", "-v", "error", "-show_streams", "-show_format", "-of", "json", vid], capture_output=True, text=True).stdout or "{}"); v = next((s for s in p.get("streams", []) if s["codec_type"] == "video"), None)
    if not v: add("render_errors", "Rendering errors", "fail", "not a readable video", "render again"); print(json.dumps(out)); return
    W, H = v["width"], v["height"]; a, b = map(int, v["r_frame_rate"].split("/")); ok = (W, H) == (tl["width"], tl["height"]); asp = abs(W / H - tl["width"] / tl["height"]) < 0.01
    add("dimensions", "Video dimensions", "pass" if ok or (test and asp) else "fail", f"{W}x{H}, {v['codec_name']}, {v.get('pix_fmt')}" + (" (small test render)" if test and not ok else ""), "check width and height in project.json"); add("frame_rate", "Frame rate", "pass" if abs(a / b - fps) < 0.01 else "fail", f"{a / b:.2f} fps", "check fps in project.json"); add("codec", "H.264 MP4", "pass" if v["codec_name"] == "h264" else "fail", v["codec_name"], "render with npm run render")
    w, h = 108, 192; raw = subprocess.run(["ffmpeg", "-v", "error", "-i", vid, "-vf", f"scale={w}:{h}:flags=area", "-f", "rawvideo", "-pix_fmt", "rgb24", "-"], capture_output=True).stdout; F = np.frombuffer(raw, np.uint8).reshape(-1, h, w, 3).astype(np.float32); n = len(F); Y = F @ np.array([0.299, 0.587, 0.114], np.float32); mean = Y.mean((1, 2)); want = tl["frames"]
    add("duration", "Frames and length", "pass" if abs(n - want) <= 1 else "fail", f"{n} frames, {n / fps:.2f} s (expected {want})", "the render stopped early: render again")
    cut = set(); soft = np.zeros(n, bool)
    for s in tl["scenes"]:
        for q in s["shots"]: cut.update(round(q["t"] * fps) + k for k in (-1, 0, 1))
        tr = s["transition"]["dur"]
        if tr: soft[max(0, int((s["start"] - tr / 2) * fps) - 2) : int((s["start"] + tr / 2) * fps) + 3] = True
    black = [i for i in range(n) if mean[i] < 8 and Y[i].max() < 40 and not soft[i]]; add("black_frames", "Black frames", "fail" if black else "pass", f"{len(black)} black frames" + (f", first at {black[0] / fps:.2f} s" if black else f", darkest frame {mean.min():.0f}/255"), "look at that frame with npm run still")
    D = np.abs(np.diff(Y, axis=0)).mean((1, 2)); fl = []
    for i in range(1, n - 1): # one frame that differs from both neighbours, while the neighbours agree
        if i in cut or soft[i]: continue
        nb = np.abs(Y[i + 1] - Y[i - 1]).mean(); dv = min(D[i - 1], D[i])
        if dv > 4 and dv > 2.2 * nb: fl.append(i)
    blk = Y.reshape(n, h // 16, 16, w // 12, 12).mean((2, 4)); loc = []
    for i in range(2, n - 2):
        if i in cut or soft[i] or i - 1 in cut or i + 1 in cut: continue
        x = np.minimum(np.abs(blk[i] - blk[i - 1]), np.abs(blk[i] - blk[i + 1])); y = np.abs(blk[i + 1] - blk[i - 1]); z = np.abs(blk[i - 1] - blk[i - 2])
        if ((x > 26) & (y < 5) & (z < 5)).any(): loc.append(i)
    bad = sorted(set(fl + loc)); add("flicker", "Flickering", "fail" if len(bad) > 2 else "warn" if bad else "pass", f"{len(bad)} one-frame flashes" + (f": {', '.join(f'{i / fps:.2f}s' for i in bad[:6])}" if bad else ""), "two surfaces may overlap there: move one by 1 cm"); dm = np.abs(np.diff(mean)); jump = [i for i in range(n - 1) if dm[i] > 10 and i not in cut and i + 1 not in cut and not soft[i]]; add("lighting_changes", "Sudden lighting changes", "fail" if jump else "pass", f"biggest brightness step inside a shot {max([dm[i] for i in range(n - 1) if i not in cut and i + 1 not in cut and not soft[i]], default=0):.1f}/255", "check lights and effects at that time")
    run = best = at = 0
    for i, x in enumerate(D): run = run + 1 if x < 0.02 else 0; best, at = (run, i) if run > best else (best, at)
    add("frozen_picture", "Frozen picture", "fail" if best > fps * 1.0 else "pass", f"longest still picture {best / fps:.2f} s", f"add movement near {at / fps:.1f} s"); dark = [s["id"] for s in tl["scenes"] if np.mean(mean[int(s["start"] * fps) : max(int(s["start"] * fps) + 1, int(s["end"] * fps))]) < 24]; add("exposure", "Scenes readable on a phone", "warn" if dark else "pass", "too dark: " + ", ".join(dark) if dark else f"scene brightness {mean.min():.0f} to {mean.max():.0f}", "use a brighter light preset")
    log = os.path.join(d, "checks", "render.log"); err = [l for l in open(log, errors="ignore") if re.search(r"error|context lost|shader|exception", l, re.I) and not re.search(r"0 errors", l)] if os.path.exists(log) else []; add("render_errors", "Rendering errors", "fail" if err else "pass", err[0].strip()[:160] if err else "none in the render log", "read checks/render.log"); print(json.dumps(out))
main()
