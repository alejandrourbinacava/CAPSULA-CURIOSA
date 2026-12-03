// Formato 2 (dic-2026), composición genérica: lee public/active/f2.json (generado por scripts/f2-compile.mjs).
// Fondo blanco · cuadrícula al inicio y entre puntos · título del punto arriba a la izquierda · icono redondo arriba a la
// derecha · escena (persona + objetos) grande a la izquierda · frase corta a la derecha · objeto que entra a mitad.
import React from "react";
import { AbsoluteFill, Audio, Img, Sequence, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig, Easing } from "remotion";
import { loadFont as loadMont } from "@remotion/google-fonts/Montserrat";
import { loadFont as loadFredoka } from "@remotion/google-fonts/Fredoka";

const { fontFamily: MONT } = loadMont("normal", { weights: ["900"] });
const { fontFamily: ROUND } = loadFredoka("normal", { weights: ["600"] });
const RED = "#EE2B37", INK = "#111111", FPS = 30;
const f = (s: number) => Math.round(s * FPS);

type Box = { src: string; x: number; y: number; w: number; h: number };
type Scene = { id: string; t0: number; t1: number; punto: number; img: Box; phrase: { text: string; red: boolean; cx: number; w: number; y: number; size: number; t: number }; obj: (Box & { t: number }) | null };
type Grid = { t0: number; t1: number; hi: number; src: string; cx: number; cy: number };
type Point = { k: number; t0: number; t1: number; red: string; black: string; icon: string };
export type F2Data = { slug: string; title: string; V: number; duration: number; audio: string; music: string; grids: Grid[]; points: Point[]; scenes: Scene[] };

const useInOut = (tin: number, tout: number) => {
  const frame = useCurrentFrame(); const { fps } = useVideoConfig();
  const s = spring({ frame: frame - f(tin), fps, config: { damping: 12, stiffness: 160 } });
  const out = interpolate(frame, [f(tout) - 6, f(tout)], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return { scale: 0.65 + 0.35 * s, opacity: frame >= f(tin) && frame < f(tout) ? Math.min(1, s * 1.4) * out : 0 };
};
const Pic: React.FC<{ b: Box; tin: number; tout: number; float?: boolean }> = ({ b, tin, tout, float }) => {
  const { scale, opacity } = useInOut(tin, tout); const frame = useCurrentFrame(); if (opacity <= 0) return null;
  const bob = float ? Math.sin(frame / 14) * 6 : 0;
  return <Img src={staticFile(b.src)} style={{ position: "absolute", left: b.x, top: b.y + bob, width: b.w, height: b.h, opacity, transform: `scale(${scale})`, transformOrigin: "50% 100%" }} />;
};
const Phrase: React.FC<{ p: Scene["phrase"]; tout: number }> = ({ p, tout }) => {
  const { scale, opacity } = useInOut(p.t, tout); if (opacity <= 0) return null;
  return <div style={{ position: "absolute", left: p.cx - p.w / 2, width: p.w, top: p.y, textAlign: "center", fontFamily: ROUND, fontWeight: 600, fontSize: p.size, lineHeight: 1.08, color: p.red ? RED : INK, opacity, transform: `scale(${scale})` }}>{p.text}</div>;
};
const Title: React.FC<{ p: Point; tin: number }> = ({ p, tin }) => {
  const frame = useCurrentFrame(); if (frame < f(tin) || frame >= f(p.t1)) return null;
  const x = interpolate(frame, [f(tin), f(tin) + 8], [-60, 0], { extrapolateRight: "clamp", easing: Easing.out(Easing.cubic) });
  const o = interpolate(frame, [f(tin), f(tin) + 6], [0, 1], { extrapolateRight: "clamp" });
  return <div style={{ position: "absolute", left: 70 + x, top: 48, fontFamily: MONT, fontWeight: 900, fontSize: 88, letterSpacing: -1, opacity: o, whiteSpace: "nowrap" }}>
    <span style={{ color: RED }}>{p.red}</span><span style={{ color: INK }}> {p.black}</span></div>;
};
const Corner: React.FC<{ p: Point; tin: number }> = ({ p, tin }) => {
  const { scale, opacity } = useInOut(tin, p.t1); if (opacity <= 0) return null;
  return <div style={{ position: "absolute", right: 60, top: 32, width: 190, height: 190, borderRadius: "50%", overflow: "hidden", border: `7px solid ${INK}`, boxSizing: "border-box", opacity, transform: `scale(${scale})` }}>
    <Img src={staticFile(p.icon)} style={{ width: "100%", height: "100%", objectFit: "cover" }} /></div>;
};
const GridView: React.FC<{ g: Grid }> = ({ g }) => {
  const frame = useCurrentFrame(); if (frame < f(g.t0) || frame >= f(g.t1)) return null;
  const z = interpolate(frame, [f(g.t1 - 0.6), f(g.t1)], [1, 5], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: Easing.in(Easing.cubic) });
  const o = Math.min(interpolate(frame, [f(g.t0), f(g.t0) + 4], [0, 1], { extrapolateRight: "clamp" }), interpolate(frame, [f(g.t1) - 4, f(g.t1)], [1, 0], { extrapolateLeft: "clamp" }));
  return <AbsoluteFill style={{ background: "#fff", opacity: o, zIndex: 50 }}><Img src={staticFile(g.src)} style={{ width: 1920, height: 1080, transform: `scale(${z})`, transformOrigin: `${g.cx}px ${g.cy}px` }} /></AbsoluteFill>;
};
const Sfx: React.FC<{ at: number[]; src: string; vol: number }> = ({ at, src, vol }) => <>{at.map((t, i) => <Sequence key={i} from={f(t)} durationInFrames={f(1.2)}><Audio src={staticFile(src)} volume={vol} /></Sequence>)}</>;

