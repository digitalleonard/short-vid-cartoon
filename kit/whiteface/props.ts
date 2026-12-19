// WHITE-FACED STYLE · props. Everything is hidden at the start of each frame; a shot puts what it needs.
import * as THREE from "three";
import { Builder, canvas, flatPaint, inkOutline, lettering, type G2, type T3 } from "./places";
export class PropKit {
  all: THREE.Object3D[] = [];
  constructor(private scene: THREE.Scene) {}
  hide() { for (const o of this.all) o.visible = false; }
  /** put a prop somewhere for this frame: position, rotation, size */
  put = (o: THREE.Object3D, p: T3, r: T3 = [0, 0, 0], s: number | T3 = 1) => { o.visible = true; o.position.set(...p); o.rotation.set(...r); if (typeof s === "number") o.scale.setScalar(Math.max(s, 1e-3)); else o.scale.set(...s); return o; };
  add<O extends THREE.Object3D>(o: O, ink = 0.011): O { if (ink) inkOutline(o, { width: ink, min: 2, max: 5 }); o.visible = false; this.scene.add(o); this.all.push(o); return o; }
  /** your own solid prop: build((B) => B.box(…)) */
  build(f: (B: Builder) => void, ink = 0.011) { const B = new Builder(), g = new THREE.Group(); f(B); g.add(B.done()); return this.add(g, ink); }
  /** your own flat drawing, w x h metres, drawn on a canvas 800 px per metre */
  card(w: number, h: number, f: (g: G2, W: number, H: number) => void) { const W = Math.round(w * 800), H = Math.round(h * 800), m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ transparent: true, toneMapped: false, side: THREE.DoubleSide, map: canvas(W, H, (g) => f(g, W, H)) })); m.userData.noInk = true; return this.add(m, 0); }
  /** a sign with one or more lines: sign([["FREE COFFEE", "#2E6B52"], ["TOMORROW", "#D8392F"]], 1.5, 0.8) */
  sign(lines: [string, string][], w = 1.4, h = 0.7, paper = "#FFF6DE") { return this.card(w, h, (g, W, H) => { g.fillStyle = paper; g.strokeStyle = "#321D26"; g.lineWidth = 14; g.beginPath(); g.roundRect(8, 8, W - 16, H - 16, 24); g.fill(); g.stroke(); lettering(g, lines, W, H, 0.09); }); }
  /** big floating "?" or "!" */
  mark(s = "?", color = "#FFD23A") { return this.card(0.42, 0.5, (g, W, H) => { g.font = `900 ${H * 0.82}px Arial Black, Arial`; g.textAlign = "center"; g.textBaseline = "middle"; g.lineJoin = "round"; g.strokeStyle = "#321D26"; g.lineWidth = 46; g.strokeText(s, W / 2, H * 0.52); g.fillStyle = color; g.fillText(s, W / 2, H * 0.52); }); }
  coin(label = "$", color = "#FFC62E") { const g = new THREE.Group(), B = new Builder(); B.cyl(0.1, 0.025, flatPaint(color, 0.35), 0, 0, 0, [Math.PI / 2, 0, 0], 32); g.add(B.done()); for (const s of [1, -1]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.15, 0.15), new THREE.MeshBasicMaterial({ transparent: true, toneMapped: false, map: canvas(128, 128, (c) => lettering(c, [[label, "#8A4A12"]], 128, 128, 0)) })); m.position.z = s * 0.015; if (s < 0) m.rotation.y = Math.PI; m.userData.noInk = true; g.add(m); } return this.add(g); }
  mug(color = "#FFF6EA", band = "#D8392F") { return this.build((B) => { B.cyl(0.085, 0.16, flatPaint(color, 0.5), 0, 0.08, 0, [0, 0, 0], 28, 0.095); B.cyl(0.095, 0.035, flatPaint(band, 0.5), 0, 0.09, 0, [0, 0, 0], 28); B.cyl(0.08, 0.006, flatPaint("#5A3420", 0.4), 0, 0.163, 0, [0, 0, 0], 28); B.put(new THREE.TorusGeometry(0.05, 0.016, 10, 24), flatPaint(color, 0.5), [0.115, 0.085, 0]); }, 0.009); }
  phone(color = "#2B2F45", screen = "#8FE0C0") { return this.build((B) => { B.box(0.16, 0.3, 0.025, flatPaint(color, 0.4), 0, 0, 0, 0.012); B.box(0.135, 0.25, 0.006, flatPaint(screen, 0.3), 0, 0.005, 0.014, 0); }, 0.009); }
  bag(label = "$", color = "#C99A5B") { const g = this.build((B) => { const m = flatPaint(color, 0.85); B.ball(0.2, m, 0, 0.17, 0, [1, 0.95, 0.85]); B.cyl(0.07, 0.08, m, 0, 0.37, 0, [0, 0, 0], 16, 0.11); B.put(new THREE.TorusGeometry(0.07, 0.02, 10, 24).rotateX(Math.PI / 2), flatPaint("#7A4A2E"), [0, 0.345, 0]); }); const m = new THREE.Mesh(new THREE.PlaneGeometry(0.2, 0.2), new THREE.MeshBasicMaterial({ transparent: true, toneMapped: false, map: canvas(160, 160, (c) => lettering(c, [[label, "#4A2A18"]], 160, 160, 0)) })); m.position.set(0, 0.17, 0.176); m.userData.noInk = true; g.add(m); return g; }
  book(color = "#B8423A") { return this.build((B) => { B.box(0.26, 0.34, 0.05, flatPaint("#FFF6E2"), 0.01, 0, 0, 0.004); for (const s of [-1, 1]) B.box(0.28, 0.36, 0.014, flatPaint(color, 0.6), 0, 0, s * 0.03, 0.006); B.box(0.02, 0.36, 0.07, flatPaint(color, 0.6), -0.135, 0, 0, 0.006); }); }
  box(color = "#C98F58") { return this.build((B) => { B.box(0.42, 0.32, 0.34, flatPaint(color, 0.85), 0, 0.16, 0, 0.015); B.box(0.08, 0.325, 0.345, flatPaint("#F0DDB4", 0.8), 0, 0.162, 0, 0.004); }); }
}
