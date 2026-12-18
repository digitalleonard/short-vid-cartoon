"""Used by the tests. compare_captions.py NONE.png STANDARD.png WORD.png: captions may only change pixels inside the safe area."""
import subprocess, sys
import numpy as np
def load(p):
    w, h = map(int, subprocess.run(["ffprobe", "-v", "error", "-show_entries", "stream=width,height", "-of", "csv=p=0", p], capture_output=True, text=True).stdout.strip().split(","))
    return np.frombuffer(subprocess.run(["ffmpeg", "-v", "error", "-i", p, "-f", "rawvideo", "-pix_fmt", "rgb24", "-"], capture_output=True).stdout, np.uint8).reshape(h, w, 3).astype(int)
a, b, c = map(load, sys.argv[1:4]); H, W = a.shape[:2]
for n, x in (("standard", b), ("word", c)):
    ys, xs = np.where(np.abs(x - a).max(2) > 40)
    if len(ys) < 50: sys.exit(f"{n} captions did not appear")
    box = xs.min() / W, xs.max() / W, ys.min() / H, ys.max() / H
    if box[0] < 0.085 or box[1] > 0.845 or box[3] > 0.795: sys.exit(f"{n} captions leave the safe area: {box}")
    print(f"{n}: x {box[0]:.0%} to {box[1]:.0%}, down to {box[3]:.0%};", end=" ")
print("none: no text")
