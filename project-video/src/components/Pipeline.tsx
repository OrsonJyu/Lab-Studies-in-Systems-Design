import React from 'react';
import {AbsoluteFill, interpolateColors, useCurrentFrame} from 'remotion';
import {card} from '../copy';
import {PIPELINE} from '../labels';
import {C, display, mono, ramp} from '../theme';
import {HEIGHT, WIDTH} from '../timing';

// The camera pipeline: the sub stream feeds motion detection; the main stream is cut into segments that circle a RAM ring.
// On motion, a clip is taken from before the motion to after the stillness.

type Point = [number, number];
const SUB: Point[] = [[346, 440], [430, 440], [430, 280], [700, 280]];
const MAIN: Point[] = [[346, 484], [430, 484], [430, 640], [826, 640]];
const RING = {x: 930, y: 640, r: 92};
const BAR = {x: 1080, y: 600, h: 80, zones: [196, 294, 244]};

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

const Node: React.FC<{x: number; y: number; w: number; title: string; sub: string; on: number; flash?: number}> = ({x, y, w, title, sub, on, flash = 0}) => (
  <g opacity={on} transform={`translate(0 ${(1 - on) * 12})`}>
    <rect x={x} y={y} width={w} height={120} rx={16} fill={C.panel} stroke={interpolateColors(flash, [0, 1], [C.cyan, C.text])} strokeOpacity={0.7 + 0.3 * flash} strokeWidth={1.5 + flash} />
    <text x={x + 28} y={y + 54} fontFamily={display} fontWeight={700} fontSize={30} fill={C.text}>
      {title}
    </text>
    <text x={x + 28} y={y + 92} fontFamily={mono} fontSize={24} fill={C.dim}>
      {sub}
    </text>
  </g>
);

/** `settled` shows the finished diagram with the flows still running (used behind the chapter's last caption). */
export const Pipeline: React.FC<{settled?: boolean}> = ({settled}) => {
  const frame = useCurrentFrame();
  const t = settled ? 10_000 : frame;
  const cpu = card('camera', 'metric', 1);

  const flowing = ramp(t, 44, 20);
  const trigger = 345;
  const flash = ramp(t, trigger, 8) * (1 - ramp(t, trigger + 14, 24));
  const widths = [ramp(t, trigger + 21, 24), ramp(t, trigger + 45, 50), ramp(t, 486, 40)].map((p, i) => p * BAR.zones[i]);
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
        <Node x={700} y={220} w={420} title={PIPELINE.detect[0]} sub={PIPELINE.detect[1]} on={ramp(t, 34)} flash={flash} />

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
          <text x={RING.x} y={RING.y + RING.r + 54} textAnchor="middle" fontFamily={display} fontWeight={700} fontSize={28} fill={C.text} opacity={0.6 + 0.4 * ramp(t, 324)}>
            {PIPELINE.ring[0]}
          </text>
          <text x={RING.x} y={RING.y + RING.r + 90} textAnchor="middle" fontFamily={mono} fontSize={24} fill={C.dim}>
            {PIPELINE.ring[1]}
          </text>
        </g>

        {/* Motion: detection reaches down to the ring. */}
        <g opacity={ramp(t, trigger, 6)}>
          <line x1={910} y1={340} x2={910} y2={340 + 186 * ramp(t, trigger, 18)} stroke={C.text} strokeWidth={2} />
          <path d="M910 536 L903 522 L917 522 Z" fill={C.text} opacity={ramp(t, trigger + 14, 6)} />
          <text x={930} y={446} fontFamily={mono} fontSize={24} fill={C.text}>
            {PIPELINE.motion}
          </text>
        </g>

        {/* The clip: before the motion, the motion, the stillness after it. */}
        <line x1={RING.x + RING.r + 12} y1={RING.y} x2={BAR.x} y2={RING.y} stroke={C.cyan} strokeOpacity={0.5} strokeWidth={2} opacity={ramp(t, trigger + 18, 6)} />
        {widths.map((w, i) => {
          const x = BAR.x + BAR.zones.slice(0, i).reduce((a, b) => a + b, 0);
          const shown = w > 0 ? ramp(w, 0, 40) : 0;
          return (
            <g key={i} opacity={shown}>
              <rect x={x} y={BAR.y} width={Math.max(w - 4, 0)} height={BAR.h} rx={8} fill={C.cyan} fillOpacity={i === 1 ? 0.55 : 0.2} stroke={C.cyan} strokeOpacity={0.7} />
              <text x={x} y={BAR.y - 18} fontFamily={display} fontWeight={600} fontSize={24} fill={i === 1 ? C.text : C.dim}>
                {PIPELINE.zones[i]}
              </text>
            </g>
          );
        })}
        <g opacity={ramp(t, 536)} transform={`translate(0 ${(1 - ramp(t, 536)) * 10})`}>
          <rect x={BAR.x + 734 - 176} y={BAR.y + BAR.h + 24} width={172} height={44} rx={10} fill={C.bg} stroke={C.text} strokeOpacity={0.5} />
          <text x={BAR.x + 734 - 90} y={BAR.y + BAR.h + 55} textAnchor="middle" fontFamily={mono} fontWeight={500} fontSize={24} fill={C.text}>
            {PIPELINE.saved}
          </text>
        </g>
      </svg>
    </AbsoluteFill>
  );
};
