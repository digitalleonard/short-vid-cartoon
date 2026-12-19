// THE PROPS. Build each once here; shots.ts puts them in place.
import { flatPaint, type PropKit } from "../../../kit/whiteface";
const INK = "#321D26", GREEN = "#2E6B52", RED = "#D8392F";
export const props = (k: PropKit) => ({
  put: k.put,
  tomorrow: k.sign([["FREE COFFEE", GREEN], ["TOMORROW", RED]], 1.15, 0.62),
  yesterday: k.sign([["FREE COFFEE", "#2B5A9E"], ["YESTERDAY", RED]], 1.15, 0.62, "#FFF9EA"),
  later: k.sign([["1 YEAR", INK], ["LATER", INK]], 0.95, 0.5, "#FFD23A"),
  cups: Array.from({ length: 26 }, () => k.mug()),
  coins: Array.from({ length: 6 }, () => k.coin()),
  question: k.mark("?"), oops: k.mark("!", "#FF5A48"),
  ribbon: k.build((B) => { B.box(2.3, 0.07, 0.02, flatPaint(RED), 0, 0, 0, 0.005); for (const s of [-1, 1]) B.ball(0.08, flatPaint(RED), s * 0.08, 0.02, 0.02, [1, 0.65, 0.4]); }),
  bill: k.card(0.5, 0.36, (g, W, H) => { g.fillStyle = "#FFF6DE"; g.strokeStyle = INK; g.lineWidth = 12; g.beginPath(); g.roundRect(8, 8, W - 16, H - 16, 18); g.fill(); g.stroke(); g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = INK; g.font = `900 ${H * 0.26}px Arial Black, Arial`; g.fillText("300 x $3", W / 2, H * 0.33); g.fillStyle = RED; g.font = `900 ${H * 0.36}px Arial Black, Arial`; g.fillText("$900", W / 2, H * 0.68); }),
});
export type Props = ReturnType<typeof props>;
