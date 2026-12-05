// f3-stickers: genera "pegatinas" (objetos sueltos, fondo transparente) para los planos del formato 3.
// Lee episodes/<slug>/stickers.json = { "nombre": "prompt en inglés", ... } y crea public/f2lib/<slug>/k_<nombre>.webp
// Caché por prompt en public/f2lib/_cache (no se vuelve a pagar). 550 créditos por pegatina.
// Uso: node scripts/f3-stickers.mjs episodes/<slug>
import fs from "node:fs"; import path from "node:path"; import crypto from "node:crypto"; import { execFileSync } from "node:child_process";
const dir = process.argv[2]; const slug = path.basename(dir);
// pegatinas: stickers.json (antiguo) + "stickers" de los planes f3/plan*.json (o --plan <archivo>)
const list = fs.existsSync(path.join(dir, "stickers.json")) ? JSON.parse(fs.readFileSync(path.join(dir, "stickers.json"), "utf8")) : {};
const pi = process.argv.indexOf("--plan"); const F3 = path.join(dir, "f3");
const planFiles = pi > 0 ? [process.argv[pi + 1]] : fs.existsSync(F3) ? fs.readdirSync(F3).filter(f => /^plan.*\.json$/.test(f)).map(f => path.join(F3, f)) : [];
for (const pf of planFiles) Object.assign(list, JSON.parse(fs.readFileSync(pf, "utf8")).stickers || {});
const K = fs.readFileSync(".env", "utf8").match(/^AI33_API_KEY\s*=\s*(.+)$/m)[1].trim().replace(/^["']|["']$/g, "");
const OUT = path.join("public", "f2lib", slug); fs.mkdirSync(OUT, { recursive: true });
const CACHE = path.join("public", "f2lib", "_cache"); fs.mkdirSync(CACHE, { recursive: true });
const STYLE = "Simple webcomic doodle style: clean black outline, flat colors, friendly, no gore. Single isolated object, compact square composition, centered, isolated on a plain pure white background, no shadow, no text, no letters, no numbers.";
const sleep = (ms) => new Promise(r => setTimeout(r, ms));
async function ai33(prompt) {
  for (let attempt = 0; attempt < 4; attempt++) {
    const fd = new FormData(); fd.append("prompt", prompt); fd.append("resolution", "1K"); fd.append("aspect_ratio", "1:1"); fd.append("generations_count", "1"); fd.append("model_parameters", JSON.stringify({ output_format: "png" }));
    const r = await fetch("https://api.ai33.pro/v3/image", { method: "POST", headers: { "xi-api-key": K }, body: fd }); const j = await r.json().catch(() => ({}));
    if (!j.task_id) { const m = String(j.message || r.status); if (/queue|limit|wait|busy/i.test(m)) { await sleep(15000); continue; } throw new Error("ai33: " + m.slice(0, 160)); }
    for (let i = 0; i < 150; i++) {
      await sleep(4000); const t = await (await fetch(`https://api.ai33.pro/v3/task/${j.task_id}`, { headers: { "xi-api-key": K } })).json().catch(() => ({})); const d = t.data || t;
      if (d.status === "done") { const u = d.metadata?.result_images?.[0]?.imageUrl; if (!u) throw new Error("sin imagen"); return Buffer.from(await (await fetch(u)).arrayBuffer()); }
      if (d.status === "error" || d.status === "failed") break;
    }
  }
  throw new Error("ai33: agotados los reintentos");
}
// reutiliza las del mismo nombre ya hechas en otros episodios (no se vuelven a pagar)
const others = fs.readdirSync(path.join("public", "f2lib")).filter(d => d !== slug && !d.startsWith("_")).map(d => path.join("public", "f2lib", d));
let reused = 0;
// también las k:nombre que el plan usa sin definir (ya existen en otro episodio)
const refs = new Set(); for (const pf of planFiles) JSON.stringify(JSON.parse(fs.readFileSync(pf, "utf8")).shots || []).replace(/"k:([a-z0-9_]+)"/g, (_, n) => refs.add(n));
for (const name of new Set([...Object.keys(list), ...refs])) { const o = path.join(OUT, `k_${name}.webp`); if (fs.existsSync(o)) continue; const src = others.map(d => path.join(d, `k_${name}.webp`)).find(p => fs.existsSync(p)); if (src) { fs.copyFileSync(src, o); reused++; } }
if (reused) console.log(`  ♻ ${reused} pegatinas reutilizadas de otros episodios`);
const jobs = Object.entries(list).map(([name, p]) => ({ out: path.join(OUT, `k_${name}.webp`), prompt: `${p}. ${STYLE}` })).filter(j => !fs.existsSync(j.out));
console.log(`f3-stickers ${slug}: ${jobs.length} por generar (~${jobs.length * 550} créditos)`);
let ok = 0, ko = 0;
await Promise.all(Array.from({ length: 6 }, async () => {
  while (jobs.length) {
    const j = jobs.shift(); const cached = path.join(CACHE, crypto.createHash("md5").update(j.prompt + "1:1").digest("hex") + ".png");
    try {
      const png = fs.existsSync(cached) ? fs.readFileSync(cached) : await ai33(j.prompt); fs.writeFileSync(cached, png);
      const tmp = j.out + ".tmp.png"; fs.writeFileSync(tmp, png); execFileSync("python", ["scripts/f2-post.py", tmp, j.out, "1"]); fs.rmSync(tmp, { force: true }); ok++;
    } catch (e) { ko++; console.log(`  ✗ ${path.basename(j.out)}: ${e.message}`); }
  }
}));
console.log(`✔ ${ok} generadas · ${ko} fallidas`);
