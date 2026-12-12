import React from 'react';
import {AbsoluteFill, Img, staticFile, useCurrentFrame} from 'remotion';
import {card, cards, placeholder, type Card} from '../copy';
import {hasMedia, type Shot} from '../media';
import {C, M, display, enter, type} from '../theme';
import type {SceneId} from '../timing';
import {Compare, Metric, Panel} from './Cards';
import {Footage} from './Footage';
import {Placeholder} from './Placeholder';

// Every test in the film reads the same way: what was tested (right, top), the evidence (left), the result (right, below).

/** Where the evidence plays. */
const SLOT = {left: M, top: 150, width: 1056, height: 594};
const COLUMN = {left: SLOT.left + SLOT.width + 48, top: SLOT.top, width: 1920 - M - (SLOT.left + SLOT.width + 48)};

const frameStyle: React.CSSProperties = {position: 'relative', overflow: 'hidden', borderRadius: 24, border: `1px solid ${C.hairline}`, backgroundColor: C.panel};

/** A landscape clip filling the evidence slot. */
export const Clip: React.FC<{shot: Shot; push?: number}> = ({shot, push = 0.03}) => (
  <div style={{...frameStyle, width: '100%', height: '100%'}}>
    <Footage shot={shot} push={push} compact />
  </div>
);

/**
 * A photo in the evidence slot, whole by default. `fill` lets it cover the slot; `crop` shows one rectangle of it
 * (in the photo's own pixels, with the photo's width) at the slot's full height, and nothing outside that rectangle.
 */
export const Photo: React.FC<{src: string; fill?: boolean; crop?: {rect: readonly [number, number, number, number]; width: number}}> = ({src, fill, crop}) => {
  if (!hasMedia(src)) return <Placeholder compact what={`Missing file: public/${src}`} />;
  if (!crop) {
    return (
      <div style={{...frameStyle, width: '100%', height: '100%'}}>
        <Img src={staticFile(src)} style={{width: '100%', height: '100%', objectFit: fill ? 'cover' : 'contain'}} />
      </div>
    );
  }
  const [x, y, w, h] = crop.rect;
  const k = SLOT.height / h;
  return (
    <div style={{...frameStyle, width: w * k, height: SLOT.height, margin: '0 auto'}}>
      <Img src={staticFile(src)} style={{position: 'absolute', width: crop.width * k, left: -x * k, top: -y * k}} />
    </div>
  );
};

/** Read-only command output, set like the terminal recordings: the prompt in green, nothing retyped or trimmed. */
export const Terminal: React.FC<{lines: readonly string[]}> = ({lines}) => (
  <div style={{...frameStyle, ...type.mono, width: '100%', height: '100%', boxSizing: 'border-box', padding: '104px 40px 40px', fontSize: 26, lineHeight: 1.8, whiteSpace: 'pre'}}>
    {lines.map((line, i) => (
      <div key={i}>{line.startsWith('$ ') ? <><span style={{color: C.green}}>$</span>{line.slice(1)}</> : line}</div>
    ))}
  </div>
);

/** Portrait phone footage only ever appears like this: 9:16 cards side by side, never stretched across the frame. */
export const Portraits: React.FC<{shots: Shot[]; labels?: readonly string[]; height?: number}> = ({shots, labels, height = SLOT.height}) => {
  const frame = useCurrentFrame();
  return (
    <div style={{display: 'flex', justifyContent: 'center', gap: 28, height: '100%'}}>
      {shots.map((shot, i) => (
        <div key={shot.src + shot.from} style={{width: (height * 9) / 16, ...enter(frame, i * 6)}}>
          <div style={{...frameStyle, height}}>
            <Footage shot={shot} push={0.05} compact />
          </div>
          {labels ? <div style={{...type.body, fontWeight: 600, fontSize: 26, marginTop: 16, textAlign: 'center'}}>{labels[i]}</div> : null}
        </div>
      ))}
    </div>
  );
};

