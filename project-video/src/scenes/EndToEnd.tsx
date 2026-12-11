import React from 'react';
import {AbsoluteFill, Sequence, useCurrentFrame} from 'remotion';
import {Agenda} from '../components/Agenda';
import {Beats} from '../components/Beats';
import {Captions} from '../components/Captions';
import {Metric, Panel, Tag} from '../components/Cards';
import {ChapterIntro} from '../components/ChapterIntro';
import {Footage} from '../components/Footage';
import {Sfx} from '../components/Sound';
import {captionAt} from '../captions';
import {card} from '../copy';
import {FACTS} from '../facts';
import {TRACE} from '../labels';
import {SHOTS} from '../media';
import {C, M, enter, mono, ramp, type} from '../theme';
import {BEATS, beatStart} from '../timing';

const Step: React.FC<{title: string; at: number; children: React.ReactNode}> = ({title, at, children}) => {
  const frame = useCurrentFrame();
  return (
    <Panel style={{flex: 1, height: 400, padding: 28, display: 'flex', flexDirection: 'column', gap: 20, ...enter(frame, at)}}>
      <div style={type.eyebrow}>{title}</div>
      {children}
    </Panel>
  );
};

const Field: React.FC<{name: string; value: string}> = ({name, value}) => (
  <div>
    <div style={{...type.mono, fontSize: 24, color: C.dim}}>{name}</div>
    <div style={{...type.mono, fontSize: 28, marginTop: 2}}>{value}</div>
  </div>
);

// The trace is one picture that keeps building while the chapter's four parts go by. Each beat plays the same
// picture from its own point in time (a Sequence shifted back to the trace's start), so the crossfades cannot be seen.
type Beat = 'clip' | 'timeline' | 'database' | 'sha';
const at = (beat: Beat) => beatStart('end-to-end', beat) - beatStart('end-to-end', 'clip');

/** One event followed through the system: the clip, its timeline marker, its database record, and the matching hash. */
const Trace: React.FC<{beat: Beat}> = ({beat}) => {
  const frame = useCurrentFrame();
  const check = card('end-to-end', 'sha256-match');
  const rows = [check.left ?? '', check.right ?? ''].map((row) => row.split(': '));
  const [timeline, database, sha] = [at('timeline') + 8, at('database') + 8, at('sha') + 8];
  const typeStart = (row: number) => sha + 8 + row * 30;
  const typed = (start: number, text: string) => text.slice(0, Math.max(0, Math.floor((frame - start) / 2)));
  const matchAt = sha + 76;
  const matched = ramp(frame, matchAt, 12);
  const hashColor = matched > 0.5 ? C.green : C.text;
  // Sounds belong to the beat they fall in; the others draw the same frames silently.
  const sound = (frameInTrace: number, name: 'tick' | 'confirm', key: string) =>
    beat === 'sha' ? <Sfx key={key} name={name} at={frameInTrace} /> : null;
  return (
    <AbsoluteFill style={{backgroundColor: C.bg, padding: `136px ${M}px 0`}}>
      {/* A soft tick on every second character as the hashes type on, then one confirm on MATCH. */}
      {rows.flatMap(([, hash], row) =>
        Array.from({length: Math.ceil(hash.length / 2)}, (_, n) => sound(typeStart(row) + 2 + n * 4, 'tick', `${row}-${n}`)),
      )}
      {sound(matchAt, 'confirm', 'confirm')}
      <div style={{...type.mono, fontSize: 40, ...enter(frame, 0)}}>{FACTS.eventId}</div>
      <div style={{display: 'flex', gap: 40, marginTop: 28}}>
        <Step title={TRACE.steps[0]} at={4}>
          <div style={{position: 'relative', height: 280, borderRadius: 12, overflow: 'hidden'}}>
            <Footage shot={SHOTS.nightHandTrace} push={0.02} compact />
            <Tag label={card('end-to-end', 'clip-stand-in').label} at={8} style={{left: 12, top: 12}} />
          </div>
        </Step>
        <Step title={TRACE.steps[1]} at={timeline}>
          <svg width={490} height={280} viewBox="0 0 490 280">
            {['01', '02', '03'].map((lane, i) => (
              <g key={lane}>
                <text x={0} y={62 + i * 84} fontFamily={mono} fontSize={24} fill={lane === FACTS.eventLane ? C.text : C.dim}>
                  {lane}
                </text>
                <line x1={52} x2={490} y1={54 + i * 84} y2={54 + i * 84} stroke={C.hairline} strokeWidth={2} />
              </g>
            ))}
            <rect x={300} y={34} width={56 * ramp(frame, timeline + 18, 12)} height={40} rx={6} fill={C.cyan} />
            <rect x={292} y={26} width={72} height={56} rx={10} fill="none" stroke={C.cyan} strokeWidth={2} opacity={ramp(frame, timeline + 26, 10) * 0.6} />
          </svg>
        </Step>
        <Step title={TRACE.steps[2]} at={database}>
          <Field name="event_id" value={FACTS.eventId} />
          <Field name="actual_pre_roll_s" value={String(FACTS.eventPreRoll)} />
          <Field name="sha256" value={`${FACTS.shaHead}…${FACTS.shaTail}`} />
        </Step>
      </div>
      {/* While only the clip is up, what it proves sits beside it; it leaves as the timeline step arrives. */}
      <div style={{position: 'absolute', left: 700, top: 220, width: 560, opacity: 1 - ramp(frame, timeline - 14, 10)}}>
        <Metric card={card('end-to-end', 'clip-preroll')} at={captionAt('end-to-end', 'clip-2', 'clip')} size={72} />
      </div>
      <div style={{marginTop: 36, display: 'flex', alignItems: 'center', gap: 56, opacity: ramp(frame, sha, 10)}}>
        <div style={{display: 'flex', flexDirection: 'column', gap: 8}}>
          {rows.map(([name, hash], i) => (
            <div key={name} style={{display: 'flex', alignItems: 'baseline', gap: 32}}>
              <div style={{...type.mono, fontSize: 28, color: C.dim, width: 96}}>{name}</div>
              <div style={{...type.mono, fontSize: 48, letterSpacing: '0.02em', color: hashColor, minWidth: 480}}>{typed(typeStart(i), hash)}</div>
            </div>
          ))}
        </div>
        <div
          style={{
            ...type.mono,
            fontSize: 36,
            letterSpacing: '0.12em',
            color: C.green,
            border: `2px solid ${C.green}`,
            borderRadius: 12,
            padding: '12px 28px',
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

const Shifted: React.FC<{beat: Beat}> = ({beat}) => (
  <Sequence from={-at(beat)} durationInFrames={at('sha') + BEATS['end-to-end'].sha}>
    <Trace beat={beat} />
  </Sequence>
);

export const EndToEnd: React.FC = () => (
  <AbsoluteFill style={{backgroundColor: C.bg}}>
    <Beats
      scene="end-to-end"
      parts={{
        intro: <ChapterIntro module="end-to-end" />,
        agenda: <Agenda scene="end-to-end" />,
        clip: <Shifted beat="clip" />,
        timeline: <Shifted beat="timeline" />,
        database: <Shifted beat="database" />,
        sha: <Shifted beat="sha" />,
      }}
    />
    <Captions scene="end-to-end" />
  </AbsoluteFill>
);
