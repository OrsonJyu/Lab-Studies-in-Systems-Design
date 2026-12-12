import React from 'react';
import {AbsoluteFill, Easing, Freeze, OffthreadVideo, interpolate, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {hasMedia} from '../media';
import {C, EASE, lerp, ramp} from '../theme';
import {HEIGHT, WIDTH} from '../timing';
import {Placeholder} from './Placeholder';

/** Which part of the 1920×1080 recording is on screen: top-left corner and zoom (1.35 at most). */
export type View = {x: number; y: number; z: number};
/** An area of the recording, in its own pixels: left, top, width, height. */
export type Rect = readonly [number, number, number, number];
/** A stretch of the recording, in its own seconds, and the frames it plays for. Time may skip from one take to the next; the page stays put. */
export type Take = {from: number; to: number; frames: number};

/** The window a recording plays in: inset, so the chapter bar above it and the captions over its foot stay on dark ground. */
const WINDOW = {left: 96, top: 120, scale: 0.9};

/** When a view or a highlight takes over, and over how many frames it eases in from the one before (0: at once, with a skip in time). */
type Key = {at: number; glide?: number};

/** The value in force at `frame`: each key takes over at its `at`, easing from the one before over `frames` unless it says otherwise. */
const glide = <T extends Key>(keys: T[], frame: number, frames: number, pick: (key: T) => number, easing = EASE) => {
  const i = Math.max(0, keys.findLastIndex((key) => key.at <= frame));
  const over = keys[i].glide ?? frames;
  if (i === 0 || over === 0) return pick(keys[i]);
  return lerp(pick(keys[i - 1]), pick(keys[i]), interpolate(frame, [keys[i].at, keys[i].at + over], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing}));
};
/** The picture itself moves slowly and evenly; only the highlight may dart. */
const SLOW = Easing.inOut(Easing.cubic);

/**
 * One continuous shot of a screen recording. `views` moves the picture (keep it to one slow push per shot); `marks`
 * is one highlight that glides from area to area: everything outside it dims to 50% and a thin chartreuse ring
 * marks it. `page` is the recording's own background, shown if a view runs past its edge.
 */
export const Spot: React.FC<{src: string; takes: Take[]; views: (View & Key)[]; marks?: ({rect: Rect} & Key)[]; page?: string}> = ({
  src,
  takes,
  views,
  marks = [],
  page = C.bg,
}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  if (!hasMedia(src)) return <Placeholder what={`Missing file: public/${src}`} />;

  // Past its last take the recording holds its last frame.
  let [start, take] = [0, takes[0]];
  for (const next of takes.slice(1)) {
    if (frame < start + take.frames) break;
    [start, take] = [start + take.frames, next];
  }
  const seconds = lerp(take.from, take.to, Math.min(1, (frame - start) / take.frames));

  const z = Math.min(glide(views, frame, 60, (v) => v.z, SLOW), 1.35);
  const [x, y] = [glide(views, frame, 60, (v) => v.x, SLOW), glide(views, frame, 60, (v) => v.y, SLOW)];
  const [rx, ry, rw, rh] = [0, 1, 2, 3].map((n) => (marks.length ? glide(marks, frame, 18, (mark) => mark.rect[n]) : 0));
  const on = marks.length ? ramp(frame, marks[0].at, 12) : 0;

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
          {/* Freeze picks the recording's frame, so a take can play at any speed and the next can start anywhere. */}
          <Freeze frame={Math.round(seconds * fps)}>
            <OffthreadVideo muted src={staticFile(src)} style={{width: WIDTH, height: HEIGHT}} />
          </Freeze>
          {on > 0 ? (
            <svg width={WIDTH} height={HEIGHT} style={{position: 'absolute', left: 0, top: 0, overflow: 'visible'}} opacity={on}>
              <path fillRule="evenodd" fill="rgba(8,13,16,0.5)" d={`M-4000 -4000 H8000 V8000 H-4000 Z M${rx} ${ry} h${rw} v${rh} h${-rw} Z`} />
              <rect x={rx} y={ry} width={rw} height={rh} rx={8} fill="none" stroke={C.green} strokeWidth={2.5 / z} />
            </svg>
          ) : null}
        </div>
      </div>
    </AbsoluteFill>
  );
};