export const makeFormato2 = (d: F2Data): React.FC => () => {
  const frame = useCurrentFrame(); const t = frame / FPS;
  const scene = d.scenes.find(s => t >= s.t0 - 0.05 && t < s.t1 + 0.25);
  const point = d.points.find(p => t >= p.t0 - 0.2 && t < p.t1);
  const grids = d.grids.filter(g => g.hi >= 0);
  const pStart = (p: Point) => { const g = grids.find(g => g.hi === p.k); return g ? g.t1 : p.t0; };
  // empuje de cámara suave por escena
  const push = scene ? interpolate(t, [scene.t0, scene.t1], [1, 1.03], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }) : 1;
  return <AbsoluteFill style={{ background: "#ffffff" }}>
    <Sequence from={f(d.V)}><Audio src={staticFile(d.audio)} /></Sequence>
    <Audio src={staticFile(d.music)} volume={0.06} loop />
    <Sfx at={d.grids.map(g => Math.max(0, g.t1 - 0.65))} src="voz/whoosh.wav" vol={0.3} />
    <Sfx at={d.scenes.map(s => s.t0)} src="voz/pop.wav" vol={0.22} />
    <Sfx at={d.scenes.filter(s => s.obj).map(s => s.obj!.t)} src="voz/pop.wav" vol={0.18} />
    <AbsoluteFill style={{ transform: `scale(${push})`, transformOrigin: "40% 70%" }}>
      {scene && <React.Fragment key={scene.id}>
        <Pic b={scene.img} tin={scene.t0} tout={scene.t1} />
        {scene.obj && <Pic b={scene.obj} tin={scene.obj.t} tout={scene.t1} float />}
        <Phrase p={scene.phrase} tout={scene.t1} />
      </React.Fragment>}
    </AbsoluteFill>
    {point && <Title p={point} tin={pStart(point)} />}
    {point && <Corner p={point} tin={pStart(point)} />}
    {d.grids.map((g, i) => <GridView key={i} g={g} />)}
  </AbsoluteFill>;
};
