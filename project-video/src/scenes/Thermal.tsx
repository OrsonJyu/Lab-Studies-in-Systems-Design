import React from 'react';
import {AbsoluteFill, interpolateColors, useCurrentFrame} from 'remotion';
import {Agenda} from '../components/Agenda';
import {Beats} from '../components/Beats';
import {Captions} from '../components/Captions';
import {Metric, Tag} from '../components/Cards';
import {Crop} from '../components/Crop';
import {captionAt} from '../captions';
import {ThermalHand} from '../components/ThermalHand';
import {card} from '../copy';
import {FACTS} from '../facts';
import {EVIDENCE, THERMAL_PATH, THERMAL_READ} from '../labels';
import {SHOTS} from '../media';
import {C, M, display, mono, ramp, type} from '../theme';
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
      <Tag label={standIn.note ?? standIn.label} at={6} style={{top: 136}} />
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
  // Node-RED's two outputs arrive with the sentence about them.
  const out = captionAt('thermal', 'pipeline-2', 'path');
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
        <Flow from={[1297, mid + 48]} to={[1297, 572]} on={ramp(frame, out)} />
        <Flow from={[1422, mid]} to={[1574, mid]} on={ramp(frame, out + 30)} label={THERMAL_PATH.edges[1]} />
        <Box x={772} y={mid - 48} w={250} title={THERMAL_PATH.nodes[0]} on={ramp(frame, 24)} />
        <Box x={1172} y={mid - 48} w={250} title={THERMAL_PATH.nodes[1]} on={ramp(frame, 44)} />
        <Box x={1082} y={572} w={430} title={THERMAL_PATH.browser} on={ramp(frame, out)} />
        <Box x={1574} y={mid - 48} w={250} title={THERMAL_PATH.nodes[2]} on={ramp(frame, out + 30)} />
      </svg>
    </AbsoluteFill>
  );
};

/** The 3 Dec query has no recording: its frames fill in one by one while the caption says what was read, then the count. */
const HistoryQuery: React.FC = () => {
  const frame = useCurrentFrame();
  const result = card('thermal', 'history-query-result');
  const done = captionAt('thermal', 'history-query-2', 'historyQuery');
  const read = Math.floor(FACTS.historyFrames * Math.min(1, Math.max(0, (frame - 12) / (done - 24))));
  return (
    <AbsoluteFill style={{backgroundColor: C.bg}}>
      <div style={{position: 'absolute', left: M, top: 150, width: 1040}}>
        <div style={{...type.eyebrow, opacity: ramp(frame, 0)}}>{result.label}</div>
        <div style={{display: 'flex', flexWrap: 'wrap', gap: 10, marginTop: 24}}>
          {Array.from({length: FACTS.historyFrames}, (_, i) => (
            <div key={i} style={{width: 54, height: 40, borderRadius: 6, backgroundColor: i < read ? C.orange : C.panel, opacity: i < read ? 0.85 : 1, border: `1px solid ${C.hairline}`}} />
          ))}
        </div>
      </div>
      <Metric card={result} at={done} size={120} style={{position: 'absolute', left: M, top: 470, width: 860}} />
    </AbsoluteFill>
  );
};

/** The read-time test has no picture, only numbers: both reads as bars against the cycle they must fit in. */
const ReadTime: React.FC = () => {
  const frame = useCurrentFrame();
  const {before, after, cycle} = FACTS.thermalRead;
  const second = captionAt('thermal', 'read-time-2', 'readTime');
  const px = 1000 / before;
  const bars = [
    {label: THERMAL_READ.before, value: `${before} ${THERMAL_READ.unit}`, width: before * px, color: C.dim, at: 6},
    {label: THERMAL_READ.after, value: `${after.join('–')} ${THERMAL_READ.unit}`, width: after[1] * px, color: C.orange, at: second},
  ];
  return (
    <AbsoluteFill style={{backgroundColor: C.bg}}>
      <div style={{position: 'absolute', left: M, top: 200, width: 1000}}>
        {bars.map((bar) => (
          <div key={bar.label} style={{marginBottom: 56, opacity: ramp(frame, bar.at, 10)}}>
            <div style={{...type.body, fontSize: 30, color: C.dim}}>{bar.label}</div>
            <div style={{display: 'flex', alignItems: 'center', gap: 24, marginTop: 12}}>
              <div style={{height: 64, width: bar.width * ramp(frame, bar.at, 30), borderRadius: 8, backgroundColor: bar.color, opacity: 0.8}} />
              <div style={{...type.mono, fontSize: 44, whiteSpace: 'nowrap'}}>{bar.value}</div>
            </div>
          </div>
        ))}
        {/* The 250 ms cycle, drawn across both bars. */}
        <div style={{position: 'absolute', left: cycle * px, top: 24, height: 300, borderLeft: `2px dashed ${C.text}`, opacity: 0.6 * ramp(frame, second, 10)}} />
        <div style={{...type.mono, fontSize: 24, position: 'absolute', left: cycle * px - 80, top: 336, opacity: ramp(frame, second, 10)}}>{THERMAL_READ.cycle}</div>
      </div>
      <Metric card={card('thermal', 'read-time-result')} at={second + 12} size={96} color={C.orange} style={{position: 'absolute', left: 1256, top: 200, width: 568}} />
    </AbsoluteFill>
  );
};

export const Thermal: React.FC = () => (
  <AbsoluteFill style={{backgroundColor: C.bg}}>
    <Beats
      scene="thermal"
      parts={{
        intro: <Agenda scene="thermal" />,
        path: <DataPath />,
        readTime: <ReadTime />,
        hand: <Hand />,
        // 3 Dec as its count only; then the 12 Dec recording of the playback page. Each shot's picture and caption
        // name the same query.
        historyQuery: <HistoryQuery />,
        historyPlay: (
          <AbsoluteFill style={{backgroundColor: C.bg}}>
            <Crop shot={SHOTS.thermalHistoryPage} rect={[0, 0, 1920, 1080]} width={1408} fallback={EVIDENCE.playback} style={{position: 'absolute', left: 256, top: 136}} />
            <Tag label={EVIDENCE.playback} at={4} style={{left: 'auto', right: 276, top: 150}} />
          </AbsoluteFill>
        ),
      }}
    />
    <Captions scene="thermal" />
  </AbsoluteFill>
);
