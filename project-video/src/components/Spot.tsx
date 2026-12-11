import React from 'react';
import {AbsoluteFill, OffthreadVideo, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {hasMedia, type Shot} from '../media';
import {C, lerp, ramp} from '../theme';
import {HEIGHT, WIDTH} from '../timing';
import {Placeholder} from './Placeholder';

/** Which part of the 1920×1080 recording is on screen from frame `at`: top-left corner and zoom (1.35 at most). */
export type View = {at: number; x: number; y: number; z: number};
/** Area in use, in recording pixels. Everything else dims to 50% and a thin chartreuse ring marks it. */
export type Ring = {from: number; to?: number; rect: readonly [number, number, number, number]};

/** The window a recording plays in: inset, so the chapter bar above it and the captions over its foot stay on dark ground. */
const WINDOW = {left: 96, top: 120, scale: 0.9};

/** "Spotlight" treatment for screen recordings. `page` is the recording's own background, shown if a view runs past its edge. */
export const Spot: React.FC<{shot: Shot; views: View[]; rings?: Ring[]; page?: string}> = ({shot, views, rings = [], page = C.bg}) => {
  const frame = useCurrentFrame();
  const {durationInFrames, fps} = useVideoConfig();
  if (!hasMedia(shot.src)) return <Placeholder what={`Missing file: public/${shot.src}`} />;

  const current = Math.max(0, views.findLastIndex((v) => v.at <= frame));
  const to = views[current];
  const from = views[current - 1] ?? to;
  const t = ramp(frame, to.at, 18);
  const z = Math.min(lerp(from.z, to.z, t), 1.35);
  const x = lerp(from.x, to.x, t);
  const y = lerp(from.y, to.y, t);

  const wanted = shot.rate ?? 1;
  const rate = Math.min(wanted, ((shot.to - shot.from) * fps - 2) / durationInFrames);

  return (
    <AbsoluteFill style={{backgroundColor: C.bg}}>
      <div
        style={{
          position: 'absolute',
          left: WINDOW.left,
          top: WINDOW.top,
          width: WIDTH * WINDOW.scale,
          height: HEIGHT * WINDOW.scale,
          overflow: 'hidden',
          borderRadius: 16,
          backgroundColor: page,
          border: `1px solid ${C.hairline}`,
        }}
      >
      <div
        style={{
          position: 'absolute',
          width: WIDTH,
          height: HEIGHT,
          transformOrigin: '0 0',
          transform: `scale(${WINDOW.scale * z}) translate(${-x}px, ${-y}px)`,
        }}
      >
        <OffthreadVideo
          muted
          src={staticFile(shot.src)}
          startFrom={Math.round(shot.from * fps)}
          endAt={Math.round(shot.to * fps)}
          playbackRate={rate}
          style={{width: WIDTH, height: HEIGHT}}
        />
        <svg width={WIDTH} height={HEIGHT} style={{position: 'absolute', left: 0, top: 0, overflow: 'visible'}}>
          {rings.map((ring) => {
            const on = Math.min(ramp(frame, ring.from, 12), ring.to === undefined ? 1 : 1 - ramp(frame, ring.to - 8, 8));
            if (on <= 0) return null;
            const [rx, ry, rw, rh] = ring.rect;
            return (
              <g key={ring.from} opacity={on}>
                <path
                  fillRule="evenodd"
                  fill="rgba(8,13,16,0.5)"
                  d={`M-4000 -4000 H8000 V8000 H-4000 Z M${rx} ${ry} h${rw} v${rh} h${-rw} Z`}
                />
                <rect x={rx} y={ry} width={rw} height={rh} rx={8} fill="none" stroke={C.green} strokeWidth={2.5 / z} />
              </g>
            );
          })}
        </svg>
      </div>
      </div>
    </AbsoluteFill>
  );
};
