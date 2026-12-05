import React from "react";
import { Composition } from "remotion";
import { PcExplainer } from "./PcExplainer";
import { Thumbnail } from "./Thumbnail";
import { Trastornos, TOTAL } from "./Trastornos";
import { TrastornosFull, TOTAL_FULL } from "./TrastornosFull";
import { ProofReal } from "./ProofReal";
import { TrastornosReal, TOTAL_REAL } from "./TrastornosReal";
import { ParanoideReal } from "./ParanoideReal";
import { ThumbB } from "./ThumbB";
import { TrastornosRealFull, TOTAL as TOTAL_RF } from "./TrastornosRealFull";
import { AutoVideo, TOTAL as TOTAL_AUTO } from "./AutoVideo";
import { AutoThumb } from "./AutoThumb";
import { makeSceneVideo } from "./scenes/SceneVideo";
import testScenes from "../public/active/scenes.json";
import { Formato2Prueba, F2_DURATION } from "./Formato2Prueba";
import { makeFormato2, type F2Data } from "./Formato2";
import f2data from "../public/active/f2.json";
import { makeFormato3, type F3Data } from "./Formato3";
import f3data from "../public/active/f3.json";
import { makeShortClip, SHORT_TAIL, type ShortProps } from "./ShortClip";

const SceneTest = makeSceneVideo(testScenes as any);
const ShortTest = makeShortClip(SceneTest);
const F2Video = makeFormato2(f2data as unknown as F2Data);
const F3Video = makeFormato3(f3data as unknown as F3Data);

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition id="Formato2" component={F2Video} durationInFrames={Math.max(30, Math.ceil((f2data as any).duration * 30))} fps={30} width={1920} height={1080} />
      <Composition id="Formato3" component={F3Video} durationInFrames={Math.max(30, Math.ceil((f3data as any).duration * 30))} fps={30} width={1920} height={1080} />
      <Composition id="Formato2Prueba" component={Formato2Prueba} durationInFrames={Math.ceil(F2_DURATION * 30)} fps={30} width={1920} height={1080} />
      <Composition
        id="Short"
        component={ShortTest}
        durationInFrames={300}
        fps={30}
        width={1080}
        height={1920}
        defaultProps={{ start: 0, end: 5, hook1: "", hook2: "", cta: "", words: [] } as ShortProps}
        calculateMetadata={({ props }) => ({ durationInFrames: Math.ceil((props.end - props.start + SHORT_TAIL) * 30) })}
      />
      <Composition
        id="Scene"
        component={SceneTest}
        durationInFrames={Math.ceil(testScenes.meta.duration * testScenes.meta.fps)}
        fps={testScenes.meta.fps}
        width={testScenes.meta.width}
        height={testScenes.meta.height}
      />
      <Composition
        id="PcExplainer"
        component={PcExplainer}
        durationInFrames={511}
        fps={30}
        width={1920}
        height={1080}
      />
      <Composition
        id="Thumbnail"
        component={Thumbnail}
        durationInFrames={1}
        fps={30}
        width={1280}
        height={720}
      />
      <Composition
        id="Trastornos"
        component={Trastornos}
        durationInFrames={TOTAL}
        fps={30}
        width={1920}
        height={1080}
      />
      <Composition
        id="TrastornosFull"
        component={TrastornosFull}
        durationInFrames={TOTAL_FULL}
        fps={30}
        width={1920}
        height={1080}
      />
      <Composition
        id="ProofReal"
        component={ProofReal}
        durationInFrames={420}
        fps={30}
        width={1920}
        height={1080}
      />
      <Composition
        id="TrastornosReal"
        component={TrastornosReal}
        durationInFrames={TOTAL_REAL}
        fps={30}
        width={1920}
        height={1080}
      />
      <Composition
        id="ParanoideReal"
        component={ParanoideReal}
        durationInFrames={1590}
        fps={30}
        width={1920}
        height={1080}
      />
      <Composition id="ThumbB" component={ThumbB} durationInFrames={1} fps={30} width={1280} height={720} />
      <Composition id="TrastornosRealFull" component={TrastornosRealFull} durationInFrames={TOTAL_RF} fps={30} width={1920} height={1080} />
      <Composition id="AutoVideo" component={AutoVideo} durationInFrames={TOTAL_AUTO} fps={30} width={1920} height={1080} />
      <Composition id="AutoThumb" component={AutoThumb} durationInFrames={1} fps={30} width={1280} height={720} />
    </>
  );
};
