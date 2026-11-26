// sentences: frases del episodio con tiempos (de words.json). Uso: node out/sentences.mjs episodes/<slug>
import fs from "node:fs"; const w = JSON.parse(fs.readFileSync(process.argv[2] + "/words.json", "utf8")); let cur = [], st = null, i = 0;
for (const x of w) { if (st == null) st = x.start; cur.push(x.word); if (/[.?!…]$/.test(x.word)) { console.log(`${i++}\t${st.toFixed(1)}-${x.end.toFixed(1)}\t${cur.join(" ")}`); cur = []; st = null; } }
if (cur.length) console.log(`${i}\t${st.toFixed(1)}-${w[w.length - 1].end.toFixed(1)}\t${cur.join(" ")}`);
