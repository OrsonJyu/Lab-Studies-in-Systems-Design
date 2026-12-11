import React from 'react';
import {AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig} from 'remotion';
import type {Shot} from '../media';
import {Footage} from './Footage';

// The laptop in the thermal hand clip shows the thermal page, whose two small section labels are Chinese.
// The film is English only, so a soft blur follows them. Positions are the labels' centre in the proxy
// (raw-thermal-hand.mp4), read off frames at these times; the page there is plain white, so nothing else changes.
const LABELS: [seconds: number, x: number, y: number][] = [
  [5.4, 955, 187],
  [6.2, 1081, 236],
  [7.0, 1152, 255],
  [7.8, 1122, 268],
  [8.6, 1133, 211],
  [9.6, 1204, 170],
  [10.0, 1225, 160],
];

export const ThermalHand: React.FC<{shot: Shot}> = ({shot}) => {
  const frame = useCurrentFrame();
  const {durationInFrames, fps} = useVideoConfig();
  // Same playback rate Footage settles on.
  const rate = Math.min(shot.rate ?? 1, ((shot.to - shot.from) * fps - 2) / durationInFrames);
  const now = shot.from + (frame / fps) * rate;
  const times = LABELS.map(([t]) => t);
  const options = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
  const x = interpolate(now, times, LABELS.map(([, lx]) => lx), options);
  const y = interpolate(now, times, LABELS.map(([, , ly]) => ly), options);
  const [w, h] = [190, 150];
  return (
    <AbsoluteFill>
      <Footage shot={shot} push={0} />
      <div
        style={{
          position: 'absolute',
          left: x - w / 2,
          top: y - h / 2,
          width: w,
          height: h,
          backdropFilter: 'blur(9px)',
          maskImage: 'radial-gradient(closest-side, black 62%, transparent 100%)',
        }}
      />
    </AbsoluteFill>
  );
};
