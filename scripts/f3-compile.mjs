// f3-compile: plan del formato 3 (episodes/<slug>/f3/plan*.json, escrito por un agente con out/BRIEF_F3.md)
// + cortes (f3/shots.json) + media real resuelta (f3/stock.json) → public/active/f3.json con planos maquetados.
// Uso: node scripts/f3-compile.mjs episodes/<slug> [--hasta <segundos>]
import fs from "node:fs"; import path from "node:path";
const dir = process.argv[2].replace(/[\\/]+$/, ""); const slug = path.basename(dir);
const hastaArg = process.argv.indexOf("--hasta"); const HASTA = hastaArg > 0 ? +process.argv[hastaArg + 1] : Infinity;
const F3 = path.join(dir, "f3");
const A = JSON.parse(fs.readFileSync(path.join(F3, "compiled.json"), "utf8"));
const S = JSON.parse(fs.readFileSync(path.join(F3, "shots.json"), "utf8")).shots;
const plan = { stickers: {}, shots: [] };
for (const f of (process.argv.includes("--plan") ? [path.relative(F3, process.argv[process.argv.indexOf("--plan") + 1])] : fs.readdirSync(F3).filter(f => /^plan.*\.json$/.test(f)).sort())) {
  const j = JSON.parse(fs.readFileSync(path.join(F3, f), "utf8")); Object.assign(plan.stickers, j.stickers || {}); plan.shots.push(...(j.shots || []));
}
const stock = fs.existsSync(path.join(F3, "stock.json")) ? JSON.parse(fs.readFileSync(path.join(F3, "stock.json"), "utf8")) : {};
const L = `f2lib/${slug}`, LIB = path.join("public", L);
const byI = new Map(plan.shots.map(p => [p.i, p]));
const warn = []; const missRef = new Set();

const ref = (r) => {
  if (!r || typeof r !== "string") return null;
  const name = r.startsWith("k:") ? `k_${r.slice(2)}` : r;
  if (fs.existsSync(path.join(LIB, name + ".webp"))) return `${L}/${name}.webp`;
  missRef.add(r); return null;
};
const stockKey = (q, v) => `${v ? "v" : "p"}:${String(q).toLowerCase().trim()}`;
const norm = (t) => t.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9ñ]/g, "");
const est = (t, size) => t.length * size * 0.56 + size * 0.7; // ancho aprox. de un texto con caja
const numFit = (n, size, maxW) => { const t = `${n.pre ?? ""}${n.to}${n.suf ?? ""}`; return Math.min(size, Math.floor(maxW / (t.length * 0.66))); };
const fit = (t, size, maxW) => { let s = size; while (s > 40 && est(t, s) > maxW) s -= 4; return s; };

