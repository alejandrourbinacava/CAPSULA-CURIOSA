// f2-assets: genera (ai33 /v3/image) los dibujos de un episodio del FORMATO 2 a partir de episodes/<slug>/f2.json.
//   · círculos (10): fondo de color apagado a sangre, cuadrados → public/f2lib/<slug>/circle_XX.webp
//   · escenas (img) y objetos sueltos (obj): fondo blanco → transparente (whitekey) → recorte → public/f2lib/<slug>/<id>.webp
//   Caché por texto del prompt (no se vuelve a pagar una imagen ya hecha). Paralelo moderado.
// Uso: node scripts/f2-assets.mjs episodes/<slug> [--solo-circulos] [--rehacer s016,circle_01,...]  (rehacer = nueva tirada, sin caché)
import fs from "node:fs"; import path from "node:path"; import crypto from "node:crypto"; import { execFileSync } from "node:child_process";
const dir = process.argv[2]; const onlyCircles = process.argv.includes("--solo-circulos");
const slug = path.basename(dir); const plan = JSON.parse(fs.readFileSync(path.join(dir, "f2.json"), "utf8"));
const K = fs.readFileSync(".env", "utf8").match(/^AI33_API_KEY\s*=\s*(.+)$/m)[1].trim().replace(/^["']|["']$/g, "");
const REF = "public/f2lib/_persona_ref.png";            // el hombre del canal (mismo en todos los vídeos)
const OUT = path.join("public", "f2lib", slug); fs.mkdirSync(OUT, { recursive: true });
const CACHE = path.join("public", "f2lib", "_cache"); fs.mkdirSync(CACHE, { recursive: true });
const MUTED = ["#B5473F", "#D08A3A", "#6E8F45", "#4F7FA8", "#6E4F8C", "#D9B44A", "#3F8C8A", "#B5607A", "#3F4F86", "#8C6A4A"];
const sleep = (ms) => new Promise(r => setTimeout(r, ms));
const STYLE = "Simple webcomic doodle style like the reference: clean black outline, flat colors, friendly, no gore, nothing scary.";
const MAN_AGE = "The man from @img1 (same face and features, red t-shirt), shown at the age written next, aged in a kind and respectful way";
const manFor = (t) => /years old/i.test(t) ? MAN_AGE : MAN;
const MAN = "The man from @img1 (same face, short dark brown hair, light beard stubble, big round white cartoon eyes, red t-shirt, blue jeans, white sneakers), drawn with a slightly larger cartoon head, clearly an adult";

async function ai33(prompt, ratio, withRef) {
  for (let attempt = 0; attempt < 4; attempt++) {
    const fd = new FormData(); fd.append("prompt", prompt); fd.append("resolution", "1K"); fd.append("aspect_ratio", ratio); fd.append("generations_count", "1"); fd.append("model_parameters", JSON.stringify({ output_format: "png" }));
    if (withRef) fd.append("assets", new Blob([fs.readFileSync(REF)], { type: "image/png" }), "ref.png");
    const r = await fetch("https://api.ai33.pro/v3/image", { method: "POST", headers: { "xi-api-key": K }, body: fd }); const j = await r.json().catch(() => ({}));
    if (!j.task_id) { const m = String(j.message || r.status); if (/queue|limit|wait|busy/i.test(m)) { await sleep(15000); continue; } throw new Error("ai33: " + m.slice(0, 160)); }
    for (let i = 0; i < 150; i++) {
      await sleep(4000); const t = await (await fetch(`https://api.ai33.pro/v3/task/${j.task_id}`, { headers: { "xi-api-key": K } })).json().catch(() => ({})); const d = t.data || t;
      if (d.status === "done") { const u = d.metadata?.result_images?.[0]?.imageUrl; if (!u) throw new Error("sin imagen"); return Buffer.from(await (await fetch(u)).arrayBuffer()); }
      if (d.status === "error" || d.status === "failed") { if (attempt < 3) break; throw new Error("ai33 error: " + (d.error_message || "")); }
    }
  }
  throw new Error("ai33: agotados los reintentos");
}
// post-proceso: transparente + recorte + webp (o cuadrado de color para los círculos)
function finish(png, outFile, transparent) {
  const tmp = outFile + ".tmp.png"; fs.writeFileSync(tmp, png);
  execFileSync("python", ["scripts/f2-post.py", tmp, outFile, transparent ? "1" : "0"]); fs.rmSync(tmp, { force: true });
}
const jobs = [];
plan.puntos.forEach((p, k) => {
  const n = String(k + 1).padStart(2, "0");
  jobs.push({ out: path.join(OUT, `circle_${n}.webp`), ratio: "1:1", ref: true, transparent: false,
    prompt: `Square illustration that will be cropped into a circle icon. Solid flat background color ${MUTED[k % 10]} filling the ENTIRE square edge to edge, no border, no frame, no inner circle. ${manFor(p.circulo)}: ${p.circulo}. Medium close shot so he reads at small size. ${STYLE} No text, no letters, no numbers.` });
});
if (!onlyCircles) {
  const scenes = [...plan.puntos.flatMap(p => p.escenas), ...(plan.cierre || [])];
  scenes.forEach((s, i) => {
    const id = String(i + 1).padStart(3, "0"); const isObj = /^OBJ:/i.test(s.img);
    jobs.push({ out: path.join(OUT, `s${id}.webp`), ratio: isObj ? "1:1" : "4:3", ref: !isObj, transparent: true,
      prompt: isObj ? `${s.img.replace(/^OBJ:\s*/i, "")}. ${STYLE} Isolated on a plain pure white background, no shadow, no text, no letters, no numbers.`
        : `${manFor(s.img)}: ${s.img}. One clear scene where he interacts with the objects. ${STYLE} Isolated on a plain pure white background (no wall, no floor color, only the objects and furniture needed), no text, no letters, no numbers.` });
    if (s.obj) jobs.push({ out: path.join(OUT, `o${id}.webp`), ratio: "1:1", ref: false, transparent: true,
      prompt: `${s.obj}. ${STYLE} Isolated on a plain pure white background, no shadow, no text, no letters, no numbers.` });
  });
}
const ri = process.argv.indexOf("--rehacer"); const redo = new Set(ri > 0 ? process.argv[ri + 1].split(",") : []);
for (const j of jobs) if (redo.has(path.basename(j.out, ".webp"))) { fs.rmSync(j.out, { force: true }); j.fresh = true; }
const todo = jobs.filter(j => !fs.existsSync(j.out));
console.log(`f2-assets ${slug}: ${jobs.length} imágenes, ${todo.length} por generar (~${todo.reduce((a, j) => a + (j.ref ? 750 : 550), 0)} créditos)`);
let done = 0, fail = 0; const PAR = +(process.env.F2_PAR || 6);
await Promise.all(Array.from({ length: PAR }, async () => {
  while (todo.length) {
    const j = todo.shift(); const key = crypto.createHash("md5").update(j.prompt + j.ratio).digest("hex"); const cached = path.join(CACHE, key + ".png");
    try {
      const png = fs.existsSync(cached) && !j.fresh ? fs.readFileSync(cached) : await ai33(j.prompt, j.ratio, j.ref);
      fs.writeFileSync(cached, png);
      finish(png, j.out, j.transparent); done++; if (done % 10 === 0) console.log(`  ${done} hechas`);
    } catch (e) { fail++; console.log(`  ✗ ${path.basename(j.out)}: ${e.message}`); }
  }
}));
console.log(`✔ ${done} generadas · ${fail} fallidas`);
