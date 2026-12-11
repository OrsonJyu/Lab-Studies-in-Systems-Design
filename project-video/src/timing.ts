// Every duration in the film lives here. Plain data only: render.mjs, stills.mjs and check.ts import it from Node.
import {MUSIC, beatTime} from './audio.ts';

export const FPS = 30;
export const WIDTH = 1920;
export const HEIGHT = 1080;
/** 0.4 s crossfade, used between beats inside a scene and between scenes. */
export const XFADE = 12;
/** The navigator intro that opens every chapter (map, zoom, chapter card). */
export const INTRO = 84;

/** The cold open's three hard cuts land on beats of the music (MUSIC.coldOpenCuts in audio.ts). */
const [cut1, cut2, cut3] = MUSIC.coldOpenCuts.map((beat) => Math.round(beatTime(beat) * FPS));

/** Beats per scene, in frames. Change a number here and everything else follows. */
export const BEATS = {
  'cold-open': {night: cut1, thermal: cut2 - cut1, rock: cut3 - cut2},
  title: {title: 168},
  overview: {map: 630},
  'how-to-use': {console: 792, thermalPage: 150, hiding: 180},
  hardware: {intro: INTRO, cards: 150, rock: 222, router: 180, wifi: 345},
  camera: {intro: INTRO, pipeline: 615, toy: 300, night: 210, metrics: 204, flicker: 204, recap: 150},
  thermal: {intro: INTRO, hand: 177, path: 360, history: 315},
  server: {intro: INTRO, mongo: 309, nodered: 135, hiding: 120, backup: 330, heat: 336},
  verification: {trace: 495, overnight: 525, history: 372, tests: 180},
  'open-issues': {lines: 285},
  ending: {credits: 270},
} as const;

export type SceneId = keyof typeof BEATS;
export const SCENE_ORDER = Object.keys(BEATS) as SceneId[];

/** Scenes whose beats hard-cut on the beat instead of crossfading, and which hard-cut into the next scene. */
export const HARD_CUT: readonly SceneId[] = ['cold-open'];

const overlap = (id: SceneId) => (HARD_CUT.includes(id) ? 0 : XFADE);

export const beatStart = (id: SceneId, beat: string): number => {
  let at = 0;
  for (const [name, frames] of Object.entries(BEATS[id])) {
    if (name === beat) return at;
    at += frames - overlap(id);
  }
  throw new Error(`No beat "${beat}" in scene "${id}"`);
};

export const sceneFrames = (id: SceneId): number => {
  const beats = Object.values(BEATS[id]);
  return beats.reduce((sum, frames) => sum + frames, 0) - overlap(id) * (beats.length - 1);
};

/** First frame of a scene in the finished film. */
export const sceneStart = (id: SceneId): number => {
  let at = 0;
  for (const scene of SCENE_ORDER) {
    if (scene === id) return at;
    at += sceneFrames(scene) - overlap(scene);
  }
  throw new Error(`No scene "${id}"`);
};

export const TOTAL_FRAMES = sceneStart('ending') + sceneFrames('ending');

/**
 * When each caption shows: [index in copy.json, beat it belongs to, seconds after that beat starts, optional seconds on screen].
 * A caption stays until the next one, unless a length is given. check.ts fails if one is shorter than its minSeconds.
 */
export const CAPTIONS: {[K in SceneId]: readonly (readonly [number, keyof (typeof BEATS)[K] & string, number, number?])[]} = {
  // Caption 1 ("Hand standing in for the gecko.") is shown as the tag on the hand shots instead.
  // Comes in just after the first cut, with the music.
  'cold-open': [[0, 'night', 3.1]],
  // Caption 0 is the title itself.
  title: [[1, 'title', 2.6]],
  overview: [
    [0, 'map', 0.4],
    [1, 'map', 5.1],
    [2, 'map', 9.8],
    [3, 'map', 15.2],
  ],
  'how-to-use': [
    [0, 'console', 0.3],
    [1, 'console', 6.0],
    [2, 'console', 10.7],
    [3, 'console', 15.9],
    [4, 'console', 20.6],
    [5, 'thermalPage', 0.5],
    [6, 'hiding', 0.3],
  ],
  hardware: [
    [0, 'rock', 0.3],
    [1, 'rock', 6.1],
    [2, 'wifi', 0.3],
    [3, 'wifi', 6.0],
  ],
  // Order follows the pictures: pipeline, toy gecko, night clip, numbers, flicker, services.
  camera: [
    [0, 'pipeline', 0.4],
    [1, 'pipeline', 5.6],
    [2, 'pipeline', 10.8],
    [3, 'pipeline', 16.0],
    [6, 'toy', 0.4],
    [7, 'toy', 5.1],
    [5, 'night', 0.4],
    [4, 'metrics', 0.4],
    [8, 'flicker', 0.4],
    [9, 'recap', 0.4],
  ],
  thermal: [
    [2, 'hand', 0.4],
    [0, 'path', 0.3],
    [1, 'path', 5.6],
    [3, 'history', 0.3],
    [4, 'history', 5.6],
  ],
  server: [
    [0, 'mongo', 0.4],
    [2, 'mongo', 4.7],
    [1, 'nodered', 0.4],
    [3, 'backup', 0.3],
    [4, 'backup', 4.6],
    [5, 'heat', 0.3],
    [6, 'heat', 5.6],
  ],
  verification: [
    [0, 'trace', 0.5],
    [1, 'trace', 6.3],
    [2, 'trace', 11.6],
    [3, 'overnight', 0.4],
    [4, 'overnight', 6.7],
    [5, 'overnight', 13.0],
    [6, 'history', 0.4],
    [7, 'history', 7.0],
    [8, 'tests', 0.4],
  ],
  // The three lines on screen are the copy; a caption underneath would repeat them.
  'open-issues': [],
  // "Thank you." and the title are set as display type.
  ending: [],
};

/** Caption windows in scene frames. */
export const captionWindows = (id: SceneId): {index: number; from: number; to: number}[] => {
  const cues = CAPTIONS[id] as readonly (readonly [number, string, number, number?])[];
  const starts = cues.map(([, beat, at]) => beatStart(id, beat) + Math.round(at * FPS));
  return cues.map(([index, , , seconds], i) => ({
    index,
    from: starts[i],
    to: seconds ? starts[i] + Math.round(seconds * FPS) : (starts[i + 1] ?? sceneFrames(id) - XFADE + 6) - 6,
  }));
};
