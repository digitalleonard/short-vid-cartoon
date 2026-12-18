// FACE · expression presets and mouth shapes as plain numbers, so any two can be blended and speech can ride on an emotion.
import { clamp, mix } from "../util";
export interface FacePose {
  /** 0 closed, 1 normal, 1.3 wide */ lids: number; /** lower lid raised 0..1 (smiling eyes) */ squint: number; /** lid slant: + angry, - sad */ slant: number;
  browY: number; /** + inner end down (anger), - inner end up (sadness) */ browAng: number; browArch: number; /** difference left/right (doubt) */ browSkew: number;
  smile: number; open: number; wide: number; round: number; teeth: number; tongue: number; skew: number;
  pupil: number; tears: number; blush: number; gaze: [number, number];
}
export const NEUTRAL: FacePose = { lids: 1, squint: 0, slant: 0, browY: 0, browAng: 0, browArch: 0.4, browSkew: 0, smile: 0.12, open: 0, wide: 1, round: 0, teeth: 0.6, tongue: 0.5, skew: 0, pupil: 1, tears: 0, blush: 0, gaze: [0, 0] };
const E = (o: Partial<FacePose>): FacePose => ({ ...NEUTRAL, ...o });
export const EMOTIONS: Record<string, FacePose> = {
  neutral: NEUTRAL,
  happy: E({ smile: 1, open: 0.28, wide: 1.2, squint: 0.35, browY: 0.35, browArch: 0.8, teeth: 1, blush: 0.5 }),
  excited: E({ smile: 1, open: 0.75, wide: 1.25, lids: 1.25, browY: 0.9, browArch: 0.9, teeth: 1, pupil: 1.2, blush: 0.5 }),
  laughing: E({ smile: 1, open: 0.95, wide: 1.3, lids: 0.12, squint: 0.9, browY: 0.6, browArch: 1, teeth: 1, tongue: 1, blush: 0.8 }),
  proud: E({ smile: 0.8, wide: 1.1, lids: 0.7, squint: 0.2, browY: 0.5, browArch: 0.8 }),
  love: E({ smile: 0.95, open: 0.12, squint: 0.45, lids: 0.9, browY: 0.5, browAng: -0.35, pupil: 1.35, blush: 1 }),
  sad: E({ smile: -0.8, wide: 0.85, lids: 0.72, slant: -0.5, browY: 0.15, browAng: -0.9, browArch: 0.1, gaze: [0, -0.35] }),
  crying: E({ smile: -1, open: 0.5, wide: 1.1, lids: 0.35, squint: 0.5, slant: -0.6, browY: 0.1, browAng: -1, browArch: 0, tears: 1, teeth: 0.8, blush: 0.6 }),
  angry: E({ smile: -0.7, open: 0.16, wide: 1.1, lids: 0.75, slant: 0.8, browY: -0.6, browAng: 1, browArch: 0, teeth: 1, pupil: 0.85, blush: 0.3 }),
  surprised: E({ smile: 0, open: 0.8, wide: 0.75, round: 0.8, lids: 1.35, browY: 1.2, browArch: 1, teeth: 0.2, pupil: 0.75 }),
  scared: E({ smile: -0.6, open: 0.45, wide: 1.2, lids: 1.35, slant: -0.3, browY: 0.8, browAng: -0.9, teeth: 1, pupil: 0.6 }),
  confused: E({ smile: -0.25, wide: 0.75, skew: 0.5, lids: 0.95, browY: 0.2, browAng: 0.1, browSkew: 0.9, browArch: 0.6, gaze: [0.2, 0.25] }),
  thinking: E({ smile: -0.1, wide: 0.7, skew: 0.6, lids: 0.85, browY: 0.2, browSkew: 0.6, gaze: [0.5, 0.6] }),
  worried: E({ smile: -0.45, wide: 0.9, lids: 1.05, browY: 0.35, browAng: -0.8, browArch: 0.1 }),
  determined: E({ smile: 0.15, wide: 0.9, lids: 0.8, slant: 0.4, browY: -0.35, browAng: 0.7, browArch: 0.2 }),
  tired: E({ smile: -0.2, lids: 0.45, browY: -0.1, browAng: -0.4, wide: 0.9, gaze: [0, -0.2] }),
  smug: E({ smile: 0.7, skew: 0.8, lids: 0.6, browSkew: 0.7, browY: 0.15, wide: 0.95 }),
};
export const EMOTION_NAMES = Object.keys(EMOTIONS);
export const mixFace = (a: FacePose, b: FacePose, t: number): FacePose => { const o: any = {}; for (const k in a) { const x = (a as any)[k], y = (b as any)[k]; o[k] = Array.isArray(x) ? [mix(x[0], y[0], t), mix(x[1], y[1], t)] : mix(x, y, t); } return o; };

/** Viseme set (Preston Blair style, compatible with Rhubarb's A-H,X letters). */
export interface Viseme { open: number; wide: number; round: number; teeth: number; tongue: number }
export const VISEMES: Record<string, Viseme> = {
  X: { open: 0, wide: 1, round: 0, teeth: 0.5, tongue: 0 },        // rest
  A: { open: 0.0, wide: 0.92, round: 0, teeth: 0.3, tongue: 0 },   // M B P
  B: { open: 0.2, wide: 1.08, round: 0, teeth: 1, tongue: 0.2 },   // most consonants, EE
  C: { open: 0.48, wide: 1.08, round: 0, teeth: 1, tongue: 0.6 },  // EH AE
  D: { open: 0.85, wide: 1.02, round: 0.1, teeth: 0.9, tongue: 0.9 }, // AA
  E: { open: 0.52, wide: 0.82, round: 0.5, teeth: 0.5, tongue: 0.4 }, // AO ER
  F: { open: 0.3, wide: 0.55, round: 1, teeth: 0.1, tongue: 0.1 }, // OO W
  G: { open: 0.12, wide: 0.95, round: 0, teeth: 1, tongue: 0 },    // F V
  H: { open: 0.42, wide: 1, round: 0, teeth: 0.8, tongue: 1 },     // L TH
};
export const VISEME_NAMES = Object.keys(VISEMES);
/** Puts a speaking mouth on top of an emotion: lips follow the speech, corners keep the feeling. `w` = how much speech takes over. */
export const speakOver = (f: FacePose, v: Viseme, loud: number, w: number): FacePose => {
  const open = v.open * clamp(0.55 + 0.6 * loud, 0.45, 1.1);
  return { ...f, open: mix(f.open, open, w), wide: mix(f.wide, v.wide * mix(1, f.wide, 0.35), w), round: mix(f.round, v.round, w), teeth: mix(f.teeth, v.teeth, w), tongue: mix(f.tongue, v.tongue, w), smile: mix(f.smile, f.smile * 0.65, w) };
};
