#!/usr/bin/env node
// Make /short-vid-cartoon available in every Claude Code session on this computer.
//   install_skill.mjs           copy the skill, with a clean copy of the studio inside it
//   install_skill.mjs --link    as above, and use THIS folder as the studio
//   --update replaces an earlier install; --dir FOLDER installs somewhere else
import fs from "node:fs"; import path from "node:path"; import os from "node:os"; import { ROOT } from "./lib.mjs";
const a = process.argv.slice(2), d = a.indexOf("--dir"), base = d >= 0 ? path.resolve(a[d + 1]) : path.join(os.homedir(), ".claude", "skills"), to = path.join(base, "short-vid-cartoon"), from = path.join(ROOT, ".claude/skills/short-vid-cartoon"); let keep = null;
if (fs.existsSync(to)) { if (!a.includes("--update")) { console.error(`ERROR  ${to} already exists. Nothing was changed. Add --update to replace it.`); process.exit(1); } if (!/name: short-vid-cartoon/.test(fs.readFileSync(path.join(to, "SKILL.md"), "utf8"))) { console.error("ERROR  that folder holds a different skill."); process.exit(1); } const p = path.join(to, "studio_path.txt"); if (fs.existsSync(p)) keep = fs.readFileSync(p, "utf8"); fs.rmSync(to, { recursive: true }); }
const SKIP = new Set(["node_modules", ".venv", "out", "public", ".git", ".claude", "shorts"]);
fs.cpSync(from, to, { recursive: true }); fs.cpSync(ROOT, path.join(to, "studio"), { recursive: true, filter: (f) => { const r = path.relative(ROOT, f); return !SKIP.has(r.split(path.sep)[0]) && !/__pycache__|\.DS_Store|[\\/]output[\\/]|[\\/]checks[\\/]|audio[\\/].*\.(wav|aiff|mp3)$/.test(r); } }); fs.mkdirSync(path.join(to, "studio/shorts"), { recursive: true });
if (a.includes("--link")) keep = ROOT + "\n"; if (keep) fs.writeFileSync(path.join(to, "studio_path.txt"), keep); console.log(`Installed ${to}\nStart a new Claude Code session and type /short-vid-cartoon`);
