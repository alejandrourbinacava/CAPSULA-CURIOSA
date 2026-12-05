// f3-check: valida episodes/<slug>/f3/plan*.json contra f3/shots.json (sin gastar nada). Uso: node scripts/f3-check.mjs episodes/<slug>
import fs from "node:fs"; import path from "node:path";
const dir = process.argv[2].replace(/[\\/]+$/, ""); const slug = path.basename(dir); const F3 = path.join(dir, "f3");
const S = JSON.parse(fs.readFileSync(path.join(F3, "shots.json"), "utf8")).shots;
const plan = { stickers: {}, shots: [] };
for (const f of (process.argv.includes("--plan") ? [path.relative(F3, process.argv[process.argv.indexOf("--plan") + 1])] : fs.readdirSync(F3).filter(f => /^plan.*\.json$/.test(f)).sort())) { let j; try { j = JSON.parse(fs.readFileSync(path.join(F3, f), "utf8")); } catch (e) { console.log(`✗ ${f} no es JSON válido: ${e.message}`); process.exit(1); } Object.assign(plan.stickers, j.stickers || {}); plan.shots.push(...(j.shots || [])); }
const LIB = path.join("public", "f2lib", slug);
const lib = new Set(); for (const d of fs.readdirSync(path.join("public", "f2lib"))) { const p = path.join("public", "f2lib", d); if (fs.statSync(p).isDirectory()) fs.readdirSync(p).filter(f => f.startsWith("k_")).forEach(f => lib.add(f.slice(2, -5))); }
const norm = (t) => t.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9ñ]/g, "");
const E = [], Wn = []; const seen = new Map();
const LS = ["hero", "flow", "stat", "big", "q", "list", "vs", "full", "card", "duo"], REAL = ["full", "card", "duo"];
const chkRef = (r, i) => { if (!r) return; if (typeof r !== "string") return E.push(`[${i}] referencia no es texto: ${JSON.stringify(r)}`);
  if (r.startsWith("k:")) { const n = r.slice(2); if (!/^[a-z0-9_]+$/.test(n)) E.push(`[${i}] nombre de pegatina inválido "${n}" (solo a-z0-9_)`); else if (!plan.stickers[n] && !lib.has(n)) E.push(`[${i}] pegatina k:${n} no definida en "stickers"`); }
  else if (!fs.existsSync(path.join(LIB, r + ".webp"))) E.push(`[${i}] el dibujo ${r} no existe`); };
