import React from "react";
import { Composition } from "remotion";
import { Short } from "./Short";
import { CastSheet, CharacterSheet, EnvSheet } from "./Sheets";
const EMPTY: any = { id: "empty", title: "", width: 1080, height: 1920, fps: 30, frames: 1, duration: 1, seed: 1, captions: "none", captionColor: "#fff", scenes: [], words: [], visemes: [], loud: [], loudFps: 30, hasAudio: false };
export const Root: React.FC = () => <>
  <Composition id="Short" component={Short as any} width={1080} height={1920} fps={30} durationInFrames={1} defaultProps={{ timeline: EMPTY }} calculateMetadata={({ props }: any) => ({ width: props.timeline.width, height: props.timeline.height, fps: props.timeline.fps, durationInFrames: props.timeline.frames })} />
  <Composition id="Cast" component={CastSheet as any} width={1600} height={1100} fps={30} durationInFrames={1} defaultProps={{ cast: [] }} />
  <Composition id="Character" component={CharacterSheet as any} width={1300} height={1300} fps={30} durationInFrames={1} defaultProps={{ spec: null }} />
  <Composition id="Environments" component={EnvSheet as any} width={1960} height={2200} fps={30} durationInFrames={1} defaultProps={{ cols: 7 }} calculateMetadata={({ props }: any) => { const n = props.envs?.length; return n ? { width: n * 540, height: 960 } : {}; }} />
</>;
