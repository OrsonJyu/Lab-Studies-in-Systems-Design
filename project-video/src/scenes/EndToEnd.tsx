import React from 'react';
import {AbsoluteFill, Freeze, OffthreadVideo, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {Agenda} from '../components/Agenda';
import {Beats} from '../components/Beats';
import {Captions} from '../components/Captions';
import {Tag} from '../components/Cards';
import {Crop} from '../components/Crop';
import {Placeholder} from '../components/Placeholder';
import {Sfx} from '../components/Sound';
import {captionAt} from '../captions';
import {card} from '../copy';
import {EVIDENCE, SPLIT} from '../labels';
import {MONGO_EVENT_TEXT, SHOTS, SYNC, hasMedia} from '../media';
import {C, M, ramp, type} from '../theme';

// One real event, 12 Dec, followed through the system: the enclosure and the console at the same moment, side by
// side; then the database record whose hash matches the file.

type Rect = readonly [number, number, number, number];
/**
 * The stretches of 12 Dec the side-by-side shot plays, in the phone take's seconds, and the part of each picture it
 * shows (pixels: left, top, width, height). Time skips between them on both sides at once, and the clock says so.
 */
const TAKES: {from: number; to: number; phone: Rect; screen: Rect; view: keyof typeof SPLIT.phone}[] = [
  // The gecko on the front rail; the console draws its first tracking box and its recording badge.
  {from: 12.3, to: 15.1, phone: [480, 90, 1440, 900], screen: [36, 170, 1040, 650], view: 'enclosure'},
  // It climbs onto the ledge; the whole console, with the event's marker now at the end of the timeline.
  {from: 31.0, to: 35.2, phone: [800, 380, 1120, 700], screen: [46, 0, 1728, 1080], view: 'enclosure'},
  // The phone has turned to the laptop: the clip of this event opens and plays (the picture arrives at 70.99 s).
  {from: 70.3, to: 74.3, phone: [640, 290, 928, 580], screen: [370, 250, 1060, 662], view: 'laptop'},
];
const PANEL = {width: 848, height: 530, top: 190};
/** The event's marker on the console's timeline, in screen-recording pixels. */
const MARKER: Rect = [1686, 862, 66, 46];

const takeAt = (frame: number, fps: number) => {
  let start = 0;
  for (const [i, take] of TAKES.entries()) {
    const frames = Math.round((take.to - take.from) * fps);
    if (frame < start + frames || i === TAKES.length - 1) return {take, i, start, seconds: Math.min(take.to, take.from + (frame - start) / fps)};
    start += frames;
  }
  throw new Error('No takes');
};

/** One side of the split: a recording played to the shared clock (`shift` seconds ahead of the phone), cropped to `rect`. */
const Side: React.FC<{left: number; src: string; width: number; shift: number; rect: Rect; label: string; children?: React.ReactNode}> = ({left, src, width, shift, rect, label, children}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const {i, start, seconds} = takeAt(frame, fps);
  const k = PANEL.width / rect[2];
  return (
    <div style={{position: 'absolute', left, top: PANEL.top, width: PANEL.width, height: PANEL.height, overflow: 'hidden', borderRadius: 24, border: `1px solid ${C.hairline}`, backgroundColor: C.panel}}>
      {/* A short fade up after each skip in time. */}
      <div style={{position: 'absolute', left: -rect[0] * k, top: -rect[1] * k, width: width * k, opacity: i ? ramp(frame, start, 8) : 1}}>
        {hasMedia(src) ? (
          <Freeze frame={Math.round((seconds + shift) * fps)}>
            <OffthreadVideo muted src={staticFile(src)} style={{width: '100%', display: 'block'}} />
          </Freeze>
        ) : (
          <Placeholder compact what={`Missing file: public/${src}`} />
        )}
        {children}
      </div>
      <Tag label={label} at={4} style={{left: 20, top: 20}} />
    </div>
  );
};

/** The phone beside the laptop's own screen recording, in step: first motion, live tracking, then the clip. */
const Split: React.FC = () => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const {take, i, start, seconds} = takeAt(frame, fps);
  // ROCK time: the screen recording shows the first tracking box at SYNC.motionAt, which the recorder logged as SYNC.motionClock.
  const clock = Math.floor(SYNC.motionClock + seconds + SYNC.offset - SYNC.motionAt);
  const two = (n: number) => String(n).padStart(2, '0');
  const motion = Math.round((SYNC.motionAt - SYNC.offset - TAKES[0].from) * fps);
  const [mx, my, mw, mh] = MARKER;
  return (
    <AbsoluteFill style={{backgroundColor: C.bg}}>
      <Side left={M} src={SHOTS.geckoPhone.src} width={1920} shift={0} rect={take.phone} label={`${SPLIT.phone.device} · ${SPLIT.phone[take.view]}`} />
      <Side left={M + PANEL.width + 32} src={SHOTS.geckoScreen.src} width={1820} shift={SYNC.offset} rect={take.screen} label={SPLIT.laptop}>
        {i === 1 ? (
          <svg viewBox="0 0 1820 1080" style={{position: 'absolute', left: 0, top: 0, width: '100%', overflow: 'visible'}} opacity={ramp(frame, start + 24, 12)}>
            <rect x={mx} y={my} width={mw} height={mh} rx={10} fill="none" stroke={C.green} strokeWidth={5} />
          </svg>
        ) : null}
      </Side>
      <div style={{position: 'absolute', left: 0, right: 0, top: 128, display: 'flex', justifyContent: 'center'}}>
        <Tag label={`${two(Math.floor(clock / 3600))}:${two(Math.floor(clock / 60) % 60)}:${two(clock % 60)}`} note={SPLIT.clock} at={4} style={{position: 'relative', left: 0, top: 0, fontFamily: type.mono.fontFamily}} />
      </div>
      {/* The two moments that matter, named under the console. */}
      <div style={{position: 'absolute', left: M + PANEL.width + 32, width: PANEL.width, top: PANEL.top + PANEL.height + 20, display: 'flex', justifyContent: 'center'}}>
        {i === 0 ? <Tag label={SPLIT.motion} at={motion} style={{position: 'relative', left: 0, top: 0}} /> : null}
        {i === 2 ? <Tag label={`${SPLIT.saved} · ${EVIDENCE.incomplete}`} at={start + 24} style={{position: 'relative', left: 0, top: 0}} /> : null}
      </div>
      <Sfx name="click" at={motion} />
    </AbsoluteFill>
  );
};

