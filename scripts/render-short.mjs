// render-short: renderiza un Short vertical (composición "Short") de un tramo del episodio compilado en public/active/scenes.json
// Uso: node scripts/render-short.mjs <props.json> <salida_sin_audio.mp4>
import fs from "node:fs"; import path from "node:path";
import { bundle } from "@remotion/bundler"; import { renderMedia, selectComposition } from "@remotion/renderer";
const [propsFile, outFile] = process.argv.slice(2);
const props = JSON.parse(fs.readFileSync(propsFile, "utf8"));
const scenes = JSON.parse(fs.readFileSync("public/active/scenes.json", "utf8"));
const slim = path.resolve("out/slimpublic"); fs.rmSync(slim, { recursive: true, force: true }); fs.mkdirSync(slim, { recursive: true });
const need = new Set(["mascota.png"]); for (const e of scenes.elements) { if (e.src) need.add(e.src); if (e.head) need.add(e.head); } if (scenes.meta.audio) need.add(scenes.meta.audio);
for (const rel of need) { const s = path.join("public", rel); if (!fs.existsSync(s)) continue; const d = path.join(slim, rel); fs.mkdirSync(path.dirname(d), { recursive: true }); fs.copyFileSync(s, d); }
const serveUrl = await bundle({ entryPoint: path.resolve("src/index.ts"), publicDir: slim });
const comp = await selectComposition({ serveUrl, id: "Short", inputProps: props });
await renderMedia({ composition: comp, serveUrl, codec: "h264", outputLocation: outFile, inputProps: props, crf: 18, jpegQuality: 92, muted: true, concurrency: 2,
  onProgress: ({ progress }) => { const p = Math.round(progress * 100); if (p % 20 === 0) process.stdout.write(p + "% "); } });
fs.rmSync(slim, { recursive: true, force: true }); fs.rmSync(serveUrl, { recursive: true, force: true });
console.log("\nshort:", outFile); process.exit(0);