const chkW = (w, s, what) => { if (!w) return; const n = norm(String(w).split(/\s+/)[0]); if (!s.ws.some(([x]) => norm(x) === n || (n.length >= 4 && norm(x).startsWith(n.slice(0, Math.max(4, n.length - 2)))))) Wn.push(`[${s.i}] ${what}: "${w}" no está en el texto del plano`); };
const chkLab = (l, i, max = 26) => { if (!l) return; if (!l.t) return E.push(`[${i}] rótulo sin "t"`); if (l.t.length > max) Wn.push(`[${i}] rótulo largo (${l.t.length}): "${l.t}"`); if (l.st && !["stamp", "pill", "plain"].includes(l.st)) E.push(`[${i}] st inválido ${l.st}`); };
for (const p of plan.shots) {
  if (typeof p.i !== "number") { E.push(`plano sin "i": ${JSON.stringify(p).slice(0, 80)}`); continue; }
  if (seen.has(p.i)) E.push(`[${p.i}] repetido`); seen.set(p.i, p);
  const s = S[p.i]; if (!s) { E.push(`[${p.i}] no existe en shots.json`); continue; }
  if (!LS.includes(p.L)) E.push(`[${p.i}] L inválido "${p.L}"`);
  if (REAL.includes(p.L)) { if (!p.q || typeof p.q !== "string") E.push(`[${p.i}] ${p.L} sin "q"`); if (typeof p.v !== "boolean") E.push(`[${p.i}] ${p.L} sin "v" (true/false)`); if (p.L === "duo" && !p.q2) E.push(`[${p.i}] duo sin "q2"`); }
  if (p.img) chkRef(p.img, p.i); [].concat(p.stk || []).forEach(r => chkRef(r, p.i));
  (p.items || []).forEach(it => { if (it.r) chkRef(it.r, p.i); if (p.L === "flow" && !it.r) E.push(`[${p.i}] flow: item sin "r"`); chkW(it.w, s, "item"); if (it.t && it.t.length > 22) Wn.push(`[${p.i}] texto de item largo: "${it.t}"`); });
  if (p.L === "flow" && !((p.items || []).length >= 2)) E.push(`[${p.i}] flow necesita 2-3 items`);
  if (p.L === "list" && !((p.items || []).length >= 1)) E.push(`[${p.i}] list necesita items`);
  if (p.L === "stat" && (!p.num || typeof p.num.to !== "number")) E.push(`[${p.i}] stat necesita num.to numérico`);
  if (p.L === "big" && !p.t) E.push(`[${p.i}] big necesita "t"`);
  if (p.L === "vs") { if (!p.a?.r || !p.b?.r) E.push(`[${p.i}] vs necesita a.r y b.r`); chkRef(p.a?.r, p.i); chkRef(p.b?.r, p.i); }
  if (p.num && typeof p.num.to !== "number") E.push(`[${p.i}] num.to debe ser número`);
  chkLab(p.lab, p.i); chkLab(p.lab2, p.i); chkW(p.lab?.w, s, "lab.w"); chkW(p.stkw, s, "stkw"); chkW(p.num?.w, s, "num.w"); chkW(p.w, s, "w");
  if (p.L === "big" && p.t && p.t.length > 22) Wn.push(`[${p.i}] big largo: "${p.t}"`);
}
const missing = S.filter(s => !seen.has(s.i)).map(s => s.i); if (missing.length) E.push(`faltan ${missing.length} planos: ${missing.slice(0, 40).join(",")}${missing.length > 40 ? "…" : ""}`);
// ritmo: proporción real y repeticiones
const seq = S.map(s => seen.get(s.i)?.L); const real = seq.filter(l => REAL.includes(l)).length;
let run = 1; for (let i = 1; i < seq.length; i++) { const a = REAL.includes(seq[i]), b = REAL.includes(seq[i - 1]); run = a === b ? run + 1 : 1; if (run === 4) Wn.push(`[${i}] 4 planos seguidos del mismo tipo (${a ? "real" : "dibujo"})`); }
for (let i = 2; i < seq.length; i++) if (seq[i] && seq[i] === seq[i - 1] && seq[i] === seq[i - 2]) Wn.push(`[${i}] mismo L 3 veces seguidas (${seq[i]})`);
const qs = new Map(); plan.shots.filter(p => REAL.includes(p.L)).forEach(p => { const k = (p.v ? "v:" : "p:") + p.q?.toLowerCase().trim(); qs.set(k, (qs.get(k) || 0) + 1); });
const dupQ = [...qs].filter(([, n]) => n > 1).map(([k]) => k); if (dupQ.length) Wn.push(`consultas repetidas (cada plano real debe tener consulta propia): ${dupQ.slice(0, 10).join(" | ")}`);
const nSt = Object.keys(plan.stickers).filter(n => !lib.has(n) || !fs.existsSync(path.join(LIB, `k_${n}.webp`))).length;
console.log(`f3-check ${slug}: ${plan.shots.length}/${S.length} planos · reales ${real} (${Math.round(real / S.length * 100)} %) · vídeo ${plan.shots.filter(p => REAL.includes(p.L) && p.v).length} · pegatinas nuevas ${nSt}`);
if (nSt > 40) E.push(`demasiadas pegatinas nuevas (${nSt} > 40)`);
if (real / S.length < 0.42 || real / S.length > 0.6) Wn.push(`proporción real ${Math.round(real / S.length * 100)} % (objetivo 45-55 %)`);
if (Wn.length) console.log(`⚠ ${Wn.length} avisos:\n  ` + Wn.slice(0, 60).join("\n  "));
if (E.length) { console.log(`✗ ${E.length} errores:\n  ` + E.slice(0, 80).join("\n  ")); process.exit(1); }
console.log("✔ sin errores");
