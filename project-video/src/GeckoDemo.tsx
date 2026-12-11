import React from 'react';
import {AbsoluteFill, Audio, interpolate, staticFile, useVideoConfig} from 'remotion';
import {TransitionSeries, linearTiming} from '@remotion/transitions';
import {fade} from '@remotion/transitions/fade';
import {ChapterBar} from './components/ChapterBar';
import {MUSIC, hasMedia} from './media';
import {Camera} from './scenes/Camera';
import {ColdOpen} from './scenes/ColdOpen';
import {Ending} from './scenes/Ending';
import {Hardware} from './scenes/Hardware';
import {HowToUse} from './scenes/HowToUse';
import {OpenIssues} from './scenes/OpenIssues';
import {Overview} from './scenes/Overview';
import {Server} from './scenes/Server';
import {Thermal} from './scenes/Thermal';
import {Title} from './scenes/Title';
import {Verification} from './scenes/Verification';
import {C} from './theme';
import {HARD_CUT, SCENE_ORDER, XFADE, sceneFrames, type SceneId} from './timing';

const SCENES: Record<SceneId, React.FC> = {
  'cold-open': ColdOpen,
  title: Title,
  overview: Overview,
  'how-to-use': HowToUse,
  hardware: Hardware,
  camera: Camera,
  thermal: Thermal,
  server: Server,
  verification: Verification,
  'open-issues': OpenIssues,
  ending: Ending,
};

export const GeckoDemo: React.FC = () => {
  const {durationInFrames, fps} = useVideoConfig();
  const series: React.ReactNode[] = [];
  SCENE_ORDER.forEach((id, i) => {
    const Scene = SCENES[id];
    if (i > 0 && !HARD_CUT.includes(SCENE_ORDER[i - 1])) {
      series.push(<TransitionSeries.Transition key={`${id}-in`} presentation={fade()} timing={linearTiming({durationInFrames: XFADE})} />);
    }
    series.push(
      <TransitionSeries.Sequence key={id} durationInFrames={sceneFrames(id)}>
        <Scene />
      </TransitionSeries.Sequence>,
    );
  });
  return (
    <AbsoluteFill style={{backgroundColor: C.bg}}>
      <TransitionSeries>{series}</TransitionSeries>
      <ChapterBar />
      {/* Music only: 1 s fade in, 2 s fade out. render.mjs sets the loudness of the finished file to −16 LUFS. */}
      {hasMedia(MUSIC) ? (
        <Audio
          src={staticFile(MUSIC)}
          volume={(f) => interpolate(f, [0, fps, durationInFrames - 2 * fps, durationInFrames], [0, 1, 1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'})}
        />
      ) : null}
    </AbsoluteFill>
  );
};
