import React from 'react';
import {interpolateColors, useCurrentFrame} from 'remotion';
import {card, chapter, type ChapterId} from '../copy';
import {MAP, MODULES, MODULE_SHORT} from '../labels';
import {C, display, mono} from '../theme';
import {HEIGHT, WIDTH} from '../timing';

// The system map, redrawn from gecko-swimlanes.html: five lanes (devices → ROCK services → Node-RED → storage → people),
// four columns. It is also the navigator between chapters, so every chapter opens on the same picture.
// Other teams' work on the same server is one grey node and nothing more: it is theirs to show.

const LANE_Y = 150;
const LANE_H = 140;
const NODE_H = 88;
const X = {a: 320, b: 610, th: 910, others: 1200, ops: 1510};
const STROKE = {cam: C.cyan, th: C.orange, others: C.dim, ops: C.dim} as const;
type Column = keyof typeof STROKE;

const nodeY = (lane: number) => LANE_Y + lane * LANE_H + 26;

type Node = {lane: number; x: number; w?: number; col: Column; title: string; sub: string; module?: ChapterId};
const NODES: Node[] = [
  {lane: 0, x: X.a, col: 'cam', title: 'IP cameras ×3', sub: 'PoE · RTSP', module: 'camera'},
  {lane: 0, x: X.th, col: 'th', title: 'Thermal sensor', sub: 'MLX90642 · 32 × 24', module: 'thermal'},
  {lane: 0, x: X.ops, w: 314, col: 'ops', title: 'Rack and wiring', sub: 'ROCK · router · disk', module: 'hardware'},
  {lane: 1, x: X.a, col: 'cam', title: 'recorder.py ×3', sub: '60 s RAM buffer'},
  {lane: 1, x: X.b, col: 'cam', title: 'webview.py ×3', sub: 'live view · clips'},
  {lane: 1, x: X.ops, w: 314, col: 'ops', title: 'Health checks', sub: 'network · apps'},
  {lane: 2, x: X.b, col: 'cam', title: 'Camera flow', sub: 'status · events'},
  {lane: 2, x: X.th, col: 'th', title: 'Thermal flow', sub: 'live · stored'},
  {lane: 2, x: X.others, w: 290, col: 'others', title: card('overview', 'other-teams-node').label, sub: MAP.others},
  {lane: 3, x: X.a, col: 'cam', title: 'Event clips', sub: 'MP4 + JSON · disk'},
  {lane: 3, x: X.ops, w: 314, col: 'ops', title: 'Backups · 04:00', sub: 'database + flows'},
  {lane: 4, x: X.a, col: 'cam', title: 'Recorder pages', sub: 'one per camera'},
  {lane: 4, x: X.b, col: 'cam', title: 'Camera console', sub: 'timeline · clips', module: 'end-to-end'},
  {lane: 4, x: X.th, col: 'th', title: 'Thermal pages', sub: 'live heatmap'},
  {lane: 4, x: X.ops, w: 314, col: 'ops', title: 'Maintainers', sub: 'SSH · Tailscale'},
];

/** MongoDB is drawn once, wide: the camera and thermal flows both write into it. */
const DB = {x: X.b, y: nodeY(3) - 8, w: 860, h: 104, lane: 3};

/** Straight flows: [column, x1, y1, x2, y2, lane they arrive in]. */
const EDGES: [Column, number, number, number, number, number][] = [
  ['cam', 450, nodeY(0) + NODE_H, 450, nodeY(1), 1],
  ['cam', 580, nodeY(1) + 44, 610, nodeY(1) + 44, 1],
  ['cam', 740, nodeY(1) + NODE_H, 740, nodeY(2), 2],
  ['cam', 450, nodeY(1) + NODE_H, 450, nodeY(3), 3],
  ['cam', 740, nodeY(2) + NODE_H, 740, DB.y, 3],
  ['cam', 450, nodeY(3) + NODE_H, 450, nodeY(4), 4],
  ['cam', 740, DB.y + DB.h, 740, nodeY(4), 4],
  ['th', 1040, nodeY(0) + NODE_H, 1040, nodeY(2), 2],
  ['th', 1040, nodeY(2) + NODE_H, 1040, DB.y, 3],
  ['th', 1040, DB.y + DB.h, 1040, nodeY(4), 4],
  ['ops', DB.x + DB.w, DB.y + 52, X.ops, DB.y + 52, 3],
];

