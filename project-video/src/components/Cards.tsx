import React from 'react';
import {useCurrentFrame} from 'remotion';
import type {Card} from '../copy';
import {C, display, enter, type} from '../theme';

/** Flat panel: no gradient, no shadow, one hairline. */
export const Panel: React.FC<{style?: React.CSSProperties; children: React.ReactNode}> = ({style, children}) => (
  <div
    style={{
      backgroundColor: C.panel,
      border: `1px solid ${C.hairline}`,
      borderRadius: 24,
      padding: 40,
      boxSizing: 'border-box',
      ...style,
    }}
  >
    {children}
  </div>
);

const Note: React.FC<{children: React.ReactNode}> = ({children}) => (
  <div style={{...type.body, fontSize: 26, color: C.dim}}>{children}</div>
);

/** Label, one big value, one note. Fades and rises in at frame `at`. */
export const Metric: React.FC<{card: Card; at?: number; size?: number; color?: string; style?: React.CSSProperties}> = ({
  card,
  at = 0,
  size = 72,
  color = C.text,
  style,
}) => {
  const frame = useCurrentFrame();
  return (
    <Panel style={{display: 'flex', flexDirection: 'column', gap: 16, ...enter(frame, at), ...style}}>
      <div style={type.eyebrow}>{card.label}</div>
      <div style={{...type.mono, fontSize: size, letterSpacing: '-0.03em', wordSpacing: '-0.3em', lineHeight: 1.1, color}}>{card.value}</div>
      {card.note ? <Note>{card.note}</Note> : null}
    </Panel>
  );
};

/** Before → after, with the arrow drawn as a vector. */
export const Compare: React.FC<{card: Card; at?: number; size?: number; style?: React.CSSProperties}> = ({card, at = 0, size = 44, style}) => {
  const frame = useCurrentFrame();
  return (
    <Panel style={{display: 'flex', flexDirection: 'column', gap: 16, ...enter(frame, at), ...style}}>
      <div style={type.eyebrow}>{card.label}</div>
      {/* Long values wrap: the arrow stays with the old value, the new one drops to its own line. */}
      <div style={{display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '8px 24px', whiteSpace: 'nowrap'}}>
        <div style={{...type.mono, fontSize: size, color: C.dim}}>{card.before}</div>
        <svg width={56} height={24} viewBox="0 0 56 24">
          <path d="M2 12 H50 M40 4 L52 12 L40 20" fill="none" stroke={C.dim} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        <div style={{...type.mono, fontSize: size}}>{card.after}</div>
      </div>
      {card.note ? <Note>{card.note}</Note> : null}
    </Panel>
  );
};

/** Small label on footage, top left. Says what the viewer is looking at (hand stand-in, toy gecko, 2×). */
export const Tag: React.FC<{label: string; note?: string; at?: number; style?: React.CSSProperties}> = ({label, note, at = 0, style}) => {
  const frame = useCurrentFrame();
  return (
    <div
      style={{
        position: 'absolute',
        left: 96,
        top: 56,
        display: 'flex',
        gap: 16,
        alignItems: 'baseline',
        padding: '10px 20px',
        borderRadius: 12,
        backgroundColor: 'rgba(8,13,16,0.78)',
        border: `1px solid ${C.hairline}`,
        fontFamily: display,
        fontWeight: 600,
        fontSize: 24,
        color: C.text,
        ...enter(frame, at, 12, 8),
        ...style,
      }}
    >
      <span>{label}</span>
      {note ? <span style={{fontWeight: 500, color: C.dim}}>{note}</span> : null}
    </div>
  );
};
