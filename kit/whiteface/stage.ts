// WHITE-FACED STYLE · stage: timed keys, poses in metres, actors. Pure functions of the time T (seconds).
import * as THREE from "three";
import { buildCharacter, type Env } from "../legacy/character/build";
import type { Face, Joints, Pose3, V3 } from "../legacy/character/skeleton";
import { applySiteLight } from "../legacy/character/paint";
import { blinkAt, clamp, faceChange, smooth, talk } from "../legacy/character/motion";
import { addHat, type Person } from "./people";
export type { Face, V3 }; export { clamp, smooth };
/** metres per kit unit, and the frame rate the gestures are tuned for */
export const S = 0.5, FPS = 30;
const d = (p: V3): V3 => [p[0] / S, p[1] / S, p[2] / S], lerp = (a: any, b: any, k: number): any => (Array.isArray(a) ? a.map((v, i) => v + (b[i] - v) * k) : a + (b - a) * k);

// ---------- words ----------
export interface SpokenWord { w: string; start: number; end: number; speaker?: string }
const norm = (s: string) => s.toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");
/** the recording as a clock: every time in a film should come from here */
export class Clock {
  constructor(public words: SpokenWord[], public end: number) {}
  private idx = (n: number) => { if (!this.words[n]) throw new Error(`word ${n} does not exist: the voiceover has words 0 to ${this.words.length - 1}`); return this.words[n]; };
  /** when word number n starts; add a lead such as -0.1 */
  at(n: number, off = 0) { return this.idx(n).start + off; }
  /** when word number n ends */
  after(n: number, off = 0) { return this.idx(n).end + off; }
  /** number of a spoken word: find("rats") is the first, find("rats", 2) the second */
  find(word: string, nth = 1) { const k = norm(word); let c = 0; for (let i = 0; i < this.words.length; i++) if (norm(this.words[i].w) === k && ++c === nth) return i; throw new Error(`the word "${word}"${nth > 1 ? ` (number ${nth})` : ""} is not in the voiceover`); }
  /** when a word is said: say("rats", 2, -0.1) */
  say(word: string, nth = 1, off = 0) { return this.at(this.find(word, nth), off); }
}

// ---------- timing helpers ----------
/** a value that moves: key(T, start, [time, to, seconds = 0.28], …). The time is when the move begins. */
export const key = <X extends number | number[]>(T: number, v0: X, ...ks: [number, X, number?][]): X => { let v: any = v0; for (const [t, to, dur = 0.28] of ks) { if (T <= t) break; v = lerp(v, to, smooth((T - t) / dur)); } return v; };
/** a face that changes: faces(T, F.smile, [2.1, F.shock]) */
export const faces = (T: number, f0: Face, ...ks: [number, Face][]): Face => { let a = f0, out = f0; for (const [t, b] of ks) { if (T < t) break; out = faceChange(a, b, ((T - t) * FPS) / 8); a = b; } return out; };
export const wave = (T: number, hz: number, a = 1, ph = 0) => a * Math.sin(T * hz * Math.PI * 2 + ph);
/** 0 to s with a small overshoot: for things that pop in */
export const pop = (T: number, t: number, s = 1) => { const q = clamp((T - t) / 0.22); return s * (q < 1 ? q * (1 + 0.6 * (1 - q)) : 1); };
export const bounce = (T: number, hz = 1.7, a = 0.08, ph = 0) => Math.abs(wave(T, hz, a, ph));
export const jump = (T: number, t: number, a = 0.12, dur = 0.28) => (T > t && T < t + dur ? a * Math.sin((Math.PI * (T - t)) / dur) : 0);
export const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const mix = (a: V3, b: V3, k: number): V3 => a.map((v, i) => v + (b[i] - v) * k) as V3;
/** walking on: where to be between two times, and the step bounce while moving */
export const stroll = (T: number, t: number, dur: number, from: number, to: number) => { const k = smooth((T - t) / dur); return { x: from + (to - from) * k, hop: T > t && k < 1 ? bounce(T, 2.3, 0.06) : 0 }; };
/** hands up in the air, hands hanging: s = -1 right hand, 1 left hand */
export const up = (s: number): V3 => [s * 0.34, 1.25, 0.2], down = (s: number): V3 => [s * 0.28, 0.72, 0.15];

// ---------- faces ----------
export const F = {
  smile: { eyes: "O", mouth: "smile", brows: { ang: 0.05, height: 0.03 } }, happy: { eyes: "arc", mouth: "laugh", mouthOpen: 0.95, brows: { ang: 0.12, height: 0.06 } }, smug: { eyes: "moon", lid: 0.65, mouth: "smile", brows: { ang: -0.12, height: 0.04 } }, calm: { eyes: "arc", mouth: "smile", brows: { ang: 0.05, height: 0.03 } },
  mad: { eyes: "O", mouth: "wavy", brows: { ang: -0.42, height: -0.02 } }, stern: { eyes: "moon", lid: 0.75, mouth: "line", brows: { ang: -0.3, height: 0 } }, hmm: { eyes: "O", mouth: "wavy", brows: { ang: 0.28, height: 0.06 } }, oh: { eyes: "O", mouth: "talk", talk: { w: 0.1, h: 0.12, round: 1 }, brows: { ang: 0.16, height: 0.06 } }, shock: { eyes: "O", mouth: "talk", talk: { w: 0.15, h: 0.19, round: 1, tongue: 1 }, brows: { ang: 0.3, height: 0.07 } },
  bored: { eyes: "moon", lid: 0.45, mouth: "line", brows: { ang: 0.2, height: 0.02 } }, yawn: { eyes: "line", mouth: "talk", talk: { w: 0.15, h: 0.2, round: 1, tongue: 1 }, brows: { ang: 0.25, height: 0.05 } }, sick: { eyes: "moon", lid: 0.5, mouth: "wavy", mouthScale: 0.8, brows: { ang: 0.38, height: 0.03 }, eyesY: 0.02 }, focus: { eyes: "O", mouth: "line", brows: { ang: -0.08, height: 0.03 } },
} satisfies Record<string, Face> as Record<string, Face>;

