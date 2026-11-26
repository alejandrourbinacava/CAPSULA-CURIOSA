// timecheck: duración de cada beat (sin tocar nada fuera del episodio). Uso: node out/timecheck.mjs episodes/<slug>
import { execFileSync } from "node:child_process"; import fs from "node:fs";
const dir = process.argv[2]; const tmp = `out/_tc_${Date.now()}.json`;
try { execFileSync("node", ["scripts/02s-storyboard.mjs", dir], { env: { ...process.env, DUMP_BEATS: tmp, DRY: "1" }, stdio: ["ignore", "ignore", "pipe"] }); } catch (e) { console.log("error de compilación:", String(e.stderr || e.message).slice(0, 400)); process.exit(1); }
const b = JSON.parse(fs.readFileSync(tmp, "utf8")); fs.unlinkSync(tmp); let bad = 0, prev = -1;
for (const x of b) { const d = x.t1 - x.t0; const f = d > 9.3 ? "  ✗ LARGO (parte el beat)" : d < 2.0 ? "  ⚠ muy corto" : ""; if (x.t0 < prev) { console.log(`  ✗ beat ${x.num}: empieza ANTES que el anterior (frase inicial mal elegida)`); bad++; } prev = x.t0; if (f) bad++;
  console.log(`${String(x.num).padStart(3)} ${x.t0.toFixed(1).padStart(6)}-${x.t1.toFixed(1).padEnd(6)} ${d.toFixed(1).padStart(5)}s  ${x.nar}${f}`); }
console.log(bad ? `\n${bad} problemas` : "\nOK: todos los beats entre 2 y 9.3 s y en orden");
