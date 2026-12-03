// render-f2: renderiza la composición Formato2Prueba (vídeo o fotogramas). Uso: node scripts/render-f2.mjs video <salida.mp4> | stills t1 t2 ...
import fs from "node:fs"; import path from "node:path";
import { bundle } from "@remotion/bundler"; import { renderMedia, renderStill, selectComposition } from "@remotion/renderer";
const [mode, ...rest] = process.argv.slice(2);
const slim = path.resolve("out/slimf2"); fs.rmSync(slim, { recursive: true, force: true });
for (const rel of ["f2", "music/eternal-hope.mp3", "voz/pop.wav", "voz/whoosh.wav"]) { const s = path.join("public", rel), d = path.join(slim, rel); fs.mkdirSync(path.dirname(d), { recursive: true }); fs.cpSync(s, d, { recursive: true }); }
const serveUrl = await bundle({ entryPoint: path.resolve("src/index.ts"), publicDir: slim });
const comp = await selectComposition({ serveUrl, id: "Formato2Prueba" });
if (mode === "video") { await renderMedia({ composition: comp, serveUrl, codec: "h264", outputLocation: rest[0], crf: 18, concurrency: 3 }); console.log("video:", rest[0]); }
else { fs.mkdirSync("out/f2qa", { recursive: true }); for (const t of rest) { const o = `out/f2qa/f_${t}.png`; await renderStill({ composition: comp, serveUrl, output: o, frame: Math.round(+t * 30), scale: 0.5 }); } console.log("stills ok"); }
fs.rmSync(slim, { recursive: true, force: true }); fs.rmSync(serveUrl, { recursive: true, force: true }); process.exit(0);
