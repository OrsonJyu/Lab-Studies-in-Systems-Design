import React from 'react';
import {AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig} from 'remotion';
import {MUSIC} from '../audio';
import {Still} from '../components/Footage';
import {cards, copy} from '../copy';
import {IMAGES} from '../media';
import {C, M, enter, type} from '../theme';

/** Thank you, credits, fade to black. */
export const Ending: React.FC = () => {
  const frame = useCurrentFrame();
  const {durationInFrames, fps} = useVideoConfig();
  // Picture and music fade out together: same length, same straight line.
  const fadeFrom = durationInFrames - MUSIC.fadeOut * fps;
  const thanks = copy('ending').captions.find((c) => c.id === 'thank-you')!.text;
  const credits = cards('ending', 'credit');
  return (
    <AbsoluteFill style={{backgroundColor: C.bg}}>
      <Still src={IMAGES.coverCamera} push={0.06} position="50% 38%" />
      <AbsoluteFill
        style={{background: 'linear-gradient(to right, rgba(8,13,16,0.95) 0%, rgba(8,13,16,0.78) 50%, rgba(8,13,16,0.25) 100%)'}}
      />
      <AbsoluteFill style={{justifyContent: 'center', paddingLeft: M, paddingRight: M}}>
        <div style={{...type.title, fontSize: 168, ...enter(frame, 12, 18, 24)}}>{thanks}</div>
        <div style={{marginTop: 72, display: 'flex', flexDirection: 'column', gap: 20}}>
          {credits.map((credit, i) => (
            <div key={credit.label} style={{display: 'flex', alignItems: 'baseline', gap: 32, ...enter(frame, 60 + i * 10)}}>
              <div style={{...type.body, fontSize: 30, color: C.dim, width: 520}}>{credit.label}</div>
              <div style={{...type.body, fontWeight: 700, fontSize: 34}}>{credit.value}</div>
            </div>
          ))}
        </div>
      </AbsoluteFill>
      <AbsoluteFill style={{backgroundColor: '#000', opacity: interpolate(frame, [fadeFrom, durationInFrames], [0, 1], {extrapolateLeft: 'clamp'})}} />
    </AbsoluteFill>
  );
};
