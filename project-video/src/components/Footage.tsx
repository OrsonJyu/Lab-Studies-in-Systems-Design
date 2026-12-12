import React from 'react';
import {AbsoluteFill, Freeze, Img, OffthreadVideo, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {hasMedia, type Shot} from '../media';
import {C} from '../theme';
import {Placeholder} from './Placeholder';

/** How fast a shot plays in a slot: its own rate, or slower when the slot is longer than the shot. */
export const playRate = (shot: Shot, slotFrames: number, fps: number) => Math.min(shot.rate ?? 1, ((shot.to - shot.from) * fps - 2) / slotFrames);

/**
 * One trimmed shot filling its parent, muted, with a slow push-in (6% at most).
 * If the slot is longer than the shot's stable range, the shot slows down rather than running past it.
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
