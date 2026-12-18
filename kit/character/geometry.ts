// GEOMETRY · deformable grids. Limbs, torso, clothes, brows and lips are all the same thing: a u×v grid whose points are
// recomputed each frame. Topology never changes, so nothing pops.
import * as THREE from "three";
export type P = THREE.Vector3;
export class Grid {
  geo = new THREE.BufferGeometry(); private pos: Float32Array; private tmp = new THREE.Vector3();
  constructor(public nu: number, public nv: number, public wrap = false, uvScale: [number, number] = [1, 1], flip = false) {
    const n = (nu + 1) * (nv + 1), uv = new Float32Array(n * 2), idx: number[] = []; this.pos = new Float32Array(n * 3);
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const k = j * (nu + 1) + i; uv[k * 2] = (i / nu) * uvScale[0]; uv[k * 2 + 1] = (j / nv) * uvScale[1]; }
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, b = a + 1, c = a + nu + 1, d = c + 1; flip ? idx.push(a, c, b, b, c, d) : idx.push(a, b, c, b, d, c); }
    this.geo.setAttribute("position", new THREE.BufferAttribute(this.pos, 3)); this.geo.setAttribute("uv", new THREE.BufferAttribute(uv, 2)); this.geo.setIndex(idx);
  }
  set(fn: (u: number, v: number, out: P) => void) {
    const { nu, nv, pos, tmp } = this;
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { fn(i / nu, j / nv, tmp); const k = (j * (nu + 1) + i) * 3; pos[k] = tmp.x; pos[k + 1] = tmp.y; pos[k + 2] = tmp.z; }
    this.geo.attributes.position.needsUpdate = true; this.geo.computeVertexNormals();
    if (this.wrap) { const N = this.geo.attributes.normal as THREE.BufferAttribute; for (let j = 0; j <= nv; j++) { const a = j * (nu + 1), b = a + nu, x = N.getX(a) + N.getX(b), y = N.getY(a) + N.getY(b), z = N.getZ(a) + N.getZ(b), l = Math.hypot(x, y, z) || 1; N.setXYZ(a, x / l, y / l, z / l); N.setXYZ(b, x / l, y / l, z / l); } }
    return this;
  }
}
/** rows of a tube with rounded ends: t along the limb, s radius scale, o offset along the axis in radii */
const ROWS = (() => { const r: { t: number; s: number; o: number }[] = []; for (let i = 0; i <= 3; i++) { const a = (i / 4) * Math.PI / 2; r.push({ t: 0, s: Math.sin(a), o: -Math.cos(a) }); } for (let i = 0; i <= 16; i++) r.push({ t: i / 16, s: 1, o: 0 }); for (let i = 3; i >= 0; i--) { const a = (i / 4) * Math.PI / 2; r.push({ t: 1, s: Math.sin(a), o: Math.cos(a) }); } return r; })();
export const TUBE_V = ROWS.length - 1;
/** a limb A → J → B with a softly rounded joint */
export class Limb {
  A = new THREE.Vector3(); J = new THREE.Vector3(); B = new THREE.Vector3(); n = new THREE.Vector3(1, 0, 0); l1 = 1; l2 = 1;
  set(A: P, J: P, B: P, n: P) { this.A.copy(A); this.J.copy(J); this.B.copy(B); this.n.copy(n).normalize(); this.l1 = A.distanceTo(J); this.l2 = J.distanceTo(B); return this; }
  at(t: number, p: P, tan: P) {
    const L = this.l1 + this.l2, d = t * L, w = 0.32 * Math.min(this.l1, this.l2), x = d - this.l1;
    if (x < -w) { p.lerpVectors(this.A, this.J, d / this.l1); tan.subVectors(this.J, this.A).normalize(); return; }
    if (x > w) { p.lerpVectors(this.J, this.B, x / this.l2); tan.subVectors(this.B, this.J).normalize(); return; }
    const a = new THREE.Vector3().lerpVectors(this.J, this.A, w / this.l1), b = new THREE.Vector3().lerpVectors(this.J, this.B, w / this.l2), q = (x + w) / (2 * w), u = 1 - q;
    p.set(0, 0, 0).addScaledVector(a, u * u).addScaledVector(this.J, 2 * u * q).addScaledVector(b, q * q);
    tan.set(0, 0, 0).addScaledVector(this.J, 2 * u - 2 * q).addScaledVector(a, -2 * u).addScaledVector(b, 2 * q).normalize();
  }
  /** skin or sleeve over the part t0..t1 */
  skin(g: Grid, t0: number, t1: number, r: (t: number) => number) {
    const p = new THREE.Vector3(), tan = new THREE.Vector3(), b = new THREE.Vector3(), n = new THREE.Vector3();
    return g.set((u, v, out) => { const row = ROWS[Math.round(v * TUBE_V)], t = t0 + (t1 - t0) * row.t, R = r(t), a = u * Math.PI * 2; this.at(t, p, tan);
      n.copy(this.n).addScaledVector(tan, -tan.dot(this.n)).normalize(); b.crossVectors(tan, n);
      out.copy(p).addScaledVector(n, Math.cos(a) * R * row.s).addScaledVector(b, Math.sin(a) * R * row.s).addScaledVector(tan, row.o * R * 0.75); });
  }
}
export const tube = (uv: [number, number] = [0.45, 0.5]) => new Grid(16, TUBE_V, true, uv);
/** two-bone IK with a pole; constant lengths (law of cosines, as in the original cartoon-shorts-kit skeleton) */
export const ik2 = (root: P, target: P, l1: number, l2: number, pole: P) => {
  const d = target.clone().sub(root); let L = d.length(); const dir = L > 1e-6 ? d.divideScalar(L) : new THREE.Vector3(0, -1, 0);
  L = Math.min(Math.max(L, Math.abs(l1 - l2) + 0.02), (l1 + l2) * 0.992);
  const cosA = (l1 * l1 + L * L - l2 * l2) / (2 * l1 * L), m = l1 * cosA, h = l1 * Math.sqrt(Math.max(0, 1 - cosA * cosA));
  const perp = pole.clone().addScaledVector(dir, -pole.dot(dir)); if (perp.lengthSq() < 1e-8) perp.set(dir.y, -dir.x, 0.3); perp.normalize();
  return { joint: root.clone().addScaledVector(dir, m).addScaledVector(perp, h), tip: root.clone().addScaledVector(dir, L), normal: new THREE.Vector3().crossVectors(dir, perp).normalize() };
};
// ---- ink: an inverted hull that keeps roughly the same line weight on screen
const inkCache = new Map<string, THREE.ShaderMaterial>();
export const inkMaterial = (color: THREE.Color, w = 1) => { const c = color.clone().multiplyScalar(0.2).lerp(new THREE.Color("#1a0f14"), 0.45), key = c.getHexString() + w, hit = inkCache.get(key); if (hit) return hit;
  const m = new THREE.ShaderMaterial({ side: THREE.BackSide, uniforms: { c: { value: c }, w: { value: w } },
    vertexShader: "uniform float w; void main(){ vec4 mv = modelViewMatrix*vec4(position,1.); vec3 n = normalize(normalMatrix*normal); mv.xyz += n*w*clamp(-mv.z*.0011,.0016,.0075); gl_Position = projectionMatrix*mv; }",
    fragmentShader: "uniform vec3 c; void main(){ gl_FragColor = vec4(c,1.); }" });
  inkCache.set(key, m); return m; };
export const addInk = (mesh: THREE.Mesh, w = 1) => { const m = mesh.material as THREE.MeshStandardMaterial, h = new THREE.Mesh(mesh.geometry, inkMaterial(m.map ? (mesh.userData.ink ?? new THREE.Color("#553333")) : m.color, w)); h.name = "ink"; h.frustumCulled = false; h.castShadow = h.receiveShadow = false; mesh.add(h); return mesh; };
