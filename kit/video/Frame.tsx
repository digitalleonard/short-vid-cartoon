// FRAME · a canvas that draws exactly the frame Remotion asks for.
import React, { useLayoutEffect, useRef, useEffect, useState } from "react";
import { AbsoluteFill, cancelRender, continueRender, delayRender, useCurrentFrame, useVideoConfig } from "remotion";
import { Renderer3D } from "./renderer";
export interface Director { draw(ctx: CanvasRenderingContext2D, r: Renderer3D, frame: number, W: number, H: number): void }
export const Frame: React.FC<{ make: (r: Renderer3D) => Director; quality?: "draft" | "final" }> = ({ make, quality }) => {
  const f = useCurrentFrame(), { width, height } = useVideoConfig(), ref = useRef<HTMLCanvasElement>(null), eng = useRef<{ r: Renderer3D; d: Director } | null>(null), [h] = useState(() => delayRender("first 3D frame"));
  const k = typeof window !== "undefined" ? Math.min(2, window.devicePixelRatio || 1) : 1, W = Math.round(width * k), H = Math.round(height * k);
  useLayoutEffect(() => { try { if (!eng.current) { const r = new Renderer3D(W, H, quality); eng.current = { r, d: make(r) }; } const c = ref.current!.getContext("2d")!; eng.current.d.draw(c, eng.current.r, f, W, H); continueRender(h); } catch (e) { cancelRender(e); } });
  useEffect(() => () => { eng.current?.r.dispose(); eng.current = null; }, []);
  return <AbsoluteFill style={{ background: "#000" }}><canvas ref={ref} width={W} height={H} style={{ width: "100%", height: "100%" }} /></AbsoluteFill>;
};
