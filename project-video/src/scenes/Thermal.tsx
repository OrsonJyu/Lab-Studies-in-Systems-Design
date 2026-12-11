import React from 'react';
import {AbsoluteFill, interpolateColors, useCurrentFrame} from 'remotion';
import {Beats} from '../components/Beats';
import {Captions} from '../components/Captions';
import {Metric, Tag} from '../components/Cards';
import {ChapterIntro} from '../components/ChapterIntro';
import {Crop} from '../components/Crop';
import {ThermalHand} from '../components/ThermalHand';
import {card, cards, placeholder} from '../copy';
import {FACTS} from '../facts';
import {THERMAL_PATH} from '../labels';
import {SHOTS, THERMAL_LIVE_HEATMAP} from '../media';
import {C, M, display, enter, mono, ramp, type} from '../theme';
import {HEIGHT, WIDTH} from '../timing';

const {cols, rows} = FACTS.thermalGrid;

/** An illustration of the 32 × 24 field: one warm shape drifting across it. Not measured data. */
const heat = (cx: number, cy: number, frame: number, seed = 0) => {
  const [px, py] = [16 + 9 * Math.sin(frame / 47 + seed), 12 + 5 * Math.cos(frame / 31 + seed * 2)];
  const [qx, qy] = [px + 6 * Math.cos(frame / 23), py - 4];
  return Math.min(1, Math.exp(-((cx - px) ** 2 + (cy - py) ** 2) / 30) + 0.7 * Math.exp(-((cx - qx) ** 2 + (cy - qy) ** 2) / 14));
};
const heatColor = (v: number) => interpolateColors(v, [0, 0.45, 1], [C.panel, '#6B3220', C.orange]);

const Hand: React.FC = () => {
  const standIn = cards('thermal', 'label')[0];
  return (
    <AbsoluteFill>
      <ThermalHand shot={SHOTS.thermalHand} />
      <Tag label={standIn.note ?? standIn.label} at={6} />
      <Crop shot={SHOTS.thermalLive} rect={THERMAL_LIVE_HEATMAP} width={400} fallback={placeholder('thermal', 0).what} style={{position: 'absolute', left: M, top: 136}} />
      <Tag label={THERMAL_PATH.pip} at={10} style={{top: 136 + 298 - 62, left: M + 16}} />
    </AbsoluteFill>
  );
};

const Box: React.FC<{x: number; y: number; w: number; title: string; on: number}> = ({x, y, w, title, on}) => (
  <g opacity={on} transform={`translate(0 ${(1 - on) * 12})`}>
    <rect x={x} y={y} width={w} height={96} rx={16} fill={C.panel} stroke={C.orange} strokeOpacity={0.6} strokeWidth={1.5} />
    <text x={x + w / 2} y={y + 58} textAnchor="middle" fontFamily={display} fontWeight={700} fontSize={28} fill={C.text}>
      {title}
    </text>
  </g>
);

const Flow: React.FC<{from: [number, number]; to: [number, number]; on: number; label?: string}> = ({from, to, on, label}) => {
  const frame = useCurrentFrame();
  const length = Math.hypot(to[0] - from[0], to[1] - from[1]);
  const p = ((frame * 3) % length) / length;
  return (
    <g opacity={on}>
      <line x1={from[0]} y1={from[1]} x2={to[0]} y2={to[1]} stroke={C.orange} strokeOpacity={0.55} strokeWidth={2} />
      <circle cx={from[0] + (to[0] - from[0]) * p} cy={from[1] + (to[1] - from[1]) * p} r={5} fill={C.orange} opacity={Math.sin(Math.PI * p) ** 0.6} />
      {label ? (
        <text x={(from[0] + to[0]) / 2} y={from[1] - 66} textAnchor="middle" fontFamily={mono} fontSize={24} fill={C.dim}>
          {label}
        </text>
      ) : null}
    </g>
  );
};

