// MATERIALS · surfaces painted by code: no downloads needed. In node (the checkers) there is no canvas, so the same
// geometry is built with plain colours; everything that is measured is identical to what is rendered.
import * as THREE from "three";
import { hasDOM, rng } from "../util";

type Painter = (g: CanvasRenderingContext2D, S: number, r: () => number, color: string, accent: string) => void;
const tone = (hex: string, l: number, s = 0) => { const c = new THREE.Color(hex), h = { h: 0, s: 0, l: 0 }; c.getHSL(h); return "#" + c.setHSL(h.h, Math.min(1, Math.max(0, h.s + s)), Math.min(1, Math.max(0, h.l + l))).getHexString(); };
export { tone };
const speckle = (g: CanvasRenderingContext2D, S: number, r: () => number, color: string, n: number, amp: number, size: number) => {
  for (let i = 0; i < n; i++) { g.globalAlpha = 0.12 + r() * 0.25; g.fillStyle = tone(color, (r() - 0.5) * amp); const s = size * (0.4 + r()); g.beginPath(); g.ellipse(r() * S, r() * S, s, s * (0.5 + r() * 0.5), r() * 3, 0, 7); g.fill(); } g.globalAlpha = 1; };

/** metres covered by one texture tile, and its painter */
const PAINT: Record<string, { m: number; rough: number; bump: number; px?: number; p: Painter }> = {
  wood: { m: 1.6, rough: 0.75, bump: 1.2, p: (g, S, r, c) => { const n = 8, h = S / n; for (let i = 0; i < n; i++) { g.fillStyle = tone(c, (r() - 0.5) * 0.07); g.fillRect(0, i * h, S, h);
      for (let k = 0; k < 9; k++) { g.strokeStyle = tone(c, -0.06 - r() * 0.06); g.globalAlpha = 0.35; g.lineWidth = 1 + r() * 2; const y = i * h + r() * h; g.beginPath(); g.moveTo(0, y); for (let x = 0; x <= S; x += S / 8) g.lineTo(x, y + Math.sin(x / S * 6.283 * (1 + (k % 2))) * 3); g.stroke(); }
      g.globalAlpha = 1; g.fillStyle = tone(c, -0.2); g.fillRect(0, i * h, S, 2.5); g.fillRect(((i * 0.37) % 1) * S, i * h, 2.5, h); } } },
  plank: { m: 1.2, rough: 0.8, bump: 1.6, p: (g, S, r, c) => { const n = 6, w = S / n; for (let i = 0; i < n; i++) { g.fillStyle = tone(c, (r() - 0.5) * 0.1); g.fillRect(i * w, 0, w, S);
      for (let k = 0; k < 7; k++) { g.strokeStyle = tone(c, -0.1); g.globalAlpha = 0.3; g.lineWidth = 1 + r() * 2; const x = i * w + r() * w; g.beginPath(); g.moveTo(x, 0); g.lineTo(x, S); g.stroke(); } g.globalAlpha = 1; g.fillStyle = tone(c, -0.22); g.fillRect(i * w, 0, 4, S); } } },
  brick: { m: 1.5, rough: 0.9, bump: 2, p: (g, S, r, c) => { g.fillStyle = tone(c, 0.17, -0.25); g.fillRect(0, 0, S, S); const rows = 12, h = S / rows, w = S / 5; for (let i = 0; i < rows; i++) for (let k = -1; k < 6; k++) { g.fillStyle = tone(c, (((i * 7 + ((k + 5) % 5) * 13) % 10) / 10 - 0.5) * 0.11); g.beginPath(); g.roundRect(k * w + (i % 2) * w / 2 + 3, i * h + 3, w - 6, h - 6, 4); g.fill(); } } },
  plaster: { m: 2.5, rough: 0.95, bump: 0.5, p: (g, S, r, c) => { g.fillStyle = c; g.fillRect(0, 0, S, S); speckle(g, S, r, c, 260, 0.06, 34); } },
  mud: { m: 2.2, rough: 1, bump: 1.4, p: (g, S, r, c) => { g.fillStyle = c; g.fillRect(0, 0, S, S); speckle(g, S, r, c, 420, 0.13, 22); g.strokeStyle = tone(c, -0.14); for (let i = 0; i < 10; i++) { g.globalAlpha = 0.5; g.lineWidth = 1.5; let x = r() * S, y = r() * S; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 6; k++) g.lineTo((x += (r() - 0.5) * 60), (y += r() * 34)); g.stroke(); } g.globalAlpha = 1; } },
  grass: { m: 3, rough: 1, bump: 1.5, p: (g, S, r, c) => { g.fillStyle = c; g.fillRect(0, 0, S, S); speckle(g, S, r, c, 160, 0.09, 60); for (let i = 0; i < 2600; i++) { g.strokeStyle = tone(c, (r() - 0.4) * 0.16); g.lineWidth = 1 + r() * 1.8; const x = r() * S, y = r() * S; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - 0.5) * 8, y - 5 - r() * 11); g.stroke(); } } },
  dirt: { m: 3, rough: 1, bump: 1.6, p: (g, S, r, c) => { g.fillStyle = c; g.fillRect(0, 0, S, S); speckle(g, S, r, c, 500, 0.11, 26); for (let i = 0; i < 140; i++) { g.fillStyle = tone(c, r() * 0.16 - 0.04, -0.1); g.beginPath(); g.ellipse(r() * S, r() * S, 2 + r() * 5, 2 + r() * 3, r() * 3, 0, 7); g.fill(); } } },
  sand: { m: 3, rough: 1, bump: 1, p: (g, S, r, c) => { g.fillStyle = c; g.fillRect(0, 0, S, S); speckle(g, S, r, c, 1600, 0.09, 4); g.globalAlpha = 0.25; g.strokeStyle = tone(c, -0.1); g.lineWidth = 4; for (let i = 0; i < 14; i++) { g.beginPath(); for (let x = 0; x <= S; x += 8) g.lineTo(x, (i + 0.5) * S / 14 + Math.sin(x / S * 12.566 + i) * 7); g.stroke(); } g.globalAlpha = 1; } },
  asphalt: { m: 3, rough: 0.92, bump: 0.8, p: (g, S, r, c) => { g.fillStyle = c; g.fillRect(0, 0, S, S); speckle(g, S, r, c, 3200, 0.12, 3); speckle(g, S, r, c, 40, 0.05, 60); } },
  concrete: { m: 2, rough: 0.9, bump: 0.8, p: (g, S, r, c) => { g.fillStyle = c; g.fillRect(0, 0, S, S); speckle(g, S, r, c, 380, 0.07, 24); g.fillStyle = tone(c, -0.16); g.fillRect(0, 0, S, 4); g.fillRect(0, 0, 4, S); g.fillRect(0, S / 2, S, 4); g.fillRect(S / 2, 0, 4, S); } },
  tile: { m: 1.6, rough: 0.35, bump: 0.8, p: (g, S, r, c, a) => { const n = 4, w = S / n; for (let i = 0; i < n; i++) for (let k = 0; k < n; k++) { g.fillStyle = tone((i + k) % 2 ? c : a, (r() - 0.5) * 0.03); g.fillRect(i * w, k * w, w, w); } g.fillStyle = tone(c, -0.18); for (let i = 0; i < n; i++) { g.fillRect(i * w, 0, 3, S); g.fillRect(0, i * w, S, 3); } } },
  stone: { m: 2, rough: 0.95, bump: 2.2, p: (g, S, r, c) => { g.fillStyle = tone(c, -0.18); g.fillRect(0, 0, S, S); const rows = 6, h = S / rows; for (let i = 0; i < rows; i++) { const n = 4, w = S / n; for (let k = -1; k <= n; k++) { const q = ((i * 5 + ((k + n) % n) * 3) % 7) / 7; g.fillStyle = tone(c, (q - 0.5) * 0.14); g.beginPath(); g.roundRect(k * w + (i % 2) * w / 2 + 4, i * h + 4, w - 8, h - 8, 14); g.fill(); } } speckle(g, S, r, c, 160, 0.1, 10); } },
  roof: { m: 1.6, rough: 0.85, bump: 2.2, p: (g, S, r, c) => { g.fillStyle = tone(c, -0.2); g.fillRect(0, 0, S, S); const rows = 8, h = S / rows, w = S / 8; for (let i = rows; i >= 0; i--) for (let k = -1; k < 9; k++) { g.fillStyle = tone(c, (((i % 8) * 3 + ((k + 8) % 8) * 5) % 9 / 9 - 0.5) * 0.12); g.beginPath(); g.roundRect(k * w + (i % 2) * w / 2 + 2, i * h - h * 0.35, w - 4, h * 1.25, [0, 0, w / 2, w / 2]); g.fill(); g.strokeStyle = tone(c, -0.17); g.lineWidth = 2; g.stroke(); } } },
  thatch: { m: 1.2, rough: 1, bump: 2.4, p: (g, S, r, c) => { g.fillStyle = c; g.fillRect(0, 0, S, S); for (let i = 0; i < 2200; i++) { g.strokeStyle = tone(c, (r() - 0.55) * 0.26); g.lineWidth = 1 + r() * 2.4; const x = r() * S, y = r() * S; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - 0.5) * 12, y + 40 + r() * 40); g.stroke(); } } },
  leaves: { m: 1.3, rough: 0.95, bump: 2.4, p: (g, S, r, c) => { g.fillStyle = tone(c, -0.07); g.fillRect(0, 0, S, S); for (let i = 0; i < 620; i++) { g.fillStyle = tone(c, (r() - 0.4) * 0.17, (r() - 0.5) * 0.1); g.beginPath(); g.ellipse(r() * S, r() * S, 10 + r() * 12, 5 + r() * 5, r() * 6.3, 0, 7); g.fill(); } } },
  bark: { m: 0.8, rough: 1, bump: 2.4, p: (g, S, r, c) => { g.fillStyle = c; g.fillRect(0, 0, S, S); for (let i = 0; i < 160; i++) { g.strokeStyle = tone(c, (r() - 0.6) * 0.2); g.lineWidth = 3 + r() * 7; const x = r() * S, y = r() * S; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + (r() - 0.5) * 26, y + 60, x + (r() - 0.5) * 16, y + 90 + r() * 70); g.stroke(); } } },
  metal: { m: 1.4, rough: 0.45, bump: 1.2, p: (g, S, r, c) => { const n = 14, w = S / n; for (let i = 0; i < n; i++) { const gr = g.createLinearGradient(i * w, 0, (i + 1) * w, 0); gr.addColorStop(0, tone(c, -0.09)); gr.addColorStop(0.5, tone(c, 0.06)); gr.addColorStop(1, tone(c, -0.09)); g.fillStyle = gr; g.fillRect(i * w, 0, w + 1, S); } speckle(g, S, r, c, 40, 0.1, 22); } },
  carpet: { m: 2.4, rough: 1, bump: 0.8, p: (g, S, r, c, a) => { g.fillStyle = c; g.fillRect(0, 0, S, S); g.strokeStyle = a; g.lineWidth = 12; g.strokeRect(26, 26, S - 52, S - 52); g.lineWidth = 4; g.strokeRect(50, 50, S - 100, S - 100); for (let i = 0; i < 5; i++) for (let k = 0; k < 5; k++) { g.fillStyle = (i + k) % 2 ? a : tone(c, 0.12); g.save(); g.translate((i + 0.5) * S / 5, (k + 0.5) * S / 5); g.rotate(Math.PI / 4); g.fillRect(-18, -18, 36, 36); g.restore(); } speckle(g, S, r, c, 900, 0.1, 3); } },
  wallpaper: { m: 1.4, rough: 0.95, bump: 0.2, p: (g, S, r, c, a) => { g.fillStyle = c; g.fillRect(0, 0, S, S); const n = 8; for (let i = 0; i < n; i += 2) { g.fillStyle = tone(c, -0.035); g.fillRect(i * S / n, 0, S / n, S); } g.fillStyle = a; for (let i = 0; i < 4; i++) for (let k = 0; k < 4; k++) { const x = (i + 0.5) * S / 4, y = (k + (i % 2) * 0.5 + 0.25) * S / 4; g.globalAlpha = 0.5; for (let q = 0; q < 5; q++) { g.beginPath(); g.ellipse(x + Math.cos(q * 1.257) * 9, y + Math.sin(q * 1.257) * 9, 6, 6, 0, 0, 7); g.fill(); } } g.globalAlpha = 1; } },
  // ---- fabrics (u runs around the body, v along it)
  stripes: { m: 1, rough: 0.9, bump: 0.2, px: 256, p: (g, S, r, c, a) => { g.fillStyle = c; g.fillRect(0, 0, S, S); g.fillStyle = a; for (let i = 0; i < 6; i++) g.fillRect(0, (i + 0.5) * S / 6, S, S / 12); } },
  pinstripe: { m: 1, rough: 0.9, bump: 0.1, px: 512, p: (g, S, r, c, a) => { g.fillStyle = c; g.fillRect(0, 0, S, S); g.fillStyle = a; for (let i = 0; i < 40; i++) g.fillRect(i * S / 40, 0, 2.5, S); } },
  plaid: { m: 1, rough: 0.95, bump: 0.2, px: 512, p: (g, S, r, c, a) => { g.fillStyle = c; g.fillRect(0, 0, S, S); for (let i = 0; i < 10; i++) { g.globalAlpha = 0.45; g.fillStyle = a; g.fillRect(i * S / 10, 0, S / 24, S); if (i < 5) g.fillRect(0, i * S / 5, S, S / 12); } g.globalAlpha = 1; } },
  dots: { m: 1, rough: 0.9, bump: 0.1, px: 512, p: (g, S, r, c, a) => { g.fillStyle = c; g.fillRect(0, 0, S, S); g.fillStyle = a; for (let i = 0; i < 14; i++) for (let k = 0; k < 8; k++) { g.beginPath(); g.ellipse((i + (k % 2) / 2) * S / 14, (k + 0.5) * S / 8, 7, 13, 0, 0, 7); g.fill(); } } },
  print: { m: 1, rough: 0.9, bump: 0.1, px: 512, p: (g, S, r, c, a) => { g.fillStyle = c; g.fillRect(0, 0, S, S); for (let i = 0; i < 8; i++) for (let k = 0; k < 4; k++) { const x = (i + (k % 2) / 2) * S / 8, y = (k + 0.5) * S / 4; for (const [R, col] of [[30, a], [21, tone(c, -0.15)], [12, tone(a, 0.2)]] as [number, string][]) { g.fillStyle = col; g.beginPath(); g.ellipse(x, y, R * 0.75, R * 1.5, 0, 0, 7); g.fill(); } for (let q = 0; q < 8; q++) { g.strokeStyle = tone(a, -0.1); g.lineWidth = 3; const t = q * 0.785; g.beginPath(); g.moveTo(x + Math.cos(t) * 24, y + Math.sin(t) * 48); g.lineTo(x + Math.cos(t) * 30, y + Math.sin(t) * 58); g.stroke(); } } } },
  knit: { m: 1, rough: 1, bump: 1.4, px: 512, p: (g, S, r, c) => { g.fillStyle = tone(c, -0.05); g.fillRect(0, 0, S, S); g.strokeStyle = tone(c, 0.05); g.lineWidth = 5; for (let i = 0; i < 40; i++) for (let k = 0; k < 24; k++) { const x = i * S / 40, y = k * S / 24; g.beginPath(); g.moveTo(x, y); g.lineTo(x + S / 80, y + S / 34); g.lineTo(x + S / 40, y); g.stroke(); } } },
  denim: { m: 1, rough: 0.95, bump: 0.6, px: 512, p: (g, S, r, c) => { g.fillStyle = c; g.fillRect(0, 0, S, S); speckle(g, S, r, c, 60, 0.08, 50); g.globalAlpha = 0.22; g.strokeStyle = tone(c, 0.16); g.lineWidth = 1; for (let i = -S; i < S; i += 5) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i + S, S); g.stroke(); } g.globalAlpha = 1; } },
};
export type Surface = keyof typeof PAINT;
export const SURFACES = Object.keys(PAINT);

