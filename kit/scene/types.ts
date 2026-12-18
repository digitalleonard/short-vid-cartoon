// TYPES · what a short is made of on disk, and the compiled timeline every other part reads.
import { CharacterSpec } from "../character/spec";
import { EnvSpec } from "../environments";
import { PropOpts } from "../environments/props";
import { V3 } from "../util";
/** a moment: seconds from scene start, or a spoken word ("mango", "mango#2", "mango+0.3", "end-1", "start+0.5") */
export type Cue = number | string;
/** a place: a mark or seat name, a character id, a prop id, "camera", or coordinates */
export type Where = string | { x: number; z: number; y?: number };
export interface Action { do: string; at?: Cue; until?: Cue; dur?: number; to?: Where; target?: Where; face?: Where | number; prop?: string; seat?: string; hand?: "left" | "right"; speed?: number; height?: number; gone?: boolean }
export interface EmotionKey { at: Cue; emotion: string }
export interface CastMember { character: string; start?: Where; seat?: string; face?: Where | number; emotion?: string; emotions?: EmotionKey[]; look?: Where; actions?: Action[]; enter?: Cue; exit?: Cue }
export interface ScenePropKey { at: Cue; dur?: number; x?: number; y?: number; z?: number; yaw?: number; scale?: number; hide?: boolean; show?: boolean }
export interface SceneProp { id: string; prop: string; x?: number; y?: number; z?: number; on?: string; yaw?: number; scale?: number; held_by?: string; hand?: "left" | "right"; hidden?: boolean; opts?: PropOpts; keys?: ScenePropKey[] }
export type ShotType = "extreme_wide" | "wide" | "full" | "medium" | "close" | "extreme_close" | "over_shoulder" | "low" | "high" | "top";
export type MoveType = "static" | "push_in" | "pull_out" | "dolly_left" | "dolly_right" | "track" | "orbit_left" | "orbit_right" | "crane_up" | "crane_down" | "reveal";
export interface Shot { at?: Cue; type: ShotType; on?: Where | Where[]; over?: string; move?: MoveType; amount?: number; angle?: number; from?: Where; offset?: V3; zoom?: number }
export interface Fx { at: Cue; dur?: number; until?: Cue; type: string; on?: Where; color?: string; count?: number }
export interface Sfx { at: Cue; sound: string; gain?: number; dur?: number }
export interface SceneSpec { id: string; title?: string; purpose?: string; words: [number, number]; environment: string; light?: string; cast: CastMember[]; props?: SceneProp[]; shots: Shot[]; fx?: Fx[]; sfx?: Sfx[]; transition?: { type: string; dur?: number }; visual?: string }
export interface Dialogue { speaker: string; words: [number, number] }
export interface Project { id: string; title: string; width?: number; height?: number; fps?: number; seed?: number; captions?: "none" | "standard" | "word"; caption_color?: string; scenes: string[]; dialogue?: Dialogue[]; narrator?: string; tail?: number; target_seconds?: number; audio?: { voice?: string; placeholder?: boolean }; music?: { mood?: string; gain_db?: number; file?: string } | null; approvals?: Record<string, { at: string; files: Record<string, string> }>; characters?: Record<string, string> }
export interface Word { w: string; start: number; end: number; conf?: number }
export interface VisemeKey { t: number; v: string }
export interface AudioData { duration: number; words: Word[]; visemes: VisemeKey[]; loud: number[]; loudFps: number; source?: string; viseme_source?: string }
type Abs<T> = Omit<T, "at" | "until"> & { t: number; t1?: number };
export type AbsAction = Abs<Action>;
export interface TScene { id: string; title: string; index: number; start: number; end: number; env: EnvSpec; cast: (Omit<CastMember, "actions" | "emotions"> & { spec: CharacterSpec; actions: AbsAction[]; emotions: { t: number; emotion: string }[]; t0?: number; t1?: number })[]; props: (Omit<SceneProp, "keys"> & { keys: Abs<ScenePropKey>[] })[]; shots: (Abs<Shot> & { t1: number })[]; fx: Abs<Fx>[]; sfx: Abs<Sfx>[]; transition: { type: string; dur: number } }
export interface Timeline { id: string; title: string; width: number; height: number; fps: number; frames: number; duration: number; seed: number; captions: "none" | "standard" | "word"; captionColor: string; scenes: TScene[]; words: (Word & { speaker: string })[]; visemes: VisemeKey[]; loud: number[]; loudFps: number; hasAudio: boolean; audioFile?: string; quality?: "draft" | "final" }