const out = []; let realCount = 0, nShots = 0;
for (const s of S) {
  if (s.t0 >= HASTA) break;
  const p = byI.get(s.i) || { L: "hero" }; if (!byI.has(s.i)) warn.push(`plano ${s.i} sin plan`);
  const t0 = s.t0, t1 = Math.min(s.t1, HASTA), D = t1 - t0, m = s.i % 2 === 1; const X = (x) => m ? 1920 - x : x;
  let k = 0; const used = new Set();
  const T = (w) => { // instante de la palabra (dentro del plano) o escalonado
    if (w) { const n = norm(String(w).split(/\s+/)[0]); const hit = s.ws.find(([ww, tt]) => !used.has(tt) && n && (norm(ww) === n || (n.length >= 4 && norm(ww).startsWith(n.slice(0, Math.max(4, n.length - 2)))))); if (hit) { used.add(hit[1]); k++; return Math.min(hit[1] - 0.05, t1 - 0.35); } }
    const t = t0 + 0.12 + k * Math.min(0.6, D / 5); k++; return Math.min(t, t1 - 0.35);
  };
  const lab = (l, x, y, maxW, opts = {}) => {
    if (!l || !l.t) return null; const st = l.st || opts.st || "pill";
    const base = opts.size ?? (st === "plain" ? 84 : 76); const size = fit(l.t, base, maxW);
    const box = st === "plain" ? undefined : st === "stamp" ? (opts.dark ? "red" : "red") : (opts.onPhoto ? "white" : "yellow");
    return { k: "text", text: l.t, x, y, size, box, at: T(l.w), in: st === "stamp" ? "stamp" : st === "plain" ? "type" : "pop", idle: st === "pill" ? "tilt" : undefined, rot: st === "stamp" ? -3 : 0 };
  };
  const els = []; const add = (e) => { if (e) els.push(e); return e; };
  const media = (q, v, box, extra = {}) => {
    const got = stock[stockKey(q, v)] || (v ? stock[stockKey(q, false)] : null); if (!got) { warn.push(`plano ${s.i}: sin media para "${q}"`); return null; }
    return { k: "media", src: got.file, video: got.kind === "video", ...box, at: t0, end: t1 + 0.3, skip: got.skip ?? 0.4, ...extra };
  };
  let L2 = p.L;
  // si falta la media real, el plano pasa a dibujo con el dibujo de su escena
  if (["full", "card", "duo"].includes(L2) && !stock[stockKey(p.q, p.v)] && !(p.v && stock[stockKey(p.q, false)])) { warn.push(`plano ${s.i}: "${p.q}" sin resolver → dibujo`); L2 = "hero"; p.img = p.img || s.near[0]; p.stk = p.stk; }
  const cam = {}; let tr;

  if (L2 === "full") {
    realCount++;
    add(media(p.q, p.v, { x: 960, y: 540, w: 1920, h: 1080, full: true }, { kb: 0.12, fx: m ? 35 : 65 }));
    if (p.num) add({ k: "num", from: p.num.from ?? 0, to: p.num.to, prefix: p.num.pre, suffix: p.num.suf, dec: p.num.dec, x: X(640), y: 500, size: numFit(p.num, 260, 1000), color: "white", outline: true, at: T(p.num.w), dur: 1.0 });
    if (p.lab) add(lab(p.lab, 960, 945, 1500, { size: 78, onPhoto: true }));
    const st = [].concat(p.stk || []).map(ref).filter(Boolean)[0]; if (st) add({ k: "img", src: st, x: X(1590), y: 520, w: 250, at: T(p.stkw), in: "pop", idle: "float", disc: true });
    if (p.mk) add({ k: "mark", type: p.mk.type || p.mk, x: X(1590), y: 300, size: 140, at: T(p.mk.w) });
    Object.assign(cam, { z0: 1, z1: 1.03 });
  } else if (L2 === "card") {
    realCount++;
    add(media(p.q, p.v, { x: X(680), y: 575, w: 1040, h: 640, rot: m ? 2 : -2 }, { in: m ? "right" : "left", kb: 0.1 }));
    const st = [].concat(p.stk || []).map(ref).filter(Boolean)[0];
    if (st) { add({ k: "img", src: st, x: X(1560), y: 700, w: 380, at: T(p.stkw), in: "drop", idle: "float" }); add(lab(p.lab, X(1575), 320, 580)); add({ k: "arrow", x1: X(1400), y1: 640, x2: X(1260), y2: 560, bend: m ? -0.3 : 0.3, at: Math.min(t1 - 0.4, (els.at(-2)?.at ?? t0) + 0.35), color: "red" }); }
    else add(lab(p.lab, X(1575), 560, 580, { size: 86 }));
    if (p.mk) add({ k: "mark", type: p.mk.type || p.mk, x: X(1180), y: 300, size: 130, at: T(p.mk.w) });
    if (p.num) add({ k: "num", from: p.num.from ?? 0, to: p.num.to, prefix: p.num.pre, suffix: p.num.suf, dec: p.num.dec, x: X(1575), y: st ? 330 : 380, size: numFit(p.num, 170, 560), color: "red", at: T(p.num.w), dur: 0.9 });
  } else if (L2 === "duo") {
    realCount++;
    add(media(p.q, p.v, { x: 490, y: 520, w: 840, h: 540, rot: -2 }, { in: "left" }));
    const b = media(p.q2 || p.q, p.v2 ?? p.v, { x: 1430, y: 560, w: 840, h: 540, rot: 2 }, { in: "right" }); if (b) { b.at = T(p.w2); add(b); }
    add(lab(p.lab, 490, 900, 780, { size: 70 })); add(lab(p.lab2, 1430, 930, 780, { size: 70 }));
    if (p.mid === "VS") add({ k: "text", text: "VS", x: 960, y: 540, size: 120, color: "red", at: b ? b.at : t0 + 0.5, in: "stamp", z: 6 });
  } else if (L2 === "flow") {
    const items = (p.items || []).slice(0, 3).map(it => ({ ...it, src: ref(it.r) })).filter(it => it.src);
    const n = items.length; const xs = n === 3 ? [360, 960, 1560] : n === 2 ? [560, 1360] : [960]; const w = n === 3 ? 380 : 460;
    items.forEach((it, j) => { const at = T(it.w); if (j > 0) add({ k: "arrow", x1: xs[j - 1] + w / 2 + 10, y1: 560, x2: xs[j] - w / 2 - 10, y2: 560, bend: -0.25, at: Math.max(t0, at - 0.3), color: "ink", dur: 0.3 });
      add({ k: "img", src: it.src, x: xs[j], y: 560, w, at, in: j % 2 ? "drop" : "pop", idle: "bob" }); if (it.t) add({ ...lab({ t: it.t, st: "plain" }, xs[j], 860, n === 3 ? 520 : 700, { size: 70 }), at: Math.min(at + 0.1, t1 - 0.3), in: "pop" }); });
    Object.assign(cam, { z0: 1, z1: 1.05 });
  } else if (L2 === "stat") {
    const n = p.num || {}; const txt = `${n.pre ?? ""}${n.to}${n.suf ?? ""}`; const size = numFit(n, 300, 880);
    const img = ref(p.img) || [].concat(p.stk || []).map(ref).filter(Boolean)[0];
    const nx = img ? X(620) : 960;
    add({ k: "num", from: n.from ?? 0, to: n.to, prefix: n.pre, suffix: n.suf, dec: n.dec, x: nx, y: 500, size, color: "red", at: T(n.w), dur: 1.0 });
    add(lab(p.lab, nx, 760, img ? 900 : 1500, { st: p.lab?.st || "plain" }));
    if (img) add({ k: "img", src: img, x: X(1400), y: 600, w: 720, h: 800, at: T(p.imgw), in: m ? "left" : "right", idle: "bob" });
    else add({ k: "burst", x: nx, y: 500, r: 320, at: els[0].at + 0.9 });
    if (p.mk) add({ k: "mark", type: p.mk.type || p.mk, x: nx, y: 250, size: 120, at: T(p.mk.w) });
  } else if (L2 === "big") {
    const st = [].concat(p.stk || []).map(ref).filter(Boolean)[0] || ref(p.img);
    const t = p.t || p.lab?.t || ""; const size = fit(t, 170, 1500);
    add({ k: "text", text: t, x: 960, y: st ? 430 : 540, size, color: "red", at: T(p.w), in: "stamp", idle: "pulse" });
    add({ k: "burst", x: 960, y: st ? 430 : 540, r: 360, at: els[0].at + 0.05 });
    if (st) add({ k: "img", src: st, x: 960, y: 800, w: 380, h: 380, at: Math.min(t1 - 0.3, els[0].at + 0.3), in: "drop", idle: "bob" });
    tr = "zoom";
  } else if (L2 === "q") {
    add({ k: "text", text: "?", x: X(470), y: 540, size: 480, color: "red", at: t0 + 0.05, in: "stamp", idle: "pulse" });
    const img = ref(p.img) || ref(s.near[0]); if (img) add({ k: "img", src: img, x: X(1300), y: 610, w: 780, h: 820, at: T(p.imgw), in: m ? "left" : "right", idle: "bob" });
    add(lab(p.lab, X(470), 900, 760));
    const st = [].concat(p.stk || []).map(ref).filter(Boolean)[0]; if (st) add({ k: "img", src: st, x: X(780), y: 300, w: 220, at: T(p.stkw), in: "pop", idle: "tilt" });
  } else if (L2 === "list") {
    const img = ref(p.img) || ref(s.near[0]); if (img) add({ k: "img", src: img, x: X(560), y: 620, w: 720, h: 820, at: t0, in: m ? "right" : "left", idle: "bob" });
    const items = (p.items || []).slice(0, 3); const ys = items.length === 3 ? [380, 580, 780] : items.length === 2 ? [450, 700] : [560];
    items.forEach((it, j) => { const at = T(it.w); const mk = it.mk || p.mk || "check";
      add({ k: "mark", type: typeof mk === "string" ? mk : mk.type, x: X(1050), y: ys[j], size: 100, at });
      add({ ...lab({ t: it.t, st: "pill" }, X(1440), ys[j], 700, { size: 64 }), at: Math.min(at + 0.08, t1 - 0.3), idle: undefined }); });
  } else if (L2 === "vs") {
    const a = p.a || {}, b = p.b || {}; const sa = ref(a.r), sb = ref(b.r);
    if (sa) add({ k: "img", src: sa, x: 520, y: 540, w: 520, h: 560, at: T(a.w), in: "left", idle: "bob" });
    if (sb) add({ k: "img", src: sb, x: 1400, y: 540, w: 520, h: 560, at: T(b.w), in: "right", idle: "bob" });
    add(lab({ t: a.t, w: null }, 520, 880, 760, { size: 70 })); if (els.at(-1)) els.at(-1).at = (els.find(e => e.k === "img")?.at ?? t0) + 0.1;
    const lb = lab({ t: b.t, w: null }, 1400, 880, 760, { size: 70 }); if (lb) { lb.at = (els.filter(e => e.k === "img")[1]?.at ?? t0 + 0.6) + 0.1; add(lb); }
    if (p.mid === "VS") add({ k: "text", text: "VS", x: 960, y: 540, size: 120, color: "red", at: Math.max(t0, (els.filter(e => e.k === "img")[1]?.at ?? t0 + 0.5) - 0.15), in: "stamp" });
    else add({ k: "arrow", x1: 820, y1: 540, x2: 1100, y2: 540, bend: -0.3, at: Math.max(t0, (els.filter(e => e.k === "img")[1]?.at ?? t0 + 0.5) - 0.3), color: "red" });
  } else { // hero (por defecto): dibujo grande + rótulo + pegatinas + flecha
    const img = ref(p.img) || ref(s.near[0]) || ref(s.near[1]);
    if (img) add({ k: "img", src: img, x: X(600), y: 610, w: 800, h: 820, at: t0, in: ["up", m ? "right" : "left", "pop"][s.i % 3], idle: "bob" });
    const sts = [].concat(p.stk || []).map(ref).filter(Boolean).slice(0, 2);
    if (sts.length === 2) { sts.forEach((st, j) => add({ k: "img", src: st, x: X(j ? 1640 : 1260), y: 690, w: 300, at: T(j ? p.stkw2 : p.stkw), in: j ? "drop" : "pop", idle: j ? "float" : "tilt" })); add(lab(p.lab, X(1450), 320, 760)); }
    else if (sts.length === 1) { add({ k: "img", src: sts[0], x: X(1440), y: 690, w: 400, at: T(p.stkw), in: "drop", idle: "float" }); add(lab(p.lab, X(1440), 320, 760));
      const sAt = els.find(e => e.src === sts[0])?.at ?? t0; add({ k: "arrow", x1: X(1230), y1: 700, x2: X(1020), y2: 640, bend: m ? -0.3 : 0.3, at: Math.min(t1 - 0.4, sAt + 0.35), color: "red" }); }
    else add(lab(p.lab, X(1440), 540, 760, { size: 92 }));
    if (p.mk) { const lb = els.find(e => e.k === "text"); add({ k: "mark", type: p.mk.type || p.mk, x: X(1440), y: lb ? 160 + 330 : 300, size: 120, at: T(p.mk.w) }); }
    if (p.num) add({ k: "num", from: p.num.from ?? 0, to: p.num.to, prefix: p.num.pre, suffix: p.num.suf, dec: p.num.dec, x: X(1440), y: sts.length ? 540 : 800, size: numFit(p.num, 150, 700), color: "red", at: T(p.num.w), dur: 0.9 });
  }
  if (!els.length) { const img = ref(s.near[0]); if (img) els.push({ k: "img", src: img, x: 960, y: 600, w: 800, h: 820, at: t0, in: "pop", idle: "bob" }); }
  // nada antes del plano ni pegado al final
  for (const e of els) { const lim = t1 - (e.k === "text" ? 0.9 : e.k === "num" ? 1.0 : 0.6); if (e.at > lim) e.at = Math.max(t0 + 0.05, lim); if (e.at < t0) e.at = t0; }
  out.push({ t0, t1, els, ...(Object.keys(cam).length ? { cam } : {}), ...(tr ? { tr } : {}) }); nShots++;
}
const END = Math.min(A.duration, HASTA + 0.5);
const res = { slug, title: A.title, V: A.V, duration: END, audio: A.audio, music: A.music, grids: A.grids.filter(g => g.t0 < END), points: A.points.filter(p => p.t0 < END).map(p => ({ ...p, t1: Math.min(p.t1, END) })), shots: out };
fs.writeFileSync("public/active/f3.json", JSON.stringify(res));
const media = [...new Set(out.flatMap(s => s.els.filter(e => e.k === "media").map(e => e.src)))];
fs.writeFileSync(path.join(F3, "media-used.json"), JSON.stringify(media));
console.log(`f3-compile ${slug}: ${nShots} planos · ${realCount} con foto/clip real (${Math.round(realCount / Math.max(1, nShots) * 100)} %) · ${media.length} medias · ${END.toFixed(1)} s`);
if (missRef.size) console.log(`  ⚠ dibujos que faltan (${missRef.size}): ${[...missRef].slice(0, 30).join(", ")}`);
if (warn.length) console.log(`  ⚠ ${warn.length} avisos: ${warn.slice(0, 12).join(" | ")}`);
