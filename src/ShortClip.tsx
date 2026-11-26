// ShortClip: Short vertical (1080x1920) a partir de un tramo de un episodio ya compilado (public/active/scenes.json).
//   Arriba: gancho en grande · centro: el diagrama del vídeo (16:9 reducido) · abajo: subtítulos palabra a palabra
//   · al final: tarjeta "vídeo completo en el canal". Los datos llegan por --props (start, end, hook, words, cta).
import React from "react";
import { AbsoluteFill, Sequence, useCurrentFrame, useVideoConfig, interpolate } from "remotion";
import { loadFont as loadPatrick } from "@remotion/google-fonts/PatrickHand";
import { loadFont as loadCaveat } from "@remotion/google-fonts/Caveat";

const { fontFamily: PATRICK } = loadPatrick("normal", { weights: ["400"] });
const { fontFamily: CAVEAT } = loadCaveat("normal", { weights: ["700"] });
const RED = "#EE2B37", INK = "#111111";

export type ShortWord = { word: string; start: number; end: number };
export type ShortProps = { start: number; end: number; hook1: string; hook2: string; cta: string; words: ShortWord[] };
export const SHORT_TAIL = 2.5; // segundos de tarjeta final

export const makeShortClip = (Scene: React.FC): React.FC<ShortProps> => ({ start, end, hook1, hook2, cta, words }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = start + frame / fps;
  // subtítulos: bloques de 3 palabras; se muestra el bloque que contiene el instante actual
  const chunks: ShortWord[][] = [];
  for (let i = 0; i < words.length; i += 3) chunks.push(words.slice(i, i + 3));
  const chunk = chunks.find(c => t >= c[0].start - 0.05 && t < (c[c.length - 1].end + 0.25)) || null;
  const tail = t > end;
  const pop = interpolate(frame, [0, 8], [0.85, 1], { extrapolateRight: "clamp" });
  return (
    <AbsoluteFill style={{ background: "#ffffff" }}>
      {/* gancho */}
      <div style={{ position: "absolute", top: 210, width: "100%", textAlign: "center", transform: `scale(${pop})` }}>
        <div style={{ fontFamily: CAVEAT, fontWeight: 700, fontSize: 118, color: INK, lineHeight: 1.0 }}>{hook1}</div>
        <div style={{ display: "inline-block", marginTop: 18, background: RED, color: "#fff", borderRadius: 22, padding: "6px 34px", fontFamily: CAVEAT, fontWeight: 700, fontSize: 124, lineHeight: 1.05 }}>{hook2}</div>
      </div>
      {/* el diagrama del vídeo */}
      <div style={{ position: "absolute", top: 640, left: 0, width: 1080, height: 608, overflow: "hidden", borderTop: `6px solid ${INK}`, borderBottom: `6px solid ${INK}` }}>
        <div style={{ width: 1920, height: 1080, transform: "scale(0.5625)", transformOrigin: "0 0" }}>
          <Sequence from={-Math.round(start * fps)} layout="none"><Scene /></Sequence>
        </div>
      </div>
      {/* subtítulos */}
      {chunk && !tail && (
        <div style={{ position: "absolute", top: 1360, width: "100%", textAlign: "center", padding: "0 60px", boxSizing: "border-box" }}>
          {chunk.map((w, i) => {
            const on = t >= w.start && t < w.end + 0.08;
            return <span key={i} style={{ fontFamily: PATRICK, fontSize: 96, color: on ? INK : "#444", background: on ? "#FFE14D" : "transparent", borderRadius: 14, padding: "0 12px", margin: "0 6px", display: "inline-block" }}>{w.word}</span>;
          })}
        </div>
      )}
      {/* tarjeta final */}
      {tail && (
        <AbsoluteFill style={{ background: "#ffffff", alignItems: "center", justifyContent: "center" }}>
          <div style={{ fontFamily: CAVEAT, fontWeight: 700, fontSize: 120, color: INK, textAlign: "center", lineHeight: 1.05, padding: "0 70px" }}>{cta}</div>
          <div style={{ marginTop: 40, background: RED, color: "#fff", borderRadius: 24, padding: "10px 40px", fontFamily: CAVEAT, fontWeight: 700, fontSize: 96 }}>Cápsula Curiosa</div>
        </AbsoluteFill>
      )}
    </AbsoluteFill>
  );
};
