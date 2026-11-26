// mk: genera storyboard.md (escenas de diagrama) + añade assets nuevos a assets.json de UN episodio, desde un módulo de beats.
// Uso: node out/mk.mjs episodes/<slug> out/beats_<slug>.mjs
//   El módulo exporta: B (array de beats), NEW (id→descripción inglés del doodle), PHOTOS (id→[consulta, "Título exacto de Wikipedia", "es"|"en"]), CLIPS (id→consulta en inglés)
//   Beat: { s:"primeras palabras de la narración (en el guion, EN ORDEN)", t:"plantilla", v:"variantes", n:[[asset|"-", "rótulo", "palabra~"]], chap:["Rótulo","icono"], stat:["valor","unidad","palabra"] }
import fs from "node:fs"; import path from "node:path"; import { pathToFileURL } from "node:url";
const [dir, mod] = process.argv.slice(2); if (!dir || !mod) { console.log("uso: node out/mk.mjs episodes/<slug> out/beats_<slug>.mjs"); process.exit(1); }
const M = await import(pathToFileURL(path.resolve(mod)).href); const { B, NEW = {}, PHOTOS = {}, CLIPS = {} } = M;
const raw = fs.readFileSync(path.join(dir, "script.md"), "utf8"); const title = (raw.match(/^title:\s*"?([^"\n]+)"?/m) || [])[1] || path.basename(dir);
const sbp = path.join(dir, "storyboard.md"); const old = path.join(dir, "storyboard_OLD.md");
if (fs.existsSync(sbp) && !fs.existsSync(old)) fs.copyFileSync(sbp, old); // guarda el original una vez
let out = `# ESCENAS — ${title}\n\n> Gramática de escenas de diagrama (SCENE/NODE). Fondo blanco. Generado por out/mk.mjs desde ${path.basename(mod)}.\n\n---\n\n`;
B.forEach((b, i) => {
  out += `### BEAT ${i + 1} · 00:00 · T1\nNarración: *"${b.s}…"*\n\`\`\`\n`;
  if (b.chap) out += `+0.0  CHAP "${b.chap[0]}" ${b.chap[1]}\n`;
  out += `+0.0  SCENE ${b.t}${b.v ? " " + b.v : ""}\n`;
  if (b.stat) out += `+0.0  STAT "${b.stat[0]}" "${b.stat[1]}"${b.stat[2] ? " ~" + b.stat[2] : ""}\n`;
  for (const [id, label, w] of b.n) out += `+0.0  NODE ${id} "${label}" ~${w}\n`;
  out += "```\n\n";
});
fs.writeFileSync(sbp, out);
const ap = path.join(dir, "assets.json"); const A = JSON.parse(fs.readFileSync(ap, "utf8")); let added = 0;
for (const [id, q] of Object.entries(NEW)) if (!A[id]) { A[id] = { kind: "vector", query: q }; added++; }
for (const [id, [q, wk, lang]] of Object.entries(PHOTOS)) if (!A[id]) { A[id] = { kind: "cutout", query: q, wiki: wk, lang: lang || "es" }; added++; }
for (const [id, q] of Object.entries(CLIPS)) if (!A[id]) { A[id] = { kind: "clip", query: q }; added++; }
fs.writeFileSync(ap, JSON.stringify(A, null, 2));
console.log(`beats: ${B.length} · assets nuevos: ${added}`);
const used = new Set(B.flatMap(b => b.n.map(x => x[0])).filter(x => x !== "-")); for (const b of B) if (b.chap) used.add(b.chap[1]);
for (const u of used) if (!A[u]) console.log("  ✗ falta asset (añádelo a NEW/PHOTOS/CLIPS):", u);
let prev = ""; B.forEach((b, i) => { if (b.t === prev) console.log(`  ⚠ misma plantilla seguida en beat ${i + 1}: ${b.t}`); prev = b.t; });
// el HUD (CHAP) no puede repetirse como nodo dentro de su sección
const chaps = B.map((b, i) => b.chap ? i : -1).filter(i => i >= 0);
chaps.forEach((ci, k) => { const end = k + 1 < chaps.length ? chaps[k + 1] : B.length; for (let i = ci; i < end; i++) if (B[i].n.some(x => x[0] === B[ci].chap[1])) console.log(`  ⚠ el icono del capítulo "${B[ci].chap[1]}" se usa como nodo en el beat ${i + 1} (misma sección)`); });
