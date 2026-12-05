// f3-segment: corta la voz de un episodio en PLANOS de 2-4,5 s (formato 3) y lista los dibujos disponibles.
// Requiere haber compilado antes el episodio con f2-compile (public/active/f2.json del mismo slug).
// Escribe episodes/<slug>/f3/shots.json (máquina) y episodes/<slug>/f3/shots.txt (para el agente que escribe el plan).
// Uso: node scripts/f3-segment.mjs episodes/<slug>
import fs from "node:fs"; import path from "node:path";
const dir = process.argv[2].replace(/[\\/]+$/, ""); const slug = path.basename(dir);
const A = JSON.parse(fs.readFileSync("public/active/f2.json", "utf8"));
if (A.slug !== slug) throw new Error(`public/active/f2.json es de ${A.slug}; compila antes ${slug} con f2-compile`);
const plan = JSON.parse(fs.readFileSync(path.join(dir, "f2.json"), "utf8"));
const W = JSON.parse(fs.readFileSync(path.join(dir, "words.json"), "utf8")).map(w => ({ w: w.word.trim(), t: +(A.V + w.start).toFixed(2), e: +(A.V + w.end).toFixed(2) }));
fs.mkdirSync(path.join(dir, "f3"), { recursive: true });
fs.writeFileSync(path.join(dir, "f3", "compiled.json"), JSON.stringify(A));

// descripciones de los dibujos (mismo orden que f2-compile)
const all = []; plan.puntos.forEach((p, k) => p.escenas.forEach(e => all.push({ ...e, punto: k }))); (plan.cierre || []).forEach(e => all.push({ ...e, punto: -1 }));
const desc = {};
A.scenes.forEach((s, i) => { const e = all[i] || {}; desc[`s${s.id}`] = e.img || ""; if (s.obj) desc[path.basename(s.obj.src, ".webp")] = e.obj || ""; });
plan.puntos.forEach((p, k) => { desc[`circle_${String(k + 1).padStart(2, "0")}`] = "the man: " + (p.circulo || ""); });
const LIB = path.join("public", "f2lib", slug); const exists = (r) => fs.existsSync(path.join(LIB, r + ".webp"));

// cortes prohibidos/forzados: cuadrículas (tapan todo) y cambios de punto
const grids = A.grids.map(g => [g.t0, g.t1]);
const inGrid = (t) => grids.some(([a, b]) => t >= a - 0.05 && t < b);
const pointAt = (t) => { const p = A.points.find(p => t >= p.t0 - 0.05 && t < p.t1); return p ? p.k : -1; };

const shots = []; let cur = null;
const close = () => { if (cur && cur.ws.length) shots.push(cur); cur = null; };
for (let i = 0; i < W.length; i++) {
  const w = W[i]; const p = pointAt(w.t);
  if (cur && (p !== cur.p || inGrid(w.t) || grids.some(([a]) => a > cur.t0 && a <= w.t))) close();
  if (!cur) cur = { t0: w.t, p, ws: [] };
  cur.ws.push(w);
  const dur = w.e - cur.t0, next = W[i + 1];
  const strong = /[.?!:;…]["»”]?$/.test(w.w), comma = /[,—–)]$/.test(w.w);
  const nextGap = next ? next.t - w.e : 9;
  if ((strong && dur >= 1.8) || (comma && dur >= 2.8) || (dur >= 4.2 && (nextGap > 0.12 || dur >= 4.8))) close();
}
close();
// fusiona planos demasiado cortos con el anterior si caben (mismo punto)
for (let i = shots.length - 1; i > 0; i--) {
  const s = shots[i], prev = shots[i - 1]; const d = s.ws.at(-1).e - s.t0;
  if (d < 1.3 && s.p === prev.p && s.ws.at(-1).e - prev.t0 < 5.5) { prev.ws.push(...s.ws); shots.splice(i, 1); }
}
for (let i = 0; i < shots.length - 1; i++) {
  const s = shots[i], nx = shots[i + 1]; const d = s.ws.at(-1).e - s.t0;
  if (d < 1.2 && s.p === nx.p && !grids.some(([a]) => a > s.t0 && a <= nx.t0)) { nx.ws.unshift(...s.ws); nx.t0 = s.t0; shots.splice(i, 1); i--; }
}
// tiempos: cada plano dura hasta que empieza el siguiente (o hasta la cuadrícula / el final)
shots.forEach((s, i) => {
  const nx = shots[i + 1]; let t1 = nx ? nx.t0 : A.duration;
  const g = grids.find(([a]) => a > s.t0 && a < t1); if (g) t1 = g[0];
  s.t1 = +t1.toFixed(2); s.t0 = +(i === 0 ? s.t0 : s.t0).toFixed(2); s.i = i;
  s.text = s.ws.map(w => w.w).join(" ");
  // dibujos de la escena f2 que coincide en el tiempo (los suyos "de verdad")
  const near = A.scenes.filter(sc => sc.t0 < s.t1 && sc.t1 > s.t0);
  s.near = near.flatMap(sc => [`s${sc.id}`, sc.obj ? path.basename(sc.obj.src, ".webp") : null]).filter(Boolean).filter(exists);
});
fs.writeFileSync(path.join(dir, "f3", "shots.json"), JSON.stringify({ slug, shots: shots.map(({ i, t0, t1, p, text, near, ws }) => ({ i, t0, t1, p, text, near, ws: ws.map(w => [w.w, w.t]) })) }));

// versión legible para el agente
let txt = `# PLANOS de ${slug} — ${shots.length} planos (${A.duration.toFixed(0)} s)\n# Formato: [nº] duración | texto de la voz | dibujos de su escena\n`;
let lastP = null;
for (const s of shots) {
  if (s.p !== lastP) {
    lastP = s.p; const pt = A.points.find(p => p.k === s.p);
    txt += `\n## PUNTO ${s.p < 0 ? "intro/cierre" : s.p + 1}${pt ? ` — ${pt.red} ${pt.black}` : ""}\n`;
    const ids = [...new Set(shots.filter(x => x.p === s.p).flatMap(x => x.near))];
    txt += `Dibujos de este punto: ${ids.map(id => `${id} = ${desc[id] || "?"}`).join(" · ")}\n`;
    if (s.p >= 0) txt += `(también circle_${String(s.p + 1).padStart(2, "0")} = ${desc[`circle_${String(s.p + 1).padStart(2, "0")}`]})\n`;
  }
  txt += `[${s.i}] ${(s.t1 - s.t0).toFixed(1)}s | ${s.text} | ${s.near.join(",")}\n`;
}
fs.writeFileSync(path.join(dir, "f3", "shots.txt"), txt);
const durs = shots.map(s => s.t1 - s.t0);
console.log(`f3-segment ${slug}: ${shots.length} planos · media ${(durs.reduce((a, b) => a + b, 0) / durs.length).toFixed(2)} s · min ${Math.min(...durs).toFixed(1)} · max ${Math.max(...durs).toFixed(1)}`);
