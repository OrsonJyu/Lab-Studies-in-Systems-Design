import React from 'react';
import {AbsoluteFill, interpolate, useCurrentFrame} from 'remotion';
import {Agenda} from '../components/Agenda';
import {Beats} from '../components/Beats';
import {Captions} from '../components/Captions';
import {SystemMap} from '../components/SystemMap';
import {C, EASE, ramp} from '../theme';

/** The system map lights up lane by lane, in step with the captions, and ends with the four module chips. */
const Map: React.FC = () => {
  const frame = useCurrentFrame();
  const reveal = interpolate(frame, [15, 50, 141, 176, 276, 311, 330, 365, 411, 446], [0, 1, 1, 2, 2, 3, 3, 4, 4, 5], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: EASE,
  });
  return (
    <AbsoluteFill style={{backgroundColor: C.bg, opacity: ramp(frame, 0, 15)}}>
      <SystemMap reveal={reveal} flow={ramp(frame, 50, 30)} tags={ramp(frame, 470, 18)} />
    </AbsoluteFill>
  );
};

/** The map, then what the film will cover, in order. */
export const Overview: React.FC = () => (
  <AbsoluteFill style={{backgroundColor: C.bg}}>
    <Beats scene="overview" parts={{map: <Map />, agenda: <Agenda scene="overview" />}} />
    <Captions scene="overview" />
  </AbsoluteFill>
);
