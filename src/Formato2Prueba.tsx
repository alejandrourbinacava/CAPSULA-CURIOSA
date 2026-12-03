// Formato 2 (dic-2026): prueba de 30 s. Fondo blanco, cuadrícula de la miniatura al inicio, título grande por punto,
// icono redondo del punto arriba a la derecha, persona grande (≥40 % del alto) + 2–4 objetos que entran con la voz,
// frases de 3–5 palabras a ≥60 px y vuelta a la cuadrícula entre puntos.
import React from "react";
import { AbsoluteFill, Audio, Img, Sequence, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig, Easing } from "remotion";
import { loadFont as loadMont } from "@remotion/google-fonts/Montserrat";
import { loadFont as loadFredoka } from "@remotion/google-fonts/Fredoka";

const { fontFamily: MONT } = loadMont("normal", { weights: ["900"] });
const { fontFamily: HAND } = loadFredoka("normal", { weights: ["600"] });
const RED = "#EE2B37", INK = "#111111", FPS = 30;
const V = 2.8; // la voz empieza tras la cuadrícula
export const F2_DURATION = 30.6;
const f = (s: number) => Math.round(s * FPS);

// aparición con rebote y salida con fundido
const useInOut = (tin: number, tout: number) => {
  const frame = useCurrentFrame(); const { fps } = useVideoConfig();
  const s = spring({ frame: frame - f(tin), fps, config: { damping: 12, stiffness: 160 } });
  const out = interpolate(frame, [f(tout) - 7, f(tout)], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const vis = frame >= f(tin) && frame < f(tout);
  return { scale: 0.6 + 0.4 * s, opacity: vis ? Math.min(1, s * 1.4) * out : 0 };
};

const Pic: React.FC<{ src: string; tin: number; tout: number; x: number; y: number; h?: number; w?: number; float?: boolean }> = ({ src, tin, tout, x, y, h, w, float }) => {
  const { scale, opacity } = useInOut(tin, tout); const frame = useCurrentFrame();
  const bob = float ? Math.sin(frame / 14) * 6 : 0;
  return <Img src={staticFile(src)} style={{ position: "absolute", left: x, top: y + bob, height: h, width: w, opacity, transform: `scale(${scale})`, transformOrigin: "50% 100%" }} />;
};

const Phrase: React.FC<{ text: string; tin: number; tout: number; cx: number; y: number; size?: number; color?: string; w?: number }> = ({ text, tin, tout, cx, y, size = 62, color = INK, w = 600 }) => {
  const { scale, opacity } = useInOut(tin + 0.15, tout);
  return <div style={{ position: "absolute", left: cx - w / 2, width: w, top: y, textAlign: "center", fontFamily: HAND, fontSize: size, lineHeight: 1.05, color, opacity, transform: `scale(${scale})` }}>{text}</div>;
};

const Title: React.FC<{ red: string; black: string; tin: number; tout: number }> = ({ red, black, tin, tout }) => {
  const frame = useCurrentFrame();
  const x = interpolate(frame, [f(tin), f(tin) + 8], [-60, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: Easing.out(Easing.cubic) });
  const o = frame >= f(tin) && frame < f(tout) ? interpolate(frame, [f(tin), f(tin) + 6], [0, 1], { extrapolateRight: "clamp" }) : 0;
  return <div style={{ position: "absolute", left: 70 + x, top: 48, fontFamily: MONT, fontWeight: 900, fontSize: 92, letterSpacing: -1, opacity: o, whiteSpace: "nowrap" }}>
    <span style={{ color: RED }}>{red}</span><span style={{ color: INK }}> {black}</span></div>;
};

const Corner: React.FC<{ src: string; tin: number; tout: number }> = ({ src, tin, tout }) => {
  const { scale, opacity } = useInOut(tin, tout);
  return <Img src={staticFile(src)} style={{ position: "absolute", right: 60, top: 36, width: 190, height: 190, opacity, transform: `scale(${scale})` }} />;
};

// cuadrícula a pantalla completa con zoom hacia un círculo al salir
const Grid: React.FC<{ src: string; tin: number; tout: number; cx: number; cy: number }> = ({ src, tin, tout, cx, cy }) => {
  const frame = useCurrentFrame(); if (frame < f(tin) || frame >= f(tout)) return null;
  const zoomStart = tout - 0.7;
  const z = interpolate(frame, [f(zoomStart), f(tout)], [1, 5.2], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: Easing.in(Easing.cubic) });
  const fadeOut = interpolate(frame, [f(tout) - 5, f(tout)], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const fadeIn = interpolate(frame, [f(tin), f(tin) + 5], [0, 1], { extrapolateRight: "clamp" });
  return <AbsoluteFill style={{ background: "#fff", opacity: Math.min(fadeIn, fadeOut) }}>
    <Img src={staticFile(src)} style={{ width: 1920, height: 1080, transform: `scale(${z})`, transformOrigin: `${cx}px ${cy}px` }} /></AbsoluteFill>;
};

const Arrow: React.FC<{ tin: number; tout: number; x1: number; y1: number; x2: number; y2: number }> = ({ tin, tout, x1, y1, x2, y2 }) => {
  const frame = useCurrentFrame(); if (frame < f(tin) || frame >= f(tout)) return null;
  const p = interpolate(frame, [f(tin), f(tin) + 12], [0, 1], { extrapolateRight: "clamp" });
  const mx = (x1 + x2) / 2, my = Math.min(y1, y2) - 90; const d = `M ${x1} ${y1} Q ${mx} ${my} ${x2} ${y2}`; const L = 900;
  const ang = Math.atan2(y2 - my, x2 - mx);
  return <svg style={{ position: "absolute", inset: 0 }} width={1920} height={1080}>
    <path d={d} fill="none" stroke={RED} strokeWidth={12} strokeLinecap="round" strokeDasharray={L} strokeDashoffset={L * (1 - p)} />
    {p > 0.95 && <path d={`M ${x2} ${y2} l ${-34 * Math.cos(ang - 0.5)} ${-34 * Math.sin(ang - 0.5)} M ${x2} ${y2} l ${-34 * Math.cos(ang + 0.5)} ${-34 * Math.sin(ang + 0.5)}`} stroke={RED} strokeWidth={12} strokeLinecap="round" fill="none" />}
  </svg>;
};

const Sfx: React.FC<{ at: number[]; src: string; vol: number }> = ({ at, src, vol }) => <>{at.map((t, i) => <Sequence key={i} from={f(t)} durationInFrames={f(1.5)}><Audio src={staticFile(src)} volume={vol} /></Sequence>)}</>;

export const Formato2Prueba: React.FC = () => {
  const frame = useCurrentFrame();
  const P1 = [V, 25.0], P2 = [26.4, F2_DURATION];
  const push = interpolate(frame, [f(P1[0]), f(P1[1])], [1, 1.04], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const pops = [V + 1.8, V + 6.3, V + 9.4, V + 12.8, V + 17.0, P2[0] + 0.2];
  return <AbsoluteFill style={{ background: "#ffffff" }}>
    <Sequence from={f(V)}><Audio src={staticFile("f2/voz.mp3")} /></Sequence>
    <Audio src={staticFile("music/eternal-hope.mp3")} volume={0.07} />
    <Sfx at={[1.95, 24.95, 25.8]} src="voz/whoosh.wav" vol={0.35} />
    <Sfx at={pops} src="voz/pop.wav" vol={0.3} />

    <Grid src="f2/grid.png" tin={0} tout={2.8} cx={199} cy={362} />
    {/* ===== Punto 1 · 4 horas ===== */}
    <AbsoluteFill style={{ transform: `scale(${push})`, transformOrigin: "50% 60%" }}>
      <Pic src="f2/p1.png" tin={V} tout={V + 12.6} x={90} y={250} h={790} />
      <Pic src="f2/p2.png" tin={V + 12.6} tout={P1[1]} x={70} y={250} h={790} />
      {/* A: cambio de modo */}
      <Pic src="f2/o1.png" tin={V + 1.8} tout={V + 6.1} x={880} y={380} w={760} float />
      <Phrase text="Por dentro, cambia de modo" tin={V + 1.8} tout={V + 6.1} cx={1260} y={860} size={70} w={900} />
      {/* B: estómago y azúcar */}
      <Pic src="f2/o2.png" tin={V + 6.3} tout={V + 12.6} x={700} y={300} h={520} float />
      <Phrase text="Estómago casi vacío" tin={V + 6.3} tout={V + 12.6} cx={880} y={850} />
      <Pic src="f2/o3.png" tin={V + 9.4} tout={V + 12.6} x={1180} y={430} w={640} />
      <Phrase text="El azúcar en sangre baja" tin={V + 9.4} tout={V + 12.6} cx={1500} y={850} color={RED} />
      {/* C: hígado y glucógeno */}
      <Pic src="f2/o4.png" tin={V + 12.8} tout={P1[1]} x={600} y={300} w={680} />
      <Phrase text="Tu hígado abre su despensa" tin={V + 12.8} tout={P1[1]} cx={930} y={860} />
      <Arrow tin={V + 16.6} tout={P1[1]} x1={1250} y1={420} x2={1430} y2={470} />
      <Pic src="f2/o5.png" tin={V + 17.0} tout={P1[1]} x={1440} y={320} h={500} />
      <Phrase text="Glucógeno: reserva de azúcar" tin={V + 17.0} tout={P1[1]} cx={1610} y={830} color={RED} w={480} size={58} />
    </AbsoluteFill>
    <Title red="4 HORAS" black="SIN COMER" tin={V} tout={P1[1]} />
    <Corner src="f2/icon01.png" tin={V} tout={P1[1]} />

    <Grid src="f2/grid_hi2.png" tin={P1[1]} tout={P2[0]} cx={579} cy={362} />
    {/* ===== Punto 2 · 8 horas ===== */}
    <Title red="8 HORAS" black="SIN COMER" tin={P2[0]} tout={P2[1] + 1} />
    <Corner src="f2/icon02.png" tin={P2[0]} tout={P2[1] + 1} />
    <Pic src="f2/p3.png" tin={P2[0]} tout={P2[1] + 1} x={140} y={240} h={800} />
    <Phrase text="Tu estómago empieza a rugir" tin={P2[0] + 0.3} tout={P2[1] + 1} cx={1220} y={560} size={84} w={1200} />
  </AbsoluteFill>;
};
