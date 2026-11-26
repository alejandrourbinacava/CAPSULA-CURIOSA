// recupera imágenes YA generadas en ai33 (tareas done) cuyo guardado se perdió: las mete en la librería por slug del query
import fs from "node:fs"; import path from "node:path"; import { execFileSync } from "node:child_process"; import { cleanAlphaPng } from "../scripts/png-clean.mjs";
const K = fs.readFileSync(".env", "utf8").match(/^AI33_API_KEY\s*=\s*(.+)$/m)[1].trim().replace(/^["']|["']$/g, "");
const LIB = "public/assets/library"; const conceptSlug = (q) => q.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "").slice(0, 40);
let saved = 0, skipped = 0;
for (const page of [1, 2, 3]) {
  const j = await (await fetch(`https://api.ai33.pro/v1/tasks?type=imagen2&page=${page}&limit=100`, { headers: { "xi-api-key": K } })).json(); const ts = j.data || []; if (!ts.length) break;
  for (const t of ts) {
    if (t.status !== "done") continue; const p = t.metadata?.prompt || ""; const m = p.match(/^2D vector doodle illustration of (.+?)\. Hand-drawn whiteboard/s); if (!m) continue;
    const lf = path.join(LIB, conceptSlug(m[1]) + ".png"); if (fs.existsSync(lf)) { skipped++; continue; }
    const u = t.metadata?.result_images?.[0]?.imageUrl; if (!u) continue;
    const tmp = path.join(LIB, "_rec.png"); fs.writeFileSync(tmp, Buffer.from(await (await fetch(u)).arrayBuffer()));
    try { execFileSync("python", ["scripts/whitekey.py", tmp, tmp + ".o.png"]); fs.writeFileSync(lf, cleanAlphaPng(fs.readFileSync(tmp + ".o.png"), 12)); saved++; } finally { fs.rmSync(tmp, { force: true }); fs.rmSync(tmp + ".o.png", { force: true }); }
  }
}
console.log(`recuperadas ${saved} · ya existentes ${skipped}`);