/** The database record; then, with the second caption, the two hashes type on beside it and MATCH lights. */
const Record: React.FC = () => {
  const frame = useCurrentFrame();
  const check = card('end-to-end', 'sha256-match');
  const rows = [check.left ?? '', check.right ?? ''].map((row) => row.split(': '));
  const start = captionAt('end-to-end', 'sha256-1', 'record');
  const typeStart = (row: number) => start + 4 + row * 20;
  const typed = (at: number, text: string) => text.slice(0, Math.max(0, Math.floor((frame - at) / 2)));
  const matchAt = start + 52;
  const matched = ramp(frame, matchAt, 12);
  const width = 1100;
  return (
    <AbsoluteFill style={{backgroundColor: C.bg}}>
      {/* A soft tick on every second character as the hashes type on, then one confirm on MATCH. */}
      {rows.flatMap(([, hash], row) => Array.from({length: Math.ceil(hash.length / 2)}, (_, n) => <Sfx key={`${row}-${n}`} name="tick" at={typeStart(row) + 2 + n * 4} />))}
      <Sfx name="confirm" at={matchAt} />
      <Crop shot={SHOTS.mongoEvent} rect={MONGO_EVENT_TEXT} width={width} fallback={check.label} style={{position: 'absolute', left: M, top: 150}} />
      <div style={{position: 'absolute', left: M + width + 48, top: 190, opacity: ramp(frame, start, 10)}}>
        <div style={type.eyebrow}>{check.label}</div>
        {rows.map(([name, hash], i) => (
          <div key={name} style={{marginTop: 36}}>
            <div style={{...type.mono, fontSize: 28, color: C.dim}}>{name}</div>
            <div style={{...type.mono, fontSize: 52, letterSpacing: '0.02em', color: matched > 0.5 ? C.green : C.text, minHeight: 68}}>{typed(typeStart(i), hash)}</div>
          </div>
        ))}
        <div
          style={{
            ...type.mono,
            display: 'inline-block',
            marginTop: 44,
            fontSize: 40,
            letterSpacing: '0.12em',
            color: C.green,
            border: `2px solid ${C.green}`,
            borderRadius: 12,
            padding: '14px 32px',
            opacity: matched,
            transform: `scale(${0.96 + 0.04 * matched})`,
            transformOrigin: '0 50%',
          }}
        >
          {check.status}
        </div>
      </div>
    </AbsoluteFill>
  );
};

export const EndToEnd: React.FC = () => (
  <AbsoluteFill style={{backgroundColor: C.bg}}>
    <Beats
      scene="end-to-end"
      parts={{
        intro: <Agenda scene="end-to-end" />,
        split: <Split />,
        record: <Record />,
      }}
    />
    <Captions scene="end-to-end" />
  </AbsoluteFill>
);
