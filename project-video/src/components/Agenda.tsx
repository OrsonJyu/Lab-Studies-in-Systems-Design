import React from 'react';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {copy, type Part} from '../copy';
import {AGENDA_HEADINGS} from '../labels';
import {C, M, enter, mono, type} from '../theme';
import type {SceneId} from '../timing';
import {Sfx} from './Sound';

/**
 * The one card that opens a chapter: its number, title and owner, and under them what it is about to cover.
 * For the overview (no chapter) it lists the film's sections instead.
 */
export const Agenda: React.FC<{scene: SceneId}> = ({scene}) => {
  const frame = useCurrentFrame();
  const {agenda, chapter} = copy(scene);
  const groups = (['section', 'function', 'test'] as const).map((kind) => agenda.filter((p) => p.kind === kind)).filter((g) => g.length);
  // Chapter cards carry a title above the list, so their rows are smaller.
  const [rowHeight, size] = chapter ? [68, 44] : [88, 56];
  const row = (part: Part) => (
    <div key={part.id} style={{display: 'flex', alignItems: 'baseline', gap: 28, height: rowHeight}}>
      <div style={{...type.mono, fontSize: 28, color: C.dim, width: 48}}>{String(agenda.indexOf(part) + 1).padStart(2, '0')}</div>
      <div style={{...type.title, fontSize: size}}>{part.label}</div>
    </div>
  );
  return (
    <AbsoluteFill style={{backgroundColor: C.bg, padding: `${chapter ? 168 : 216}px ${M}px 0`}}>
      {chapter ? (
        <>
          <Sfx name="whoosh" at={0} />
          <div style={{fontFamily: mono, fontWeight: 500, fontSize: 36, color: C.green, ...enter(frame, 4, 14)}}>
            {chapter.number} <span style={{color: C.dim}}>/</span>
          </div>
          <div style={{display: 'flex', alignItems: 'baseline', gap: 40, marginTop: 12, ...enter(frame, 6, 14)}}>
            <div style={{...type.title, fontSize: 112}}>{chapter.title}</div>
            <div style={{...type.body, fontSize: 34, color: C.dim}}>{chapter.owner}</div>
          </div>
        </>
      ) : (
        <div style={{...type.eyebrow, fontSize: 28, color: C.green, ...enter(frame, 0)}}>{AGENDA_HEADINGS.film}</div>
      )}
      <div style={{display: 'flex', gap: 144, marginTop: 64, ...enter(frame, 12, 14)}}>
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
