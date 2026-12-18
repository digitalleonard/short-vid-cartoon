// LIGHTING · presets per time of day and place: a key with soft shadows, a cool/warm fill, a rim that lifts characters off the
// background, a painted sky that also lights the scene, and haze with distance.
import * as THREE from "three";
import { V3 } from "../util";
export interface LightPreset {
  sky: [string, string, string]; /** zenith, middle, horizon */ sun: string; sunI: number; sunDir: V3; hemi: [string, string, number]; rim: string; rimI: number; fill: string; fillI: number;
  env: number; exposure: number; fog: [string, number, number]; clouds: number; stars: number; lamps: number; interior?: boolean; luma: [number, number];
}
export const LIGHTS: Record<string, LightPreset> = {
  morning: { sky: ["#5fa8e8", "#a9d6f2", "#ffe3bd"], sun: "#ffe0b0", sunI: 3.1, sunDir: [-0.75, 0.62, 0.62], hemi: ["#cfe6ff", "#a88c62", 0.75], rim: "#ffe9c4", rimI: 1.5, fill: "#bcd8ff", fillI: 0.45, env: 0.5, exposure: 1.02, fog: ["#e9e6da", 22, 130], clouds: 0.5, stars: 0, lamps: 0, luma: [75, 205] },
  day: { sky: ["#2f86dd", "#7cc0f2", "#d9effa"], sun: "#fff3da", sunI: 3.4, sunDir: [-0.55, 0.95, 0.68], hemi: ["#cde6ff", "#9c8a62", 0.8], rim: "#fff6e0", rimI: 1.2, fill: "#c3dcff", fillI: 0.45, env: 0.5, exposure: 1, fog: ["#cfe6f2", 26, 150], clouds: 0.62, stars: 0, lamps: 0, luma: [80, 215] },
  golden: { sky: ["#4a6fb5", "#f0a46c", "#ffd58a"], sun: "#ffcc92", sunI: 3.5, sunDir: [-0.95, 0.42, 0.5], hemi: ["#ffe9d2", "#93806c", 0.95], rim: "#ffc578", rimI: 2.4, fill: "#8fa8e6", fillI: 0.6, env: 0.45, exposure: 1.03, fog: ["#f6c891", 16, 110], clouds: 0.55, stars: 0, lamps: 0.4, luma: [65, 200] },
  overcast: { sky: ["#8fa3b5", "#b4c2cc", "#d5dcdf"], sun: "#eef3f7", sunI: 1.7, sunDir: [-0.4, 1, 0.5], hemi: ["#dbe6ee", "#85806f", 1.15], rim: "#f0f6ff", rimI: 0.9, fill: "#c8d4e0", fillI: 0.5, env: 0.6, exposure: 0.98, fog: ["#c5ced3", 14, 90], clouds: 1, stars: 0, lamps: 0.2, luma: [60, 190] },
  dusk: { sky: ["#2b3a78", "#8a66a8", "#f29a7a"], sun: "#ffc3a2", sunI: 2.5, sunDir: [-0.95, 0.4, 0.4], hemi: ["#cfcdf2", "#857a88", 1.35], rim: "#ffb08a", rimI: 2.2, fill: "#a9b2ea", fillI: 1.3, env: 0.55, exposure: 1.16, fog: ["#b98aa6", 14, 100], clouds: 0.5, stars: 0.25, lamps: 1, luma: [40, 165] },
  night: { sky: ["#0c1a44", "#1c3570", "#3d5a96"], sun: "#a9c4ff", sunI: 1.5, sunDir: [0.55, 0.9, 0.5], hemi: ["#6f8de0", "#2d3350", 0.75], rim: "#9fc0ff", rimI: 2.1, fill: "#ffb873", fillI: 0.35, env: 0.35, exposure: 1.12, fog: ["#2a4278", 14, 95], clouds: 0.3, stars: 1, lamps: 1, luma: [25, 130] },
  interior_day: { sky: ["#6fb0ea", "#b9dcf5", "#eef7fb"], sun: "#ffedcf", sunI: 2.7, sunDir: [-0.62, 0.95, 0.8], hemi: ["#fff6ec", "#cbb8a4", 1.05], rim: "#ffffff", rimI: 1.0, fill: "#c9dcff", fillI: 0.55, env: 0.45, exposure: 0.98, fog: ["#efe6d8", 30, 160], clouds: 0.5, stars: 0, lamps: 0.45, interior: true, luma: [75, 210] },
  interior_evening: { sky: ["#30407f", "#a06a9c", "#f7a578"], sun: "#ffe0bd", sunI: 1.9, sunDir: [-0.6, 0.95, 0.85], hemi: ["#ffeedd", "#a08878", 0.95], rim: "#ffc68f", rimI: 1.5, fill: "#93a5ec", fillI: 0.55, env: 0.35, exposure: 1.02, fog: ["#c99a86", 30, 160], clouds: 0.5, stars: 0.2, lamps: 1, interior: true, luma: [50, 190] },
  interior_night: { sky: ["#0a1638", "#16295c", "#2a447c"], sun: "#ffc88c", sunI: 1.25, sunDir: [0.4, 1, 0.75], hemi: ["#8a9be0", "#4a3a44", 0.6], rim: "#8fb4ff", rimI: 1.9, fill: "#7f9cf0", fillI: 0.6, env: 0.28, exposure: 1.08, fog: ["#22335e", 30, 160], clouds: 0.2, stars: 1, lamps: 1.3, interior: true, luma: [28, 150] },
  fantasy: { sky: ["#3a2a8c", "#b45fc8", "#ffc6d9"], sun: "#ffd9f0", sunI: 2.8, sunDir: [-0.6, 0.85, 0.65], hemi: ["#d9c2ff", "#5a6a8c", 0.9], rim: "#9ff0ff", rimI: 2.4, fill: "#8ff0e0", fillI: 0.6, env: 0.5, exposure: 1.03, fog: ["#d9a6dc", 16, 95], clouds: 0.6, stars: 0.5, lamps: 1, luma: [55, 200] },
};
export const LIGHT_NAMES = Object.keys(LIGHTS);

