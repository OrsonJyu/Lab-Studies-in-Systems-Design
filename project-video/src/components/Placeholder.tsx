import React from 'react';
import {AbsoluteFill} from 'remotion';
import type {Card} from '../copy';
import {SHOT_NEEDED} from '../labels';
import {C, display, type} from '../theme';

/**
 * Holds the place of a shot that still has to be filmed or recorded. Calm on purpose: dark card, dashed outline.
 * `compact` fills a small frame (picture-in-picture); otherwise it fills the screen above the caption area.
 */
export const Placeholder: React.FC<{what: string; spec?: string; steps?: Card[]; active?: number; compact?: boolean}> = ({
  what,
  spec,
  steps,
  active = -1,
  compact,
}) => (
  <AbsoluteFill style={{backgroundColor: C.bg}}>
    <div
      style={{
        position: 'absolute',
        ...(compact ? {inset: 0, padding: 24, gap: 12} : {left: 192, right: 192, top: 176, bottom: 264, padding: 64, gap: 24}),
        border: '1.5px dashed rgba(255,255,255,0.24)',
        borderRadius: 24,
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'center',
        alignItems: 'center',
        textAlign: 'center',
      }}
    >
      <div style={{...type.eyebrow, letterSpacing: '0.2em'}}>{SHOT_NEEDED}</div>
      <div
        style={{
          fontFamily: display,
          fontWeight: 600,
          fontSize: compact ? 26 : 40,
          lineHeight: 1.25,
          color: C.text,
          opacity: 0.92,
          maxWidth: 1240,
          textWrap: 'balance',
        }}
      >
        {/* Non-breaking hyphens: "Wi-Fi" must not split across lines. */}
        {what.replace(/-/g, '\u2011')}
      </div>
      {spec ? <div style={{...type.eyebrow, textTransform: 'none', letterSpacing: '0.04em'}}>{spec}</div> : null}
      {steps ? (
        <div style={{display: 'flex', gap: 40, marginTop: 32}}>
          {steps.map((step, i) => (
            <div key={step.label} style={{opacity: i === active ? 1 : 0.4, textAlign: 'left'}}>
              <div style={{...type.eyebrow, color: i === active ? C.cyan : C.dim}}>{step.number}</div>
              <div style={{fontFamily: display, fontWeight: 600, fontSize: 28, color: C.text, marginTop: 8}}>{step.label}</div>
            </div>
          ))}
        </div>
      ) : null}
    </div>
  </AbsoluteFill>
);
