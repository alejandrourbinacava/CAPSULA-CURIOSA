// f2-compile: episodes/<slug>/{f2.json, words.json, audio.mp3} -> public/active/f2.json (línea de tiempo del FORMATO 2)
//   Cada escena empieza cuando la voz dice sus primeras palabras (campo "s"). Cuadrícula de inicio (V s) y vuelta a la
//   cuadrícula con el siguiente círculo marcado al empezar cada punto. Coloca escena / frase / objeto sin solaparse.
// Uso: node scripts/f2-compile.mjs episodes/<slug>
import fs from "node:fs"; import path from "node:path"; import { execFileSync } from "node:child_process";
const dir = process.argv[2]; const slug = path.basename(dir);
const plan = JSON.parse(fs.readFileSync(path.join(dir, "f2.json"), "utf8"));
const W = JSON.parse(fs.readFileSync(path.join(dir, "words.json"), "utf8"));
const LIB = `f2lib/${slug}`; const sizes = JSON.parse(execFileSync("python", ["scripts/f2-sizes.py", path.join("public", LIB)]).toString());
const audioDur = +execFileSync("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", path.join(dir, "audio.mp3")]).toString().trim();
const V = 2.8, TAIL = 1.6;
const norm = (t) => t.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9ñ]/g, "");
const wn = W.map(x => norm(x.word));
let cur = 0; const warn = [];
function findStart(s, label) {
  const toks = s.split(/\s+/).map(norm).filter(Boolean); const need = Math.min(toks.length, 3);
  for (let i = cur; i < wn.length; i++) {
    let ok = true; for (let k = 0; k < need; k++) if (wn[i + k] !== toks[k]) { ok = false; break; }
    if (ok) { cur = i + 1; return W[i].start; }
  }
  warn.push(`no encontrado: "${s}" (${label})`); return null;
}
// escenas en orden con su tiempo
const all = []; plan.puntos.forEach((p, k) => p.escenas.forEach((e, j) => all.push({ ...e, punto: k, first: j === 0 })));
(plan.cierre || []).forEach(e => all.push({ ...e, punto: -1 }));
all.forEach((e, i) => { e.id = String(i + 1).padStart(3, "0"); e.t = findStart(e.s, `escena ${e.id}`); });
for (let i = 0; i < all.length; i++) if (all[i].t == null) all[i].t = i ? all[i - 1].t + 4 : 0; // reserva: no rompe el orden
for (let i = 1; i < all.length; i++) if (all[i].t <= all[i - 1].t) { warn.push(`orden: escena ${all[i].id} antes que la anterior`); all[i].t = all[i - 1].t + 2; }
const END = V + audioDur + TAIL;
// fin de la primera frase de cada punto (la etiqueta) para la vuelta a la cuadrícula
function labelEnd(t) { const i = W.findIndex(x => x.start >= t - 0.01); for (let k = i; k < Math.min(W.length, i + 8); k++) if (/[.!?]$/.test(W[k].word)) return W[k].end; return t + 1.0; }
const grids = [{ t0: 0, t1: V, hi: -1, src: `${LIB}/grid.webp`, zoomTo: 0 }];
const scenes = [];
all.forEach((e, i) => {
  let t0 = V + e.t, t1 = i + 1 < all.length ? V + all[i + 1].t : END;
  if (e.first && e.punto > 0) { const g1 = Math.min(V + labelEnd(e.t) + 0.25, t0 + 1.6, t1 - 1); grids.push({ t0: t0 - 0.15, t1: g1, hi: e.punto, src: `${LIB}/grid_hi${String(e.punto + 1).padStart(2, "0")}.webp`, zoomTo: e.punto }); t0 = g1; }
  // tamaño y posición
  const f = `s${e.id}.webp`, o = e.obj ? `o${e.id}.webp` : null; const [iw, ih] = sizes[f] || [800, 800];
  let h = 790, w = iw / ih * h; if (w > 1060) { w = 1060; h = w * ih / iw; }
  const x = 90, y = Math.max(230, 1030 - h);
  const rx0 = x + w + 50, rx1 = 1860, rw = rx1 - rx0;
  const phrase = { text: e.frase, red: !!e.rojo, cx: (rx0 + rx1) / 2, w: Math.min(780, rw - 40), y: o ? 290 : 470, size: rw < 620 ? 70 : 84 };
  let obj = null;
  if (o && sizes[o]) { const [ow, oh] = sizes[o]; let oH = 430, oW = ow / oh * oH; if (oW > rw - 60) { oW = rw - 60; oH = oW * oh / ow; } obj = { src: `${LIB}/${o}`, x: rx0 + (rw - oW) / 2, y: 990 - oH, w: oW, h: oH, t: t0 + Math.max(0.6, (t1 - t0) * 0.42) }; }
  scenes.push({ id: e.id, t0, t1, punto: e.punto, img: { src: `${LIB}/${f}`, x, y, w, h }, phrase: { ...phrase, t: t0 + 0.15 }, obj });
});
const centers = JSON.parse(fs.readFileSync(path.join('public', LIB, 'grid_centers.json'), 'utf8'));
grids.forEach(g => { const c = centers[g.zoomTo] || [960, 540]; g.cx = c[0]; g.cy = c[1]; });
const points = plan.puntos.map((p, k) => { const sc = scenes.filter(s => s.punto === k); return { k, t0: sc[0].t0, t1: sc[sc.length - 1].t1, red: p.titulo_rojo, black: p.titulo_negro, icon: `${LIB}/circle_${String(k + 1).padStart(2, "0")}.webp` }; });
const music = fs.readdirSync("public/music").filter(f => f.endsWith(".mp3")).sort(); const num = parseInt(slug) || 0;
const out = { slug, title: plan.titulo, V, duration: END, audio: `${LIB}/voz.mp3`, music: `music/${music[num % music.length]}`, grids, points, scenes };
fs.copyFileSync(path.join(dir, "audio.mp3"), path.join("public", LIB, "voz.mp3"));
fs.mkdirSync("public/active", { recursive: true }); fs.writeFileSync("public/active/f2.json", JSON.stringify(out));
const missing = scenes.filter(s => !sizes[`s${s.id}.webp`]).map(s => s.id);
console.log(`f2-compile ${slug}: ${scenes.length} escenas · ${points.length} puntos · ${END.toFixed(1)} s · música ${out.music}`);
if (missing.length) console.log(`  ⚠ faltan imágenes de ${missing.length} escenas: ${missing.slice(0, 10).join(", ")}`);
warn.forEach(w => console.log("  ⚠ " + w));
const long = scenes.filter(s => s.t1 - s.t0 > 10.5).map(s => `${s.id} (${(s.t1 - s.t0).toFixed(1)} s)`); if (long.length) console.log("  ⚠ escenas de más de 10 s: " + long.join(", "));
