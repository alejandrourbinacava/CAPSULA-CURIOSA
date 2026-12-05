// f3-fetch: baja los clips de vídeo del formato 3 que no están en disco (enlace directo guardado en episodes/<slug>/f3/stock.json).
// Lo usa el workflow (los .mp4 no se versionan). Uso: node scripts/f3-fetch.mjs episodes/<slug>
import fs from "node:fs"; import path from "node:path";
const dir = process.argv[2].replace(/[\\/]+$/, "");
const stock = JSON.parse(fs.readFileSync(path.join(dir, "f3", "stock.json"), "utf8"));
const used = fs.existsSync(path.join(dir, "f3", "media-used.json")) ? new Set(JSON.parse(fs.readFileSync(path.join(dir, "f3", "media-used.json"), "utf8"))) : null;
const jobs = Object.values(stock).filter(s => s.kind === "video" && (!used || used.has(s.file)) && !fs.existsSync(path.join("public", s.file)));
let ok = 0, ko = 0;
await Promise.all(Array.from({ length: 6 }, async () => { while (jobs.length) { const s = jobs.shift();
  for (let a = 0; a < 3; a++) { try { const r = await fetch(s.dl); if (!r.ok) throw new Error(r.status); fs.mkdirSync(path.dirname(path.join("public", s.file)), { recursive: true }); fs.writeFileSync(path.join("public", s.file), Buffer.from(await r.arrayBuffer())); ok++; break; } catch (e) { if (a === 2) { ko++; console.log("✗", s.file, e.message); } } } } }));
console.log(`f3-fetch: ${ok} clips bajados · ${ko} fallidos`); if (ko) process.exit(1);