/**
 * A phone filming a laptop screen: shown small inside a framed card with its date, so nobody takes the old
 * interface on that screen for today's, and small enough that its (Chinese) labels cannot be read.
 */
export const Screen: React.FC<{shot: Shot; date: string; portrait?: boolean}> = ({shot, date, portrait}) => {
  const inner = portrait ? SLOT.height - 48 : 420;
  return (
    <div style={{...frameStyle, width: '100%', height: '100%', display: 'flex', justifyContent: 'center', alignItems: 'center'}}>
      {/* The slight blur is what finally makes the small labels on that screen unreadable. */}
      <div style={{position: 'relative', overflow: 'hidden', borderRadius: 12, height: inner, width: portrait ? (inner * 9) / 16 : (inner * 16) / 9, filter: portrait ? undefined : 'blur(1.5px)'}}>
        <Footage shot={shot} push={0} compact />
      </div>
      <div style={{position: 'absolute', left: 24, top: 24, padding: '8px 16px', borderRadius: 10, backgroundColor: 'rgba(8,13,16,0.82)', border: `1px solid ${C.hairline}`, fontFamily: display, fontWeight: 600, fontSize: 24, color: C.text}}>
        {date}
      </div>
    </div>
  );
};

/** The evidence slot of a test that has no clip yet: the copy's "<part>-evidence" placeholder. */
export const Needed: React.FC<{scene: SceneId; id: string}> = ({scene, id}) => {
  const needed = placeholder(scene, id);
  if (!needed) throw new Error(`copy.json: scene "${scene}" has no placeholder "${id}"`);
  return (
    <div style={{position: 'relative', width: '100%', height: '100%'}}>
      <Placeholder compact what={needed.what} spec={needed.spec} />
    </div>
  );
};

const Result: React.FC<{card: Card; at: number; color: string}> = ({card: result, at, color}) => {
  const frame = useCurrentFrame();
  if (result.kind === 'compare') return <Compare card={result} at={at} size={32} />;
  // Long values (a resolution and a frame rate) get smaller type so they stay on one line.
  if (result.kind === 'metric') return <Metric card={result} at={at} size={(result.value ?? '').length > 12 ? 40 : 60} color={color} />;
  return (
    <Panel style={{display: 'flex', flexDirection: 'column', gap: 12, ...enter(frame, at)}}>
      <div style={type.eyebrow}>{result.label}</div>
      <div style={{...type.title, fontSize: 40, lineHeight: 1.15}}>{result.note}</div>
    </Panel>
  );
};

/**
 * One test: the condition (the part's label cards), the evidence, then the result cards, which arrive at `resultAt`.
 * `pass` names the result that reads as a pass (chartreuse); `alert` the one that is the overheating alarm (orange).
 */
export const Test: React.FC<{
  scene: SceneId;
  part: string;
  evidence: React.ReactNode;
  results: string[];
  resultAt: number;
  conditions?: string[];
  pass?: string;
  alert?: string;
}> = ({scene, part, evidence, results, resultAt, conditions, pass, alert}) => {
  const frame = useCurrentFrame();
  const said = conditions ? conditions.map((id) => card(scene, id)) : cards(scene, 'label', part);
  return (
    <AbsoluteFill style={{backgroundColor: C.bg}}>
      <div style={{position: 'absolute', ...SLOT, ...enter(frame, 0)}}>{evidence}</div>
      <div style={{position: 'absolute', ...COLUMN, display: 'flex', flexDirection: 'column', gap: 24}}>
        {said.map((condition, i) => (
          <div key={condition.id} style={enter(frame, 4 + i * 6)}>
            <div style={{...type.body, fontWeight: 700, fontSize: 32}}>{condition.label}</div>
            <div style={{...type.body, fontSize: 26, color: C.dim, marginTop: 6}}>{condition.note}</div>
          </div>
        ))}
        {results.map((id, i) => (
          <Result key={id} card={card(scene, id)} at={resultAt + i * 8} color={id === pass ? C.green : id === alert ? C.orange : C.text} />
        ))}
      </div>
    </AbsoluteFill>
  );
};
