import React from 'react';
import {AbsoluteFill, interpolateColors, useCurrentFrame} from 'remotion';
import {Agenda} from '../components/Agenda';
import {Beats} from '../components/Beats';
import {Captions} from '../components/Captions';
import {Tag} from '../components/Cards';
import {ChapterIntro} from '../components/ChapterIntro';
import {Crop} from '../components/Crop';
import {Needed, Test} from '../components/Test';
import {captionAt} from '../captions';
import {ThermalHand} from '../components/ThermalHand';
import {card} from '../copy';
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
  const standIn = card('thermal', 'hand-test-stand-in');
  return (
    <AbsoluteFill>
      <ThermalHand shot={SHOTS.thermalHand} />
      <Tag label={standIn.note ?? standIn.label} at={6} />
      <Crop shot={SHOTS.thermalLive} rect={THERMAL_LIVE_HEATMAP} width={400} fallback={THERMAL_PATH.pip} style={{position: 'absolute', left: M, top: 136}} />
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
        <Flow from={[gx + cols * cell + 8, mid]} to={[772, mid]} on={ramp(frame, 24)} />
        <Flow from={[1022, mid]} to={[1172, mid]} on={ramp(frame, 44)} label={THERMAL_PATH.edges[0]} />
        <Flow from={[1297, mid + 48]} to={[1297, 572]} on={ramp(frame, 64)} />
        <Flow from={[1422, mid]} to={[1574, mid]} on={ramp(frame, 84)} label={THERMAL_PATH.edges[1]} />
        <Box x={772} y={mid - 48} w={250} title={THERMAL_PATH.nodes[0]} on={ramp(frame, 24)} />
        <Box x={1172} y={mid - 48} w={250} title={THERMAL_PATH.nodes[1]} on={ramp(frame, 44)} />
        <Box x={1082} y={572} w={430} title={THERMAL_PATH.browser} on={ramp(frame, 64)} />
        <Box x={1574} y={mid - 48} w={250} title={THERMAL_PATH.nodes[2]} on={ramp(frame, 84)} />
      </svg>
    </AbsoluteFill>
  );
};

export const Thermal: React.FC = () => (
  <AbsoluteFill style={{backgroundColor: C.bg}}>
    <Beats
      scene="thermal"
      parts={{
        intro: <ChapterIntro module="thermal" />,
        agenda: <Agenda scene="thermal" />,
        path: <DataPath />,
        hand: <Hand />,
        history: (
          <Test
            scene="thermal"
            part="history-query"
            evidence={<Needed scene="thermal" id="history-query-evidence" />}
            results={['history-query-result']}
            resultAt={captionAt('thermal', 'history-query-2', 'history')}
          />
        ),
      }}
    />
    <Captions scene="thermal" />
  </AbsoluteFill>
);
