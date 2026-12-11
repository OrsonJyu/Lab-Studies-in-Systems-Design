import React from 'react';
import {AbsoluteFill, interpolateColors, useCurrentFrame} from 'remotion';
import {MODULES, chapter, type ModuleId} from '../copy';
import {C, M, display, mono, ramp} from '../theme';
import {SCENE_ORDER, sceneStart, type SceneId} from '../timing';

const HIDDEN: readonly SceneId[] = ['cold-open', 'title', 'ending'];
const TOTAL = String(MODULES.length).padStart(2, '0');

/** Chapter progress, top right: "NN / 04" and the four module names, the current one in chartreuse. */
export const ChapterBar: React.FC = () => {
  const frame = useCurrentFrame();
  const index = SCENE_ORDER.findLastIndex((id) => frame >= sceneStart(id));
  const scene = SCENE_ORDER[index];
  const previous = SCENE_ORDER[index - 1];
  const since = frame - sceneStart(scene);
  const change = ramp(since, 4, 12);

  const visible = (id: SceneId | undefined) => (id && !HIDDEN.includes(id) ? 1 : 0);
  const opacity = visible(previous) + (visible(scene) - visible(previous)) * change;
  if (opacity <= 0) return null;

  const amount = (id: ModuleId) => (id === scene ? change : id === previous ? 1 - change : 0);
  const current = MODULES.find((id) => id === scene);

  return (
    <AbsoluteFill style={{opacity}}>
      <div
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          top: 0,
          height: 150,
          background: 'linear-gradient(to bottom, rgba(8,13,16,0.72), rgba(8,13,16,0))',
        }}
      />
      <div style={{position: 'absolute', right: M, top: 48, display: 'flex', alignItems: 'baseline', gap: 28}}>
        <div style={{fontFamily: mono, fontWeight: 500, fontSize: 24, color: C.dim, opacity: current ? change : previous && MODULES.includes(previous as ModuleId) ? 1 - change : 0}}>
          <span style={{color: C.green}}>{chapter(current ?? (MODULES.includes(previous as ModuleId) ? (previous as ModuleId) : MODULES[0])).number}</span>
          {` / ${TOTAL}`}
        </div>
        {MODULES.map((id) => (
          <div key={id} style={{paddingBottom: 8, borderBottom: `2px solid ${interpolateColors(amount(id), [0, 1], ['rgba(255,255,255,0.16)', C.green])}`}}>
            <span style={{fontFamily: display, fontWeight: 600, fontSize: 24, color: interpolateColors(amount(id), [0, 1], [C.dim, C.green])}}>
              {chapter(id).title}
            </span>
          </div>
        ))}
      </div>
    </AbsoluteFill>
  );
};
