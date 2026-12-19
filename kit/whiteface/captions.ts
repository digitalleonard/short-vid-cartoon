// WHITE-FACED STYLE · captions: big words low in the picture, the spoken one in colour; or calm subtitles.
import type { SpokenWord } from "./stage";
/** part of the picture height that captions use: keep faces and key props out of it */
export const BAND = [0.675, 0.755];
export const lines = (W: SpokenWord[], mode: string) => { const L: number[][] = [], n = mode === "word" ? 3 : 6, chars = mode === "word" ? 12 : 30; let l: number[] = [], c = 0; const flush = () => { if (l.length) L.push(l); l = []; c = 0; }; W.forEach(({ w }, i) => { if (l.length && (l.length >= n || c + w.length > chars)) flush(); l.push(i); c += w.length; if (/[.!?]["”’']?$/.test(w)) flush(); }); flush(); return L; };
export const current = (W: SpokenWord[], L: number[][], T: number) => { let k = -1; L.forEach((l, i) => { if (T >= W[l[0]].start - 0.03) k = i; }); if (k < 0) return null; const l = L[k], nx = L[k + 1]; if (T > W[l[l.length - 1]].end + 0.45 && !(nx && T >= W[nx[0]].start - 0.03)) return null; let on = l[0]; for (const j of l) if (T >= W[j].start - 0.03) on = j; return { line: l, on }; };