const SKY_FS = `uniform vec3 a,b,c,sunC; uniform vec3 sd; uniform float clouds,stars,t; varying vec3 vd;
float h(vec3 p){ return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453); }
float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); float A=h(vec3(i,1.)),B=h(vec3(i+vec2(1,0),1.)),C=h(vec3(i+vec2(0,1),1.)),D=h(vec3(i+vec2(1,1),1.)); return mix(mix(A,B,f.x),mix(C,D,f.x),f.y); }
float fbm(vec2 p){ float s=0.,k=.5; for(int i=0;i<5;i++){ s+=k*n(p); p=p*2.03+7.1; k*=.5; } return s; }
void main(){ vec3 d=normalize(vd); float y=max(d.y,0.); vec3 col=mix(c,b,smoothstep(0.,.22,y)); col=mix(col,a,smoothstep(.16,.75,y));
 float s=max(dot(d,normalize(sd)),0.); col+=sunC*(pow(s,260.)*1.6+pow(s,14.)*.16)*(1.-stars*.6);
 if(stars>0.){ vec3 q=floor(d*130.); float r=h(q); vec3 ce=fract(d*130.)-.5; col+=stars*smoothstep(.992,1.,r)*smoothstep(.42,.0,length(ce))*1.6*smoothstep(.05,.3,y); }
 vec2 p=d.xz/(d.y+.22)*1.5; float f=fbm(p+vec2(t*.012,0.)); float m=smoothstep(.74-clouds*.34,.86-clouds*.2,f)*smoothstep(.015,.16,y); float lit=fbm(p+vec2(t*.012,0.)+.16*normalize(sd).xz);
 vec3 cc=mix(mix(c,vec3(1.),.55),mix(b,a,.25),smoothstep(.35,.8,lit)*.6); col=mix(col,mix(col,cc,.92)*mix(1.,.55,stars),m*.9); gl_FragColor=vec4(col,1.); }`;
