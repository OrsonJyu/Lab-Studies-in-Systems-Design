import React from 'react';
import {AbsoluteFill, Sequence} from 'remotion';
import {Beats} from '../components/Beats';
import {Captions} from '../components/Captions';
import {Tag} from '../components/Cards';
import {Footage} from '../components/Footage';
import {ThermalHand} from '../components/ThermalHand';
import {card} from '../copy';
import {EVIDENCE} from '../labels';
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
          gecko: <Footage shot={SHOTS.geckoRail} push={0.05} />,
          thermal: <ThermalHand shot={SHOTS.thermalHandOpen} />,
          rock: <Footage shot={SHOTS.rockOpen} push={0.06} />,
        }}
      />
      {/* The gecko is real and in the enclosure, and the thermal shot is a hand: each says so. The ROCK shot needs no label. */}
      <Sequence durationInFrames={BEATS['cold-open'].gecko}>
        <Tag label={EVIDENCE.realGecko} at={6} style={{top: 120}} />
      </Sequence>
      <Sequence from={BEATS['cold-open'].gecko} durationInFrames={BEATS['cold-open'].thermal}>
        <Tag label={standIn.label} at={0} style={{top: 120}} />
      </Sequence>
      <Captions scene="cold-open" />
    </AbsoluteFill>
  );
};
