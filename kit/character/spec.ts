// CHARACTER SPEC · the single source of identity. A character is this data and nothing else: the rig is built once from it and
// only ever posed, so face, hair, clothes, proportions and colours cannot drift between scenes.
import { hash } from "../util";

export interface CharacterSpec {
  id: string; name: string; role?: string; description?: string;
  /** standing height in metres */ height: number;
  build?: { /** head size multiplier (1 = adult; children 1.15-1.3) */ head?: number; shoulders?: number; belly?: number; limbs?: number };
  skin: string;
  head?: { shape?: "round" | "oval" | "square" | "heart" | "long"; cheeks?: number; blush?: number };
  eyes?: { size?: number; spacing?: number; iris?: string; lashes?: boolean; tall?: number };
  brows?: { thick?: number; color?: string };
  nose?: { type?: "button" | "round" | "wide" | "long" | "hooked" | "pointed"; size?: number };
  ears?: { size?: number };
  lips?: { color?: string; full?: number };
  hair: { style: "bald" | "buzz" | "short" | "side_part" | "curly" | "afro" | "spiky" | "bob" | "long" | "bun" | "ponytail" | "braids" | "receding"; color: string };
  beard?: { style: "full" | "goatee" | "mustache" | "stubble"; color?: string };
  age?: "child" | "adult" | "elder";
  outfit: {
    top: { type: "tshirt" | "shirt" | "sweater" | "hoodie" | "dress" | "robe"; color: string; accent?: string; pattern?: "plain" | "stripes" | "pinstripe" | "plaid" | "dots" | "print" | "knit" | "denim"; sleeves?: "short" | "long" | "none" };
    layer?: { type: "jacket" | "vest" | "coat" | "apron" | "overalls"; color: string; accent?: string; pattern?: string };
    bottom?: { type: "trousers" | "shorts" | "skirt"; color: string; pattern?: string };
    shoes?: { type: "sneakers" | "boots" | "shoes" | "sandals" | "barefoot"; color: string; sole?: string };
    belt?: string; tie?: string; scarf?: string;
  };
  accessories?: { type: "glasses" | "straw_hat" | "cap" | "hard_hat" | "chef_hat" | "crown" | "headwrap" | "kufi" | "earrings" | "necklace" | "watch" | "backpack" | "stethoscope"; color?: string }[];
}
const canonical = (v: any): any => Array.isArray(v) ? v.map(canonical) : v && typeof v === "object" ? Object.fromEntries(Object.keys(v).sort().map((k) => [k, canonical(v[k])])) : v;
/** identity fingerprint: changes if any part of the design changes */
export const fingerprint = (s: CharacterSpec) => hash(JSON.stringify(canonical(s))).toString(16).padStart(8, "0");

const HEX = /^#[0-9a-fA-F]{6}$/;
const ENUM: [string, string[]][] = [
  ["head.shape", ["round", "oval", "square", "heart", "long"]], ["nose.type", ["button", "round", "wide", "long", "hooked", "pointed"]],
  ["hair.style", ["bald", "buzz", "short", "side_part", "curly", "afro", "spiky", "bob", "long", "bun", "ponytail", "braids", "receding"]],
  ["beard.style", ["full", "goatee", "mustache", "stubble"]], ["outfit.top.type", ["tshirt", "shirt", "sweater", "hoodie", "dress", "robe"]],
  ["outfit.top.pattern", ["plain", "stripes", "pinstripe", "plaid", "dots", "print", "knit", "denim"]], ["outfit.top.sleeves", ["short", "long", "none"]],
  ["outfit.layer.type", ["jacket", "vest", "coat", "apron", "overalls"]], ["outfit.bottom.type", ["trousers", "shorts", "skirt"]], ["outfit.shoes.type", ["sneakers", "boots", "shoes", "sandals", "barefoot"]]];
export const ACCESSORIES = ["glasses", "straw_hat", "cap", "hard_hat", "chef_hat", "crown", "headwrap", "kufi", "earrings", "necklace", "watch", "backpack", "stethoscope"];
export const validateSpec = (s: any): string[] => {
  const e: string[] = [], get = (p: string) => p.split(".").reduce((o: any, k) => o?.[k], s);
  for (const k of ["id", "name", "height", "skin", "hair", "outfit"]) if (s?.[k] === undefined) e.push(`missing "${k}"`);
  if (s?.height && (s.height < 0.6 || s.height > 2.4)) e.push(`height ${s.height} m is outside 0.6-2.4`);
  for (const [p, list] of ENUM) { const v = get(p); if (v !== undefined && !list.includes(v)) e.push(`${p} "${v}" is not one of ${list.join(", ")}`); }
  for (const p of ["skin", "hair.color", "outfit.top.color", "outfit.layer.color", "outfit.bottom.color", "outfit.shoes.color", "eyes.iris"]) { const v = get(p); if (v !== undefined && !HEX.test(v)) e.push(`${p} "${v}" must be #rrggbb`); }
  if (!s?.outfit?.top) e.push("missing outfit.top");
  for (const a of s?.accessories ?? []) if (!ACCESSORIES.includes(a.type)) e.push(`accessory "${a.type}" is not one of ${ACCESSORIES.join(", ")}`);
  return e;
};