/** Sensor → ESP32-C3 → WebSocket → Node-RED → browser and MongoDB. */
const DataPath: React.FC = () => {
  const frame = useCurrentFrame();
  const cell = 18;
  const [gx, gy] = [M, 190];
  const mid = gy + (rows * cell) / 2;
  return (
    <AbsoluteFill style={{backgroundColor: C.bg}}>
      <svg width={WIDTH} height={HEIGHT} viewBox={`0 0 ${WIDTH} ${HEIGHT}`}>
        <g opacity={ramp(frame, 0)}>
          {Array.from({length: cols * rows}, (_, i) => {
            const [cx, cy] = [i % cols, Math.floor(i / cols)];
            return <rect key={i} x={gx + cx * cell} y={gy + cy * cell} width={cell - 2} height={cell - 2} rx={2} fill={heatColor(heat(cx, cy, frame))} />;
          })}
        </g>
        <g opacity={ramp(frame, 8)}>
          <text x={gx} y={gy + rows * cell + 52} fontFamily={display} fontWeight={700} fontSize={30} fill={C.text}>
            {THERMAL_PATH.sensor[0]}
          </text>
          <text x={gx} y={gy + rows * cell + 90} fontFamily={mono} fontSize={24} fill={C.dim}>
            {THERMAL_PATH.sensor[1]}
          </text>
        </g>
        <Flow from={[gx + cols * cell + 8, mid]} to={[772, mid]} on={ramp(frame, 150)} />
        <Flow from={[1022, mid]} to={[1172, mid]} on={ramp(frame, 186)} label={THERMAL_PATH.edges[0]} />
        <Flow from={[1297, mid + 48]} to={[1297, 572]} on={ramp(frame, 226)} />
        <Flow from={[1422, mid]} to={[1574, mid]} on={ramp(frame, 262)} label={THERMAL_PATH.edges[1]} />
        <Box x={772} y={mid - 48} w={250} title={THERMAL_PATH.nodes[0]} on={ramp(frame, 150)} />
        <Box x={1172} y={mid - 48} w={250} title={THERMAL_PATH.nodes[1]} on={ramp(frame, 186)} />
        <Box x={1082} y={572} w={430} title={THERMAL_PATH.browser} on={ramp(frame, 226)} />
        <Box x={1574} y={mid - 48} w={250} title={THERMAL_PATH.nodes[2]} on={ramp(frame, 262)} />
      </svg>
    </AbsoluteFill>
  );
};

/** The 3 Dec history query: 61 stored frames, 768 values each. */
const History: React.FC = () => {
  const frame = useCurrentFrame();
  const [tileW, tileH, gap, perRow] = [64, 48, 12, 10];
  return (
    <AbsoluteFill style={{backgroundColor: C.bg}}>
      <div style={{position: 'absolute', left: M, top: 176, width: 820, display: 'flex', flexDirection: 'column', gap: 32}}>
        <Metric card={card('thermal', 'metric', 1)} at={8} size={120} color={C.orange} />
        <Metric card={card('thermal', 'metric', 0)} at={170} size={56} />
      </div>
      <svg width={760} height={420} style={{position: 'absolute', left: 1064, top: 200}}>
        {Array.from({length: FACTS.thermalHistoryFrames}, (_, i) => {
          const [x, y] = [(i % perRow) * (tileW + gap), Math.floor(i / perRow) * (tileH + gap)];
          return (
            <g key={i} opacity={ramp(frame, 20 + i * 2, 8)}>
              {Array.from({length: 12}, (_, c) => (
                <rect key={c} x={x + (c % 4) * 16} y={y + Math.floor(c / 4) * 16} width={15} height={15} rx={2} fill={heatColor(heat((c % 4) * 8 + 4, Math.floor(c / 4) * 8 + 4, i * 9, 1))} />
              ))}
            </g>
          );
        })}
      </svg>
    </AbsoluteFill>
  );
};

export const Thermal: React.FC = () => (
  <AbsoluteFill style={{backgroundColor: C.bg}}>
    <Beats scene="thermal" parts={{intro: <ChapterIntro module="thermal" />, hand: <Hand />, path: <DataPath />, history: <History />}} />
    <Captions scene="thermal" />
  </AbsoluteFill>
);
