// THE SHOTS. The recording is the clock: take every time from c.
import { F, down, faces, key, pop, up, type Clock, type Shot } from "../../../kit/whiteface";
import { hero } from "./people";
import type { Props } from "./props";
export const shots = (c: Clock): Shot[] => [
  { id: "hook", t: 0, set: "town", note: "Placeholder: the hero wonders what will happen", cam: [[0, 1.4, 3.4], [0, 1.3, 0], [0, 1.4, 3.0], [0, 1.3, 0]], sfx: [[0.6, "pop"]],
    who: (T) => [[hero, { x: 0, face: faces(T, F.smile, [0.6, F.hmm]), hr: key(T, down(-1), [0.6, up(-1)]) }]],
    props: (T, Q: Props) => { if (T > 0.6) Q.put(Q.what, [0.45, 2.15, 0], [0, 0, 0.1], pop(T, 0.6)); } },
];
