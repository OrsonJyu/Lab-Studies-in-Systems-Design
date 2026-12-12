import React from 'react';
import {AbsoluteFill, Img, staticFile, useCurrentFrame} from 'remotion';
import {placeholder, type Card} from '../copy';
import {hasMedia, type Shot} from '../media';
import {C, M, display, enter, type} from '../theme';
import type {SceneId} from '../timing';
import {Compare, Metric, Panel} from './Cards';
import {Footage} from './Footage';
import {Placeholder} from './Placeholder';

// Every test in the film reads the same way: the evidence (left), then its one result card (right). The caption says what was tested.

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
 * One test shot: the evidence, and beside it at most one result card, which arrives at `resultAt`.
 * `tone` says how the result reads: a pass (chartreuse) or the overheating alarm (orange).
 */
export const Test: React.FC<{evidence: React.ReactNode; result?: Card; resultAt?: number; tone?: 'pass' | 'alert'}> = ({evidence, result, resultAt = 0, tone}) => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill style={{backgroundColor: C.bg}}>
      <div style={{position: 'absolute', ...SLOT, ...enter(frame, 0)}}>{evidence}</div>
      {result ? (
        <div style={{position: 'absolute', ...COLUMN}}>
          <Result card={result} at={resultAt} color={tone === 'pass' ? C.green : tone === 'alert' ? C.orange : C.text} />
        </div>
      ) : null}
    </AbsoluteFill>
  );
};

/** One picture on its own, centred and clear of the captions: for a shot that shows a single thing and no result card. */
export const Stage: React.FC<{children: React.ReactNode}> = ({children}) => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill style={{backgroundColor: C.bg}}>
      <div style={{position: 'absolute', left: 320, top: 150, width: 1280, height: 720, ...enter(frame, 0)}}>{children}</div>
    </AbsoluteFill>
  );
};
