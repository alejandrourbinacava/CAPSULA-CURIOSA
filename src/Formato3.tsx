// Formato 3 (dic-2026): mismo look que el formato 2 (fondo blanco, título del punto, icono redondo, cuadrícula), pero por PLANOS:
// un plano nuevo cada ~3-4 s con varios elementos que entran escalonados (dibujos, pegatinas, textos, flechas que se dibujan,
// contadores, marcas) y MOVIMIENTO CONSTANTE (cámara que nunca para, elementos que flotan/se balancean, transiciones rápidas).
import React from "react";
import { AbsoluteFill, Audio, Img, OffthreadVideo, Sequence, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig, Easing } from "remotion";
import { loadFont as loadMont } from "@remotion/google-fonts/Montserrat";
import { loadFont as loadFredoka } from "@remotion/google-fonts/Fredoka";

const { fontFamily: MONT } = loadMont("normal", { weights: ["900"] });
const { fontFamily: ROUND } = loadFredoka("normal", { weights: ["600", "700"] });
const RED = "#EE2B37", INK = "#111111", YEL = "#FFD23F", FPS = 30;
const f = (s: number) => Math.round(s * FPS);
const COL: Record<string, string> = { red: RED, ink: INK, white: "#fff", yellow: YEL, green: "#2E9E5B", blue: "#2F6FD6" };

type In = "pop" | "left" | "right" | "up" | "drop" | "grow" | "stamp" | "type" | "none";
type Idle = "bob" | "sway" | "pulse" | "spin" | "tilt" | "float" | "none";
export type El =
  | { k: "img"; src: string; x: number; y: number; w: number; h?: number; at: number; in?: In; idle?: Idle; rot?: number; flip?: boolean; z?: number; disc?: boolean }
  | { k: "media"; src: string; video?: boolean; x: number; y: number; w: number; h: number; at: number; end: number; full?: boolean; in?: In; rot?: number; kb?: number; skip?: number; fx?: number; fy?: number }
  | { k: "text"; text: string; x: number; y: number; size?: number; color?: string; box?: string; at: number; in?: In; w?: number; idle?: Idle; rot?: number }
  | { k: "arrow"; x1: number; y1: number; x2: number; y2: number; bend?: number; at: number; color?: string; dur?: number; width?: number }
  | { k: "num"; from: number; to: number; suffix?: string; prefix?: string; dec?: number; outline?: boolean; x: number; y: number; size?: number; color?: string; at: number; dur?: number }
  | { k: "mark"; type: "check" | "cross"; x: number; y: number; size?: number; at: number }
  | { k: "ring"; x: number; y: number; r: number; at: number; color?: string }
  | { k: "burst"; x: number; y: number; r?: number; at: number; color?: string };
export type Shot = { t0: number; t1: number; cam?: { z0?: number; z1?: number; x0?: number; x1?: number; y0?: number; y1?: number; r0?: number; r1?: number; ox?: number; oy?: number }; tr?: "whip" | "whipL" | "zoom" | "drop"; els: El[] };
type Grid = { t0: number; t1: number; hi: number; src: string; cx: number; cy: number };
type Point = { k: number; t0: number; t1: number; red: string; black: string; icon: string };
export type F3Data = { slug: string; title: string; V: number; duration: number; audio: string; music: string; grids: Grid[]; points: Point[]; shots: Shot[] };

