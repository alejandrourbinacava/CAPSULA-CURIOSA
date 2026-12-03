// f2-desc: rellena CAPITULOS_AQUI y TITULO_MUSICA de episodes/<slug>/descripcion.txt con los tiempos reales del vídeo.
// Requiere que public/active/f2.json sea de ese episodio (ejecuta antes: node scripts/f2-compile.mjs episodes/<slug>).
// Uso: node scripts/f2-desc.mjs episodes/<slug>
import fs from "node:fs"; import path from "node:path";
const dir = process.argv[2]; const slug = path.basename(dir);
const a = JSON.parse(fs.readFileSync("public/active/f2.json", "utf8"));
if (a.slug !== slug) throw new Error(`public/active/f2.json es de ${a.slug}, no de ${slug}: compila antes`);
const plan = JSON.parse(fs.readFileSync(path.join(dir, "f2.json"), "utf8"));
const mmss = (t) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, "0")}`;
const chapters = a.points.map((p, k) => { const g = a.grids.find(g => g.hi === k); return `${mmss(k ? g.t0 : 0)} ${plan.puntos[k].etiqueta}`; }).join("\n");
const track = path.basename(a.music, ".mp3").split("-").map(w => w[0].toUpperCase() + w.slice(1)).join(" ");
const f = path.join(dir, "descripcion.txt"); let s = fs.readFileSync(f, "utf8");
s = s.replace("CAPITULOS_AQUI", chapters).replace("TITULO_MUSICA", track); fs.writeFileSync(f, s);
const d = s.split("DESCRIPCIÓN:\n")[1].split("\n\nPALABRAS CLAVE")[0]; const k = s.split("PALABRAS CLAVE:\n")[1].trim();
console.log(`${slug}: descripción ${d.length} caracteres · palabras clave ${k.length} · música ${track}`);
