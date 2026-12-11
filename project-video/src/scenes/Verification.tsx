import React from 'react';
import {AbsoluteFill, interpolate, useCurrentFrame} from 'remotion';
import {Beats} from '../components/Beats';
import {Captions} from '../components/Captions';
import {Metric, Panel} from '../components/Cards';
import {Sfx} from '../components/Sound';
import {Footage} from '../components/Footage';
import {card} from '../copy';
import {FACTS} from '../facts';
import {OVERNIGHT, TRACE} from '../labels';
import {SHOTS} from '../media';
import {C, M, enter, mono, ramp, type} from '../theme';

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

/** One event followed through the system: the clip, its timeline marker, its database record, and the matching hash. */
const Trace: React.FC = () => {
  const frame = useCurrentFrame();
  const check = card('verification', 'match');
  const rows = [check.left ?? '', check.right ?? ''].map((row) => row.split(': '));
  const typeStart = (row: number) => 356 + row * 34;
  const typed = (start: number, text: string) => text.slice(0, Math.max(0, Math.floor((frame - start) / 2)));
  const matchAt = 432;
  const matched = ramp(frame, matchAt, 12);
  const hashColor = matched > 0.5 ? C.green : C.text;
  return (
    <AbsoluteFill style={{backgroundColor: C.bg, padding: `136px ${M}px 0`}}>
      {/* A soft tick on every second character as the hashes type on, then one confirm on MATCH. */}
      {rows.flatMap(([, hash], row) =>
        Array.from({length: Math.ceil(hash.length / 2)}, (_, n) => <Sfx key={`${row}-${n}`} name="tick" at={typeStart(row) + 2 + n * 4} />),
      )}
      <Sfx name="confirm" at={matchAt} />
      <div style={{...type.mono, fontSize: 40, ...enter(frame, 0)}}>{FACTS.eventId}</div>
      <div style={{display: 'flex', gap: 40, marginTop: 28}}>
        <Step title={TRACE.steps[0]} at={4}>
          <div style={{position: 'relative', height: 280, borderRadius: 12, overflow: 'hidden'}}>
            <Footage shot={SHOTS.nightHandTrace} push={0.02} compact />
          </div>
        </Step>
        <Step title={TRACE.steps[1]} at={196}>
          <svg width={490} height={280} viewBox="0 0 490 280">
            {['01', '02', '03'].map((lane, i) => (
              <g key={lane}>
                <text x={0} y={62 + i * 84} fontFamily={mono} fontSize={24} fill={lane === FACTS.eventLane ? C.text : C.dim}>
                  {lane}
                </text>
                <line x1={52} x2={490} y1={54 + i * 84} y2={54 + i * 84} stroke={C.hairline} strokeWidth={2} />
              </g>
            ))}
            <rect x={300} y={34} width={56 * ramp(frame, 214, 12)} height={40} rx={6} fill={C.cyan} />
            <rect x={292} y={26} width={72} height={56} rx={10} fill="none" stroke={C.cyan} strokeWidth={2} opacity={ramp(frame, 222, 10) * 0.6} />
          </svg>
        </Step>
        <Step title={TRACE.steps[2]} at={252}>
          <Field name="event_id" value={FACTS.eventId} />
          <Field name="actual_pre_roll_s" value={String(FACTS.eventPreRoll)} />
          <Field name="sha256" value={`${FACTS.shaHead}…${FACTS.shaTail}`} />
        </Step>
      </div>
      <div style={{marginTop: 36, display: 'flex', alignItems: 'center', gap: 56, opacity: ramp(frame, 348, 10)}}>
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

/** Overnight, empty enclosure: what the old rule would have recorded against what the current one did. */
const Overnight: React.FC = () => {
  const frame = useCurrentFrame();
  const run = card('verification', 'compare');
  const grow = interpolate(frame, [205, 265], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  const full = 820;
  return (
    <AbsoluteFill style={{backgroundColor: C.bg, padding: `176px ${M}px 0`}}>
      <div style={{display: 'flex', gap: 72}}>
        <div style={{width: 720}}>
          <div style={{...type.eyebrow, ...enter(frame, 0)}}>{run.label}</div>
          <div style={{...type.mono, fontSize: 104, letterSpacing: '-0.04em', marginTop: 20, ...enter(frame, 3)}}>{FACTS.overnight.duration}</div>
          <div style={{...type.body, fontSize: 32, color: C.dim, marginTop: 12, ...enter(frame, 8)}}>
            {OVERNIGHT.cameras} · {OVERNIGHT.empty}
          </div>
          <Metric card={card('verification', 'metric', 0)} at={392} size={56} style={{marginTop: 48, width: 560}} />
        </div>
        <div style={{flex: 1, paddingTop: 44, display: 'flex', flexDirection: 'column', gap: 56, opacity: ramp(frame, 196, 12)}}>
          <div>
            <div style={{...type.body, fontSize: 30, color: C.dim}}>{run.before}</div>
            <div style={{display: 'flex', alignItems: 'center', gap: 24, marginTop: 16}}>
              <div style={{height: 72, width: Math.max(4, full * 0.82 * grow), borderRadius: 8, backgroundColor: C.dim, opacity: 0.55}} />
              <div style={{...type.mono, fontSize: 64}}>{Math.round(FACTS.overnight.oldRuleClips * grow)}</div>
            </div>
          </div>
          <div style={{opacity: ramp(frame, 270, 12)}}>
            <div style={{...type.body, fontSize: 30, color: C.dim}}>{run.after}</div>
            <div style={{display: 'flex', alignItems: 'center', gap: 24, marginTop: 16}}>
              <div style={{height: 72, width: 4, borderRadius: 2, backgroundColor: C.green}} />
              <div style={{...type.mono, fontSize: 64, color: C.green}}>{FACTS.overnight.clips}</div>
            </div>
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
};

/** Three runs under three different conditions: separate cards, never one trend line. */
const History: React.FC = () => (
  <AbsoluteFill style={{backgroundColor: C.bg, flexDirection: 'row', gap: 48, padding: `248px ${M}px 0`}}>
    {[1, 2, 3].map((n, i) => (
      <Metric key={n} card={card('verification', 'metric', n)} at={[0, 210, 300][i]} size={54} color={n === 3 ? C.green : C.text} style={{flex: 1, height: 330}} />
    ))}
  </AbsoluteFill>
);

const Tests: React.FC = () => {
  const frame = useCurrentFrame();
  const tests = card('verification', 'metric', 4);
  const status = (tests.value ?? '').replace(/^\d+\s*/, '');
  const count = Math.round(FACTS.unitTests * ramp(frame, 8, 30));
  return (
    <AbsoluteFill style={{backgroundColor: C.bg, alignItems: 'center', paddingTop: 200}}>
      <div style={{...type.eyebrow, ...enter(frame, 0)}}>{tests.label}</div>
      <div style={{display: 'flex', alignItems: 'baseline', gap: 48, marginTop: 24}}>
        <div style={{...type.mono, fontSize: 280, letterSpacing: '-0.05em', lineHeight: 1}}>{count}</div>
        <div style={{...type.mono, fontSize: 120, color: C.green, opacity: ramp(frame, 40, 12)}}>{status}</div>
      </div>
      <div style={{...type.body, fontSize: 34, color: C.dim, marginTop: 32, ...enter(frame, 44)}}>{tests.note}</div>
    </AbsoluteFill>
  );
};

export const Verification: React.FC = () => (
  <AbsoluteFill style={{backgroundColor: C.bg}}>
    <Beats scene="verification" parts={{trace: <Trace />, overnight: <Overnight />, history: <History />, tests: <Tests />}} />
    <Captions scene="verification" />
  </AbsoluteFill>
);