const texCache = new Map<string, { map: THREE.Texture; bump: THREE.Texture }>(), matCache = new Map<string, THREE.MeshStandardMaterial>();
/** releases every cached texture (call when the WebGL context goes away) */
export const clearMaterials = () => { texCache.forEach((t) => { t.map.dispose(); t.bump.dispose(); }); matCache.forEach((m) => m.dispose()); texCache.clear(); matCache.clear(); };
const texture = (kind: string, color: string, accent: string) => {
  const key = `${kind}|${color}|${accent}`, hit = texCache.get(key); if (hit) return hit;
  const d = PAINT[kind], S = d.px ?? 512, cv = document.createElement("canvas"); cv.width = cv.height = S;
  const g = cv.getContext("2d")!; d.p(g, S, rng(kind + color), color, accent);
  const map = new THREE.CanvasTexture(cv); map.colorSpace = THREE.SRGBColorSpace; const bump = new THREE.CanvasTexture(cv);
  for (const t of [map, bump]) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; t.repeat.set(1 / d.m, 1 / d.m); }
  const out = { map, bump }; texCache.set(key, out); return out;
};
/** A painted surface. UVs are in metres (see geo.ts), so a brick is the same size on every wall. */
export const surface = (kind: Surface | string, color: string, o: { accent?: string; rough?: number; metal?: number; side?: THREE.Side } = {}) => {
  const accent = o.accent ?? tone(color, 0.14), key = [kind, color, accent, o.rough, o.metal, o.side].join("|"), hit = matCache.get(key); if (hit) return hit;
  const d = PAINT[kind]; if (!d) throw new Error(`unknown surface "${kind}". Known: ${SURFACES.join(", ")}`);
  const m = new THREE.MeshStandardMaterial({ roughness: o.rough ?? d.rough, metalness: o.metal ?? (kind === "metal" ? 0.35 : 0), side: o.side ?? THREE.FrontSide });
  if (hasDOM) { const t = texture(kind, color, accent); m.map = t.map; m.bumpMap = t.bump; m.bumpScale = d.bump; } else m.color.set(color);
  m.userData.kind = kind; matCache.set(key, m); return m;
};
export const paint = (color: string, o: { rough?: number; metal?: number; glow?: number; glowColor?: string; opacity?: number; side?: THREE.Side } = {}) => {
  const key = "paint|" + color + JSON.stringify(o), hit = matCache.get(key); if (hit) return hit;
  const m = new THREE.MeshStandardMaterial({ color, roughness: o.rough ?? 0.7, metalness: o.metal ?? 0, side: o.side ?? THREE.FrontSide });
  if (o.glow) { m.emissive.set(o.glowColor ?? color); m.emissiveIntensity = o.glow; }
  if (o.opacity !== undefined) { m.transparent = true; m.opacity = o.opacity; m.depthWrite = false; }
  matCache.set(key, m); return m;
};
/** a board with lettering that belongs to the world (shop sign, classroom board) */
export const signMat = (text: string, o: { bg?: string; fg?: string; w?: number; h?: number; glow?: number; font?: string } = {}) => {
  const key = "sign|" + text + JSON.stringify(o), hit = matCache.get(key); if (hit) return hit;
  const m = new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.8 }); m.userData.sign = [o.w ?? 1, o.h ?? 0.3];
  if (hasDOM) { const W = 1024, H = Math.round(1024 * (o.h ?? 0.3) / (o.w ?? 1)), cv = document.createElement("canvas"); cv.width = W; cv.height = H; const g = cv.getContext("2d")!;
    g.fillStyle = o.bg ?? "#7a3b1d"; g.fillRect(0, 0, W, H); g.strokeStyle = o.fg ?? "#fff3d6"; g.lineWidth = H * 0.03; g.strokeRect(H * 0.06, H * 0.06, W - H * 0.12, H * 0.88);
    const lines = text.split("\n"); let size = (H * 0.66) / lines.length; g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = o.fg ?? "#fff3d6";
    const font = (s: number) => `900 ${s}px ${o.font ?? '"Arial Rounded MT Bold", "Arial Black", Arial, sans-serif'}`; g.font = font(size);
    const widest = Math.max(...lines.map((l) => g.measureText(l).width)); if (widest > W * 0.86) { size *= (W * 0.86) / widest; g.font = font(size); }
    lines.forEach((l, i) => g.fillText(l, W / 2, H / 2 + (i - (lines.length - 1) / 2) * size * 1.1));
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; m.map = t; if (o.glow) { m.emissiveMap = t; m.emissive.set("#ffffff"); m.emissiveIntensity = o.glow; } }
  matCache.set(key, m); return m;
};
