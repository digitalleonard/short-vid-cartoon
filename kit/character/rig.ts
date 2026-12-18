// RIG · a modelled cartoon person: sculpted head with eyes that turn, lids, brows, nose, ears, lips and teeth; layered clothes;
// hands with four fingers; feet that plant. Built once per character from its spec, then only posed.
// Units: metres for a 1.6 m adult, scaled as a whole to spec.height. Local space: +z = front, +x = the character's LEFT.
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { Grid, Limb, tube, TUBE_V, ik2, addInk } from "./geometry";
import { CharacterSpec } from "./spec";
import { FacePose, NEUTRAL } from "./face";
import { surface, paint, tone } from "../materials";
import { clamp, mix, rng, smooth, V3 } from "../util";

export const BASE_HEIGHT = 1.6;
export type HandShape = "relaxed" | "open" | "fist" | "point" | "grip" | "thumb" | "flat";
export interface FootPose { p: V3; yaw: number; pitch: number }
/** everything the animation engine decides, in local rig units */
export interface RigPose {
  hips: V3; pelvis: V3; chest: V3; head: V3;            // rotations are [pitch, yaw, roll]
  handL: V3; handR: V3; elbowL?: V3; elbowR?: V3; shapeL?: HandShape; shapeR?: HandShape; palmL?: V3; palmR?: V3;
  footL: FootPose; footR: FootPose; kneeL?: V3; kneeR?: V3;
  face: FacePose; breath?: number; time?: number;
}
export const REST: RigPose = { hips: [0, 0.607, 0], pelvis: [0, 0, 0], chest: [0, 0, 0], head: [0, 0, 0], handL: [0.27, 0.6, 0.06], handR: [-0.27, 0.6, 0.06],
  footL: { p: [0.085, 0.07, 0], yaw: 0.22, pitch: 0 }, footR: { p: [-0.085, 0.07, 0], yaw: -0.22, pitch: 0 }, face: NEUTRAL, breath: 0, time: 0 };
export const DIM = { thigh: 0.272, shin: 0.272, upper: 0.2, fore: 0.19, palm: 0.052, ankle: 0.07, hipX: 0.085, headC: 0.235 };

const V = (a: V3) => new THREE.Vector3(...a), lut = (tab: number[][], t: number, c: number) => { for (let i = 1; i < tab.length; i++) if (t <= tab[i][0]) { const a = tab[i - 1], b = tab[i]; return mix(a[c], b[c], smooth((t - a[0]) / (b[0] - a[0] || 1))); } return tab[tab.length - 1][c]; };
const TORSO = [[0, 0.085, 0.08], [0.09, 0.138, 0.118], [0.22, 0.152, 0.122], [0.42, 0.14, 0.112], [0.62, 0.15, 0.115], [0.78, 0.155, 0.106], [0.88, 0.135, 0.092], [0.955, 0.075, 0.07], [1, 0.05, 0.052]];
const HEADS: Record<string, { w: number; h: number; d: number; jaw: number; top: number }> = {
  round: { w: 0.232, h: 0.232, d: 0.215, jaw: 0.0, top: 0 }, oval: { w: 0.212, h: 0.25, d: 0.21, jaw: -0.07, top: 0 }, square: { w: 0.218, h: 0.242, d: 0.208, jaw: 0.14, top: 0.05 },
  heart: { w: 0.228, h: 0.24, d: 0.21, jaw: -0.2, top: 0.05 }, long: { w: 0.196, h: 0.268, d: 0.206, jaw: 0.02, top: 0 } };
type Dyn = (torso: (v: number, ang: number, off: number, out: THREE.Vector3) => void) => void;

