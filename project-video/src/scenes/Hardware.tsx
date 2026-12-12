import React from 'react';
import {AbsoluteFill, Easing, interpolate, useCurrentFrame} from 'remotion';
import {Agenda} from '../components/Agenda';
import {Beats} from '../components/Beats';
import {Captions} from '../components/Captions';
import {Tag} from '../components/Cards';
import {Footage} from '../components/Footage';
import {Photo, Stage} from '../components/Test';
import {captionAt} from '../captions';
import {card, type Card} from '../copy';
import {EVIDENCE, WIFI} from '../labels';
import {IMAGES, SHOTS} from '../media';
import {C, M, display, enter, lerp, ramp, type} from '../theme';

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

const WifiIcon: React.FC<{color: string; on?: number}> = ({color, on = 1}) => (
  <g fill="none" stroke={color} strokeWidth={9} strokeLinecap="round">
    {['M17.6 55.6 A60 60 0 0 1 102.4 55.6', 'M33.1 71.1 A38 38 0 0 1 86.9 71.1', 'M47.3 85.3 A18 18 0 0 1 72.7 85.3'].map((d) => (
      <path key={d} d={d} opacity={0.18 + 0.82 * on} />
    ))}
    <circle cx={60} cy={98} r={6} fill={color} stroke="none" />
  </g>
);
/** A link that comes and goes: up for most of each 1.4 s, then gone. */
const dropping = (frame: number) => Math.min(ramp(frame % 42, 0, 5), 1 - ramp(frame % 42, 26, 5));

const Tile: React.FC<{left: number; words: readonly [string, string]; color: string; opacity?: number; children: React.ReactNode}> = ({left, words, color, opacity = 1, children}) => (
  <div style={{position: 'absolute', left, top: 170, width: 560, height: 430, boxSizing: 'border-box', borderRadius: 24, border: `1px solid ${C.hairline}`, backgroundColor: C.panel, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 14, opacity}}>
    <svg width={200} height={200} viewBox="0 0 120 120">
      {children}
    </svg>
    <div style={{...type.title, fontSize: 52}}>{words[0]}</div>
    <div style={{...type.body, fontSize: 34, color}}>{words[1]}</div>
  </div>
);

/** What went wrong, then what is suspected: the Wi-Fi comes and goes while the cable holds; then the disk beside it, sending noise. */
const WifiProblem: React.FC = () => {
  const frame = useCurrentFrame();
  const cause = ramp(frame, captionAt('hardware', 'wifi-test-3', 'wifiProblem'), 12);
  return (
    <AbsoluteFill style={{backgroundColor: C.bg}}>
      <Tile left={300} words={WIFI.wifi} color={C.orange}>
        <WifiIcon color={C.text} on={dropping(frame)} />
      </Tile>
      <Tile left={1060} words={WIFI.wired} color={C.green} opacity={1 - cause}>
        <g fill="none" stroke={C.text} strokeWidth={7} strokeLinejoin="round" strokeLinecap="round">
          <path d="M24 30 H96 V78 H78 V94 H42 V78 H24 Z" />
          <path d="M42 30 V48 M54 30 V48 M66 30 V48 M78 30 V48" />
        </g>
      </Tile>
      <Tile left={1060} words={WIFI.disk} color={C.orange} opacity={cause}>
        <g fill="none" stroke={C.text} strokeWidth={7}>
          <rect x={22} y={26} width={76} height={68} rx={10} />
          <circle cx={54} cy={60} r={20} />
        </g>
        <circle cx={54} cy={60} r={4} fill={C.text} />
        <circle cx={86} cy={82} r={4} fill={C.orange} />
      </Tile>
      {/* Noise, drawn as ripples drifting from the disk to the Wi-Fi. */}
      <svg width={200} height={430} style={{position: 'absolute', left: 860, top: 170, opacity: cause}}>
        {[0, 1, 2].map((k) => {
          const p = ((frame + k * 20) % 60) / 60;
          return <path key={k} d="M0 -34 q14 17 0 34 q-14 17 0 34" transform={`translate(${170 - 140 * p} 180)`} fill="none" stroke={C.orange} strokeWidth={5} strokeLinecap="round" opacity={Math.sin(Math.PI * p)} />;
        })}
      </svg>
      <div style={{position: 'absolute', left: 0, right: 0, top: 640, display: 'flex', justifyContent: 'center', opacity: cause}}>
        <Tag label={WIFI.suspected} style={{position: 'relative', left: 0, top: 0, fontSize: 28}} />
      </div>
    </AbsoluteFill>
  );
};

