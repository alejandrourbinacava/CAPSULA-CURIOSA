// f3-stock: resuelve las fotos/clips reales que pide el plan del formato 3 (campos q/v, q2/v2) en Pexels (y Pixabay de reserva).
// Fotos → public/f2lib/<slug>/st/<id>.webp (se versionan, pesan poco). Clips → public/f2lib/<slug>/st/<id>.mp4 (NO se versionan:
// el workflow los baja con scripts/f3-fetch.mjs desde el enlace directo guardado en f3/stock.json).
// Evita repetir el mismo clip/foto dentro del episodio y entre episodios. Uso: node scripts/f3-stock.mjs episodes/<slug> [--rehacer "q1|q2"]
import fs from "node:fs"; import path from "node:path"; import crypto from "node:crypto"; import { execFileSync } from "node:child_process";
const dir = process.argv[2].replace(/[\\/]+$/, ""); const slug = path.basename(dir); const F3 = path.join(dir, "f3");
const ri = process.argv.indexOf("--rehacer"); const REDO = new Set(ri > 0 ? process.argv[ri + 1].split("|").map(s => s.toLowerCase().trim()) : []);
const env = (n) => (fs.readFileSync(".env", "utf8").match(new RegExp(`^${n}\\s*=\\s*(.+)$`, "m")) || [])[1]?.trim().replace(/^["']|["']$/g, "");
const PEXELS = env("PEXELS_KEY"), PIXABAY = env("PIXABAY_KEY");
const OUTD = path.join("public", "f2lib", slug, "st"); fs.mkdirSync(OUTD, { recursive: true });
const sleep = (ms) => new Promise(r => setTimeout(r, ms));
const plan = []; for (const f of (process.argv.includes("--plan") ? [path.relative(F3, process.argv[process.argv.indexOf("--plan") + 1])] : fs.readdirSync(F3).filter(f => /^plan.*\.json$/.test(f)).sort())) plan.push(...(JSON.parse(fs.readFileSync(path.join(F3, f), "utf8")).shots || []));
const key = (q, v) => `${v ? "v" : "p"}:${String(q).toLowerCase().trim()}`;
const want = new Map();
for (const p of plan) { if (!["full", "card", "duo"].includes(p.L)) continue; if (p.q) want.set(key(p.q, p.v), { q: p.q, v: !!p.v }); if (p.L === "duo" && p.q2) want.set(key(p.q2, p.v2 ?? p.v), { q: p.q2, v: !!(p.v2 ?? p.v) }); }
const stockPath = path.join(F3, "stock.json"); const stock = fs.existsSync(stockPath) ? JSON.parse(fs.readFileSync(stockPath, "utf8")) : {};
const rejPath = path.join(F3, "stock_rejected.json"); const rejected = fs.existsSync(rejPath) ? JSON.parse(fs.readFileSync(rejPath, "utf8")) : [];
for (const k of Object.keys(stock)) if (REDO.has(k.slice(2))) { rejected.push(stock[k].id); fs.rmSync(path.join("public", stock[k].file), { force: true }); delete stock[k]; }
fs.writeFileSync(rejPath, JSON.stringify([...new Set(rejected)]));
if (process.argv.includes("--sin-pixabay")) for (const k of Object.keys(stock)) if (stock[k].src === "Pixabay") { fs.rmSync(path.join("public", stock[k].file), { force: true }); delete stock[k]; } // se vuelven a buscar en Pexels
// ids ya usados (este episodio y los demás)
const used = new Set([...Object.values(stock).map(s => s.id), ...rejected]);
for (const d of fs.readdirSync("episodes")) { const f = path.join("episodes", d, "f3", "stock.json"); if (d !== slug && fs.existsSync(f)) Object.values(JSON.parse(fs.readFileSync(f, "utf8"))).forEach(s => used.add(s.id)); }
let pexLeft = 999;
async function pexels(q, v) {
  if (!PEXELS || pexLeft < 6) return null;
  const u = v ? `https://api.pexels.com/videos/search?query=${encodeURIComponent(q)}&per_page=15&orientation=landscape&size=medium`
              : `https://api.pexels.com/v1/search?query=${encodeURIComponent(q)}&per_page=15&orientation=landscape`;
  let r; for (let a = 0; a < 6; a++) { r = await fetch(u, { headers: { Authorization: PEXELS } }); if (r.status !== 429) break; console.log("  … Pexels 429 en búsqueda, espero 60 s"); await sleep(60000); }
  pexLeft = +(r.headers.get("x-ratelimit-remaining") ?? pexLeft); if (r.status === 429) { pexLeft = 0; return null; } const j = await r.json().catch(() => ({}));
  if (v) for (const x of j.videos || []) {
    const id = "pexv" + x.id; if (used.has(id) || x.duration < 7 || (x.width || 0) < 1280) continue;
    const files = (x.video_files || []).filter(f => f.file_type === "video/mp4" && f.width >= 1200).sort((a, b) => Math.abs(a.width - 1280) - Math.abs(b.width - 1280));
    if (files[0]) return { id, kind: "video", dl: files[0].link, page: x.url, credit: x.user?.name, src: "Pexels", dur: x.duration };
  } else for (const x of j.photos || []) { const id = "pexp" + x.id; if (used.has(id)) continue; return { id, kind: "photo", dl: x.src?.large2x || x.src?.large, page: x.url, credit: x.photographer, src: "Pexels" }; }
  return null;
}
const USE_PIXABAY = process.argv.includes("--pixabay"); // Pixabay da peores resultados: solo si se pide
async function pixabay(q, v) {
  if (!PIXABAY || !USE_PIXABAY) return null;
  const u = v ? `https://pixabay.com/api/videos/?key=${PIXABAY}&q=${encodeURIComponent(q)}&per_page=20&safesearch=true`
              : `https://pixabay.com/api/?key=${PIXABAY}&q=${encodeURIComponent(q)}&per_page=20&image_type=photo&orientation=horizontal&safesearch=true`;
  const j = await (await fetch(u)).json().catch(() => ({}));
  for (const h of j.hits || []) {
    const id = (v ? "pixv" : "pixp") + h.id; if (used.has(id)) continue;
    if (v) { const m = h.videos?.medium?.width >= 1200 ? h.videos.medium : h.videos?.large; if (!m?.url || h.duration < 7) continue; return { id, kind: "video", dl: m.url, page: h.pageURL, credit: h.user, src: "Pixabay", dur: h.duration }; }
    if (h.largeImageURL) return { id, kind: "photo", dl: h.largeImageURL, page: h.pageURL, credit: h.user, src: "Pixabay" };
  }
  return null;
}
const dl = async (url, dest) => { for (let a = 0; a < 5; a++) { const r = await fetch(url); if (r.status === 429) { console.log("  … 429 en descarga, espero 45 s"); await sleep(45000); continue; } if (!r.ok) throw new Error("descarga " + r.status); fs.writeFileSync(dest, Buffer.from(await r.arrayBuffer())); return; } throw new Error("descarga 429"); };
let ok = 0, ko = 0; const fails = [];
for (const [k, w] of want) {
  if (stock[k] && fs.existsSync(path.join("public", stock[k].file))) continue;
  if (stock[k] && stock[k].kind === "video") { await dl(stock[k].dl, path.join("public", stock[k].file)); continue; }
  let hit = null;
  for (const q of [w.q, w.q.split(" ").slice(0, 2).join(" ")]) { hit = (await pexels(q, w.v)) || (await pixabay(q, w.v)); if (!hit && w.v) hit = (await pexels(q, false)) || (await pixabay(q, false)); if (hit) break; await sleep(200); }
  if (!hit) { ko++; fails.push(w.q); continue; }
  let done = false;
  for (let att = 0; att < 3 && hit && !done; att++) {
    used.add(hit.id);
    try {
      if (hit.kind === "video") { const rel = `f2lib/${slug}/st/${hit.id}.mp4`; await dl(hit.dl, path.join("public", rel)); stock[k] = { ...hit, file: rel, skip: 0.4 }; }
      else { const rel = `f2lib/${slug}/st/${hit.id}.webp`; const tmp = path.join(OUTD, hit.id + ".tmp"); await dl(hit.dl, tmp);
        execFileSync("python", ["-c", "import sys;from PIL import Image;im=Image.open(sys.argv[1]).convert('RGB');im.thumbnail((1920,1920));im.save(sys.argv[2],'WEBP',quality=82)", tmp, path.join("public", rel)]); fs.rmSync(tmp, { force: true });
        const { dl: _d, ...rest } = hit; stock[k] = { ...hit.src === "Pexels" ? hit : rest, file: rel }; }
      ok++; done = true;
    } catch (e) { hit = (await pixabay(w.q, w.v)) || (w.v ? await pixabay(w.q, false) : null); }
  }
  if (!done) { ko++; fails.push(w.q); }
  if (ok % 10 === 0) fs.writeFileSync(stockPath, JSON.stringify(stock, null, 1));
  await sleep(450);
}
if (!process.argv.includes("--plan")) for (const k of Object.keys(stock)) if (!want.has(k)) { fs.rmSync(path.join("public", stock[k].file), { force: true }); delete stock[k]; } // poda lo que el plan ya no pide
fs.writeFileSync(stockPath, JSON.stringify(stock, null, 1));
const vids = Object.values(stock).filter(s => s.kind === "video").length;
console.log(`f3-stock ${slug}: ${want.size} pedidas · ${ok} nuevas · ${ko} sin resultado · ${vids} clips + ${Object.keys(stock).length - vids} fotos · Pexels restantes ${pexLeft}`);
if (fails.length) console.log("  ✗ " + fails.slice(0, 20).join(" | "));
