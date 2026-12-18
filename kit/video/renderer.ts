// RENDERER · WebGL → ambient occlusion → gentle bloom → tone mapping → grade. Draws one frame on demand: no loop, no state.
import * as THREE from "three";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { GTAOPass } from "three/examples/jsm/postprocessing/GTAOPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";
import { ShaderPass } from "three/examples/jsm/postprocessing/ShaderPass.js";
export class Renderer3D {
  gl: THREE.WebGLRenderer; private comp: EffectComposer; private rp: RenderPass; private ao: GTAOPass; private grade: ShaderPass; canvas: HTMLCanvasElement;
  constructor(public W: number, public H: number, quality: "draft" | "final" = "final") {
    this.canvas = document.createElement("canvas"); this.gl = new THREE.WebGLRenderer({ canvas: this.canvas, antialias: false, preserveDrawingBuffer: true, powerPreference: "high-performance" });
    this.gl.setPixelRatio(1); this.gl.setSize(W, H, false); this.gl.shadowMap.enabled = true; this.gl.shadowMap.type = THREE.PCFShadowMap; this.gl.toneMapping = THREE.NeutralToneMapping;
    const s = new THREE.Scene(), c = new THREE.PerspectiveCamera(); const rt = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: 4 }); this.comp = new EffectComposer(this.gl, rt); this.rp = new RenderPass(s, c); this.comp.addPass(this.rp);
    /* three seeds this noise with Math.random: fix it, or parallel render tabs shimmer against each other */ const rnd = Math.random; let q = 1; Math.random = () => ((q = (q * 16807) % 2147483647) - 1) / 2147483646; try { this.ao = new GTAOPass(s, c, W, H); } finally { Math.random = rnd; } this.ao.output = GTAOPass.OUTPUT.Default; this.ao.blendIntensity = 0.85; this.ao.updateGtaoMaterial({ radius: 0.32, distanceExponent: 1.4, thickness: 1, scale: 1.15, samples: quality === "final" ? 16 : 8, distanceFallOff: 1, screenSpaceRadius: false }); this.ao.updatePdMaterial({ lumaPhi: 10, depthPhi: 2, normalPhi: 3, radius: 6, radiusExponent: 1, rings: 2, samples: 16 }); this.comp.addPass(this.ao);
    this.comp.addPass(new UnrealBloomPass(new THREE.Vector2(W / 2, H / 2), 0.22, 0.6, 1.05)); this.comp.addPass(new OutputPass());
    this.grade = new ShaderPass({ uniforms: { tDiffuse: { value: null }, asp: { value: W / H } }, vertexShader: "varying vec2 v; void main(){ v=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }",
      fragmentShader: "uniform sampler2D tDiffuse; varying vec2 v; void main(){ vec3 c=texture2D(tDiffuse,v).rgb; float l=dot(c,vec3(.299,.587,.114)); c=mix(vec3(l),c,1.-.12*smoothstep(.45,.95,(max(c.r,max(c.g,c.b))-min(c.r,min(c.g,c.b)))/(max(c.r,max(c.g,c.b))+.02))); c=mix(c,c*c*(3.-2.*c),.16); vec2 d=(v-vec2(.5,.52))*vec2(.9,1.); c*=1.-.2*smoothstep(.36,.85,length(d)); gl_FragColor=vec4(c,1.); }" }); this.comp.addPass(this.grade);
  }
  render(scene: THREE.Scene, cam: THREE.PerspectiveCamera, exposure = 1) { this.gl.toneMappingExposure = exposure; this.rp.scene = this.ao.scene = scene; this.rp.camera = this.ao.camera = cam;
    const a = this.ao as any; a.gtaoMaterial.uniforms.cameraNear.value = cam.near; a.gtaoMaterial.uniforms.cameraFar.value = cam.far; this.comp.render(); return this.canvas; }
  dispose() { this.comp.dispose(); this.gl.dispose(); this.gl.forceContextLoss(); }
}
