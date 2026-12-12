import React from 'react';
import {AbsoluteFill, Img, interpolate, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {MUSIC} from '../audio';
import {Tag} from '../components/Cards';
import {cards, copy} from '../copy';
import {EVIDENCE} from '../labels';
import {IMAGES, hasMedia} from '../media';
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
      {/* The owner's photo, enlarged from its foot: the glass above the gecko reflects a person, and that part stays out. */}
      {hasMedia(IMAGES.geckoPhoto) ? (
        <AbsoluteFill style={{overflow: 'hidden'}}>
          <Img src={staticFile(IMAGES.geckoPhoto)} style={{position: 'absolute', left: 0, bottom: 0, width: '100%', transform: 'scale(1.35)', transformOrigin: '40% 100%'}} />
        </AbsoluteFill>
      ) : null}
      <AbsoluteFill
        style={{background: 'linear-gradient(to right, rgba(8,13,16,0.95) 0%, rgba(8,13,16,0.82) 45%, rgba(8,13,16,0.2) 60%, rgba(8,13,16,0.1) 100%)'}}
      />
      <Tag label={EVIDENCE.geckoPhoto} at={30} style={{left: 'auto', right: M, top: 'auto', bottom: 72}} />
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
