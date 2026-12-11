import React from 'react';
import {AbsoluteFill, Sequence, useCurrentFrame} from 'remotion';
import {Beats} from '../components/Beats';
import {Captions} from '../components/Captions';
import {Panel} from '../components/Cards';
import {ChapterIntro} from '../components/ChapterIntro';
import {Footage} from '../components/Footage';
import {Placeholder} from '../components/Placeholder';
import {card, cards, placeholder, type Card} from '../copy';
import {HARDWARE} from '../labels';
import {SHOTS, type Shot} from '../media';
import {C, M, enter, ramp, type} from '../theme';

/** Portrait phone footage only ever appears like this: three 9:16 cards side by side. */
const Portraits: React.FC = () => {
  const frame = useCurrentFrame();
  const shots: Shot[] = [SHOTS.portraitMount, SHOTS.portraitDuct, SHOTS.portraitTerminals];
  return (
    <AbsoluteFill style={{backgroundColor: C.bg, flexDirection: 'row', justifyContent: 'center', gap: 56, paddingTop: 128}}>
      {shots.map((shot, i) => (
        <div key={shot.src + shot.from} style={{width: 405, ...enter(frame, i * 8)}}>
          <div style={{position: 'relative', height: 720, borderRadius: 24, overflow: 'hidden', border: `1px solid ${C.hairline}`}}>
            <Footage shot={shot} push={0.05} compact />
          </div>
          <div style={{...type.body, fontWeight: 600, fontSize: 28, marginTop: 20, textAlign: 'center'}}>{HARDWARE.portraits[i]}</div>
        </div>
      ))}
    </AbsoluteFill>
  );
};

/** Thin vector leader line from a device in the shot to its name. */
const Leader: React.FC<{at: number; from: [number, number]; to: [number, number]; label: Card}> = ({at, from, to, label}) => {
  const frame = useCurrentFrame();
  const drawn = ramp(frame, at, 15);
  return (
    <AbsoluteFill>
      <svg width="100%" height="100%" style={{position: 'absolute'}}>
        <circle cx={from[0]} cy={from[1]} r={10} fill="none" stroke={C.text} strokeWidth={2} opacity={ramp(frame, at - 6, 8)} />
        <path
          d={`M${from[0] + 8} ${from[1] - 7} L${to[0] - 60} ${to[1]} H${to[0]}`}
          fill="none"
          stroke={C.text}
          strokeWidth={2}
          pathLength={1}
          strokeDasharray={1}
          strokeDashoffset={1 - drawn}
        />
      </svg>
      <div
        style={{
          position: 'absolute',
          left: to[0] + 12,
          top: to[1] - 44,
          padding: '14px 22px',
          borderRadius: 12,
          backgroundColor: 'rgba(8,13,16,0.8)',
          border: `1px solid ${C.hairline}`,
          ...enter(frame, at + 9, 12, 8),
        }}
      >
        <div style={{...type.body, fontWeight: 700, fontSize: 30}}>{label.label}</div>
        <div style={{...type.body, fontSize: 24, color: C.dim, marginTop: 4}}>{label.note}</div>
      </div>
    </AbsoluteFill>
  );
};

const Device: React.FC<{x: number; router?: boolean}> = ({x, router}) =>
  router ? (
    <g>
      <path d={`M${x + 40} 200 L${x + 28} 124 M${x + 180} 200 L${x + 192} 124`} stroke={C.dim} strokeWidth={6} strokeLinecap="round" />
      <rect x={x} y={200} width={220} height={64} rx={14} fill={C.bg} stroke={C.dim} strokeWidth={2} />
      <text x={x + 110} y={310} textAnchor="middle" style={{...type.body, fontSize: 24}} fill={C.dim}>
        {HARDWARE.wifi.router}
      </text>
    </g>
  ) : (
    <g>
      <rect x={x} y={130} width={110} height={134} rx={14} fill={C.bg} stroke={C.dim} strokeWidth={2} />
      <circle cx={x + 55} cy={182} r={26} fill="none" stroke={C.dim} strokeWidth={2} />
      <text x={x + 55} y={310} textAnchor="middle" style={{...type.body, fontSize: 24}} fill={C.dim}>
        {HARDWARE.wifi.disk}
      </text>
    </g>
  );

