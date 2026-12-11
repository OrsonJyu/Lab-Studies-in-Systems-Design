import React from 'react';
import {TransitionSeries, linearTiming} from '@remotion/transitions';
import {fade} from '@remotion/transitions/fade';
import {BEATS, HARD_CUT, XFADE, type SceneId} from '../timing';

/** Lays out a scene's beats from the timing table: a 0.4 s crossfade between them, or hard cuts for HARD_CUT scenes. */
export const Beats = <S extends SceneId>({scene, parts}: {scene: S; parts: {[K in keyof (typeof BEATS)[S]]: React.ReactNode}}) => {
  const frames = BEATS[scene] as Record<string, number>;
  const children: React.ReactNode[] = [];
  Object.entries(parts as Record<string, React.ReactNode>).forEach(([name, element], i) => {
    if (i > 0 && !HARD_CUT.includes(scene)) {
      children.push(
        <TransitionSeries.Transition key={`${name}-in`} presentation={fade()} timing={linearTiming({durationInFrames: XFADE})} />,
      );
    }
    children.push(
      <TransitionSeries.Sequence key={name} durationInFrames={frames[name]}>
        {element}
      </TransitionSeries.Sequence>,
    );
  });
  return <TransitionSeries>{children}</TransitionSeries>;
};
