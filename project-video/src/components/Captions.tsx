import React from 'react';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {captionsFor} from '../captions';
import {C, display, ramp} from '../theme';
import type {SceneId} from '../timing';

/** Bottom-centre captions for one scene: two lines at most, on a soft gradient, fading and rising in over 8 frames. */
export const Captions: React.FC<{scene: SceneId}> = ({scene}) => {
  const frame = useCurrentFrame();
  const shown = captionsFor(scene).map((caption) => ({
    ...caption,
    opacity: Math.min(ramp(frame, caption.from, 8), 1 - ramp(frame, caption.to - 8, 8)),
  }));
  // The veil outlasts each caption by a moment, so it holds steady while one caption hands over to the next.
  const veil = Math.max(0, ...shown.map((c) => Math.min(ramp(frame, c.from, 8), 1 - ramp(frame, c.to + 8, 8))));
  return (
    <AbsoluteFill>
      <div
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          bottom: 0,
          height: 380,
          opacity: veil,
          background: 'linear-gradient(to top, rgba(8,13,16,0.94) 0%, rgba(8,13,16,0.8) 42%, rgba(8,13,16,0) 100%)',
        }}
      />
      {shown.map((caption) =>
        caption.opacity <= 0 ? null : (
          <div
            key={caption.from}
            style={{
              position: 'absolute',
              left: 0,
              right: 0,
              bottom: 64,
              textAlign: 'center',
              whiteSpace: 'pre-line',
              fontFamily: display,
              fontWeight: 600,
              fontSize: 44,
              lineHeight: 1.3,
              letterSpacing: '-0.01em',
              color: C.text,
              opacity: caption.opacity,
              transform: `translateY(${(1 - ramp(frame, caption.from, 8)) * 12}px)`,
            }}
          >
            {caption.text}
          </div>
        ),
      )}
    </AbsoluteFill>
  );
};
