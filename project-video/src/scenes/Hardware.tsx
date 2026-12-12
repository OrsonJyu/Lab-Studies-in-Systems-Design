import React from 'react';
import {AbsoluteFill, Sequence, useCurrentFrame} from 'remotion';
import {Agenda} from '../components/Agenda';
import {Beats} from '../components/Beats';
import {Captions} from '../components/Captions';
import {Tag} from '../components/Cards';
import {ChapterIntro} from '../components/ChapterIntro';
import {Footage} from '../components/Footage';
import {Photo, Portraits, Test} from '../components/Test';
import {captionAt} from '../captions';
import {card, type Card} from '../copy';
import {EVIDENCE, HARDWARE} from '../labels';
import {IMAGES, SHOTS} from '../media';
import {C, M, enter, ramp, type} from '../theme';

/** Thin vector leader line from a device in the shot to its name. */
const Leader: React.FC<{at: number; from: [number, number]; to: [number, number]; label: Card}> = ({at, from, to, label}) => {
  const frame = useCurrentFrame();
  const drawn = ramp(frame, at, 15);
  return (
    <AbsoluteFill>
      <svg width="100%" height="100%" style={{position: 'absolute'}}>
        <circle cx={from[0]} cy={from[1]} r={10} fill="none" stroke={C.text} strokeWidth={2} opacity={ramp(frame, at - 6, 8)} />
        <path
          d={`M${from[0] + 8} ${from[1] - 7} L${to[0] - 60} ${to[1]} H${to[0]}`}
          fill="none"
          stroke={C.text}
          strokeWidth={2}
          pathLength={1}
          strokeDasharray={1}
          strokeDashoffset={1 - drawn}
        />
      </svg>
      <div
        style={{
          position: 'absolute',
          left: to[0] + 12,
          top: to[1] - 44,
          padding: '14px 22px',
          borderRadius: 12,
          backgroundColor: 'rgba(8,13,16,0.8)',
          border: `1px solid ${C.hairline}`,
          ...enter(frame, at + 9, 12, 8),
        }}
      >
        <div style={{...type.body, fontWeight: 700, fontSize: 30}}>{label.label}</div>
        <div style={{...type.body, fontSize: 24, color: C.dim, marginTop: 4}}>{label.note}</div>
      </div>
    </AbsoluteFill>
  );
};

export const Hardware: React.FC = () => {
  const disk = 96;
  const pan = 78;
  // The photo changes from the 10 Dec plate to the 11 Dec layout as the caption about the fix comes on.
  const fixAt = captionAt('hardware', 'wifi-test-3', 'wifi');
  return (
    <AbsoluteFill style={{backgroundColor: C.bg}}>
      <Beats
        scene="hardware"
        parts={{
          intro: <ChapterIntro module="hardware" />,
          agenda: <Agenda scene="hardware" />,
          rock: (
            <AbsoluteFill>
              <Sequence durationInFrames={disk}>
                <Footage shot={SHOTS.rock} />
                <Leader at={14} from={[905, 465]} to={[1250, 250]} label={card('hardware', 'rack-rock')} />
              </Sequence>
              <Sequence from={disk}>
                <Footage shot={SHOTS.diskDock} push={0.05} />
                <Leader at={6} from={[900, 590]} to={[1250, 300]} label={card('hardware', 'rack-disk')} />
              </Sequence>
            </AbsoluteFill>
          ),
          // The 12 Dec pan over the rack first; then the close-ups, which exist only as portrait phone clips.
          // The router clip is the masked proxy: the sticky note on it is boxed out.
          wiring: (
            <AbsoluteFill style={{backgroundColor: C.bg}}>
              <Sequence durationInFrames={pan}>
                <Footage shot={SHOTS.rackPan} push={0} />
                <Tag label={EVIDENCE.rack} at={6} style={{top: 136}} />
              </Sequence>
              <Sequence from={pan}>
                <AbsoluteFill style={{padding: `136px ${M}px 0`}}>
                  <Portraits
                    shots={[SHOTS.portraitMount, SHOTS.portraitDuct, SHOTS.portraitUnderShelf, SHOTS.portraitRouter]}
                    labels={[...HARDWARE.portraits, card('hardware', 'rack-router').label]}
                    height={620}
                  />
                </AbsoluteFill>
              </Sequence>
            </AbsoluteFill>
          ),
          wifi: (
            <Test
              scene="hardware"
              part="wifi-test"
              evidence={
                <>
                  <Sequence durationInFrames={fixAt}>
                    <Photo src={IMAGES.wifiSetup} />
                    <Tag label={EVIDENCE.setup} at={4} style={{left: 20, top: 20}} />
                  </Sequence>
                  <Sequence from={fixAt}>
                    <Photo src={IMAGES.wifiFixed} />
                    <Tag label={EVIDENCE.fixed} at={4} style={{left: 20, top: 20}} />
                  </Sequence>
                </>
              }
              results={['wifi-test-compare']}
              resultAt={captionAt('hardware', 'wifi-test-2', 'wifi')}
            />
          ),
        }}
      />
      <Captions scene="hardware" />
    </AbsoluteFill>
  );
};
