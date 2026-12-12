import React from 'react';
import {AbsoluteFill, Freeze, Img, OffthreadVideo, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {hasMedia, type Shot} from '../media';
import {C} from '../theme';
import {Placeholder} from './Placeholder';

/** How fast a shot plays in a slot: its own rate, or slower when the slot is longer than the shot (Footage refuses that). */
export const playRate = (shot: Shot, slotFrames: number, fps: number) => Math.min(shot.rate ?? 1, ((shot.to - shot.from) * fps - 2) / slotFrames);

/**
 * One trimmed shot filling its parent, muted, with a slow push-in (6% at most).
 * Camera footage plays at its own speed: slowed down it repeats frames and stutters, so a slot longer than the shot
 * fails the render. (Screen recordings in Spot and Crop may slow down; their picture barely moves.)
 */
export const Footage: React.FC<{shot: Shot; push?: number; origin?: string; compact?: boolean}> = ({
  shot,
  push = 0.04,
  origin = '50% 50%',
  compact,
}) => {
  const frame = useCurrentFrame();
  const {durationInFrames, fps} = useVideoConfig();
  if (!hasMedia(shot.src)) return <Placeholder compact={compact} what={`Missing file: public/${shot.src}`} />;
  const rate = playRate(shot, durationInFrames, fps);
  if (!shot.still && rate < 0.97) {
    throw new Error(
      `${shot.src} ${shot.from}–${shot.to} s would play at ${rate.toFixed(2)}× in its ${(durationInFrames / fps).toFixed(1)} s slot and stutter. Lengthen the range in media.ts, or shorten the beat in timing.ts to ${Math.floor((shot.to - shot.from) * fps - 2)} frames or fewer.`,
    );
  }
  const video = (
    <OffthreadVideo
      muted
      src={staticFile(shot.src)}
      startFrom={Math.round(shot.from * fps)}
      endAt={Math.round(shot.to * fps)}
      playbackRate={rate}
      style={{width: '100%', height: '100%', objectFit: 'cover'}}
    />
  );
  return (
    <AbsoluteFill style={{overflow: 'hidden', backgroundColor: C.bg}}>
      <AbsoluteFill style={{transform: `scale(${(shot.zoom ?? 1) * (1 + (Math.min(push, 0.06) * frame) / durationInFrames)})`, transformOrigin: shot.origin ?? origin}}>
        {shot.still ? <Freeze frame={0}>{video}</Freeze> : video}
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

/** A still filling its parent, with the same slow push-in. */
export const Still: React.FC<{src: string; push?: number; position?: string}> = ({src, push = 0.05, position = '50% 50%'}) => {
  const frame = useCurrentFrame();
  const {durationInFrames} = useVideoConfig();
  if (!hasMedia(src)) return <Placeholder what={`Missing file: public/${src}`} />;
  return (
    <AbsoluteFill style={{overflow: 'hidden', backgroundColor: C.bg}}>
      <Img
        src={staticFile(src)}
        style={{
          width: '100%',
          height: '100%',
          objectFit: 'cover',
          objectPosition: position,
          transform: `scale(${1 + (Math.min(push, 0.06) * frame) / durationInFrames})`,
        }}
      />
    </AbsoluteFill>
  );
};
