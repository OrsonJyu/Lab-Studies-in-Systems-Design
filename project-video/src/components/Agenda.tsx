import React from 'react';
import {AbsoluteFill, useCurrentFrame, useVideoConfig} from 'remotion';
import {copy, type Part} from '../copy';
import {AGENDA_HEADINGS} from '../labels';
import {C, M, enter, ramp, type} from '../theme';
import type {SceneId} from '../timing';

/**
 * What a chapter is about to cover: its parts in order, each lit in turn as a reading cue.
 * The progress bar's sub-label reads from the same list, so the words match when a part begins.
 */
export const Agenda: React.FC<{scene: SceneId}> = ({scene}) => {
  const frame = useCurrentFrame();
  const {durationInFrames} = useVideoConfig();
  const {agenda, chapter} = copy(scene);
  // Each entry gets an equal turn; the sweep ends a little before the card does.
  const turn = (durationInFrames - 30) / agenda.length;
  const groups = (['section', 'function', 'test'] as const).map((kind) => agenda.filter((p) => p.kind === kind)).filter((g) => g.length);
  const row = (part: Part) => {
    const i = agenda.indexOf(part);
    const on = ramp(frame, 8 + i * turn, 6);
    return (
      <div key={part.id} style={{display: 'flex', alignItems: 'baseline', gap: 28, height: 88, opacity: 0.4 + 0.6 * on}}>
        <div style={{...type.mono, fontSize: 28, color: C.dim, width: 48}}>{String(i + 1).padStart(2, '0')}</div>
        <div style={{...type.title, fontSize: 56}}>{part.label}</div>
      </div>
    );
  };
  return (
    <AbsoluteFill style={{backgroundColor: C.bg, padding: `216px ${M}px 0`}}>
      <div style={{...type.eyebrow, fontSize: 28, color: C.green, ...enter(frame, 0)}}>{chapter ? `${chapter.number} · ${chapter.title}` : AGENDA_HEADINGS.film}</div>
      <div style={{display: 'flex', gap: 144, marginTop: 56, ...enter(frame, 3)}}>
        {groups.map((group) => (
          <div key={group[0].id}>
            {group[0].kind === 'section' ? null : <div style={{...type.body, fontSize: 30, color: C.dim, marginBottom: 12}}>{AGENDA_HEADINGS[group[0].kind]}</div>}
            {/* Long lists run in two columns, filled top to bottom. */}
            <div style={{display: 'grid', gridAutoFlow: 'column', gridTemplateRows: `repeat(${Math.min(group.length, 4)}, auto)`, columnGap: 88}}>{group.map(row)}</div>
          </div>
        ))}
      </div>
    </AbsoluteFill>
  );
};
