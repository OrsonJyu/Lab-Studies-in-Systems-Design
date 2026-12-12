import React from 'react';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {Agenda} from '../components/Agenda';
import {Beats} from '../components/Beats';
import {Captions} from '../components/Captions';
import {Tag} from '../components/Cards';
import {Crop} from '../components/Crop';
import {Footage} from '../components/Footage';
import {Sfx} from '../components/Sound';
import {captionAt} from '../captions';
import {card} from '../copy';
import {EVIDENCE} from '../labels';
import {MONGO_EVENT_TEXT, SHOTS} from '../media';
import {C, M, ramp, type} from '../theme';

// One real event, 12 Dec, followed through the system: the console tracking the gecko live, the clip it recorded,
// and the database record whose hash matches the file. The first two shots are the owner's phone take.

/** The database record; then, with the second caption, the two hashes type on beside it and MATCH lights. */
const Record: React.FC = () => {
  const frame = useCurrentFrame();
  const check = card('end-to-end', 'sha256-match');
  const rows = [check.left ?? '', check.right ?? ''].map((row) => row.split(': '));
  const start = captionAt('end-to-end', 'sha256-1', 'record');
  const typeStart = (row: number) => start + 8 + row * 30;
  const typed = (at: number, text: string) => text.slice(0, Math.max(0, Math.floor((frame - at) / 2)));
  const matchAt = start + 76;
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
        // The laptop beside the enclosure: the console's live view of the gecko, with its tracking box.
        live: (
          <AbsoluteFill>
            <Footage shot={SHOTS.geckoConsole} push={0.03} />
            <Tag label={EVIDENCE.realGecko} at={6} style={{top: 136}} />
          </AbsoluteFill>
        ),
        // The console's replay popup. It says "Incomplete" (the recorder was stopped while the event was open), so the
        // film says it too, and nothing here calls the clip complete.
        popup: (
          <AbsoluteFill>
            <Footage shot={SHOTS.geckoPopup} push={0.03} />
            <Tag label={EVIDENCE.incomplete} at={6} style={{top: 136}} />
          </AbsoluteFill>
        ),
        record: <Record />,
      }}
    />
    <Captions scene="end-to-end" />
  </AbsoluteFill>
);
