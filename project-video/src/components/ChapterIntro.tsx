import React from 'react';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {chapter, type ChapterId} from '../copy';
import {C, M, enter, lerp, mono, ramp, type} from '../theme';
import {HEIGHT, WIDTH} from '../timing';
import {Sfx} from './Sound';
import {SystemMap, moduleBox} from './SystemMap';

/**
 * The one transition between chapters: the map fades in small, the next module turns chartreuse,
 * the camera pushes into it (1.2 s), and the chapter card appears.
 */
export const ChapterIntro: React.FC<{module: ChapterId}> = ({module}) => {
  const frame = useCurrentFrame();
  const {number, title, owner} = chapter(module);
  const box = moduleBox(module);
  const node = {x: box.x + box.w / 2, y: box.y + box.h / 2};
  const centre = {x: WIDTH / 2, y: HEIGHT / 2};

  const push = ramp(frame, 14, 36);
  const scale = lerp(0.86, Math.min(4.5, (WIDTH * 0.9) / box.w), push);
  // The node glides from where it sits on the small map to the centre of the frame.
  const nodeOnScreen = {
    x: centre.x + (node.x - centre.x) * 0.86 * (1 - push),
    y: centre.y + (node.y - centre.y) * 0.86 * (1 - push),
  };

  return (
    <AbsoluteFill style={{backgroundColor: C.bg}}>
      <Sfx name="whoosh" at={12} />
      <AbsoluteFill
        style={{
          opacity: ramp(frame, 0, 8) * (1 - ramp(frame, 34, 14)),
          transformOrigin: '0 0',
          transform: `translate(${nodeOnScreen.x - node.x * scale}px, ${nodeOnScreen.y - node.y * scale}px) scale(${scale})`,
        }}
      >
        <SystemMap active={module} activeAmount={ramp(frame, 4, 10)} />
      </AbsoluteFill>
      <AbsoluteFill style={{justifyContent: 'center', paddingLeft: M, paddingRight: M}}>
        <div style={{fontFamily: mono, fontWeight: 500, fontSize: 40, color: C.green, ...enter(frame, 40, 14)}}>
          {number} <span style={{color: C.dim}}>/</span>
        </div>
        <div style={{...type.title, fontSize: 136, marginTop: 16, ...enter(frame, 43, 14)}}>{title}</div>
        <div style={{...type.body, fontSize: 40, color: C.dim, marginTop: 24, ...enter(frame, 47, 14)}}>{owner}</div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