const Waves: React.FC<{x: number; color: string; opacity: number}> = ({x, color, opacity}) => (
  <g opacity={opacity} fill="none" stroke={color} strokeWidth={3} strokeLinecap="round">
    {[34, 62, 90].map((r) => (
      <path key={r} d={`M${x - r * 0.8} ${104 - r * 0.6} A${r} ${r} 0 0 1 ${x + r * 0.8} ${104 - r * 0.6}`} />
    ))}
  </g>
);

/** The interference test: disk beside the router, then the router moved away. */
const WifiTest: React.FC = () => {
  const frame = useCurrentFrame();
  const test = card('hardware', 'compare');
  // "Came and went": irregular, but the same on every render.
  const dropout = Math.sin(frame * 0.31) + Math.sin(frame * 0.113 + 1) > 0.25 ? 0.85 : 0.12;
  const after = 176;
  return (
    <AbsoluteFill style={{backgroundColor: C.bg, padding: `152px ${M}px 0`}}>
      <div style={{...type.eyebrow, ...enter(frame, 4)}}>{test.label}</div>
      <div style={{display: 'flex', gap: 48, marginTop: 32}}>
        <Panel style={{flex: 1, padding: 0, ...enter(frame, 10)}}>
          <svg width={840} height={340} viewBox="0 0 840 340">
            <Device x={244} />
            <Device x={376} router />
            <Waves x={486} color={C.dim} opacity={dropout} />
          </svg>
          <div style={{...type.body, fontSize: 34, padding: '0 40px 36px'}}>{test.before}</div>
        </Panel>
        <Panel style={{flex: 1, padding: 0, ...enter(frame, after)}}>
          <svg width={840} height={340} viewBox="0 0 840 340">
            <Device x={110} />
            <Device x={510} router />
            <Waves x={620} color={C.cyan} opacity={0.9} />
            <path d="M236 238 H494 M236 226 V250 M494 226 V250" stroke={C.dim} strokeWidth={2} />
            <text x={365} y={224} textAnchor="middle" style={{...type.mono, fontSize: 24}} fill={C.text}>
              {HARDWARE.wifi.distance}
            </text>
          </svg>
          <div style={{...type.body, fontSize: 34, padding: '0 40px 36px', display: 'flex', alignItems: 'center', gap: 16}}>
            <span style={{width: 14, height: 14, borderRadius: 7, backgroundColor: C.green}} />
            {test.after}
          </div>
        </Panel>
      </div>
      <div style={{...type.body, fontSize: 28, color: C.dim, marginTop: 28, ...enter(frame, after + 20)}}>{test.note}</div>
    </AbsoluteFill>
  );
};

export const Hardware: React.FC = () => {
  const labels = cards('hardware', 'label');
  const router = placeholder('hardware', 2);
  return (
    <AbsoluteFill style={{backgroundColor: C.bg}}>
      <Beats
        scene="hardware"
        parts={{
          intro: <ChapterIntro module="hardware" />,
          cards: <Portraits />,
          rock: (
            <AbsoluteFill>
              <Sequence durationInFrames={150}>
                <Footage shot={SHOTS.rock} />
                <Leader at={18} from={[905, 465]} to={[1250, 250]} label={labels[0]} />
              </Sequence>
              <Sequence from={150}>
                <Footage shot={SHOTS.diskDock} push={0.05} />
                <Leader at={8} from={[900, 590]} to={[1250, 300]} label={labels[1]} />
              </Sequence>
            </AbsoluteFill>
          ),
          // Every router shot on file shows the sticky notes with the network name and key, so the slot stays open.
          router: <Placeholder what={router.what} spec={router.spec} />,
          wifi: <WifiTest />,
        }}
      />
      <Captions scene="hardware" />
    </AbsoluteFill>
  );
};
