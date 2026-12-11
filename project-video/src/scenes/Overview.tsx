import React from 'react';
import {AbsoluteFill, interpolate, useCurrentFrame} from 'remotion';
import {Captions} from '../components/Captions';
import {SystemMap} from '../components/SystemMap';
import {C, EASE, ramp} from '../theme';

/** The system map lights up lane by lane, in step with the captions, and ends with the four module chips. */
export const Overview: React.FC = () => {
  const frame = useCurrentFrame();
  const reveal = interpolate(frame, [20, 60, 120, 165, 270, 315, 345, 390, 450, 495], [0, 1, 1, 2, 2, 3, 3, 4, 4, 5], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: EASE,
  });
  return (
    <AbsoluteFill style={{backgroundColor: C.bg}}>
      <AbsoluteFill style={{opacity: ramp(frame, 0, 15)}}>
        <SystemMap reveal={reveal} flow={ramp(frame, 60, 30)} tags={ramp(frame, 540, 18)} />
      </AbsoluteFill>
      <Captions scene="overview" />
    </AbsoluteFill>
  );
};
