import React from 'react';
import {AbsoluteFill, Sequence} from 'remotion';
import {Beats} from '../components/Beats';
import {Captions} from '../components/Captions';
import {Tag} from '../components/Cards';
import {Footage} from '../components/Footage';
import {ThermalHand} from '../components/ThermalHand';
import {card} from '../copy';
import {SHOTS} from '../media';
import {C} from '../theme';
import {BEATS} from '../timing';

/** Three shots, hard-cut on the bar line, then the question. */
export const ColdOpen: React.FC = () => {
  const standIn = card('cold-open', 'stand-in-badge');
  return (
    <AbsoluteFill style={{backgroundColor: C.bg}}>
      <Beats
        scene="cold-open"
        parts={{
          night: <Footage shot={SHOTS.nightHand} push={0.05} />,
          thermal: <ThermalHand shot={SHOTS.thermalHandOpen} />,
          rock: <Footage shot={SHOTS.rockOpen} push={0.06} />,
        }}
      />
      {/* Both hand shots carry the stand-in label; the ROCK shot does not need it. */}
      <Sequence durationInFrames={BEATS['cold-open'].night + BEATS['cold-open'].thermal}>
        <Tag label={standIn.label} note={standIn.note} at={6} style={{top: 120}} />
      </Sequence>
      <Captions scene="cold-open" />
    </AbsoluteFill>
  );
};
