// SHORT · the whole video as one Remotion composition: every scene, every cut, captions and the mixed soundtrack.
import React, { useMemo } from "react";
import { AbsoluteFill, Audio, staticFile } from "remotion";
import { Frame, Director } from "./Frame";
import { Renderer3D } from "./renderer";
import { Stage } from "../scene/stage";
import { Timeline } from "../scene/types";
import { chunks, drawCaptions } from "./captions";
import { smooth } from "../util";
export class ShortDirector implements Director { private stages = new Map<number, Stage>(); private tmp: HTMLCanvasElement | null = null; private cap; constructor(private tl: Timeline, private R: Renderer3D) { this.cap = chunks(tl); }
  stage(i: number) { let s = this.stages.get(i); if (!s) { if (this.stages.size > 2) { const far = [...this.stages.keys()].sort((a, b) => Math.abs(b - i) - Math.abs(a - i))[0]; this.stages.get(far)!.dispose(); this.stages.delete(far); } s = new Stage(this.tl.scenes[i], this.tl); s.bake(this.R.gl); this.stages.set(i, s); } return s; }
  private shot(i: number, t: number) { const s = this.stage(i); s.update(t); return this.R.render(s.scene3, s.camera, s.light.preset.exposure); }
  draw(g: CanvasRenderingContext2D, r: Renderer3D, frame: number, W: number, H: number) { const S = this.tl.scenes, t = frame / this.tl.fps; let i = 0; for (let k = 0; k < S.length; k++) if (t >= S[k].start - 1e-6) i = k; let b = -1; for (const k of [i, i + 1]) if (S[k] && S[k].transition.dur > 0 && Math.abs(t - S[k].start) < S[k].transition.dur / 2) b = k; g.globalAlpha = 1; if (b < 1) g.drawImage(this.shot(i, t), 0, 0, W, H); else this.blend(g, b, t, W, H); drawCaptions(g, this.tl, this.cap, t, W, H); }
  private blend(g: CanvasRenderingContext2D, b: number, t: number, W: number, H: number) { const { type, dur } = this.tl.scenes[b].transition, q = (t - this.tl.scenes[b].start) / dur + 0.5, one = (i: number) => { if (!this.tmp) { this.tmp = document.createElement("canvas"); this.tmp.width = W; this.tmp.height = H; } const c = this.tmp.getContext("2d")!; c.drawImage(this.shot(i, t), 0, 0, W, H); return this.tmp; };
    if (type === "crossfade") { g.drawImage(one(b - 1), 0, 0); g.globalAlpha = smooth(q); g.drawImage(one(b), 0, 0); g.globalAlpha = 1; } else if (type === "dip") { g.drawImage(one(q < 0.5 ? b - 1 : b), 0, 0); g.fillStyle = `rgba(12,8,14,${1 - Math.abs(q - 0.5) * 2})`; g.fillRect(0, 0, W, H); } else if (type === "slide") { const e = smooth(q); g.drawImage(one(b - 1), -W * 0.3 * e, 0); g.drawImage(one(b), W * (1 - e), 0); }
    else if (type === "whip") { const e = smooth(q), A = q < 0.5, im = one(A ? b - 1 : b), x = A ? -W * e * 0.9 : W * (1 - e) * 0.9, n = 10, s = W * 0.3 * Math.sin(Math.PI * q); for (let k = 0; k < n; k++) { g.globalAlpha = 1 / (k + 1); const o = x + s * (k / (n - 1) - 0.5); g.drawImage(im, o, 0); g.drawImage(im, o + (o > 0 ? -W : W), 0); } g.globalAlpha = 1; }
    else { const A = q < 0.5, r = Math.hypot(W, H) * 0.52 * smooth(Math.abs(q - 0.5) * 2); g.fillStyle = "#140c16"; g.fillRect(0, 0, W, H); g.save(); g.beginPath(); g.arc(W / 2, H * 0.45, Math.max(0.1, r), 0, 7); g.clip(); g.drawImage(one(A ? b - 1 : b), 0, 0); g.restore(); } } }
export const Short: React.FC<{ timeline: Timeline }> = ({ timeline }) => { const make = useMemo(() => (r: Renderer3D) => new ShortDirector(timeline, r), [timeline]); return <AbsoluteFill><Frame make={make} quality={timeline.quality} />{timeline.audioFile ? <Audio src={staticFile(timeline.audioFile)} /> : null}</AbsoluteFill>; };
