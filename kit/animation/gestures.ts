// GESTURES · upper-body actions as reusable presets. Local units for a 1.6 m body: +z front, +x = the character's LEFT, shoulders at y .985, head centre 1.28.
import { HandShape } from "../character/rig";
import { V3 } from "../util";
export interface Arm { p: V3; shape?: HandShape; palm?: V3; pole?: V3 }
export interface GOut { main?: Arm; other?: Arm; both?: (d: 1 | -1) => Arm; head?: V3; chest?: V3; hips?: V3; bend?: number; mouth?: number }
export interface GCtx { d: 1 | -1; /** +1 when the main hand is the left one */ s: number; /** seconds since start */ u: number; /** 0..1 */ aim: V3 | null; /** target, local */ }
export interface Gesture { dur: number; hands: 0 | 1 | 2; in?: number; out?: number; about: string; f(c: GCtx): GOut }
const sh = (d: number): V3 => [d * 0.148, 0.985, 0], S = Math.sin, PI = Math.PI;
const dir = (a: V3, b: V3): V3 => { const v: V3 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(...v) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
const toward = (d: number, aim: V3 | null, len = 0.42): V3 => { const o = sh(d), v = aim ? dir(o, aim) : ([d * 0.25, 0.1, 0.96] as V3), z = Math.max(v[2], Math.abs(v[0]) > 0.8 ? 0.05 : 0.2); const l = Math.hypot(v[0], v[1], z); return [o[0] + v[0] / l * len, o[1] + v[1] / l * len, o[2] + z / l * len]; };
export const BODY_ACTIONS = ["walk", "run", "turn", "sit", "stand", "jump", "fall", "get_up", "kneel"], PROP_ACTIONS = ["pick_up", "put_down", "throw", "give", "eat", "drop", "pour"];
export const GESTURES: Record<string, Gesture> = {
  point: { dur: 1.3, hands: 1, about: "point at `target`", f: ({ d, aim, s }) => ({ main: { p: toward(d, aim, 0.425 + 0.01 * S(s * 9)), shape: "point", palm: [0, -1, 0.1] }, chest: [0.03, aim ? Math.atan2(aim[0], Math.max(0.3, aim[2])) * 0.22 : 0, 0] }) },
  wave: { dur: 1.5, hands: 1, about: "wave hello or goodbye", f: ({ d, s }) => ({ main: { p: [d * (0.36 + 0.07 * S(s * 13)), 1.29, 0.12], shape: "open", palm: [0, 0, 1], pole: [d, -0.6, -0.1] }, head: [0, 0, d * -0.08] }) },
  think: { dur: 2, hands: 2, about: "hand on chin, eyes up", f: ({ d, s }) => ({ main: { p: [d * 0.055, 1.035, 0.215], shape: "point", palm: [0, 0.3, -1], pole: [d * 0.5, -1, 0.2] }, other: { p: [d * 0.06, 0.815, 0.2], shape: "relaxed", palm: [0, 0, -1], pole: [-d, -0.5, 0.1] }, head: [-0.05, d * -0.12, d * 0.1 + 0.03 * S(s * 2)] }) },
  cry: { dur: 2, hands: 2, about: "sob into hands", f: ({ s }) => ({ both: (d) => ({ p: [d * 0.1, 1.17 + 0.012 * S(s * 16), 0.235], shape: "fist", palm: [0, 0, -1], pole: [d, -1, 0.2] }), chest: [0.2 + 0.035 * S(s * 16), 0, 0], head: [0.28, 0.08 * S(s * 3), 0], hips: [0, -0.015, 0] }) },
  facepalm: { dur: 1.5, hands: 1, about: "palm to forehead", f: ({ d, s }) => ({ main: { p: [d * 0.04, 1.3, 0.245], shape: "flat", palm: [0, 0, -1], pole: [d, -0.5, 0.3] }, head: [0.22, 0.09 * S(s * 5), 0], chest: [0.08, 0, 0] }) },
  shrug: { dur: 1.2, hands: 2, about: "palms up, don't know", f: ({ s }) => ({ both: (d) => ({ p: [d * 0.36, 0.9 + 0.015 * S(s * 5), 0.17], shape: "open", palm: [d * 0.2, 1, 0.3], pole: [d * 0.6, -1, -0.5] }), head: [0, 0, 0.16], hips: [0, 0.006, 0] }) },
  cheer: { dur: 1.6, hands: 2, about: "fists up, bouncing", f: ({ s }) => ({ both: (d) => ({ p: [d * 0.29, 1.35 + 0.045 * S(s * 14), 0.07], shape: "fist", palm: [0, 0, 1], pole: [d, -0.4, -0.2] }), chest: [-0.09, 0, 0.04 * S(s * 7)], head: [-0.12, 0, 0] }) },
  clap: { dur: 1.6, hands: 2, about: "applaud", f: ({ s }) => ({ both: (d) => ({ p: [d * (0.035 + 0.075 * Math.abs(S(s * 11))), 0.93, 0.28], shape: "flat", palm: [-d, 0, 0], pole: [d, -0.8, -0.2] }), head: [0.04 * S(s * 11), 0, 0] }) },
  hands_on_hips: { dur: 2.2, hands: 2, about: "stern or proud", f: () => ({ both: (d) => ({ p: [d * 0.185, 0.69, 0.05], shape: "fist", palm: [-d, 0, 0], pole: [d, 0, -0.35] }), chest: [-0.05, 0, 0] }) },
  cross_arms: { dur: 2.2, hands: 2, about: "arms folded", f: () => ({ both: (d) => ({ p: [d * -0.07, d > 0 ? 0.87 : 0.835, d > 0 ? 0.215 : 0.185], shape: "flat", palm: [0, 0, -1], pole: [d, -0.6, 0.15] }), chest: [-0.04, 0, 0] }) },
  nod: { dur: 0.9, hands: 0, about: "yes", in: 0.1, out: 0.15, f: ({ s }) => ({ head: [0.17 * Math.abs(S(s * 7)), 0, 0] }) },
  shake_head: { dur: 1.1, hands: 0, about: "no", in: 0.1, out: 0.15, f: ({ s }) => ({ head: [0.04, 0.3 * S(s * 11), 0] }) },
  look: { dur: 99, hands: 0, about: "turn head and eyes to `target` until the next look", f: () => ({}) },
  laugh: { dur: 1.8, hands: 1, about: "belly laugh", f: ({ d, s }) => ({ main: { p: [d * 0.07, 0.8, 0.2], shape: "flat", palm: [0, 0, -1] }, chest: [-0.1 + 0.05 * S(s * 18), 0, 0], head: [-0.16 + 0.04 * S(s * 18), 0, 0.06], hips: [0, 0.006 * S(s * 18), 0] }) },
  gasp: { dur: 1.2, hands: 2, about: "hands to cheeks in shock", in: 0.14, f: ({ s }) => ({ both: (d) => ({ p: [d * 0.215, 1.15, 0.13], shape: "open", palm: [-d, 0, -0.1], pole: [d, -1, 0.1] }), chest: [-0.1, 0, 0], head: [-0.06, 0.01 * S(s * 30), 0] }) },
  cower: { dur: 1.8, hands: 2, about: "shrink back, trembling", f: ({ s }) => ({ both: (d) => ({ p: [d * 0.12 + 0.006 * S(s * 38), 1.03, 0.26], shape: "open", palm: [0, 0, 1], pole: [d, -1, 0] }), chest: [0.14, 0, 0.008 * S(s * 38)], head: [0.08, 0.16, 0], hips: [0, -0.045, -0.03] }) },
  present: { dur: 1.5, hands: 1, about: "open hand toward `target`", f: ({ d, aim }) => ({ main: { p: toward(d, aim, 0.37), shape: "open", palm: [0, 1, 0.2] } }) },
  reach: { dur: 1, hands: 1, about: "stretch a hand to `target`", f: ({ d, aim }) => ({ main: { p: aim ?? [d * 0.15, 1, 0.4], shape: "open", palm: [0, -1, 0.2] }, bend: aim ? Math.max(0, Math.min(1, (0.62 - aim[1]) / 0.5)) : 0 }) },
  beckon: { dur: 1.4, hands: 1, about: "come here", f: ({ d, s }) => ({ main: { p: [d * 0.2, 1.0 + 0.05 * S(s * 9), 0.36 - 0.07 * Math.abs(S(s * 4.5))], shape: "open", palm: [0, 0.6, -1] } }) },
  thumbs_up: { dur: 1.4, hands: 1, about: "approve", f: ({ d }) => ({ main: { p: [d * 0.17, 0.98, 0.37], shape: "thumb", palm: [-d, 0, 0] }, head: [0.05, 0, d * -0.08] }) },
  fist_shake: { dur: 1.4, hands: 1, about: "angry fist", f: ({ d, s }) => ({ main: { p: [d * 0.24, 1.17 + 0.05 * S(s * 17), 0.25], shape: "fist", palm: [0, 0, -1] }, chest: [0.09, 0, 0] }) },
  heart: { dur: 1.6, hands: 2, about: "hands over heart", f: () => ({ both: (d) => ({ p: [d * 0.02, d > 0 ? 0.92 : 0.95, d > 0 ? 0.2 : 0.185], shape: "flat", palm: [0, 0, -1], pole: [d, -0.7, 0.1] }), head: [0.07, 0, 0.1] }) },
  bow: { dur: 1.4, hands: 1, about: "polite bow", f: ({ d }) => ({ main: { p: [d * 0.03, 0.83, 0.2], shape: "flat", palm: [0, 0, -1] }, bend: 0.55, head: [0.2, 0, 0] }) },
  work: { dur: 2.5, hands: 2, about: "busy two-handed work (type, cook, count, dig)", f: ({ s }) => ({ both: (d) => ({ p: [d * 0.11 + 0.02 * S(s * 5 + d), 0.8 + 0.028 * S(s * 13 + d * 1.5), 0.3 + 0.015 * S(s * 7 - d)], shape: "relaxed", palm: [0, -1, 0] }), chest: [0.09, 0, 0], head: [0.15, 0, 0] }) },
  hug_self: { dur: 2, hands: 2, about: "cold or lonely", f: ({ s }) => ({ both: (d) => ({ p: [d * -0.1, d > 0 ? 0.93 : 0.9, d > 0 ? 0.2 : 0.175], shape: "flat", palm: [0, 0, -1], pole: [d, -0.6, 0.2] }), chest: [0.1, 0, 0.006 * S(s * 30)], head: [0.14, 0, 0] }) },
  pray: { dur: 1.8, hands: 2, about: "plead or thank", f: ({ s }) => ({ both: (d) => ({ p: [d * 0.028, 0.99 + 0.012 * S(s * 8), 0.25], shape: "flat", palm: [-d, 0, 0], pole: [d, -0.8, 0] }), head: [0.09, 0, 0], chest: [0.05, 0, 0] }) },
  idea: { dur: 1.2, hands: 1, in: 0.14, about: "finger up: eureka", f: ({ d }) => ({ main: { p: [d * 0.24, 1.29, 0.2], shape: "point", palm: [0, 0, 1], pole: [d, -1, -0.1] }, chest: [-0.06, 0, 0], head: [-0.07, 0, 0], hips: [0, 0.006, 0] }) },
};
export const GESTURE_NAMES = Object.keys(GESTURES);
/** how a feeling sits in the body: [chest pitch, head pitch, hips drop, bounce, tempo] */
export const POSTURE: Record<string, number[]> = { neutral: [0, 0, 0, 0, 1], happy: [-0.03, -0.03, 0, 0.004, 1.1], excited: [-0.05, -0.05, 0, 0.011, 1.6], laughing: [-0.04, -0.07, 0, 0.005, 1.5], proud: [-0.09, -0.08, 0, 0, 0.9], love: [-0.02, 0.04, 0, 0.003, 0.9], sad: [0.15, 0.2, 0.012, 0, 0.7], crying: [0.17, 0.2, 0.018, 0, 1.2], angry: [0.07, 0.07, 0.006, 0, 1.4], surprised: [-0.1, -0.06, 0, 0, 1.2], scared: [0.06, 0.03, 0.03, 0, 1.8], confused: [0.02, 0.02, 0, 0, 0.9], thinking: [0.02, -0.05, 0, 0, 0.8], worried: [0.08, 0.07, 0.01, 0, 1.2], determined: [0.02, 0.03, 0, 0, 1.1], tired: [0.14, 0.17, 0.018, 0, 0.6], smug: [-0.07, -0.08, 0, 0, 0.8] };
