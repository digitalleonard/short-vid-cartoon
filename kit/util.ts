// Small pure helpers shared by the whole kit. No state, no randomness without a seed: same frame in, same picture out.
export type V2 = [number, number];
export type V3 = [number, number, number];
export const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const smooth = (x: number) => { const t = clamp(x); return t * t * (3 - 2 * t); };
export const ramp = (t: number, a: number, b: number) => (b <= a ? (t >= b ? 1 : 0) : smooth((t - a) / (b - a)));
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;
export const mix3 = (a: V3, b: V3, t: number): V3 => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];
/** shortest signed angle from a to b */
export const angDiff = (a: number, b: number) => { let d = (b - a) % (2 * Math.PI); if (d > Math.PI) d -= 2 * Math.PI; if (d < -Math.PI) d += 2 * Math.PI; return d; };
export const mixAng = (a: number, b: number, t: number) => a + angDiff(a, b) * t;
export const hash = (s: string) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
/** seeded random generator (mulberry32) */
export const rng = (seed: number | string) => { let a = typeof seed === "string" ? hash(seed) : seed >>> 0;
  return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
/** smooth 1D noise in -1..1 */
export const noise1 = (t: number, seed = 0) => { const i = Math.floor(t), f = smooth(t - i), r = (n: number) => rng((n * 7919 + seed * 104729) | 0)() * 2 - 1; return mix(r(i), r(i + 1), f); };
export const hasDOM = typeof document !== "undefined";