/** Where a module sits on the map; the chapter transition zooms into this box. */
export const moduleBox = (id: ChapterId) => {
  if (id === 'server') return {x: DB.x, y: DB.y, w: DB.w, h: DB.h};
  const node = NODES.find((n) => n.module === id)!;
  return {x: node.x, y: nodeY(node.lane), w: node.w ?? 260, h: NODE_H};
};

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

export const SystemMap: React.FC<{
  /** 0–5: how many lanes are lit, top to bottom. */
  reveal?: number;
  /** 0–1: the travelling dots. */
  flow?: number;
  /** 0–1: the module chips. */
  tags?: number;
  /** The module that turns chartreuse, and how far (0–1). */
  active?: ChapterId;
  activeAmount?: number;
}> = ({reveal = 5, flow = 1, tags = 1, active, activeAmount = 0}) => {
  const frame = useCurrentFrame();
  const lit = (lane: number) => clamp01(reveal - lane);
  const frameIn = clamp01(reveal * 2 + 0.0001 > 0 ? 1 : 0);

  const tag = (id: ChapterId) => {
    const box = moduleBox(id);
    const on = id === active ? activeAmount : 0;
    const text = `${chapter(id).number} ${MODULE_SHORT[id]}`;
    const w = text.length * 14.5 + 28;
    // On the wide MongoDB bar the chip sits between two incoming flows.
    const x = id === 'server' ? box.x + 205 : box.x + 14;
    return (
      <g key={id} opacity={tags}>
        <rect
          x={x}
          y={box.y - 30}
          width={w}
          height={38}
          rx={8}
          fill={interpolateColors(on, [0, 1], [C.bg, C.green])}
          stroke={interpolateColors(on, [0, 1], ['rgba(242,245,247,0.5)', C.green])}
          strokeWidth={1.5}
        />
        <text x={x + 14} y={box.y - 3} fontFamily={mono} fontWeight={500} fontSize={24} fill={interpolateColors(on, [0, 1], [C.text, C.bg])}>
          {text}
        </text>
      </g>
    );
  };

  const outline = (id: ChapterId | undefined, column: Column, amount: number) => ({
    stroke: id && id === active ? interpolateColors(activeAmount, [0, 1], [STROKE[column], C.green]) : STROKE[column],
    strokeOpacity: 0.3 + 0.5 * amount,
    strokeWidth: id && id === active ? 1.5 + activeAmount : 1.5,
  });

  return (
    <svg width={WIDTH} height={HEIGHT} viewBox={`0 0 ${WIDTH} ${HEIGHT}`} style={{position: 'absolute', opacity: frameIn}}>
      {MAP.lanes.map(([title, sub], lane) => (
        <g key={title}>
          {lane % 2 === 0 ? <rect x={72} y={LANE_Y + lane * LANE_H} width={WIDTH - 144} height={LANE_H} fill={C.panel} opacity={0.55} /> : null}
          <line x1={72} x2={WIDTH - 72} y1={LANE_Y + lane * LANE_H} y2={LANE_Y + lane * LANE_H} stroke={C.hairline} />
          <g opacity={0.35 + 0.65 * lit(lane)}>
            <text x={96} y={LANE_Y + lane * LANE_H + 64} fontFamily={display} fontWeight={700} fontSize={26} fill={C.text}>
              {title}
            </text>
            <text x={96} y={LANE_Y + lane * LANE_H + 98} fontFamily={display} fontWeight={500} fontSize={24} fill={C.dim}>
              {sub}
            </text>
          </g>
        </g>
      ))}
      <line x1={72} x2={WIDTH - 72} y1={LANE_Y + 5 * LANE_H} y2={LANE_Y + 5 * LANE_H} stroke={C.hairline} />

      {(Object.entries(MAP.columns) as [Column, string][]).map(([column, label]) => (
        <text
          key={column}
          x={column === 'cam' ? X.a : X[column]}
          y={128}
          fontFamily={mono}
          fontWeight={500}
          fontSize={24}
          letterSpacing="0.08em"
          fill={STROKE[column]}
          opacity={0.4 + 0.6 * lit(0)}
        >
          {label.toUpperCase()}
        </text>
      ))}

      {EDGES.map(([column, x1, y1, x2, y2, lane], i) => {
        const drawn = clamp01((reveal - (lane - 0.7)) / 0.7);
        const length = Math.hypot(x2 - x1, y2 - y1);
        const [ux, uy] = [(x2 - x1) / length, (y2 - y1) / length];
        const dots = length < 60 ? 0 : Math.max(1, Math.round(length / 110));
        return (
          <g key={i} opacity={drawn > 0 ? 1 : 0}>
            <line
              x1={x1}
              y1={y1}
              x2={x1 + ux * (length - 3) * drawn}
              y2={y1 + uy * (length - 3) * drawn}
              stroke={STROKE[column]}
              strokeOpacity={0.55}
              strokeWidth={2}
            />
            <path
              d={`M${x2} ${y2} L${x2 - ux * 11 - uy * 6} ${y2 - uy * 11 + ux * 6} L${x2 - ux * 11 + uy * 6} ${y2 - uy * 11 - ux * 6} Z`}
              fill={STROKE[column]}
              opacity={0.8 * clamp01(drawn * 4 - 3)}
            />
            {Array.from({length: dots}, (_, k) => {
              const p = ((frame * 2.4 + (k * length) / dots + i * 17) % length) / length;
              return (
                <circle
                  key={k}
                  cx={x1 + ux * length * p}
                  cy={y1 + uy * length * p}
                  r={4.5}
                  fill={column === 'th' ? C.orange : column === 'cam' ? C.cyan : C.dim}
                  opacity={flow * clamp01(drawn * 4 - 3) * Math.sin(Math.PI * p) ** 0.6}
                />
              );
            })}
          </g>
        );
      })}

      <g opacity={0.16 + 0.84 * lit(DB.lane)}>
        <rect x={DB.x} y={DB.y} width={DB.w} height={DB.h} rx={14} fill={C.panel} {...outline('server', 'cam', lit(DB.lane))} />
        <text x={DB.x + 20} y={DB.y + 38} fontFamily={display} fontWeight={700} fontSize={26} fill={C.text}>
          {MAP.db[0]}
        </text>
        <text x={DB.x + DB.w - 20} y={DB.y + 38} textAnchor="end" fontFamily={display} fontWeight={500} fontSize={24} fill={C.dim}>
          {MAP.db[1]}
        </text>
        {MAP.chips.map((chip, i) => {
          const x = [X.b, X.th][i] + 20;
          return (
            <g key={chip}>
              <rect x={x} y={DB.y + 52} width={chip.length * 14.5 + 24} height={38} rx={8} fill={C.bg} stroke={[C.cyan, C.orange][i]} strokeOpacity={0.5} />
              <text x={x + 12} y={DB.y + 79} fontFamily={mono} fontSize={24} fill={C.text}>
                {chip}
              </text>
            </g>
          );
        })}
      </g>

      {NODES.map((node) => {
        const y = nodeY(node.lane);
        const amount = lit(node.lane);
        return (
          <g key={node.title} opacity={0.16 + 0.84 * amount}>
            <rect x={node.x} y={y} width={node.w ?? 260} height={NODE_H} rx={14} fill={C.panel} {...outline(node.module, node.col, amount)} />
            <text x={node.x + 18} y={y + 38} fontFamily={display} fontWeight={700} fontSize={26} fill={C.text}>
              {node.title}
            </text>
            <text x={node.x + 18} y={y + 70} fontFamily={display} fontWeight={500} fontSize={24} fill={C.dim}>
              {node.sub}
            </text>
          </g>
        );
      })}

      {MODULES.map(tag)}
      {/* The end-to-end chapter has no place of its own on the map: its chip shows only while it is the one being opened. */}
      {active === 'end-to-end' ? tag(active) : null}
    </svg>
  );
};
