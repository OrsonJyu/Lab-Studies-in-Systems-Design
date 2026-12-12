import React from 'react';
import {OffthreadVideo, staticFile, useVideoConfig} from 'remotion';
import {hasMedia, type Shot} from '../media';
import {C} from '../theme';
import {Placeholder} from './Placeholder';

/** Shows only one rectangle of a recording, as a rounded card `width` px wide. */
export const Crop: React.FC<{shot: Shot; rect: readonly [number, number, number, number]; width: number; fallback: string; style?: React.CSSProperties}> = ({
  shot,
  rect: [x, y, w, h],
  width,
  fallback,
  style,
}) => {
  const {durationInFrames, fps} = useVideoConfig();
  const k = width / w;
  // Like Footage: a slot longer than the shot slows the shot down rather than running past its end.
  const rate = Math.min(shot.rate ?? 1, ((shot.to - shot.from) * fps - 2) / durationInFrames);
  return (
    <div style={{position: 'relative', width, height: h * k, overflow: 'hidden', borderRadius: 24, border: `1px solid ${C.hairline}`, ...style}}>
      {hasMedia(shot.src) ? (
        <OffthreadVideo
          muted
          src={staticFile(shot.src)}
          startFrom={Math.round(shot.from * fps)}
          endAt={Math.round(shot.to * fps)}
          playbackRate={rate}
          style={{position: 'absolute', width: 1920 * k, height: 1080 * k, left: -x * k, top: -y * k}}
        />
      ) : (
        <Placeholder compact what={fallback} />
      )}
    </div>
  );
};