export class Rig {
  group = new THREE.Group(); head = new THREE.Group(); hands: Record<"L" | "R", THREE.Group> = {} as any; spec: CharacterSpec; scale: number;
  feet: Record<"L" | "R", THREE.Group> = {} as any; private fingers: Record<"L" | "R", THREE.Object3D[][]> = {} as any;
  private limbs = { armL: new Limb(), armR: new Limb(), legL: new Limb(), legR: new Limb() }; private dyn: Dyn[] = []; private limbDyn: (() => void)[] = [];
  private H: { w: number; h: number; d: number; jaw: number; top: number }; private faceUpdate: ((f: FacePose, time: number) => void)[] = [];
  private qP = new THREE.Quaternion(); private qC = new THREE.Quaternion(); private hipsP = new THREE.Vector3(); private mid = new THREE.Vector3(); private topP = new THREE.Vector3(); private bot = new THREE.Vector3(); private breath = 0; private chestG = new THREE.Group();
  private hk: number; private sh: number; private lk: number; private belly: number;
  constructor(spec: CharacterSpec) {
    this.spec = spec; this.scale = spec.height / BASE_HEIGHT; this.group.name = "character:" + spec.id; this.group.scale.setScalar(this.scale);
    this.hk = spec.build?.head ?? 1; this.sh = spec.build?.shoulders ?? 1; this.lk = spec.build?.limbs ?? 1; this.belly = spec.build?.belly ?? 0;
    this.H = HEADS[spec.head?.shape ?? "round"]; this.group.add(this.head, this.chestG); this.head.scale.setScalar(this.hk);
    this.buildBody(); this.buildHead(); this.buildHair(); this.buildAccessories(); this.apply(REST);
    this.group.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh && m.name !== "ink") { if (m.userData.noShadow) return; m.castShadow = m.receiveShadow = true; } });
  }
  private mesh(geo: THREE.BufferGeometry, mat: THREE.Material, parent: THREE.Object3D, ink = 1, inkColor?: string) {
    const m = new THREE.Mesh(geo, mat); m.frustumCulled = false; if (inkColor) m.userData.ink = new THREE.Color(inkColor); if (ink) addInk(m, ink); parent.add(m); return m; }
  private fabric(kind: string | undefined, color: string, accent?: string) { return !kind || kind === "plain" ? paint(color, { rough: 0.88 }) : surface(kind, color, { accent }); }

  // ------------------------------------------------------------------ body and clothes
  private spine(v: number, p: THREE.Vector3, q: THREE.Quaternion) { const u = 1 - v; p.set(0, 0, 0).addScaledVector(this.bot, u * u).addScaledVector(this.mid, 2 * u * v).addScaledVector(this.topP, v * v); q.slerpQuaternions(this.qP, this.qC, smooth(v)); }
  private torsoPt = (v: number, ang: number, off: number, out: THREE.Vector3) => {
    const p = new THREE.Vector3(), q = new THREE.Quaternion(); this.spine(clamp(v), p, q); const s = Math.sin(ang), c = Math.cos(ang), wide = 1 + (this.sh - 1) * smooth((v - 0.35) / 0.35), b = this.belly * Math.exp(-(((v - 0.36) / 0.2) ** 2));
    const rx = lut(TORSO, v, 1) * wide + b * 0.05 + off, rz = lut(TORSO, v, 2) + off + (c > 0 ? b * 0.11 : b * 0.02) + this.breath * 0.006 * Math.exp(-(((v - 0.7) / 0.2) ** 2));
    const e = 0.86; out.set(Math.sign(s) * Math.abs(s) ** e * rx, 0, Math.sign(c) * Math.abs(c) ** e * rz).applyQuaternion(q).add(p); };
  /** a piece of cloth lying on the torso between two heights and two angles */
  private patch(v0: number, v1: number, a0: (v: number) => number, a1: (v: number) => number, off: number | ((v: number) => number), mat: THREE.Material, o: { nu?: number; nv?: number; wrap?: boolean; ink?: number; inkColor?: string; uv?: [number, number]; warp?: (v: number) => number } = {}) {
    const g = new Grid(o.nu ?? 6, o.nv ?? 12, o.wrap, o.uv ?? [1, 0.6]), m = this.mesh(g.geo, mat, this.group, o.ink ?? 1, o.inkColor);
    this.dyn.push((T) => g.set((u, w, out) => { const v = mix(v0, v1, w); T(v, mix(a0(w), a1(w), u), typeof off === "function" ? off(w) : off, out); })); return m; }
  private shell(v0: number, v1: number, off: number | ((v: number) => number), mat: THREE.Material, uv: [number, number] = [1, 0.6], inkColor?: string) { return this.patch(v0, v1, () => -Math.PI, () => Math.PI, off, mat, { nu: 32, nv: 22, wrap: true, uv, inkColor }); }
  private sleeve(limb: Limb, t0: number, t1: number, r: (t: number) => number, mat: THREE.Material, inkColor?: string) { const g = tube(); const m = this.mesh(g.geo, mat, this.group, 1, inkColor); this.limbDyn.push(() => limb.skin(g, t0, t1, r)); return m; }

  private buildBody() {
    const s = this.spec, o = s.outfit, skin = paint(s.skin, { rough: 0.62 }), L = this.limbs, k = this.lk, top = this.fabric(o.top.pattern, o.top.color, o.top.accent), long = o.top.type === "dress" || o.top.type === "robe";
    const armR = (t: number) => mix(0.047, 0.032, t) * k, legR = (t: number) => mix(0.078, 0.043, smooth(t)) * k;
    // skin first; clothes are shells over it
    for (const l of [L.armL, L.armR]) this.sleeve(l, 0, 1, armR, skin);
    for (const l of [L.legL, L.legR]) this.sleeve(l, 0.05, 1, legR, skin);
    { const g = new Grid(18, 6, true, [1, 1]); this.mesh(g.geo, skin, this.group); const p = new THREE.Vector3(), a = new THREE.Vector3(), q = new THREE.Quaternion();
      this.dyn.push(() => { this.spine(1, p, q); a.copy(this.head.position); g.set((u, v, out) => { const r = mix(0.06, 0.056, v), t = u * Math.PI * 2; out.set(Math.sin(t) * r, 0, Math.cos(t) * r).applyQuaternion(q).add(new THREE.Vector3().lerpVectors(p, a, v * 1.5 - 0.4)); }); }); }
    // bottoms
    const bot = o.bottom ?? { type: "trousers" as const, color: "#3a4256" }, bm = this.fabric(bot.pattern, bot.color);
    if (!long || o.top.type === "dress") { if (bot.type !== "skirt" && !(long && bot.type === "shorts")) { if (!long) this.shell(0, 0.34, 0.004, bm, [1, 0.3], bot.color); const end = bot.type === "shorts" ? 0.5 : 0.95; for (const l of [L.legL, L.legR]) this.sleeve(l, 0, end, (t) => legR(t) * (bot.type === "shorts" ? 1.08 : 1) + 0.013 + (bot.type === "shorts" ? 0.016 : 0.012) * smooth(t / end), bm, bot.color); } }
    if (bot.type === "skirt" || long) {
      const mat = long ? top : bm, color = long ? o.top.color : bot.color, len = o.top.type === "robe" ? 0.93 : 0.6, g = new Grid(36, 18, true, [1, 0.8], true); const mm = this.mesh(g.geo, long ? top : bm, this.group, 1, color); mm.material = (mat as THREE.MeshStandardMaterial).clone(); (mm.material as THREE.Material).side = THREE.DoubleSide;
      const a = new THREE.Vector3(), b = new THREE.Vector3(), ta = new THREE.Vector3(), tb = new THREE.Vector3(), X = new THREE.Vector3(), N = new THREE.Vector3(), T = new THREE.Vector3(), up = new THREE.Vector3();
      this.limbDyn.push(() => g.set((u, v, out) => { const t = v * len, w = smooth(v * 4), ang = u * Math.PI * 2; L.legL.at(t, a, ta); L.legR.at(t, b, tb); X.set(1, 0, 0).applyQuaternion(this.qP); T.addVectors(ta, tb).normalize(); N.crossVectors(X, T).normalize();
        const dx = Math.abs(a.clone().sub(b).dot(X)) / 2, dn = Math.abs(a.clone().sub(b).dot(N)) / 2, fold = 1 + 0.035 * v * Math.cos(ang * 9), rx = (mix(0.152, dx + legR(t) + 0.03, w) + 0.06 * v) * fold, rn = (mix(0.124, dn + legR(t) + 0.035, w) + 0.05 * v) * fold;
        out.addVectors(a, b).multiplyScalar(0.5).addScaledVector(X, Math.sin(ang) * rx).addScaledVector(N, -Math.cos(ang) * rn); up.set(0, 0.05 * (1 - w), 0).applyQuaternion(this.qP); out.add(up); })); }
    // top
    const tt = o.top.type, puffy = tt === "sweater" || tt === "hoodie" ? 0.012 : 0.004, sl = o.top.sleeves ?? (tt === "tshirt" || tt === "dress" ? "short" : "long");
    this.shell(long ? 0.16 : 0.19, 0.965, (w) => 0.007 + puffy + (long ? 0 : 0.01 * (1 - smooth(w * 5))), top, [1, 0.6], o.top.color);
    if (sl !== "none") { const end = sl === "short" ? 0.36 : 0.93; for (const l of [L.armL, L.armR]) { this.sleeve(l, 0, end, (t) => armR(t) + 0.012 + puffy + (sl === "short" ? 0.014 : tt === "robe" ? 0.035 : 0.004) * smooth(t / end), top, o.top.color);
      if (sl === "long" && tt !== "robe" && !o.layer) this.sleeve(l, end - 0.05, end + 0.01, (t) => armR(t) + 0.02 + puffy, paint(tone(o.top.color, -0.09), { rough: 0.9 })); } }
    const trim = paint(o.top.accent ?? tone(o.top.color, 0.16), { rough: 0.85 }), dark = paint(tone(o.top.color, -0.12), { rough: 0.9 }), full = [() => -Math.PI, () => Math.PI] as const;
    if (tt === "tshirt" || tt === "sweater" || long) this.patch(0.93, 0.985, ...full, 0.014, tt === "tshirt" || long ? trim : dark, { nu: 28, nv: 4, wrap: true });
    if (tt === "shirt") { for (const d of [1, -1]) this.patch(0.885, 0.985, (w) => d * mix(0.5, 0.04, w), (w) => d * mix(1.1, 2.9, w), 0.022, trim, { nu: 10, nv: 4 }).material = paint(o.top.accent ?? tone(o.top.color, 0.16), { rough: 0.85, side: THREE.DoubleSide }); this.patch(0.2, 0.92, () => -0.11, () => 0.11, 0.0135, dark, { nu: 3, nv: 14, ink: 0 }); this.buttons([0.32, 0.46, 0.6, 0.74, 0.86], 0, 0.016, "#fff6e6"); }
    if (tt === "hoodie") { const hood = this.mesh(new THREE.TorusGeometry(0.1, 0.042, 10, 24), paint(tone(o.top.color, -0.05), { rough: 0.95 }), this.chestG); hood.rotation.x = Math.PI / 2 + 0.35; hood.position.set(0, 0.275, -0.035); this.patch(0.27, 0.46, () => -0.62, () => 0.62, 0.028, dark, { nu: 8, nv: 5 }); for (const d of [1, -1]) this.patch(0.68, 0.9, () => d * 0.22, () => d * 0.3, 0.026, trim, { nu: 2, nv: 6 }); }
    if (tt === "robe") { this.patch(0.5, 0.95, (w) => -0.3 * (0.45 + w), (w) => 0.3 * (0.45 + w), 0.0165, trim, { nu: 8, nv: 10 }); }
    if (o.tie) { this.patch(0.44, 0.9, (w) => -0.17 * (w < 0.12 ? w / 0.12 : mix(1, 0.5, w)), (w) => 0.17 * (w < 0.12 ? w / 0.12 : mix(1, 0.5, w)), 0.019, paint(o.tie, { rough: 0.6 }), { nu: 4, nv: 16 }); this.patch(0.885, 0.935, () => -0.17, () => 0.17, 0.026, paint(tone(o.tie, -0.06)), { nu: 4, nv: 3 }); }
    if (o.belt) { this.patch(0.235, 0.285, ...full, 0.0175, paint(o.belt, { rough: 0.5 }), { nu: 32, nv: 3, wrap: true }); this.patch(0.23, 0.29, () => -0.16, () => 0.16, 0.0225, paint("#e8bf4a", { rough: 0.3, metal: 0.6 }), { nu: 3, nv: 3 }); }
    if (o.layer) { const ly = o.layer, lm0 = this.fabric(ly.pattern, ly.color, ly.accent) as THREE.MeshStandardMaterial, lm = lm0.clone(); lm.side = THREE.DoubleSide; const acc = paint(ly.accent ?? tone(ly.color, -0.1), { rough: 0.85, side: THREE.DoubleSide });
      if (ly.type === "apron" || ly.type === "overalls") { const ov = ly.type === "overalls"; if (ov) { this.shell(0, 0.42, 0.02, lm, [1, 0.4], ly.color); for (const l of [L.legL, L.legR]) this.sleeve(l, 0, 0.95, (t) => legR(t) + 0.02 + 0.012 * t, lm, ly.color); }
        this.patch(ov ? 0.4 : 0.12, 0.78, (w) => -mix(ov ? 1 : 1.5, 0.75, smooth(w * 1.6)), (w) => mix(ov ? 1 : 1.5, 0.75, smooth(w * 1.6)), 0.024, lm, { nu: 14, nv: 14, inkColor: ly.color }); for (const d of [1, -1]) this.patch(0.76, 0.955, (w) => d * mix(0.6, 0.9, w), (w) => d * mix(0.82, 1.5, w), 0.022, lm, { nu: 3, nv: 8, inkColor: ly.color }); this.patch(0.3, 0.46, () => -0.42, () => 0.42, 0.031, acc, { nu: 6, nv: 4 }); if (ov) for (const d of [1, -1]) this.buttons([0.755], d * 0.66, 0.034, "#e8bf4a"); }
      else { const open = (w: number) => ly.type === "vest" ? mix(0.16, 0.75, smooth((w - 0.35) / 0.6)) : mix(0.5, 0.42, w), v0 = ly.type === "coat" ? 0.02 : 0.15; this.patch(v0, 0.95, open, (w) => 2 * Math.PI - open(w), (w) => 0.022 + 0.014 * (1 - smooth(w * 4)), lm, { nu: 34, nv: 20, inkColor: ly.color });
        if (ly.type !== "vest") { for (const l of [L.armL, L.armR]) { this.sleeve(l, 0, 0.9, (t) => armR(t) + 0.025, lm0, ly.color); this.sleeve(l, 0.84, 0.91, (t) => armR(t) + 0.03, acc); } for (const d of [1, -1]) this.patch(0.5, 0.95, () => d * 0.42, (w) => d * (0.42 + 0.46 * Math.sin(Math.PI * Math.min(1, w * 0.78 + 0.1))), 0.032, acc, { nu: 5, nv: 10 }); }
        for (const d of [1, -1]) this.patch(0.24, 0.35, () => d * 0.75, () => d * 1.35, 0.036, acc, { nu: 5, nv: 3 }); this.buttons(ly.type === "vest" ? [0.24, 0.36, 0.48] : [0.3, 0.45], ly.type === "vest" ? -0.2 : -0.56, 0.035, "#f1d9a0"); } }
    if (o.scarf) { const m = this.mesh(new THREE.TorusGeometry(0.083, 0.032, 10, 24), this.fabric("knit", o.scarf), this.chestG, 1, o.scarf); m.rotation.x = Math.PI / 2 + 0.15; m.position.set(0, 0.297, 0.006); this.patch(0.56, 0.92, () => 0.14, () => 0.5, 0.03, this.fabric("knit", o.scarf), { nu: 4, nv: 8, inkColor: o.scarf }); }
    // hands and feet
    for (const side of ["L", "R"] as const) { const d = side === "L" ? 1 : -1; this.hands[side] = this.buildHand(side, skin); this.group.add(this.hands[side]); this.feet[side] = this.buildFoot(d); this.group.add(this.feet[side]);
      if (o.shoes?.type === "boots") this.sleeve(d > 0 ? L.legL : L.legR, 0.66, 1, (t) => legR(t) + 0.024 + 0.006 * (1 - t), paint(o.shoes.color, { rough: 0.6 })); }
  }
  private buttons(vs: number[], ang: number, off: number, color: string) { const list = vs.map(() => this.mesh(new THREE.SphereGeometry(0.0085, 10, 8), paint(color, { rough: 0.4 }), this.group, 0.6)); this.dyn.push((T) => list.forEach((m, i) => T(vs[i], ang, off, m.position))); }
  private buildHand(side: "L" | "R", skin: THREE.Material) {
    // hand space: +y along the fingers, +z out of the palm, thumb towards +x*d
    const g = new THREE.Group(), d = side === "L" ? -1 : 1, palm = new THREE.SphereGeometry(1, 18, 14).scale(0.036, 0.042, 0.021); this.mesh(palm, skin, g).position.y = 0.036; const F: THREE.Object3D[][] = [];
    const finger = (x: number, y: number, z: number, l: number, r: number, splay: number) => { const a = new THREE.Group(); a.position.set(x, y, z); a.rotation.z = splay; const geo = new THREE.CapsuleGeometry(r, l, 5, 10).translate(0, l / 2, 0); this.mesh(geo, skin, a, 0.8); const b = new THREE.Group(); b.position.y = l; this.mesh(new THREE.CapsuleGeometry(r * 0.94, l * 0.8, 5, 10).translate(0, l * 0.4, 0), skin, b, 0.8); a.add(b); g.add(a); F.push([a, b]); };
    [-0.0245, -0.0085, 0.0085, 0.0245].forEach((x, i) => finger(x * d * -1, 0.066 - Math.abs(x) * 0.22, 0, [0.026, 0.03, 0.029, 0.022][d < 0 ? i : i], 0.0097, x * d * 4));
    finger(0.029 * d, 0.026, 0.006, 0.026, 0.0112, -0.85 * d); this.fingers[side] = F; return g; }
  private shapeHand(side: "L" | "R", shape: HandShape) {
    const c: Record<HandShape, number[]> = { relaxed: [0.5, 0.45, 0.45, 0.55, 0.25], open: [0.02, 0, 0, 0.04, -0.1], flat: [0.05, 0.05, 0.05, 0.05, 0.1], fist: [1.5, 1.5, 1.5, 1.5, 0.95], point: [0.02, 1.5, 1.5, 1.5, 0.9], grip: [1.05, 1.05, 1.05, 1.1, 0.75], thumb: [1.5, 1.5, 1.5, 1.5, -0.25] };
    this.fingers[side].forEach(([a, b], i) => { const k = c[shape][i], thumb = i === 4; a.rotation.x = k * (thumb ? 0.6 : 0.95); b.rotation.x = k * (thumb ? 0.7 : 1.1); a.rotation.y = thumb ? (side === "L" ? 1 : -1) * k * 0.9 : 0; }); }
  private buildFoot(d: number) {
    const g = new THREE.Group(), sh = this.spec.outfit.shoes ?? { type: "sneakers" as const, color: "#d8d2c4" }, bare = sh.type === "barefoot" || sh.type === "sandals", up = bare ? paint(this.spec.skin, { rough: 0.62 }) : paint(sh.color, { rough: 0.6 }), h = DIM.ankle;
    const body = new THREE.SphereGeometry(1, 22, 16), P = body.attributes.position as THREE.BufferAttribute; for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i), toe = smooth((z + 0.2) / 1.1); P.setXYZ(i, x * (0.047 + 0.008 * toe) + d * 0.005 * toe, Math.max(y * mix(0.056, 0.037, toe), -0.02), z * (z > 0 ? 0.118 : 0.056)); } body.computeVertexNormals();
    const b = this.mesh(body, up, g); b.position.set(0, -h + 0.036, 0.012);
    if (sh.type !== "barefoot") { const sole = new THREE.CylinderGeometry(1, 1, 0.017, 24), Q = sole.attributes.position as THREE.BufferAttribute; for (let i = 0; i < Q.count; i++) { const z = Q.getZ(i), toe = smooth((z + 0.2) / 1.1); Q.setX(i, Q.getX(i) * (0.05 + 0.009 * toe) + d * 0.005 * toe); Q.setZ(i, z * (z > 0 ? 0.124 : 0.062)); } sole.computeVertexNormals(); this.mesh(sole, paint(sh.sole ?? (sh.type === "sneakers" ? "#f6f1e6" : tone(sh.color, -0.15)), { rough: 0.8 }), g).position.set(0, -h + 0.0085, 0.012); }
    if (sh.type === "sandals") { for (const z of [0.07, 0.015]) { const t = this.mesh(new THREE.TorusGeometry(0.05, 0.009, 8, 18, Math.PI), paint(sh.color, { rough: 0.6 }), g); t.scale.y = 0.72; t.position.set(0, -h + 0.028, z); } }
    if (sh.type === "sneakers") for (const z of [0.05, 0.072]) { const t = this.mesh(new THREE.CapsuleGeometry(0.0045, 0.034, 4, 6), paint(sh.sole ?? "#ffffff"), g, 0); t.rotation.z = Math.PI / 2; t.position.set(0, -h + 0.083 - (z - 0.05) * 0.38, z - 0.004); }
    return g; }

  // ------------------------------------------------------------------ head and face
  /** direction on the unit sphere → point on the sculpted head */
  private headPt(x: number, y: number, z: number, out: THREE.Vector3, k = 0) { const H = this.H, cheeks = this.spec.head?.cheeks ?? 0.4, low = smooth(-y * 1.15 + 0.05), w = 1 + H.jaw * low + H.top * smooth(y) + cheeks * 0.07 * Math.exp(-(((y + 0.32) / 0.28) ** 2)); return out.set(x * (H.w * w + k), y * (H.h + k), z * ((z < 0 ? H.d * 0.98 : H.d) * (1 - 0.06 * low) + k)); }
  /** z of the face surface at (x, y) */
  faceZ(x: number, y: number) { const H = this.H, v = clamp(y / H.h, -0.98, 0.98), cheeks = this.spec.head?.cheeks ?? 0.4, low = smooth(-v * 1.15 + 0.05), w = 1 + H.jaw * low + H.top * smooth(v) + cheeks * 0.07 * Math.exp(-(((v + 0.32) / 0.28) ** 2)); return H.d * (1 - 0.06 * low) * Math.sqrt(Math.max(0.02, 1 - v * v - (x / (H.w * w)) ** 2)); }
  private sph(th: number, ph: number, k: number, out: THREE.Vector3) { return this.headPt(Math.sin(th) * Math.sin(ph), Math.cos(th), Math.sin(th) * Math.cos(ph), out, k); }

  private buildHead() {
    const s = this.spec, G = this.head, skinHex = s.skin, C = DIM.headC, c = new THREE.Group(); c.position.y = C; G.add(c); (this as any).c = c;
    // skull with blushed cheeks, nose and ears painted in vertex colours
    const geo = new THREE.SphereGeometry(1, 56, 40), p = geo.attributes.position as THREE.BufferAttribute, col = new Float32Array(p.count * 3), t = new THREE.Vector3(), base = new THREE.Color(skinHex), red = base.clone().lerp(new THREE.Color("#e2452f"), 0.42), kk: THREE.Color = new THREE.Color();
    const H = this.H, bl = s.head?.blush ?? 0.55; for (let i = 0; i < p.count; i++) { this.headPt(p.getX(i), p.getY(i), p.getZ(i), t); p.setXYZ(i, t.x, t.y, t.z); const q = t.z > 0 ? Math.exp(-((Math.abs(t.x) - 0.125) ** 2 + (t.y + 0.062) ** 2) / 0.0021) : 0; kk.copy(base).lerp(red, q * bl); col.set([kk.r, kk.g, kk.b], i * 3); }
    geo.setAttribute("color", new THREE.BufferAttribute(col, 3)); geo.computeVertexNormals(); const hm = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6 }); const head = new THREE.Mesh(geo, hm); head.frustumCulled = false; head.userData.ink = base; const ink = addInk(head); (ink.children[0] as THREE.Mesh).material = addInk(new THREE.Mesh(geo, paint(skinHex))).children[0]["material"]; c.add(head);
    const skin = paint(skinHex, { rough: 0.6 }), warm = paint("#" + base.clone().lerp(red, 0.15).getHexString(), { rough: 0.6 }), deep = paint(tone(skinHex, -0.13, 0.05), { rough: 0.8 });
    // ears
    const es = s.ears?.size ?? 1; for (const d of [1, -1]) { const e = new THREE.Group(); e.position.set(d * H.w * 0.985, -0.012, -0.012); e.rotation.set(0, d * 0.42, d * -0.14); this.mesh(new THREE.SphereGeometry(1, 18, 14).scale(0.021 * es, 0.05 * es, 0.034 * es), skin, e); const inn = this.mesh(new THREE.SphereGeometry(1, 14, 10).scale(0.012 * es, 0.031 * es, 0.019 * es), deep, e, 0); inn.position.set(d * 0.0125 * es, 0.002, 0.007); c.add(e); }
    // nose
    const N = s.nose ?? {}, ns = N.size ?? 1, ny = -0.042, nz = this.faceZ(0, ny), n = new THREE.Group(); n.position.set(0, ny, nz); n.scale.setScalar(ns); c.add(n);
    const ball = (x: number, y: number, z: number, r: number, sx = 1, sy = 1, sz = 1, m = warm) => { const b = this.mesh(new THREE.SphereGeometry(r, 18, 14).scale(sx, sy, sz), m, n, 0.8); b.position.set(x, y, z); return b; };
    const bridge = (len: number, r0: number, r1: number, out: number, hook = 0) => { const g = new Grid(14, 10, true, [1, 1], true); g.set((u, v, o) => { const a = u * Math.PI * 2, r = mix(r0, r1, v); o.set(Math.sin(a) * r, mix(len, 0, v) + Math.cos(a) * r * 0.2, mix(-0.012, out, v ** 1.3) + hook * Math.sin(v * Math.PI) + Math.cos(a) * r); }); this.mesh(g.geo, skin, n, 0.8); };
    switch (N.type ?? "round") { case "button": ball(0, 0, 0.01, 0.027, 1.05, 0.95, 1); break;
      case "round": bridge(0.05, 0.01, 0.019, 0.01); ball(0, 0, 0.018, 0.028, 1.12, 0.92, 1); for (const d of [1, -1]) ball(d * 0.023, -0.004, 0.006, 0.016); break;
      case "wide": bridge(0.05, 0.012, 0.022, 0.008); ball(0, 0, 0.014, 0.029, 1.25, 0.86, 1); for (const d of [1, -1]) ball(d * 0.033, -0.004, 0.003, 0.0195, 1.1, 0.95, 1); break;
      case "long": bridge(0.075, 0.011, 0.02, 0.036); ball(0, -0.006, 0.043, 0.025, 1, 1, 1.1); for (const d of [1, -1]) ball(d * 0.018, -0.008, 0.018, 0.015); break;
      case "hooked": bridge(0.078, 0.013, 0.018, 0.03, 0.018); ball(0, -0.016, 0.036, 0.022, 1, 1.15, 1); for (const d of [1, -1]) ball(d * 0.019, -0.009, 0.016, 0.0155); break;
      case "pointed": bridge(0.06, 0.009, 0.013, 0.036); ball(0, 0.001, 0.042, 0.016, 1, 0.9, 1.2); for (const d of [1, -1]) ball(d * 0.014, -0.005, 0.016, 0.012); break; }
    for (const d of [1, -1]) { const w = N.type === "wide" ? 0.018 : 0.011; const h = this.mesh(new THREE.SphereGeometry(0.0062, 10, 8).scale(1.1, 0.6, 1), paint(tone(skinHex, -0.28), { rough: 1 }), n, 0); h.position.set(d * w, -0.0225 * (N.type === "button" ? 0.85 : 1), N.type === "long" || N.type === "hooked" ? 0.036 : 0.02); }
    this.buildEyes(c, skin); this.buildMouth(c);
    if (s.age === "elder") for (const [y, w] of [[0.135, 0.07], [0.158, 0.055]]) this.strip(c, (u, o) => { const x = (u * 2 - 1) * w; o.set(x, y + 0.006 * Math.cos(u * 6.28), this.faceZ(x, y) + 0.0005); }, () => 0.0022, deep);
    if (s.age === "elder") for (const d of [1, -1]) this.strip(c, (u, o) => { const x = d * mix(0.052, 0.094, u), y = mix(-0.055, -0.125, u); o.set(x, y, this.faceZ(x, y) + 0.0005); }, (u) => 0.0026 * Math.sin(Math.PI * u), deep);
  }
  /** thin tapered tube drawn on the face */
  private strip(c: THREE.Object3D, f: (u: number, o: THREE.Vector3) => void, r: (u: number) => number, mat: THREE.Material) { const g = new Grid(8, 14, true), m = this.mesh(g.geo, mat, c, 0), a = new THREE.Vector3(), b = new THREE.Vector3(), t = new THREE.Vector3(), n = new THREE.Vector3(); const upd = () => g.set((u, v, o) => { f(v, o); f(Math.min(1, v + 0.02), b); f(Math.max(0, v - 0.02), a); t.subVectors(b, a).normalize(); n.set(0, 0, 1).addScaledVector(t, -t.z).normalize(); const R = Math.max(1e-4, r(v)), q = u * 6.2832; a.crossVectors(t, n); o.addScaledVector(n, Math.cos(q) * R).addScaledVector(a, Math.sin(q) * R); }); upd(); m.userData.upd = upd; return m; }
  private buildEyes(c: THREE.Group, skin: THREE.Material) {
    const s = this.spec, e = s.eyes ?? {}, r = 0.0585 * (e.size ?? 1), sx = 0.086 * (e.spacing ?? 1), ey = 0.028, tall = e.tall ?? 1.16, lid = paint(tone(s.skin, -0.045, 0.03), { rough: 0.65 }), white = paint("#fffdf8", { rough: 0.25 }), lash = paint("#20141a", { rough: 0.9 }), cap = (R: number, a: number) => new THREE.SphereGeometry(R, 24, 10, 0, Math.PI * 2, 0, a).rotateX(Math.PI / 2);
    const bc = paint(s.brows?.color ?? (s.hair.style === "bald" ? "#3b2a24" : tone(s.hair.color, -0.04)), { rough: 0.95 }), thick = (s.brows?.thick ?? 1) * 0.0115;
    for (const d of [1, -1]) { const g = new THREE.Group(); g.position.set(d * sx, ey, this.faceZ(d * sx, ey) - r * 0.4); g.rotation.y = d * 0.2; g.scale.set(1, tall, 0.8); c.add(g);
      this.mesh(new THREE.SphereGeometry(r, 28, 20), white, g, 0.9, "#402020"); const ball = new THREE.Group(); g.add(ball); this.mesh(cap(r * 1.012, 0.62), paint(tone(e.iris ?? "#5b3a1e", -0.08), { rough: 0.2 }), ball, 0); this.mesh(cap(r * 1.018, 0.53), paint(e.iris ?? "#5b3a1e", { rough: 0.2 }), ball, 0); const pupil = this.mesh(cap(r * 1.026, 0.33), paint("#120b0d", { rough: 0.12 }), ball, 0);
      const hl = this.mesh(cap(r * 1.04, 0.13), paint("#ffffff", { glow: 0.9 }), ball, 0); hl.rotation.set(-0.3, 0.26, 0); const h2 = this.mesh(cap(r * 1.04, 0.06), paint("#ffffff", { glow: 0.6 }), ball, 0); h2.rotation.set(0.26, -0.24, 0);
      const half = (top: boolean) => { const q = new THREE.Group(); this.mesh(new THREE.SphereGeometry(r * 1.075, 26, 12, 0, Math.PI * 2, top ? 0 : Math.PI / 2, Math.PI / 2), lid, q, 0); if (top) { const l = this.mesh(new THREE.TorusGeometry(r * 1.08, e.lashes ? 0.0052 : 0.0036, 8, 26, Math.PI), lash, q, 0); l.rotation.x = Math.PI / 2; if (e.lashes) for (const a of [0.35, 0.62, 0.9]) { const k = this.mesh(new THREE.ConeGeometry(0.0038, 0.024, 6).translate(0, 0.012, 0), lash, q, 0), th = Math.PI / 2 - d * a; k.position.set(Math.cos(th) * r * 1.08, 0, Math.sin(th) * r * 1.08); k.rotation.set(1.1, 0, -d * 0.9); } } const w = new THREE.Group(); w.add(q); g.add(w); return [w, q]; };
      const [uw, up] = half(true), [lw, lo] = half(false);
      let bp = { y: 0, ang: 0, arch: 0 }; const brow = this.strip(c, (u, o) => { const x = d * (sx + mix(-0.045, 0.052, u)), y = ey + r * tall + 0.026 + bp.y * 0.021 - bp.ang * 0.024 * (1 - u * 1.5) + bp.arch * 0.017 * Math.sin(Math.PI * Math.min(1, u * 1.1)); o.set(x, y, this.faceZ(x, y) + 0.004); }, (u) => thick * (0.35 + 0.75 * Math.sin(Math.PI * clamp(u * 0.82 + 0.16))), bc);
      const drops = [0, 1, 2].map(() => this.mesh(new THREE.SphereGeometry(0.0105, 12, 10).scale(0.85, 1.35, 0.6), paint("#8fd4ff", { rough: 0.05, glow: 0.25 }), c, 0.5));
      this.faceUpdate.push((f, time) => { const open = clamp(f.lids, 0, 1.4), shut = 0.12; up.rotation.x = mix(shut, -1.05, clamp(open / 1.3)); lo.rotation.x = mix(1.12, 0.14, clamp(Math.max(f.squint, 1 - open * 2.2))); uw.rotation.z = -d * f.slant * 0.32 * clamp(open); lw.rotation.z = 0;
        ball.rotation.set(-f.gaze[1] * 0.45, f.gaze[0] * 0.5 - d * 0.12, 0); pupil.scale.set(f.pupil, f.pupil, 1); bp = { y: f.browY + f.browSkew * d * 0.8, ang: f.browAng, arch: f.browArch }; brow.userData.upd();
        drops.forEach((m, i) => { const q = (time * 0.75 + i / 3 + (d > 0 ? 0 : 0.17)) % 1, x = d * (sx + 0.004 + 0.02 * q), y = mix(ey - r * tall * 0.85, -0.17, q * q * 0.6 + q * 0.4), k = f.tears * Math.min(1, q * 6) * Math.min(1, (1 - q) * 8); m.visible = k > 0.03; m.scale.setScalar(Math.max(0.01, k)); m.position.set(x, y, this.faceZ(x, y) + 0.003); }); }); }
  }
  private buildMouth(c: THREE.Group) {
    const L = this.spec.lips ?? {}, lipC = L.color ?? "#" + new THREE.Color(this.spec.skin).lerp(new THREE.Color("#b5382f"), 0.38).multiplyScalar(0.86).getHexString(), full = L.full ?? 0.8, my = -0.122, n = 26; let f: FacePose = NEUTRAL;
    const side = (u: number) => u * 2 - 1, X = (u: number) => side(u) * 0.077 * f.wide * (1 - 0.42 * f.round) + f.skew * 0.016;
    const mid = (u: number) => { const s = side(u); return my + f.smile * 0.03 * (s * s - 0.38) + f.skew * 0.011 * s; }, bow = (u: number) => Math.pow(Math.max(0, 1 - side(u) ** 2), mix(0.72, 0.5, f.round));
    const up = (u: number) => mid(u) + f.open * 0.022 * bow(u) * (1 + f.round * 0.6) + 0.0012, lo = (u: number) => mid(u) - f.open * 0.07 * bow(u) * (1 - f.round * 0.1) - 0.0012;
    const sheet = (a: (u: number) => number, b: (u: number) => number, off: number, mat: THREE.Material, x = X) => { const g = new Grid(n, 4), m = this.mesh(g.geo, mat, c, 0); m.userData.noShadow = true; return () => g.set((u, v, o) => { const xx = x(u), y = mix(b(u), a(u), v); o.set(xx, y, this.faceZ(xx, y) + off); }); };
    const tongueX = (u: number) => X(0.5 + side(u) * 0.3), U = (u: number) => 0.5 + side(u) * 0.3;
    const parts = [sheet(up, lo, 0.0022, paint("#4a1018", { rough: 1 })),
      sheet((u) => lo(U(u)) + Math.min(0.026, (up(U(u)) - lo(U(u))) * 0.5) * f.tongue * Math.sqrt(Math.max(0, 1 - side(u) ** 2)), (u) => lo(U(u)) + 0.0005, 0.0034, paint("#e2616a", { rough: 0.5 }), tongueX),
      sheet((u) => up(u), (u) => up(u) - Math.min(0.0165, (up(u) - lo(u)) * 0.46) * f.teeth, 0.0042, paint("#fffaf0", { rough: 0.25 }))];
    const lip = (top: boolean) => { const g = new Grid(8, 24, true), m = this.mesh(g.geo, paint(lipC, { rough: 0.45 }), c, 0.6), t = new THREE.Vector3(); return () => g.set((q, v, o) => { const u = v, s = side(u), th = (top ? 0.0048 : 0.0066) * (0.35 + full * 0.8) * Math.pow(Math.max(0.0, 1 - Math.abs(s) ** 3), 0.6) + 0.0012, x = X(u) * 1.02, y = (top ? up(u) + th * 0.55 : lo(u) - th * 0.6), a = q * 6.2832; t.set(0, Math.sin(a) * th, Math.cos(a) * th * 0.8); o.set(x, y + t.y, this.faceZ(x, y) + 0.003 + t.z); }); };
    parts.push(lip(true), lip(false)); this.faceUpdate.push((p) => { f = p; parts.forEach((u) => u()); });
  }

  // ------------------------------------------------------------------ hair, beards, accessories
  private cap(line: (ph: number) => number, thick: (v: number, ph: number) => number, mat: THREE.Material, nu = 48, nv = 16, inkC?: string) { const g = new Grid(nu, nv, true, [3, 1], true); g.set((u, v, o) => { const ph = (u - 0.5) * Math.PI * 2; this.sph(v * line(ph), ph + Math.PI, thick(v, ph + Math.PI) * Math.sqrt(Math.max(0, 1 - v ** 7)) + 0.002, o); }); return this.mesh(g.geo, mat, (this as any).c, 1, inkC); }
  private buildHair() {
    const h = this.spec.hair, c: THREE.Group = (this as any).c, m = paint(h.color, { rough: 0.82, side: THREE.DoubleSide }), R = rng(this.spec.id + h.style);
    // hairline: polar angle of the edge by azimuth (0 = front): forehead, temples, over the ear, nape
    const line = (front = 0.92, side = 1.5, nape = 2.25) => (p0: number) => { const p = Math.abs(((p0 + Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI), q = Math.PI - p; return q < 0.9 ? front + 0.05 * Math.cos(q * 3.5) : q < 1.45 ? mix(front + 0.05 * Math.cos(3.15), side, smooth((q - 0.9) / 0.55)) : mix(side, nape, smooth((q - 1.45) / 0.7)); };
    const ridge = (a: number, n: number) => (v: number, ph: number) => a * (1 + 0.16 * Math.sin(ph * n + v * 3));
    const blobs = (n: number, rad: number, out: number, lim: (ph: number) => number, jitter = 0.35) => { const list: THREE.BufferGeometry[] = [], p = new THREE.Vector3(); for (let i = 0; i < n; i++) { const th = Math.acos(1 - (i + 0.5) / n * 1.75), ph = i * 2.39996; if (th > lim(ph) - 0.06) continue; this.sph(th, ph + Math.PI, out, p); const r = rad * (1 - jitter / 2 + R() * jitter); list.push(new THREE.SphereGeometry(r, 12, 9).translate(p.x, p.y, p.z)); } this.mesh(mergeGeometries(list), m, c); };
    const curtain = (from: number, len: number, flare: number, wav = 0.006) => { const g = new Grid(44, 14, false, [3, 1], true); g.set((u, v, o) => { const ph = mix(from, 2 * Math.PI - from, u), q = Math.sin(Math.PI * clamp(u * 6, 0, 0.5)) * Math.sin(Math.PI * clamp((1 - u) * 6, 0, 0.5)); this.sph(1.15, ph, 0.024, o); const s = Math.sin(1.15), w = this.H.w + 0.02, dd = this.H.d + 0.02; const x1 = Math.sin(ph) * w * (1 + flare * v), z1 = Math.cos(ph) * dd * (1 + flare * 0.6 * v), k = smooth(v * 2.6); o.x = mix(o.x, x1, k); o.z = mix(o.z, z1, k); o.y -= v * len * (0.86 + 0.14 * q); const b = Math.sin(ph * 12) * wav; o.x += Math.sin(ph) * b; o.z += Math.cos(ph) * b; void s; }); this.mesh(g.geo, m, c); };
    switch (h.style) {
      case "bald": break; case "buzz": this.cap(line(0.9, 1.42, 2.1), () => 0.004, m); break;
      case "short": this.cap(line(0.9), (v, ph) => ridge(0.028, 11)(v, ph) + 0.014 * Math.max(0, Math.cos(ph)) * (1 - v), m); break;
      case "receding": this.cap((p) => { const q = Math.PI - Math.abs(((p + Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI); return q < 1.15 ? 0.06 : mix(0.06, line(0.9)(p), smooth((q - 1.15) / 0.25)); }, (v, ph) => { const q = Math.abs(((ph + Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI); return ridge(0.03, 13)(v, ph) * smooth((q - 1.15) / 0.5) * smooth(v * 3 - 0.8); }, m, 80); break;
      case "side_part": this.cap(line(0.86), (v, ph) => 0.022 + 0.03 * smooth(Math.sin(ph - 0.5) * 0.7 + 0.5) * Math.max(0, Math.cos(ph) + 0.3) + 0.004 * Math.sin(ph * 12 + v * 5), m); { const g = new Grid(10, 16, true); g.set((u, v, o) => { const a = u * 6.283, ph = mix(-0.62, 0.95, v), r = 0.034 * Math.sin(Math.PI * clamp(v * 0.85 + 0.1)); this.sph(0.82 - 0.1 * Math.sin(v * 3.14), ph, 0.026, o); o.y += Math.cos(a) * r; o.z += Math.sin(a) * r; }); this.mesh(g.geo, m, c); } break;
      case "curly": this.cap(line(0.74), () => 0.02, m); blobs(150, 0.04, 0.024, line(0.78, 1.5, 2.2)); break;
      case "afro": this.cap(line(0.74, 1.32, 2.2), (v) => 0.085 * Math.pow(Math.max(0, 1 - v * v * 0.55), 0.6), m); blobs(240, 0.042, 0.083, line(0.7, 1.32, 2.15)); break;
      case "spiky": { this.cap(line(0.88), () => 0.018, m); const L: THREE.BufferGeometry[] = [], p = new THREE.Vector3(), q = new THREE.Quaternion(), dir = new THREE.Vector3(); for (let i = 0; i < 46; i++) { const th = Math.acos(1 - (i + 0.5) / 46 * 1.35), ph = i * 2.39996; if (th > line(0.95)(ph)) continue; this.sph(th, ph + Math.PI, 0.004, p); dir.copy(p).normalize().add(new THREE.Vector3(0, 0.55, 0.25)).normalize(); q.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir); L.push(new THREE.ConeGeometry(0.036, 0.1 + R() * 0.04, 8).translate(0, 0.045, 0).applyQuaternion(q).translate(p.x, p.y, p.z)); } this.mesh(mergeGeometries(L), m, c); break; }
      case "bob": this.cap(line(0.84, 1.3, 1.7), ridge(0.034, 9), m); curtain(1.05, 0.2, 0.1); break;
      case "long": this.cap(line(0.84, 1.3, 1.7), ridge(0.032, 9), m); curtain(1.08, 0.36, 0.12, 0.009); break;
      case "bun": this.cap(line(0.86), ridge(0.022, 14), m); { const b = this.mesh(new THREE.SphereGeometry(0.085, 20, 14), m, c); b.position.set(0, this.H.h + 0.045, -0.07); b.scale.set(1, 0.82, 1); const t = this.mesh(new THREE.TorusGeometry(0.055, 0.014, 8, 20), paint(this.spec.outfit.top.accent ?? "#e8633a"), c); t.rotation.x = 1.2; t.position.set(0, this.H.h + 0.0, -0.06); } break;
      case "ponytail": this.cap(line(0.86), ridge(0.024, 14), m); { const g = new Grid(14, 18, true); g.set((u, v, o) => { const a = u * 6.283, r = 0.058 * Math.sin(Math.PI * clamp(v * 0.82 + 0.14)) * (1 + 0.1 * Math.sin(v * 9)); o.set(Math.sin(a) * r, 0.1 + 0.05 * Math.sin(v * 3) - v * 0.3 + Math.cos(a) * r * 0.5, -this.H.d - 0.02 - 0.09 * Math.sin(v * 2.4) - Math.cos(a) * r * 0.8); }); this.mesh(g.geo, m, c); const t = this.mesh(new THREE.TorusGeometry(0.032, 0.014, 8, 18), paint(this.spec.outfit.top.accent ?? "#e8633a"), c); t.position.set(0, 0.1, -this.H.d - 0.03); t.rotation.x = 0.3; } break;
      case "braids": this.cap(line(0.86), (v, ph) => 0.014 + 0.012 * Math.abs(Math.sin(ph * 7)), m, 112); { const L: THREE.BufferGeometry[] = []; for (let i = 0; i < 13; i++) { const ph = mix(1.25, 2 * Math.PI - 1.25, i / 12), p = new THREE.Vector3(); this.sph(1.5, ph, 0.016, p); for (let k = 0; k < 9; k++) L.push(new THREE.SphereGeometry(0.0195 * (1 - k * 0.03), 9, 7).scale(1, 0.95, 1).translate(p.x * (1 + k * 0.012), p.y - k * 0.029, p.z * (1 + k * 0.01))); } this.mesh(mergeGeometries(L), m, c); const bd: THREE.BufferGeometry[] = []; for (let i = 0; i < 13; i++) { const ph = mix(1.25, 2 * Math.PI - 1.25, i / 12), p = new THREE.Vector3(); this.sph(1.5, ph, 0.016, p); bd.push(new THREE.SphereGeometry(0.017, 10, 8).translate(p.x * 1.1, p.y - 0.262, p.z * 1.09)); } this.mesh(mergeGeometries(bd), paint(this.spec.outfit.top.accent ?? "#f2b92e", { rough: 0.3 }), c); } break; }
    const b = this.spec.beard; if (b) { const bm = paint(b.color ?? h.color, { rough: 0.9 }), face = (a0: number, a1: number, top: (a: number) => number, th: number) => { const g = new Grid(34, 10, false, [2, 1]); g.set((u, v, o) => { const ph = mix(a0, a1, u), T = top(Math.abs(ph)), e = Math.sin(Math.PI * clamp(u * 8, 0, 0.5)) * Math.sin(Math.PI * clamp((1 - u) * 8, 0, 0.5)); this.sph(mix(2.75, T, v), ph, th * (0.75 + 0.25 * Math.sin(ph * 15)) * e * Math.sqrt(Math.max(0, 1 - v ** 5)) + 0.001, o); }); this.mesh(g.geo, bm, c); };
      if (b.style === "full") face(-1.5, 1.5, (a) => mix(2.42, 1.62, smooth((a - 0.42) / 0.75)), 0.034); if (b.style === "stubble") face(-1.45, 1.45, (a) => mix(2.4, 1.75, smooth((a - 0.42) / 0.75)), 0.0025); if (b.style === "goatee") face(-0.42, 0.42, () => 2.42, 0.036);
      if (b.style !== "stubble") for (const d of [1, -1]) this.strip(c, (u, o) => { const x = d * mix(0.003, 0.062, u), y = -0.083 - 0.02 * u * u + 0.006 * Math.sin(u * 3); o.set(x, y, this.faceZ(x, y) + 0.007); }, (u) => 0.0125 * Math.pow(Math.max(0, 1 - u), 0.6) + 0.001, bm); }
  }
  private buildAccessories() {
    const c: THREE.Group = (this as any).c, H = this.H; for (const a of this.spec.accessories ?? []) { const col = a.color; const G = new THREE.Group();
      const cyl = (r0: number, r1: number, h: number, y: number, m: THREE.Material, ink = "#553333") => { const q = this.mesh(new THREE.CylinderGeometry(r0, r1, h, 36), m, G, 1, ink); q.position.y = y; return q; };
      switch (a.type) {
        case "glasses": { const m = paint(col ?? "#2b2b33", { rough: 0.3 }), r = 0.067 * (this.spec.eyes?.size ?? 1), sx = 0.086 * (this.spec.eyes?.spacing ?? 1), z = this.faceZ(sx, 0.028) + 0.034; for (const d of [1, -1]) { const t = this.mesh(new THREE.TorusGeometry(r, 0.0062, 10, 30), m, c, 0.6); t.scale.y = 1.1; t.position.set(d * sx, 0.028, z); t.rotation.y = d * 0.16; const arm = this.mesh(new THREE.CylinderGeometry(0.005, 0.005, 0.2, 8), m, c, 0); arm.rotation.x = Math.PI / 2; arm.rotation.z = -d * 0.28; arm.position.set(d * (sx + r + 0.024), 0.035, z - 0.1); } const b = this.mesh(new THREE.CylinderGeometry(0.0055, 0.0055, Math.max(0.01, 2 * (sx - r) + 0.012), 8), m, c, 0); b.rotation.z = Math.PI / 2; b.position.set(0, 0.04, z + 0.012); break; }
        case "straw_hat": { const m = surface("thatch", col ?? "#e3bd68"), brim = new Grid(48, 6, true, [3, 0.4], true); brim.set((u, v, o) => { const t = u * 6.283, r = mix(0.2, 0.4, v); o.set(Math.sin(t) * r, 0.135 - 0.035 * v * v + 0.016 * v * Math.sin(t * 3), Math.cos(t) * r); }); const bm = (m as THREE.MeshStandardMaterial).clone(); bm.side = THREE.DoubleSide; this.mesh(brim.geo, bm, G, 1, "#7a5a20"); const top = this.mesh(new THREE.SphereGeometry(0.218, 32, 16, 0, 6.2832, 0, 1.45).scale(1, 0.72, 1), m, G, 1, "#7a5a20"); top.position.y = 0.12; cyl(0.2185, 0.221, 0.032, 0.145, paint("#a8432e")); break; }
        case "cap": { const m = paint(col ?? "#d8402f", { rough: 0.85 }); this.mesh(new THREE.SphereGeometry(1, 32, 16, 0, 6.2832, 0, 1.5).scale(H.w + 0.026, H.h * 0.84, H.d + 0.03), m, G).position.y = 0.072; const v = new Grid(20, 6, false, [1, 1]); v.set((u, w, o) => { const t = mix(-1.02, 1.02, u), r = H.d + 0.018 + 0.12 * w * Math.cos(t * 0.95); o.set(Math.sin(t) * (r + 0.012), 0.096 - 0.034 * w - 0.02 * (1 - Math.cos(t)), Math.cos(t) * r + 0.02 * w); }); this.mesh(v.geo, paint(tone(col ?? "#d8402f", -0.09), { side: THREE.DoubleSide, rough: 0.85 }), G); this.mesh(new THREE.SphereGeometry(0.016, 10, 8), m, G).position.y = 0.072 + H.h * 0.84; break; }
        case "hard_hat": { const m = paint(col ?? "#f6bb1e", { rough: 0.35 }); this.mesh(new THREE.SphereGeometry(1, 32, 16, 0, 6.2832, 0, 1.52).scale(H.w + 0.034, H.h * 0.86, H.d + 0.04), m, G).position.y = 0.08; const t = cyl(H.w + 0.066, H.w + 0.07, 0.014, 0.086, m); t.scale.z = 1.06; const r = this.mesh(new THREE.TorusGeometry(H.h * 0.87, 0.017, 8, 30, Math.PI), m, G); r.position.y = 0.08; r.rotation.y = Math.PI / 2; break; }
        case "chef_hat": { const m = paint(col ?? "#fffdf7", { rough: 0.95 }); cyl(H.w * 0.83, H.w * 0.82, 0.1, 0.2, m); const L: THREE.BufferGeometry[] = [new THREE.SphereGeometry(0.15, 18, 14).scale(1, 0.6, 1).translate(0, 0.32, 0)]; for (let i = 0; i < 8; i++) L.push(new THREE.SphereGeometry(0.085, 14, 10).translate(Math.sin(i * 0.785) * 0.135, 0.3, Math.cos(i * 0.785) * 0.135)); this.mesh(mergeGeometries(L), m, G); break; }
        case "crown": { const m = paint(col ?? "#f3c23a", { rough: 0.25, metal: 0.65 }); cyl(0.185, 0.175, 0.055, 0.2, m); for (let i = 0; i < 8; i++) { const k = this.mesh(new THREE.ConeGeometry(0.036, 0.085, 4), m, G); k.position.set(Math.sin(i * 0.785) * 0.175, 0.262, Math.cos(i * 0.785) * 0.175); const j = this.mesh(new THREE.SphereGeometry(0.013, 10, 8), paint(i % 2 ? "#e0344a" : "#3a8be0", { rough: 0.15 }), G, 0.5); j.position.set(Math.sin(i * 0.785) * 0.187, 0.2, Math.cos(i * 0.785) * 0.187); } break; }
        case "headwrap": { const m = surface("print", col ?? "#c8452f", { accent: "#f2b63a" }); const g = new Grid(48, 18, true, [2, 1], true); g.set((u, v, o) => { const ph = u * 6.283, q = Math.abs(((ph + Math.PI) % 6.2832) - Math.PI); this.sph(v * mix(0.98, 1.85, smooth(q / 2.4)), ph, (0.05 + 0.012 * Math.sin(ph * 4 + v * 9) + 0.04 * (1 - v)) * Math.sqrt(1 - v ** 8) + 0.004, o); }); this.mesh(g.geo, m, G, 1, "#8a2c1c"); for (const d of [1, -0.6]) { const k = this.mesh(new THREE.SphereGeometry(0.055, 16, 12).scale(1.5, 0.8, 0.7), m, G, 1, "#8a2c1c"); k.position.set(d * 0.07, H.h + 0.05, 0.09); k.rotation.z = d * 0.6; } break; }
        case "kufi": { const m = surface("print", col ?? "#7a2230", { accent: "#e6b54a" }); const k = this.mesh(new THREE.CylinderGeometry(0.168, 0.19, 0.105, 36), m, G, 1, "#3a1018"); k.position.y = 0.2; break; }
        case "earrings": for (const d of [1, -1]) { const t = this.mesh(new THREE.TorusGeometry(0.019, 0.0045, 8, 18), paint(col ?? "#f3c23a", { rough: 0.2, metal: 0.7 }), c, 0.5); t.position.set(d * (H.w + 0.012), -0.08, -0.005); t.rotation.y = 0.5 * d; } break;
        case "necklace": { const L = Array.from({ length: 15 }, () => this.mesh(new THREE.SphereGeometry(0.0115, 10, 8), paint(col ?? "#f2b92e", { rough: 0.3 }), this.group, 0.5)); this.dyn.push((T) => L.forEach((m, i) => { const q = mix(-1.15, 1.15, i / 14); T(0.93 - 0.11 * Math.cos(q * 1.25), q, 0.02, m.position); })); break; }
        case "watch": { const m = this.mesh(new THREE.TorusGeometry(0.037 * this.lk, 0.009, 8, 20), paint(col ?? "#2b2b33"), this.hands.L, 0.6); m.rotation.x = Math.PI / 2; m.position.y = -0.016; const f = this.mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.01, 18), paint("#f6f1e6", { rough: 0.2 }), this.hands.L, 0.6); f.rotation.x = Math.PI / 2; f.position.set(0, -0.016, -0.044 * this.lk); break; }
        case "backpack": { const m = paint(col ?? "#d8662f", { rough: 0.9 }), b = this.mesh(new THREE.SphereGeometry(1, 24, 18).scale(0.14, 0.17, 0.085), m, this.chestG); b.position.set(0, 0.12, -0.19); const k = this.mesh(new THREE.SphereGeometry(1, 18, 12).scale(0.1, 0.07, 0.04), paint(tone(col ?? "#d8662f", -0.1)), this.chestG); k.position.set(0, 0.07, -0.265); for (const d of [1, -1]) this.patch(0.5, 0.93, () => d * 0.78, () => d * 1.0, 0.03, paint(tone(col ?? "#d8662f", -0.1)), { nu: 3, nv: 10 }); break; }
        case "stethoscope": { const m = paint(col ?? "#34465a", { rough: 0.4 }); const L = Array.from({ length: 26 }, () => this.mesh(new THREE.SphereGeometry(0.0085, 8, 6), m, this.group, 0.4)); this.dyn.push((T) => L.forEach((q, i) => { const w = i / 25 * 2 - 1; T(0.93 - 0.32 * (1 - w * w), w * 1.05, 0.036, q.position); })); const d = this.mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.012, 18), paint("#cfd6dd", { metal: 0.6, rough: 0.3 }), this.group, 0.5); this.dyn.push((T) => T(0.6, 0, 0.042, d.position)); d.rotation.x = Math.PI / 2; break; } }
      if (G.children.length) c.add(G); }
  }

  // ------------------------------------------------------------------ posing
  /** last solved joints, local space */
  joints: Record<string, THREE.Vector3> = {};
  apply(p: RigPose) {
    const eul = (r: V3) => new THREE.Quaternion().setFromEuler(new THREE.Euler(r[0], r[1], r[2], "YXZ")), up = new THREE.Vector3();
    this.breath = p.breath ?? 0; this.hipsP.set(...p.hips); this.qP.copy(eul(p.pelvis)); this.qC.copy(this.qP).multiply(eul(p.chest));
    this.bot.copy(this.hipsP).add(up.set(0, -0.066, 0).applyQuaternion(this.qP)); this.mid.copy(this.hipsP).add(up.set(0, 0.13, 0).applyQuaternion(this.qP)); this.topP.copy(this.mid).add(up.set(0, 0.3 + this.breath * 0.003, 0).applyQuaternion(this.qC));
    this.chestG.position.copy(this.mid); this.chestG.quaternion.copy(this.qC); this.head.position.copy(this.topP).add(up.set(0, 0.008, 0.006).applyQuaternion(this.qC)); this.head.quaternion.copy(this.qC).multiply(eul(p.head));
    this.dyn.forEach((f) => f(this.torsoPt));
    const J = this.joints, sp = new THREE.Vector3(), sq = new THREE.Quaternion(); this.spine(0.82, sp, sq);
    for (const side of ["L", "R"] as const) { const d = side === "L" ? 1 : -1, limb = side === "L" ? this.limbs.armL : this.limbs.armR;
      const sh = new THREE.Vector3(d * 0.148 * this.sh, 0.004, -0.002).applyQuaternion(sq).add(sp), tgt = V(side === "L" ? p.handL : p.handR), e = side === "L" ? p.elbowL : p.elbowR, pole = e ? V(e) : new THREE.Vector3(d * 0.75, -0.35, -0.65).applyQuaternion(this.qC);
      const r = ik2(sh, tgt, DIM.upper, DIM.fore + DIM.palm, pole), wrist = new THREE.Vector3().lerpVectors(r.joint, r.tip, DIM.fore / (DIM.fore + DIM.palm)); limb.set(sh, r.joint, wrist, r.normal);
      const y = r.tip.clone().sub(r.joint).normalize(), ph = side === "L" ? p.palmL : p.palmR, z = (ph ? V(ph) : new THREE.Vector3(-d, 0, -0.25).applyQuaternion(this.qC)).addScaledVector(y, -0).clone(); z.addScaledVector(y, -z.dot(y)); if (z.lengthSq() < 1e-5) z.set(0, 0, 1).addScaledVector(y, -y.z); z.normalize(); const x = new THREE.Vector3().crossVectors(y, z);
      const h = this.hands[side]; h.position.copy(wrist); h.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z)); this.shapeHand(side, (side === "L" ? p.shapeL : p.shapeR) ?? "relaxed"); J["shoulder" + side] = sh; J["elbow" + side] = r.joint; J["hand" + side] = r.tip; J["wrist" + side] = wrist; J["grip" + side] = r.tip.clone().addScaledVector(z, 0.026);
      const leg = side === "L" ? this.limbs.legL : this.limbs.legR, ft = side === "L" ? p.footL : p.footR, hip = new THREE.Vector3(d * DIM.hipX, 0, 0).applyQuaternion(this.qP).add(this.hipsP), kp = side === "L" ? p.kneeL : p.kneeR;
      const kn = ik2(hip, V(ft.p), DIM.thigh, DIM.shin, kp ? V(kp) : new THREE.Vector3(Math.sin(ft.yaw), 0.05, Math.cos(ft.yaw)).add(new THREE.Vector3(0, 0, 0.4).applyQuaternion(this.qP))); leg.set(hip, kn.joint, kn.tip, kn.normal);
      const f = this.feet[side]; f.position.copy(kn.tip); f.rotation.set(ft.pitch, ft.yaw, 0, "YXZ"); J["hip" + side] = hip; J["knee" + side] = kn.joint; J["ankle" + side] = kn.tip; }
    this.limbDyn.forEach((f) => f()); J.headC = new THREE.Vector3(0, DIM.headC * this.hk, 0).applyQuaternion(this.head.quaternion).add(this.head.position); J.chest = sp; J.hips = this.hipsP.clone();
    const t = p.time ?? 0; this.faceUpdate.forEach((f) => f(p.face, t));
  }
  /** joint in world space (call after group.updateMatrixWorld) */
  world(name: string) { return this.joints[name].clone().applyMatrix4(this.group.matrixWorld); }
  get headRadius() { return Math.max(this.H.w, this.H.h) * this.hk * this.scale; }
  dispose() { this.group.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) m.geometry.dispose(); }); }
}