export class LightRig {
  group = new THREE.Group(); sun: THREE.DirectionalLight; rim: THREE.DirectionalLight; fill: THREE.DirectionalLight; hemi: THREE.HemisphereLight; dome: THREE.Mesh; preset: LightPreset; private mat: THREE.ShaderMaterial;
  constructor(public scene: THREE.Scene, name: string, o: { radius?: number; center?: V3 } = {}) {
    const P = LIGHTS[name]; if (!P) throw new Error(`unknown light "${name}". Known: ${LIGHT_NAMES.join(", ")}`); this.preset = P; const R = o.radius ?? 9, C = new THREE.Vector3(...(o.center ?? [0, 0, 0]));
    const dir = new THREE.Vector3(...P.sunDir).normalize(); this.sun = new THREE.DirectionalLight(P.sun, P.sunI); this.sun.position.copy(C).addScaledVector(dir, 40); this.sun.target.position.copy(C); this.sun.castShadow = true; this.sun.shadow.mapSize.set(4096, 4096); const sc = this.sun.shadow.camera; sc.left = sc.bottom = -R; sc.right = sc.top = R; sc.near = 4; sc.far = 80; this.sun.shadow.bias = -0.0004; this.sun.shadow.normalBias = 0.022; this.sun.shadow.radius = P.interior ? 5 : 3.2;
    this.rim = new THREE.DirectionalLight(P.rim, P.rimI); this.rim.position.copy(C).add(new THREE.Vector3(-dir.x * 18, 13, -20)); this.rim.target.position.copy(C); this.fill = new THREE.DirectionalLight(P.fill, P.fillI); this.fill.position.copy(C).add(new THREE.Vector3(-dir.x * 18, 6, 20)); this.fill.target.position.copy(C);
    this.hemi = new THREE.HemisphereLight(P.hemi[0], P.hemi[1], P.hemi[2]); const col = (h: string) => new THREE.Color(h);
    this.mat = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { a: { value: col(P.sky[0]) }, b: { value: col(P.sky[1]) }, c: { value: col(P.sky[2]) }, sunC: { value: col(P.sun) }, sd: { value: dir }, clouds: { value: P.clouds }, stars: { value: P.stars }, t: { value: 0 } }, vertexShader: "varying vec3 vd; void main(){ vd=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }", fragmentShader: SKY_FS });
    this.dome = new THREE.Mesh(new THREE.SphereGeometry(400, 48, 32), this.mat); this.dome.renderOrder = -10; this.dome.frustumCulled = false; this.dome.name = "sky";
    this.group.add(this.sun, this.sun.target, this.rim, this.rim.target, this.fill, this.fill.target, this.hemi, this.dome); scene.add(this.group); scene.fog = new THREE.Fog(P.fog[0], P.fog[1], P.fog[2]);
  }
  /** the painted sky also lights the scene (soft reflections on glass, metal, eyes) */
  bake(gl: THREE.WebGLRenderer) { const pm = new THREE.PMREMGenerator(gl), s = new THREE.Scene(), d = this.dome.clone(); s.add(d); const g = new THREE.Mesh(new THREE.CircleGeometry(390, 32).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: this.preset.hemi[1] })); g.position.y = -4; s.add(g); const rt = pm.fromScene(s, 0.02, 0.1, 1000); this.scene.environment = rt.texture; this.scene.environmentIntensity = this.preset.env; pm.dispose(); return rt; }
  update(t: number, cam: THREE.Camera) { this.mat.uniforms.t.value = t; this.dome.position.copy(cam.position).setY(0); }
}
/** soft dark blob under a body or a foot: keeps characters glued to the ground even where the sun shadow is weak */
let blobTex: THREE.Texture | null = null;
export const contactBlob = (rx: number, rz: number, k = 0.5) => { if (!blobTex && typeof document !== "undefined") { const c = document.createElement("canvas"); c.width = c.height = 128; const g = c.getContext("2d")!, r = g.createRadialGradient(64, 64, 2, 64, 64, 62); r.addColorStop(0, "rgba(255,255,255,1)"); r.addColorStop(0.45, "rgba(255,255,255,.55)"); r.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = r; g.fillRect(0, 0, 128, 128); blobTex = new THREE.CanvasTexture(c); }
  const m = new THREE.Mesh(new THREE.PlaneGeometry(2 * rx, 2 * rz).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: "#1d1420", transparent: true, opacity: k, map: blobTex, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -8 })); m.userData.noShadow = true; m.renderOrder = 2; m.name = "blob"; return m; };
