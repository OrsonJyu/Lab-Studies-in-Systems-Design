import React from 'react';
import {AbsoluteFill, interpolateColors, useCurrentFrame} from 'remotion';
import {PROGRESS, copy, subLabel} from '../copy';
import {C, M, display, mono, ramp} from '../theme';
import {BEATS, SCENE_ORDER, beatStart, partOf, sceneStart, type SceneId} from '../timing';

const HIDDEN: readonly SceneId[] = ['cold-open', 'title', 'ending'];

/** The beat a scene is in at `since` frames after it starts. */
const beatAt = (id: SceneId, since: number) => Object.keys(BEATS[id]).findLast((beat) => since >= beatStart(id, beat))!;

/**
 * Progress through the whole film, top right: the seven sections, the current one in chartreuse, and under them
 * the part of the chapter that is on ("Test 3 / 6 · LED flicker").
 */
export const ProgressBar: React.FC = () => {
  const frame = useCurrentFrame();
  const index = SCENE_ORDER.findLastIndex((id) => frame >= sceneStart(id));
  const scene = SCENE_ORDER[index];
  const previous = SCENE_ORDER[index - 1];
  const since = frame - sceneStart(scene);
  const change = ramp(since, 4, 12);

  const visible = (id: SceneId | undefined) => (id && !HIDDEN.includes(id) ? 1 : 0);
  const opacity = visible(previous) + (visible(scene) - visible(previous)) * change;
  if (opacity <= 0) return null;

  const lit = (id: SceneId | undefined) => (id ? copy(id).progressIndex : null);
  const amount = (i: number) => (i === lit(scene) ? change : i === lit(previous) ? 1 - change : 0);

  const beat = beatAt(scene, since);
  const part = partOf(scene, beat);
  const sincePart = since - beatStart(scene, beat);
  // The label changes as one part crossfades into the next; it stays put between beats of the same part.
  const beats = Object.keys(BEATS[scene]);
  const before = beats[beats.indexOf(beat) - 1];
  const steady = before !== undefined && partOf(scene, before) === part;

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
      <div style={{position: 'absolute', right: M, top: 40, display: 'flex', alignItems: 'baseline', gap: 24}}>
        {PROGRESS.map((label, i) => (
          <div key={label} style={{paddingBottom: 6, borderBottom: `2px solid ${interpolateColors(amount(i), [0, 1], ['rgba(255,255,255,0.16)', C.green])}`}}>
            <span style={{fontFamily: display, fontWeight: 600, fontSize: 24, color: interpolateColors(amount(i), [0, 1], [C.dim, C.green])}}>{label}</span>
          </div>
        ))}
      </div>
      {part ? (
        <div style={{position: 'absolute', right: M, top: 88, fontFamily: mono, fontWeight: 500, fontSize: 24, color: C.text, opacity: steady ? 1 : ramp(sincePart, 4, 10)}}>
          {subLabel(scene, part)}
        </div>
      ) : null}
    </AbsoluteFill>
  );
};
