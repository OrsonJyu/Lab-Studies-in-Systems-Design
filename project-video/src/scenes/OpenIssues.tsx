import React from 'react';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {cards} from '../copy';
import {OPEN_ISSUES} from '../labels';
import {C, M, enter, type} from '../theme';

/** Three plain lines. No footage, no captions underneath: the lines are the message. */
export const OpenIssues: React.FC = () => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill style={{backgroundColor: C.bg, padding: `184px ${M}px 0`}}>
      <div style={{...type.title, fontSize: 104, ...enter(frame, 0)}}>{OPEN_ISSUES}</div>
      <div style={{marginTop: 72}}>
        {cards('open-issues', 'step').map((issue, i) => (
          <div
            key={issue.label}
            style={{
              display: 'flex',
              alignItems: 'baseline',
              gap: 48,
              padding: '36px 0',
              borderTop: `1px solid ${C.hairline}`,
              ...enter(frame, 24 + i * 66),
            }}
          >
            <div style={{...type.mono, fontSize: 28, color: C.dim, width: 56}}>{issue.number}</div>
            <div style={{...type.body, fontWeight: 700, fontSize: 44, width: 860}}>{issue.label}</div>
            <div style={{...type.body, fontSize: 36, color: C.dim}}>{issue.note}</div>
          </div>
        ))}
      </div>
    </AbsoluteFill>
  );
};
