import {Easing, interpolate} from 'remotion';
import {loadFont as loadManrope} from '@remotion/google-fonts/Manrope';
import {loadFont as loadMono} from '@remotion/google-fonts/JetBrainsMono';

/** Outer margin. Spacing everywhere is a multiple of 8. */
export const M = 96;

export const C = {
  bg: '#080D10',
  panel: '#0F171C',
  hairline: 'rgba(255,255,255,0.08)',
  text: '#F2F5F7',
  dim: '#8A99A3',
  /** Diagram lines and data flow. */
  cyan: '#4FD1E8',
  /** Only the current chapter and PASS / MATCH states. */
  green: '#B6F25C',
  /** Only thermal and the overheating alert. */
  orange: '#FF7A3D',
} as const;

export const display = loadManrope('normal', {weights: ['500', '600', '700', '800'], subsets: ['latin']}).fontFamily;
export const mono = loadMono('normal', {weights: ['400', '500'], subsets: ['latin']}).fontFamily;

export const EASE = Easing.bezier(0.22, 1, 0.36, 1);

/** 0 → 1 ease-out starting at `from` and lasting `frames` (15 = 500 ms). */
export const ramp = (frame: number, from: number, frames = 15) =>
  interpolate(frame, [from, from + frames], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: EASE,
  });

export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

/** Fade and rise in: the one entrance used for text and cards. */
export const enter = (frame: number, from: number, frames = 15, rise = 16) => {
  const t = ramp(frame, from, frames);
  return {opacity: t, transform: `translateY(${(1 - t) * rise}px)`};
};

export const type = {
  /** Large display titles: tight tracking, line-height 1.0–1.1. */
  title: {fontFamily: display, fontWeight: 800, letterSpacing: '-0.025em', lineHeight: 1.05, color: C.text},
  body: {fontFamily: display, fontWeight: 500, color: C.text, lineHeight: 1.3},
  /** Small caps eyebrow above cards and values. Never below 24 px. */
  eyebrow: {
    fontFamily: mono,
    fontWeight: 500,
    fontSize: 24,
    letterSpacing: '0.08em',
    textTransform: 'uppercase',
    color: C.dim,
  },
  mono: {fontFamily: mono, fontWeight: 500, color: C.text},
} as const;