// ---------- animación de entrada y movimiento continuo ----------
const useEnter = (at: number, kind: In = "pop") => {
  const frame = useCurrentFrame(); const { fps } = useVideoConfig();
  const s = spring({ frame: frame - f(at), fps, config: { damping: kind === "stamp" ? 9 : 11, stiffness: kind === "stamp" ? 260 : 170 } });
  const vis = frame >= f(at);
  let tx = 0, ty = 0, sc = 1, rot = 0;
  if (kind === "pop" || kind === "grow" || kind === "type") sc = (kind === "grow" ? 0.2 : 0.4) + (kind === "grow" ? 0.8 : 0.6) * s;
  if (kind === "left") tx = (1 - s) * -500;
  if (kind === "right") tx = (1 - s) * 500;
  if (kind === "up") ty = (1 - s) * 400;
  if (kind === "drop") ty = (1 - s) * -500;
  if (kind === "stamp") { sc = 1.7 - 0.7 * s; rot = (1 - s) * -10; }
  return { vis, tx, ty, sc, rot, op: vis ? (kind === "none" ? 1 : Math.min(1, s * (kind === "stamp" ? 5 : 1.6))) : 0, s };
};
const idleT = (kind: Idle | undefined, frame: number, seed: number) => {
  const t = frame / FPS + seed;
  switch (kind ?? "bob") {
    case "bob": return { dy: Math.sin(t * 2.4) * 8, dr: 0, ds: 1 };
    case "float": return { dy: Math.sin(t * 1.6) * 14, dr: Math.sin(t * 1.1) * 2, ds: 1 };
    case "sway": return { dy: 0, dr: Math.sin(t * 2.2) * 4, ds: 1 };
    case "tilt": return { dy: Math.sin(t * 2) * 4, dr: Math.sin(t * 1.4) * 2.5, ds: 1 };
    case "pulse": return { dy: 0, dr: 0, ds: 1 + Math.sin(t * 5) * 0.04 };
    case "spin": return { dy: 0, dr: (t * 40) % 360, ds: 1 };
    default: return { dy: 0, dr: 0, ds: 1 };
  }
};
const seedOf = (n: number) => (n * 9301 + 49297) % 233280 / 23328;