// ---------- actors ----------
/** Where a person is and what they do, in metres. Hands are relative to the feet: [side, height, forward]. */
export interface P { x: number; z?: number; /** height of the floor under them */ y?: number; hop?: number; /** body turn in radians: 0 = camera, + = towards screen right */ turn?: number; headTurn?: number; lean?: [number, number]; tilt?: number; dy?: number; hr?: V3; hl?: V3; er?: V3; el?: V3; face: Face; /** times of extra blinks */ blink?: number[]; /** ranges of word numbers this person says */ says?: [number, number][] }
export function pose(T: number, o: P, words: SpokenWord[] = []): Pose3 {
  const { x, z = 0, y = 0, turn = 0, hop = 0 } = o, br = wave(T, 0.45, 1, x * 5), f = Math.round(T * FPS), Y = y + hop, auto: number[] = []; for (let t = 1.1 + Math.abs(x) * 1.3; t < T + 1; t += 2.9) auto.push(Math.round(t * FPS)); let face = { ...o.face, blink: Math.max(o.face.blink ?? 0, blinkAt(f, o.blink ? o.blink.map((t) => Math.round(t * FPS)) : auto)) }, nod = 0;
  for (const [a, b] of o.says ?? []) if (words[a] && words[b] && T >= words[a].start - 0.1 && T < words[b].end + 0.05) { const t = talk(f, words.slice(a, b + 1).map((w) => ({ t: w.w, f0: Math.round(w.start * FPS), f1: Math.max(Math.round(w.start * FPS) + 2, Math.round(w.end * FPS)) }))); face = { ...face, mouth: "talk", talk: t.mouth }; nod = wave(T, 2.6, 0.018); }
  const at = (h: V3): V3 => d([x + h[0], Y + h[1], z + h[2]]);
  return { hips: d([x, Y + 0.6, z]), footR: { p: d([x - 0.13, Y + 0.017, z]), heading: turn - 0.5 }, footL: { p: d([x + 0.13, Y + 0.017, z + 0.03]), heading: turn + 0.5 }, turn, lean: [(o.lean?.[0] ?? 0) + 0.008 * br, (o.lean?.[1] ?? 0) + 0.012 * br], bend: [0.02, 0.01 * br],
    head: { turn: o.headTurn ?? turn, tilt: (o.tilt ?? 0) + 0.012 * br, dy: (o.dy ?? 0) + 0.01 * br + nod }, handR: at(o.hr ?? [-0.3, 0.64 + 0.006 * br, 0.1]), handL: at(o.hl ?? [0.3, 0.64 + 0.006 * br, 0.1]), elbowPoleR: o.er ?? [-1, -0.5, -0.2], elbowPoleL: o.el ?? [1, -0.5, -0.2], face };
}
/** where the hands really ended up, so a prop can be put in them */
export interface Hands { R: V3; L: V3; head: V3 }
const KEY = new THREE.Vector3(-0.35, 0.75, 0.6).normalize().toArray() as V3, SITE = { color: "#FFF3DC", ambient: "#F3EEFF" };
export function actor(g0: THREE.Group, who: Person, o: P, T: number, cam: V3, words: SpokenWord[], shadow = "#3f221b"): { g: THREE.Group } & Hands {
  const p = pose(T, o, words), g = buildCharacter(p, who.style, { cam: d(cam), light: KEY, ground: (o.y ?? 0) / S, shadow, shadowStrength: 0.5 } as Env), jt = g.userData.joints as Joints; addHat(g, p, who, KEY); applySiteLight(g, SITE); g0.add(g);
  const m = (v: THREE.Vector3): V3 => [v.x * S, v.y * S, v.z * S]; return { g, R: m(jt.handR), L: m(jt.handL), head: m(jt.head) };
}

// ---------- what a film is ----------
/** Everything on set that can be posed. A set may offer its own controls in userData. */
export interface Shot {
  id: string; /** second it starts; take it from the clock */ t: number; set: string;
  /** camera position and target at the start, then at the end of the shot */ cam: [V3, V3, V3, V3];
  /** one line for the storyboard: what we see */ note: string;
  /** sounds: [second, name, gain in dB, seconds it lasts (for ambience)] */ sfx?: [number, string, number?, number?][];
  who: (T: number) => [Person, P][]; props?: (T: number, Q: any, hands: Hands[], set: any) => void; shadow?: string;
}
export interface Film { people: Record<string, Person>; places: Record<string, (scene: THREE.Scene) => THREE.Group>; props?: (k: import("./props").PropKit) => any; shots: (c: Clock) => Shot[]; sky?: string }