/** The rack from the side: the disk leaves the shelf it shared with the router and the ROCK; then the 11 Dec photo of it. */
const WifiFix: React.FC = () => {
  const frame = useCurrentFrame();
  // The title says which layout is on screen: "Before" while the disk is on the shelf above, "After" as it comes
  // down (it changes over while the disk is between the shelves). The link turns steady once the disk has arrived.
  const [leaves, arrives] = [54, 90];
  const moved = interpolate(frame, [leaves, arrives], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.inOut(Easing.cubic)});
  const after = interpolate(moved, [0.2, 0.7], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  const fixed = ramp(frame, arrives, 12);
  const [upper, lowest] = [290, 530];
  const device = (x: number, y: number, w: number, h: number, name: string, dashed = false) => (
    <g opacity={dashed ? 0.5 * moved : 1}>
      <rect x={x} y={y} width={w} height={h} rx={10} fill={dashed ? 'none' : C.bg} stroke={dashed ? C.dim : C.text} strokeWidth={3} strokeDasharray={dashed ? '8 8' : undefined} />
      {dashed ? null : (
        <text x={x + w / 2} y={y + h / 2 + 11} textAnchor="middle" fontFamily={display} fontWeight={700} fontSize={32} fill={C.text}>
          {name}
        </text>
      )}
    </g>
  );
  return (
    <AbsoluteFill style={{backgroundColor: C.bg}}>
      <svg width={860} height={594} viewBox="0 0 860 594" style={{position: 'absolute', left: M, top: 150, borderRadius: 24, border: `1px solid ${C.hairline}`, backgroundColor: C.panel}}>
        {WIFI.stages.map((stage, i) => (
          <text key={stage} x={40} y={72} fontFamily={display} fontWeight={700} fontSize={44} fill={C.text} opacity={i ? after : 1 - after}>
            {stage}
          </text>
        ))}
        <path d={`M210 120 V${lowest + 40} M830 120 V${lowest + 40}`} stroke={C.dim} strokeWidth={4} />
        {[upper, lowest].map((y, i) => (
          <g key={y}>
            <line x1={210} x2={830} y1={y} y2={y} stroke={C.dim} strokeWidth={6} />
            <text x={190} y={y + 9} textAnchor="end" fontFamily={display} fontWeight={500} fontSize={26} fill={C.dim}>
              {WIFI.shelves[i]}
            </text>
          </g>
        ))}
        {/* The router's link: dropping while the disk sits beside it, steady once the disk is below. */}
        <g transform="translate(280 78) scale(0.9)">
          <WifiIcon color={fixed > 0.5 ? C.green : C.orange} on={Math.max(fixed, dropping(frame))} />
        </g>
        {device(240, 197, 180, 90, WIFI.devices.router)}
        {device(440, 212, 170, 75, WIFI.devices.rock)}
        {device(630, 207, 180, 80, '', true)}
        {device(630, lerp(207, lowest - 83, moved), 180, 80, WIFI.devices.disk)}
      </svg>
      <div style={{position: 'absolute', left: M + 908, top: 150, width: 1920 - 2 * M - 908, height: 594, ...enter(frame, arrives + 12)}}>
        <Photo fill src={IMAGES.wifiFixed} />
        <Tag label={EVIDENCE.fixed} at={arrives + 16} style={{left: 20, top: 20}} />
      </div>
    </AbsoluteFill>
  );
};

export const Hardware: React.FC = () => (
  <AbsoluteFill style={{backgroundColor: C.bg}}>
    <Beats
      scene="hardware"
      parts={{
        intro: <Agenda scene="hardware" />,
        rock: (
          <AbsoluteFill>
            <Footage shot={SHOTS.rock} />
            <Leader at={14} from={[905, 465]} to={[1250, 250]} label={card('hardware', 'rack-rock')} />
          </AbsoluteFill>
        ),
        rack: (
          <AbsoluteFill>
            <Footage shot={SHOTS.rackStill} push={0.05} />
            <Leader at={10} from={[945, 450]} to={[1290, 250]} label={card('hardware', 'rack-disk')} />
          </AbsoluteFill>
        ),
        // The Wi-Fi test as a story: how it was set up (photo), what went wrong and why (drawn), and the fix (drawn, then photo).
        wifiSetup: (
          <Stage>
            <Photo src={IMAGES.wifiSetup} />
            <Tag label={EVIDENCE.setup} at={4} style={{left: 20, top: 20}} />
          </Stage>
        ),
        wifiProblem: <WifiProblem />,
        wifiFix: <WifiFix />,
      }}
    />
    <Captions scene="hardware" />
  </AbsoluteFill>
);