const ImgEl: React.FC<{ e: Extract<El, { k: "img" }>; i: number }> = ({ e, i }) => {
  const frame = useCurrentFrame(); const a = useEnter(e.at, e.in ?? "pop"); if (!a.vis) return null; const m = idleT(e.idle, frame, seedOf(i));
  const tf = `translate(-50%,-50%) translate(${a.tx}px,${a.ty + m.dy}px) scale(${a.sc * m.ds}) rotate(${(e.rot ?? 0) + a.rot + m.dr}deg)`;
  if (e.disc) { const D = e.w * 1.22; // pegatina sobre un disco blanco (para ir encima de fotos/clips)
    return <div style={{ position: "absolute", left: e.x, top: e.y, width: D, height: D, borderRadius: "50%", background: "#fff", border: `6px solid ${INK}`, boxShadow: `8px 8px 0 ${INK}`, display: "flex", alignItems: "center", justifyContent: "center", transform: tf, opacity: a.op, zIndex: e.z ?? 3 }}>
      <Img src={staticFile(e.src)} style={{ width: e.w * 0.92, height: e.w * 0.92, objectFit: "contain", transform: `scaleX(${e.flip ? -1 : 1})` }} /></div>; }
  return <Img src={staticFile(e.src)} style={{ position: "absolute", left: e.x, top: e.y, width: e.w, height: Math.min(e.h ?? e.w, 900), objectFit: "contain", transform: `${tf} scaleX(${e.flip ? -1 : 1})`, opacity: a.op, zIndex: e.z ?? 1 }} />;
};
// foto o clip real: a pantalla completa (full) o en tarjeta con borde blanco + contorno + sombra. Zoom lento (Ken Burns) siempre.
const MediaEl: React.FC<{ e: Extract<El, { k: "media" }> }> = ({ e }) => {
  const frame = useCurrentFrame(); const a = useEnter(e.at, e.in ?? (e.full ? "none" : "pop")); if (!a.vis) return null;
  const p = interpolate(frame / FPS, [e.at, e.end], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const kb = 1.02 + (e.kb ?? 0.1) * p; const ox = `${e.fx ?? 50}% ${e.fy ?? 45}%`;
  const fill: React.CSSProperties = { width: "100%", height: "100%", objectFit: "cover", transform: `scale(${kb})`, transformOrigin: ox };
  const inner = e.video
    ? <Sequence from={f(e.at)} layout="none"><OffthreadVideo src={staticFile(e.src)} muted trimBefore={f(e.skip ?? 0.4)} style={fill} /></Sequence>
    : <Img src={staticFile(e.src)} style={fill} />;
  const card: React.CSSProperties = e.full ? {} : { borderRadius: 28, border: "10px solid #fff", boxShadow: `0 0 0 5px ${INK}, 14px 14px 0 5px ${INK}` };
  return <div style={{ position: "absolute", left: e.x, top: e.y, width: e.w, height: e.h, overflow: "hidden", transform: `translate(-50%,-50%) translate(${a.tx}px,${a.ty}px) scale(${a.sc}) rotate(${(e.rot ?? 0) + a.rot}deg)`, opacity: a.op, zIndex: e.full ? 0 : 1, background: "#ddd", ...card }}>
    {inner}
    {e.full && <div style={{ position: "absolute", inset: 0, background: "linear-gradient(180deg, rgba(0,0,0,0.18) 0%, rgba(0,0,0,0) 22%, rgba(0,0,0,0) 70%, rgba(0,0,0,0.28) 100%)" }} />}
  </div>;
};
const TextEl: React.FC<{ e: Extract<El, { k: "text" }>; i: number }> = ({ e, i }) => {
  const frame = useCurrentFrame(); const a = useEnter(e.at, e.in ?? "pop"); if (!a.vis) return null; const m = idleT(e.idle ?? "none", frame, seedOf(i));
  const size = e.size ?? 72; const txt = e.in === "type" ? e.text.slice(0, Math.max(1, Math.ceil(e.text.length * Math.min(1, (frame - f(e.at) + 1) / 12)))) : e.text;
  const box = e.box ? { background: COL[e.box] ?? e.box, padding: `${size * 0.12}px ${size * 0.32}px`, borderRadius: size * 0.22, border: `5px solid ${INK}`, boxShadow: `6px 6px 0 ${INK}` } : {};
  const color = e.box && (e.box === "red" || e.box === "ink" || e.box === "blue" || e.box === "green") ? "#fff" : (COL[e.color ?? "ink"] ?? e.color);
  return <div style={{ position: "absolute", left: e.x, top: e.y, transform: `translate(-50%,-50%) translate(${a.tx}px,${a.ty + m.dy}px) scale(${a.sc * m.ds}) rotate(${(e.rot ?? 0) + a.rot + m.dr}deg)`, opacity: a.op, zIndex: 5 }}>
    <div style={{ fontFamily: ROUND, fontWeight: 700, fontSize: size, lineHeight: 1.05, color, textAlign: "center", whiteSpace: e.w ? "normal" : "nowrap", width: e.w, ...box }}>{txt}</div></div>;
};
const ArrowEl: React.FC<{ e: Extract<El, { k: "arrow" }> }> = ({ e }) => {
  const frame = useCurrentFrame(); if (frame < f(e.at)) return null;
  const p = interpolate(frame, [f(e.at), f(e.at + (e.dur ?? 0.45))], [0, 1], { extrapolateRight: "clamp", easing: Easing.out(Easing.cubic) });
  const mx = (e.x1 + e.x2) / 2, my = (e.y1 + e.y2) / 2, dx = e.x2 - e.x1, dy = e.y2 - e.y1, L = Math.hypot(dx, dy), b = e.bend ?? 0.25;
  const cx = mx - dy * b, cy = my + dx * b; const d = `M${e.x1},${e.y1} Q${cx},${cy} ${e.x2},${e.y2}`; const len = L * 1.25;
  const ang = Math.atan2(e.y2 - cy, e.x2 - cx); const h = 34, col = COL[e.color ?? "red"] ?? e.color, w = e.width ?? 12;
  const wob = Math.sin(frame / 6) * 3;
  return <svg width={1920} height={1080} style={{ position: "absolute", left: 0, top: 0, zIndex: 4, transform: `translateY(${wob}px)` }}>
    <path d={d} fill="none" stroke={col} strokeWidth={w} strokeLinecap="round" strokeDasharray={len} strokeDashoffset={len * (1 - p)} />
    {p > 0.92 && <path d={`M${e.x2 - h * Math.cos(ang - 0.5)},${e.y2 - h * Math.sin(ang - 0.5)} L${e.x2},${e.y2} L${e.x2 - h * Math.cos(ang + 0.5)},${e.y2 - h * Math.sin(ang + 0.5)}`} fill="none" stroke={col} strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" />}
  </svg>;
};
const NumEl: React.FC<{ e: Extract<El, { k: "num" }> }> = ({ e }) => {
  const frame = useCurrentFrame(); const a = useEnter(e.at, "pop"); if (!a.vis) return null;
  const v = interpolate(frame, [f(e.at), f(e.at + (e.dur ?? 1.2))], [e.from, e.to], { extrapolateRight: "clamp", easing: Easing.out(Easing.cubic) });
  const done = frame >= f(e.at + (e.dur ?? 1.2)); const bump = done ? 1 + 0.06 * Math.sin((frame - f(e.at + (e.dur ?? 1.2))) / 3) * Math.exp(-(frame - f(e.at + (e.dur ?? 1.2))) / 12) : 1;
  return <div style={{ position: "absolute", left: e.x, top: e.y, transform: `translate(-50%,-50%) scale(${a.sc * bump})`, opacity: a.op, fontFamily: MONT, fontWeight: 900, fontSize: e.size ?? 200, color: COL[e.color ?? "red"] ?? e.color, zIndex: 5, whiteSpace: "nowrap", ...(e.outline ? { WebkitTextStroke: `${Math.round((e.size ?? 200) * 0.035)}px ${INK}`, paintOrder: "stroke fill", filter: `drop-shadow(8px 8px 0 ${INK})` } : {}) }}>{e.prefix ?? ""}{(e.dec ? v.toFixed(e.dec).replace(".", ",") : Math.round(v).toLocaleString("es-ES"))}{e.suffix ?? ""}</div>;
};
const MarkEl: React.FC<{ e: Extract<El, { k: "mark" }> }> = ({ e }) => {
  const frame = useCurrentFrame(); if (frame < f(e.at)) return null; const s = e.size ?? 150;
  const p = interpolate(frame, [f(e.at), f(e.at + 0.35)], [0, 1], { extrapolateRight: "clamp" }); const col = e.type === "check" ? "#2E9E5B" : RED;
  const d = e.type === "check" ? `M${-s * .45},0 L${-s * .12},${s * .35} L${s * .5},${-s * .4}` : `M${-s * .4},${-s * .4} L${s * .4},${s * .4} M${s * .4},${-s * .4} L${-s * .4},${s * .4}`;
  return <svg width={s * 2} height={s * 2} style={{ position: "absolute", left: e.x - s, top: e.y - s, zIndex: 6, transform: `rotate(${Math.sin(frame / 8) * 4}deg)` }}><g transform={`translate(${s},${s})`}>
    <path d={d} fill="none" stroke={col} strokeWidth={s * 0.16} strokeLinecap="round" strokeLinejoin="round" strokeDasharray={s * 3} strokeDashoffset={s * 3 * (1 - p)} /></g></svg>;
};
const RingEl: React.FC<{ e: Extract<El, { k: "ring" }> }> = ({ e }) => {
  const frame = useCurrentFrame(); if (frame < f(e.at)) return null; const C = 2 * Math.PI * e.r;
  const p = interpolate(frame, [f(e.at), f(e.at + 0.4)], [0, 1], { extrapolateRight: "clamp" }); const pul = 1 + Math.sin(frame / 5) * 0.03;
  return <svg width={1920} height={1080} style={{ position: "absolute", left: 0, top: 0, zIndex: 4 }}><circle cx={e.x} cy={e.y} r={e.r * pul} fill="none" stroke={COL[e.color ?? "red"]} strokeWidth={10} strokeDasharray={C} strokeDashoffset={C * (1 - p)} transform={`rotate(-90 ${e.x} ${e.y})`} /></svg>;
};
const BurstEl: React.FC<{ e: Extract<El, { k: "burst" }> }> = ({ e }) => {
  const frame = useCurrentFrame(); if (frame < f(e.at) || frame > f(e.at + 0.6)) return null; const p = (frame - f(e.at)) / f(0.6); const r = e.r ?? 140;
  return <svg width={1920} height={1080} style={{ position: "absolute", left: 0, top: 0, zIndex: 3 }}>{Array.from({ length: 10 }, (_, k) => { const a = k / 10 * Math.PI * 2; const r1 = r * (0.6 + p * 0.6), r2 = r * (0.85 + p * 0.8);
    return <line key={k} x1={e.x + Math.cos(a) * r1} y1={e.y + Math.sin(a) * r1} x2={e.x + Math.cos(a) * r2} y2={e.y + Math.sin(a) * r2} stroke={COL[e.color ?? "yellow"]} strokeWidth={10} strokeLinecap="round" opacity={1 - p} />; })}</svg>;
};

const trOf = (s: Shot | undefined, idx: number) => s ? (s.tr ?? (idx % 3 === 2 ? "zoom" : idx % 2 ? "whipL" : "whip")) : "whip";
const ShotView: React.FC<{ s: Shot; idx: number; next?: Shot }> = ({ s, idx, next }) => {
  const frame = useCurrentFrame(); const t = frame / FPS; const OUT = 0.22;
  if (t < s.t0 || t >= s.t1 + OUT) return null;
  const c = s.cam ?? {}; const dir = idx % 2 ? 1 : -1;
  const z = interpolate(t, [s.t0, s.t1], [c.z0 ?? 1.0, c.z1 ?? 1.07]); const x = interpolate(t, [s.t0, s.t1], [c.x0 ?? 0, c.x1 ?? dir * 30]);
  const y = interpolate(t, [s.t0, s.t1], [c.y0 ?? 0, c.y1 ?? -12]); const r = interpolate(t, [s.t0, s.t1], [c.r0 ?? 0, c.r1 ?? dir * 0.6]);
  // entrada (según mi transición) y salida (según la del plano siguiente): se mueven juntos, como un barrido de cámara
  const tin = idx === 0 ? "none" : trOf(s, idx), tout = next ? trOf(next, idx + 1) : "none";
  const E = Easing.inOut(Easing.cubic);
  const pin = idx === 0 ? 1 : interpolate(t, [s.t0, s.t0 + OUT], [0, 1], { extrapolateRight: "clamp", easing: E });
  const pout = interpolate(t, [s.t1, s.t1 + OUT], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: E });
  let ex = 0, ey = 0, es = 1, op = 1, blur = 0; const q = 1 - pin;
  if (tin === "whip") { ex += q * 1920; blur += q * 16; }
  if (tin === "whipL") { ex -= q * 1920; blur += q * 16; }
  if (tin === "zoom") { es *= 0.55 + 0.45 * pin; op *= Math.min(1, pin * 1.4); }
  if (tin === "drop") { ey -= q * 1080; blur += q * 10; }
  if (tout === "whip") { ex -= pout * 1920; blur += pout * 16; }
  if (tout === "whipL") { ex += pout * 1920; blur += pout * 16; }
  if (tout === "zoom") { es *= 1 + pout * 0.9; op *= 1 - pout; }
  if (tout === "drop") { ey += pout * 1080; blur += pout * 10; }
  return <AbsoluteFill style={{ transform: `translate(${ex + x}px,${ey + y}px) scale(${es * z}) rotate(${r}deg)`, transformOrigin: `${c.ox ?? 50}% ${c.oy ?? 55}%`, opacity: op, filter: blur > 0.5 ? `blur(${blur}px)` : undefined }}>
    {s.els.map((e, i) => {
      switch (e.k) {
        case "img": return <ImgEl key={i} e={e} i={i + idx * 7} />;
        case "media": return <MediaEl key={i} e={e} />;
        case "text": return <TextEl key={i} e={e} i={i + idx * 7} />;
        case "arrow": return <ArrowEl key={i} e={e} />;
        case "num": return <NumEl key={i} e={e} />;
        case "mark": return <MarkEl key={i} e={e} />;
        case "ring": return <RingEl key={i} e={e} />;
        case "burst": return <BurstEl key={i} e={e} />;
      }
    })}
  </AbsoluteFill>;
};

const Title: React.FC<{ p: Point; tin: number }> = ({ p, tin }) => {
  const frame = useCurrentFrame(); if (frame < f(tin) || frame >= f(p.t1)) return null;
  const x = interpolate(frame, [f(tin), f(tin) + 8], [-60, 0], { extrapolateRight: "clamp", easing: Easing.out(Easing.cubic) });
  const o = interpolate(frame, [f(tin), f(tin) + 6], [0, 1], { extrapolateRight: "clamp" });
  return <div style={{ position: "absolute", left: 70 + x, top: 40, fontFamily: MONT, fontWeight: 900, fontSize: 80, letterSpacing: -1, opacity: o, whiteSpace: "nowrap", zIndex: 40, background: "rgba(255,255,255,0.92)", padding: "0 14px", borderRadius: 14 }}>
    <span style={{ color: RED }}>{p.red}</span><span style={{ color: INK }}> {p.black}</span></div>;
};
const Corner: React.FC<{ p: Point; tin: number }> = ({ p, tin }) => {
  const frame = useCurrentFrame(); const { fps } = useVideoConfig(); if (frame < f(tin) || frame >= f(p.t1)) return null;
  const s = spring({ frame: frame - f(tin), fps, config: { damping: 12 } }); const wob = Math.sin(frame / 12) * 3;
  return <div style={{ position: "absolute", right: 56, top: 28, width: 180, height: 180, borderRadius: "50%", overflow: "hidden", border: `7px solid ${INK}`, boxSizing: "border-box", transform: `scale(${0.6 + 0.4 * s}) rotate(${wob}deg)`, zIndex: 40, background: "#fff" }}>
    <Img src={staticFile(p.icon)} style={{ width: "100%", height: "100%", objectFit: "cover" }} /></div>;
};
const GridView: React.FC<{ g: Grid }> = ({ g }) => {
  const frame = useCurrentFrame(); if (frame < f(g.t0) || frame >= f(g.t1)) return null;
  const drift = interpolate(frame, [f(g.t0), f(g.t1)], [1, 1.04]);
  const z = interpolate(frame, [f(g.t1 - 0.6), f(g.t1)], [1, 5], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: Easing.in(Easing.cubic) });
  const o = Math.min(interpolate(frame, [f(g.t0), f(g.t0) + 4], [0, 1], { extrapolateRight: "clamp" }), interpolate(frame, [f(g.t1) - 4, f(g.t1)], [1, 0], { extrapolateLeft: "clamp" }));
  return <AbsoluteFill style={{ background: "#fff", opacity: o, zIndex: 50 }}><Img src={staticFile(g.src)} style={{ width: 1920, height: 1080, transform: `scale(${z * drift})`, transformOrigin: `${g.cx}px ${g.cy}px` }} /></AbsoluteFill>;
};
const Sfx: React.FC<{ at: number[]; src: string; vol: number }> = ({ at, src, vol }) => <>{at.map((t, i) => <Sequence key={i} from={f(t)} durationInFrames={f(1.2)}><Audio src={staticFile(src)} volume={vol} /></Sequence>)}</>;

