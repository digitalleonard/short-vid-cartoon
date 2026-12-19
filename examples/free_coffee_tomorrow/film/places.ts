// THE PLACES. Every export is one place.
import { field, room, street } from "../../../kit/whiteface";
export const cafe = room({ counter: true, wall: "#F4CC74", panel: "#2E8B6A", board: ["COFFEE", "$3"] });
export const town = street({ sign: "OLD CAFE", wall: "#F4C661", shutters: "#2E8B6A", signColor: "#2E6B52" });
export const park = field({ sunset: true });
export const opposite = street({ sign: "NEW CAFE", wall: "#8FC7E0", shutters: "#D8483A", roof: "#5B6C9E", signColor: "#B8372E", houses: ["#F3D9A0", "#EFA985", "#8FC7C0", "#F4C661"] });
