import React from 'react';
import {AbsoluteFill, Series, useCurrentFrame} from 'remotion';
import {Agenda} from '../components/Agenda';
import {Beats} from '../components/Beats';
import {Captions} from '../components/Captions';
import {Metric, Tag} from '../components/Cards';
import {ChapterIntro} from '../components/ChapterIntro';
import {Footage} from '../components/Footage';
import {Sfx} from '../components/Sound';
import {card} from '../copy';
import {EVIDENCE} from '../labels';
import {SHOTS, type Shot} from '../media';
import {C, M, ramp, type} from '../theme';
import {BEATS} from '../timing';

// One real event, 12 Dec, followed through the system: the gecko and the console tracking it, the recorded clip,
// its database record, and the matching hash. The first two parts are the owner's phone take and the recorder's clip.

/** Two takes filling the frame one after the other, the first for `first` frames, under one tag. */
const Takes: React.FC<{beat: 'live' | 'clip'; first: number; shots: [Shot, Shot]; children?: React.ReactNode}> = ({beat, first, shots, children}) => (
  <AbsoluteFill>
    <Series>
      <Series.Sequence durationInFrames={first}>
        <Footage shot={shots[0]} push={0.03} />
      </Series.Sequence>
      <Series.Sequence durationInFrames={BEATS['end-to-end'][beat] - first}>
        <Footage shot={shots[1]} push={0.03} />
        {children}
      </Series.Sequence>
    </Series>
    <Tag label={EVIDENCE.realGecko} at={6} style={{top: 136}} />
  </AbsoluteFill>
);

/** The two hashes type on, then MATCH. A soft tick on every second character, one confirm on MATCH. */
const Hashes: React.FC = () => {
  const frame = useCurrentFrame();
  const check = card('end-to-end', 'sha256-match');
  const rows = [check.left ?? '', check.right ?? ''].map((row) => row.split(': '));
  const typeStart = (row: number) => 16 + row * 30;
  const typed = (start: number, text: string) => text.slice(0, Math.max(0, Math.floor((frame - start) / 2)));
  const matchAt = 84;
  const matched = ramp(frame, matchAt, 12);
  return (
    <AbsoluteFill style={{backgroundColor: C.bg, padding: `300px ${M}px 0`}}>
      {rows.flatMap(([, hash], row) => Array.from({length: Math.ceil(hash.length / 2)}, (_, n) => <Sfx key={`${row}-${n}`} name="tick" at={typeStart(row) + 2 + n * 4} />))}
      <Sfx name="confirm" at={matchAt} />
      <div style={{...type.eyebrow, opacity: ramp(frame, 4, 10)}}>{check.label}</div>
      <div style={{marginTop: 40, display: 'flex', alignItems: 'center', gap: 72, opacity: ramp(frame, 8, 10)}}>
        <div style={{display: 'flex', flexDirection: 'column', gap: 16}}>
          {rows.map(([name, hash], i) => (
            <div key={name} style={{display: 'flex', alignItems: 'baseline', gap: 40}}>
              <div style={{...type.mono, fontSize: 36, color: C.dim, width: 120}}>{name}</div>
              <div style={{...type.mono, fontSize: 72, letterSpacing: '0.02em', color: matched > 0.5 ? C.green : C.text, minWidth: 720}}>{typed(typeStart(i), hash)}</div>
            </div>
          ))}
        </div>
        <div
          style={{
            ...type.mono,
            fontSize: 48,
            letterSpacing: '0.12em',
            color: C.green,
            border: `2px solid ${C.green}`,
            borderRadius: 12,
            padding: '16px 36px',
            opacity: matched,
            transform: `scale(${0.96 + 0.04 * matched})`,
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
        intro: <ChapterIntro module="end-to-end" />,
        agenda: <Agenda scene="end-to-end" />,
        // The gecko on the rail, then the laptop beside the enclosure: the console's live view with its tracking box.
        live: <Takes beat="live" first={54} shots={[SHOTS.geckoClose, SHOTS.geckoConsole]} />,
        // The console's replay popup, then the clip the recorder saved. The popup says "Incomplete" (the recorder was
        // stopped while the event was open), so the film says it too, and nothing here calls the clip complete.
        clip: (
          <AbsoluteFill>
            <Takes beat="clip" first={57} shots={[SHOTS.geckoPopup, SHOTS.geckoEvent]}>
              <Metric card={card('end-to-end', 'clip-preroll')} at={4} size={72} style={{position: 'absolute', right: M, top: 136, width: 800}} />
            </Takes>
            <Tag label={EVIDENCE.incomplete} at={10} style={{top: 196}} />
          </AbsoluteFill>
        ),
        database: <Footage shot={SHOTS.mongoEvent} push={0} />,
        sha: <Hashes />,
      }}
    />
    <Captions scene="end-to-end" />
  </AbsoluteFill>
);