export const makeFormato3 = (d: F3Data): React.FC => () => {
  const frame = useCurrentFrame(); const t = frame / FPS;
  const point = d.points.find(p => t >= p.t0 - 0.2 && t < p.t1);
  const grids = d.grids.filter(g => g.hi >= 0); const pStart = (p: Point) => { const g = grids.find(g => g.hi === p.k); return g ? g.t1 : p.t0; };
  const pops = d.shots.flatMap(s => s.els.filter(e => e.k === "img" || e.k === "mark" || (e.k === "text" && e.in === "stamp")).map(e => e.at)).filter((v, i, a) => a.findIndex(x => Math.abs(x - v) < 0.12) === i);
  return <AbsoluteFill style={{ background: "#ffffff" }}>
    <Sequence from={f(d.V)}><Audio src={staticFile(d.audio)} /></Sequence>
    <Audio src={staticFile(d.music)} volume={0.06} loop />
    <Sfx at={d.grids.map(g => Math.max(0, g.t1 - 0.65))} src="voz/whoosh.wav" vol={0.3} />
    <Sfx at={d.shots.map(s => Math.max(0, s.t0 - 0.05))} src="voz/whoosh.wav" vol={0.12} />
    <Sfx at={pops} src="voz/pop.wav" vol={0.16} />
    {d.shots.map((s, i) => <ShotView key={i} s={s} idx={i} next={d.shots[i + 1]} />)}
    {point && <Title p={point} tin={pStart(point)} />}
    {point && <Corner p={point} tin={pStart(point)} />}
    {d.grids.map((g, i) => <GridView key={i} g={g} />)}
  </AbsoluteFill>;
};
