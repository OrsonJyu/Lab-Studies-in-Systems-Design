import React from 'react';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {card} from '../copy';
import {PIPELINE} from '../labels';
import {C, display, mono, ramp} from '../theme';
import {HEIGHT, WIDTH} from '../timing';

// The camera pipeline: the sub stream feeds motion detection; the main stream is cut into segments that circle a RAM ring.

type Point = [number, number];
const SUB: Point[] = [[346, 440], [430, 440], [430, 280], [700, 280]];
const MAIN: Point[] = [[346, 484], [430, 484], [430, 640], [826, 640]];
const RING = {x: 930, y: 640, r: 92};

const lengthOf = (points: Point[]) => points.slice(1).reduce((sum, p, i) => sum + Math.hypot(p[0] - points[i][0], p[1] - points[i][1]), 0);
/** Point at distance `d` along a polyline. */
const along = (points: Point[], d: number): Point => {
  for (let i = 1; i < points.length; i++) {
    const [a, b] = [points[i - 1], points[i]];
    const step = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (d <= step) return [a[0] + ((b[0] - a[0]) * d) / step, a[1] + ((b[1] - a[1]) * d) / step];
    d -= step;
  }
  return points[points.length - 1];
};
const pathOf = (points: Point[]) => `M${points.map((p) => p.join(' ')).join(' L')}`;

const Node: React.FC<{x: number; y: number; w: number; title: string; sub: string; on: number}> = ({x, y, w, title, sub, on}) => (
  <g opacity={on} transform={`translate(0 ${(1 - on) * 12})`}>
    <rect x={x} y={y} width={w} height={120} rx={16} fill={C.panel} stroke={C.cyan} strokeOpacity={0.7} strokeWidth={1.5} />
    <text x={x + 28} y={y + 54} fontFamily={display} fontWeight={700} fontSize={30} fill={C.text}>
      {title}
    </text>
    <text x={x + 28} y={y + 92} fontFamily={mono} fontSize={24} fill={C.dim}>
      {sub}
    </text>
  </g>
);

/** The two streams, what detection costs, and the ring in RAM. What happens on motion is the next beat's replay. */
export const Pipeline: React.FC = () => {
  const frame = useCurrentFrame();
  // Drawn for a slower read; this beat plays it a little faster.
  const t = frame * 1.6;
  const cpu = card('camera', 'records-sub-cpu');

  const flowing = ramp(t, 44, 20);
  const head = Math.floor(frame / 5) % 30;

  return (
    <AbsoluteFill style={{backgroundColor: C.bg}}>
      <svg width={WIDTH} height={HEIGHT} viewBox={`0 0 ${WIDTH} ${HEIGHT}`}>
        {[SUB, MAIN].map((points, i) => (
          <path key={i} d={pathOf(points)} fill="none" stroke={C.cyan} strokeOpacity={0.5} strokeWidth={2} pathLength={1} strokeDasharray={1} strokeDashoffset={1 - ramp(t, 10, 30)} />
        ))}
        <text x={446} y={262} fontFamily={mono} fontSize={24} fill={C.dim} opacity={ramp(t, 30)}>
          {PIPELINE.sub}
        </text>
        <text x={446} y={682} fontFamily={mono} fontSize={24} fill={C.dim} opacity={ramp(t, 30)}>
          {PIPELINE.main}
        </text>

        {/* Sub stream: frames as dots. Main stream: 2 s segments as blocks. */}
        {Array.from({length: 5}, (_, k) => {
          const total = lengthOf(SUB);
          const [x, y] = along(SUB, (frame * 5 + (k * total) / 5) % total);
          return <circle key={k} cx={x} cy={y} r={5} fill={C.cyan} opacity={flowing} />;
        })}
        {Array.from({length: 4}, (_, k) => {
          const total = lengthOf(MAIN);
          const [x, y] = along(MAIN, (frame * 4 + (k * total) / 4) % total);
          return <rect key={k} x={x - 11} y={y - 7} width={22} height={14} rx={3} fill={C.cyan} opacity={flowing} />;
        })}

        <Node x={96} y={400} w={250} title={PIPELINE.camera[0]} sub={PIPELINE.camera[1]} on={ramp(t, 0)} />
        <Node x={700} y={220} w={420} title={PIPELINE.detect[0]} sub={PIPELINE.detect[1]} on={ramp(t, 34)} />

        {/* What decoding the sub stream costs, from copy.json. */}
        <g opacity={ramp(t, 168)} transform={`translate(0 ${(1 - ramp(t, 168)) * 12})`}>
          <rect x={1168} y={220} width={440} height={120} rx={16} fill={C.panel} stroke={C.hairline} />
          <text x={1196} y={274} fontFamily={mono} fontWeight={500} fontSize={44} fill={C.text}>
            {cpu.value}
          </text>
          <text x={1196} y={314} fontFamily={display} fontWeight={500} fontSize={24} fill={C.dim}>
            {cpu.note}
          </text>
        </g>

        {/* The ring: 30 slots, the write head keeps circling, older segments fade. */}
        <g opacity={ramp(t, 40)}>
          {Array.from({length: 30}, (_, k) => {
            const a0 = ((k * 12 - 90) * Math.PI) / 180;
            const a1 = ((k * 12 - 90 + 9.5) * Math.PI) / 180;
            const age = (head - k + 30) % 30;
            return (
              <path
                key={k}
                d={`M${RING.x + RING.r * Math.cos(a0)} ${RING.y + RING.r * Math.sin(a0)} A${RING.r} ${RING.r} 0 0 1 ${RING.x + RING.r * Math.cos(a1)} ${RING.y + RING.r * Math.sin(a1)}`}
                fill="none"
                stroke={C.cyan}
                strokeWidth={18}
                opacity={0.22 + 0.78 * Math.max(0, 1 - age / 10)}
              />
            );
          })}
          <text x={RING.x} y={RING.y + RING.r + 54} textAnchor="middle" fontFamily={display} fontWeight={700} fontSize={28} fill={C.text} opacity={ramp(t, 200)}>
            {PIPELINE.ring[0]}
          </text>
          <text x={RING.x} y={RING.y + RING.r + 90} textAnchor="middle" fontFamily={mono} fontSize={24} fill={C.dim}>
            {PIPELINE.ring[1]}
          </text>
        </g>

      </svg>
    </AbsoluteFill>
  );
};
