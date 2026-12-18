// ENGINE · the kit running in node (bundled on demand): compile, check, fix, document. Nothing is rendered here.
import fs from "node:fs"; import path from "node:path";
import { compile, Sources } from "../kit/scene/compile";
import { AudioData, Project } from "../kit/scene/types";
import { runChecks } from "../checkers/index";
import { applyFixes } from "../checkers/fixes";
import { productionSheet, storyboard } from "./docs";
import { GESTURES, BODY_ACTIONS, PROP_ACTIONS } from "../kit/animation/gestures";
import { ENVS, PROP_NAMES, HAND_PROPS, buildEnv } from "../kit/environments";
import { LIGHT_NAMES } from "../kit/lighting"; import { EMOTION_NAMES } from "../kit/character/face"; import { TRANSITIONS, FX } from "../kit/scene/compile"; import { fingerprint, validateSpec, ACCESSORIES } from "../kit/character/spec";
const J = (f: string) => { try { return JSON.parse(fs.readFileSync(f, "utf8")); } catch (e: any) { throw new Error(`${f}: ${e.message}`); } }, dirJson = (d: string) => Object.fromEntries((fs.existsSync(d) ? fs.readdirSync(d) : []).filter((f) => f.endsWith(".json")).map((f) => { const j = J(path.join(d, f)); return [j.id ?? f.slice(0, -5), j]; }));
export const load = (dir: string): Sources & { estimated: boolean } => { const project: Project = J(path.join(dir, "project.json")), tf = path.join(dir, "audio/timing.json"); let audio: AudioData, estimated = false; if (fs.existsSync(tf)) audio = J(tf); else { const s = process.env.SVC_SCRIPT ?? ""; audio = estimate(s); estimated = true; } const scenes = Object.fromEntries((project.scenes ?? []).filter((id) => fs.existsSync(path.join(dir, "scenes", id + ".json"))).map((id) => [id, J(path.join(dir, "scenes", id + ".json"))])); return { project, scenes, characters: dirJson(path.join(dir, "characters")), environments: dirJson(path.join(dir, "environments")), audio, estimated }; };
/** before a voice exists: an ordinary reading pace, so boards can be planned. Never used for a final render. */
const estimate = (text: string): AudioData => { let t = 0.25; const words: AudioData["words"] = [], visemes = [{ t: 0, v: "X" }]; for (const w of text.split(" ").filter((x) => /[\p{L}\p{N}]/u.test(x))) { const d = 0.12 + 0.048 * w.length; words.push({ w, start: +t.toFixed(3), end: +(t + d).toFixed(3), conf: 0 }); visemes.push({ t, v: "C" }, { t: t + d * 0.6, v: "B" }); t += d + (/[.!?]$/.test(w) ? 0.45 : /,$/.test(w) ? 0.2 : 0.05); } return { duration: t + 0.2, words, visemes, loud: [], loudFps: 60 }; };
const [cmd, dir, ...rest] = process.argv.slice(2);
const main = () => {
  if (cmd === "catalog") { const seats = Object.fromEntries(Object.keys(ENVS).map((p) => { const e = buildEnv({ id: p, preset: p }); return [p, { about: ENVS[p].about, light: e.light, marks: Object.keys(e.marks), seats: Object.keys(e.seats), objects: [...new Set(e.colliders.map((c) => c.name))] }]; })); console.log(JSON.stringify({ environments: seats, lights: LIGHT_NAMES, emotions: EMOTION_NAMES, body_actions: BODY_ACTIONS, prop_actions: PROP_ACTIONS, gestures: Object.fromEntries(Object.entries(GESTURES).map(([k, g]) => [k, g.about])), hand_props: Object.keys(HAND_PROPS), props: PROP_NAMES, transitions: TRANSITIONS, effects: FX, accessories: ACCESSORIES }, null, 1)); return; }
  const S = load(dir);
  if (cmd === "lock") { console.log(JSON.stringify(Object.fromEntries(Object.entries(S.characters).map(([k, c]) => { const e = validateSpec(c); if (e.length) throw new Error(`${k}: ${e.join("; ")}`); return [k, fingerprint(c)]; })))); return; }
  if (cmd === "fix") { const done = applyFixes(S, dir, (id, spec) => fs.writeFileSync(path.join(dir, "scenes", id + ".json"), JSON.stringify(spec, null, 2) + "\n"), rest.includes("--dry")); console.log(JSON.stringify(done)); return; }
  const { timeline, issues } = compile(S), errs = issues.filter((i) => i.level === "error");
  fs.mkdirSync(path.join(dir, "checks"), { recursive: true });
  if (cmd === "compile") { for (const i of issues) console.log(`${i.level === "error" ? "ERROR" : "warn "}  ${i.where}: ${i.msg}`); if (errs.length) process.exit(1); fs.writeFileSync(path.join(dir, "checks/timeline.json"), JSON.stringify(timeline)); console.log(`${timeline.scenes.length} scenes, ${timeline.scenes.reduce((a, s) => a + s.shots.length, 0)} shots, ${timeline.duration.toFixed(2)} s, ${timeline.frames} frames${S.estimated ? " (timing ESTIMATED: no voiceover yet)" : ""}`); return; }
  if (cmd === "docs") { if (errs.length) { errs.forEach((i) => console.error(`ERROR  ${i.where}: ${i.msg}`)); process.exit(1); } fs.writeFileSync(path.join(dir, "storyboard.md"), storyboard(S, timeline)); fs.writeFileSync(path.join(dir, "production_sheet.md"), productionSheet(S, timeline)); console.log("storyboard.md and production_sheet.md written"); return; }
  if (cmd === "check") { const rep = runChecks(S, timeline, issues); fs.writeFileSync(path.join(dir, "checks/scene_report.json"), JSON.stringify(rep, null, 1)); console.log(JSON.stringify(rep)); return; }
  throw new Error("unknown engine command " + cmd); };
try { main(); } catch (e: any) { console.error(process.env.SVC_DEBUG ? e.stack : "ERROR  " + e.message); process.exit(1); }
