// WHITE-FACED STYLE · everything a film file needs, from one place.
export * from "./stage"; export * from "./people"; export * from "./places"; export { PropKit } from "./props"; export { BAND } from "./captions";
import type { Film } from "./stage"; export const film = (f: Film) => f;
