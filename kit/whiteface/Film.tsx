// WHITE-FACED STYLE · the film itself: places, actors, camera, captions, sound. Also the cast and places pictures.
import React, { useLayoutEffect, useMemo } from "react";
import { AbsoluteFill, Audio, Composition, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";
import { disposeCharacter } from "../legacy/character/build";
import { BAND, current, lines } from "./captions";
import { PropKit } from "./props";
import { actor, Clock, F, S, up, type Film, type V3 } from "./stage";
const setup = (gl: THREE.WebGLRenderer, scene: THREE.Scene, film: Film) => { gl.toneMapping = THREE.NeutralToneMapping; gl.toneMappingExposure = 1; scene.background = new THREE.Color(film.sky ?? "#8FCBF0"); const chars = new THREE.Group(); chars.scale.setScalar(S); scene.add(chars); return { chars, sets: Object.fromEntries(Object.entries(film.places).map(([k, f]) => { const g = f(scene); g.visible = false; return [k, g]; })) }; };
const aim = (c: THREE.Camera, pos: V3, at: V3, fov = 60) => { const cam = c as THREE.PerspectiveCamera; cam.position.set(...pos); cam.fov = fov; cam.near = 0.05; cam.far = 120; cam.lookAt(...at); cam.updateProjectionMatrix(); cam.updateMatrixWorld(); };
const Action: React.FC<{ film: Film; tl: any }> = ({ film, tl }) => {
  const f = useCurrentFrame(), { camera, scene, gl, invalidate } = useThree();
  const A = useMemo(() => { const kit = new PropKit(scene); return { ...setup(gl, scene, film), kit, Q: film.props?.(kit) ?? {}, shots: film.shots(new Clock(tl.words, tl.duration)) }; }, [scene, gl]);
  useLayoutEffect(() => {
    const T = f / tl.fps + 1e-4; let i = 0; A.shots.forEach((q, j) => { if (f >= Math.ceil(q.t * tl.fps - 0.01)) i = j; }); const q = A.shots[i], t1 = A.shots[i + 1]?.t ?? tl.duration, k = Math.min(1, Math.max(0, (T - q.t) / (t1 - q.t))), m = (a: V3, b: V3) => a.map((v, n) => v + (b[n] - v) * k) as V3, pos = m(q.cam[0], q.cam[2]);
    for (const n in A.sets) A.sets[n].visible = n === q.set; aim(camera, pos, m(q.cam[1], q.cam[3])); A.kit.hide();
    const hs = q.who(T).map(([w, p]) => actor(A.chars, w, p, T, pos, tl.words, q.shadow)); q.props?.(T, A.Q, hs, A.sets[q.set].userData); invalidate();
    return () => hs.forEach(({ g }) => { A.chars.remove(g); disposeCharacter(g); });
  });
  return null;
};
const Captions: React.FC<{ tl: any }> = ({ tl }) => {
  const T = useCurrentFrame() / tl.fps + 1e-4, { width: W, height: H } = useVideoConfig(), L = useMemo(() => lines(tl.words, tl.captions), [tl]), c = current(tl.words, L, T); if (!c) return null; const word = tl.captions === "word", u = Math.min(W, H * 0.75);
  return <div style={{ position: "absolute", left: W * 0.055, right: W * 0.055, top: H * (BAND[0] + 0.018), textAlign: "center", fontFamily: "Arial Black, Arial, sans-serif", fontSize: u * (word ? 0.0796 : 0.05), lineHeight: 1.14, fontWeight: 900, textTransform: word ? "uppercase" : "none" }}>{c.line.map((i) => <span key={i} style={{ display: "inline-block", margin: `0 ${u * (word ? 0.012 : 0.007)}px`, WebkitTextStroke: `${u * (word ? 0.013 : 0.009)}px #1a1010`, paintOrder: "stroke", color: word && i === c.on ? tl.captionColor : "#fff", transform: `scale(${word && i === c.on ? 1.06 : 1})` }}>{tl.words[i].w}</span>)}</div>;
};
const Frame: React.FC<{ film: Film; children: React.ReactNode; over?: React.ReactNode }> = ({ film, children, over }) => { const { width, height } = useVideoConfig(); return <AbsoluteFill style={{ backgroundColor: film.sky ?? "#8FCBF0" }}><ThreeCanvas width={width} height={height} shadows gl={{ antialias: true, powerPreference: "high-performance" }} camera={{ fov: 60 }}>{children}</ThreeCanvas><AbsoluteFill style={{ background: "radial-gradient(ellipse 80% 70% at 50% 48%, rgba(0,0,0,0) 62%, rgba(40,20,10,0.28) 100%)" }} />{over}</AbsoluteFill>; };
/** the cast in a row in the first place, or (frame n) two of the cast in place n */
const Pose: React.FC<{ film: Film; cast?: boolean }> = ({ film, cast }) => {
  const n = useCurrentFrame(), { camera, scene, gl, invalidate } = useThree(), A = useMemo(() => setup(gl, scene, film), [scene, gl]), ps = Object.values(film.people), names = Object.keys(film.places);
  useLayoutEffect(() => { const here = names[Math.min(n, names.length - 1)]; for (const k in A.sets) A.sets[k].visible = cast ? false : k === here; const pos: V3 = cast ? [0, 1.2, 8] : [0, 1.45, 3.9], who = cast ? ps : ps.slice(0, 2); aim(camera, pos, cast ? [0, 0.88, 0] : [0, 1.5, 0], cast ? 20 : 60); if (cast && !scene.userData.lit) { scene.userData.lit = true; scene.background = new THREE.Color("#F6DFB4"); }
    const hs = who.map((w, i) => actor(A.chars, w, { x: (i - (who.length - 1) / 2) * (cast ? 0.95 : 1.1), z: 0, face: [F.smile, F.smug, F.happy, F.oh, F.calm][i % 5], ...(i % 3 === 2 ? { hr: up(-1), hl: up(1) } : {}) }, 0.5, pos, [])); invalidate(); return () => hs.forEach(({ g }) => { A.chars.remove(g); disposeCharacter(g); }); });
  return null;
};
const EMPTY = { width: 1080, height: 1920, fps: 30, frames: 1, duration: 1, words: [], captions: "none", captionColor: "#ffd23a" };
/** the compositions of one film: registerRoot(root(film)) */
export const root = (film: Film) => { const n = Object.keys(film.people).length;
  const Short: React.FC<any> = ({ timeline: tl }) => <Frame film={film} over={<>{tl.captions !== "none" && <Captions tl={tl} />}{tl.audioFile && <Audio src={staticFile(tl.audioFile)} />}</>}><Action film={film} tl={tl} /></Frame>, Cast: React.FC = () => <Frame film={film}><Pose film={film} cast /></Frame>, Places: React.FC = () => <Frame film={film}><Pose film={film} /></Frame>;
  return () => <><Composition id="Short" component={Short} width={1080} height={1920} fps={30} durationInFrames={1} defaultProps={{ timeline: EMPTY }} calculateMetadata={({ props }: any) => ({ width: props.timeline.width, height: props.timeline.height, fps: props.timeline.fps, durationInFrames: props.timeline.frames })} /><Composition id="Cast" component={Cast} width={Math.max(800, n * 330)} height={900} fps={30} durationInFrames={1} /><Composition id="Places" component={Places} width={1080} height={1920} fps={30} durationInFrames={Math.max(1, Object.keys(film.places).length)} /></>; };
