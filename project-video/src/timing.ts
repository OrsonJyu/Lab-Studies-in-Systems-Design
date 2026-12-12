// Every duration in the film lives here. Plain data and arithmetic only: stills.mjs and check.ts import it from Node.
import {MUSIC, beatTime} from './audio.ts';

export const FPS = 30;
export const WIDTH = 1920;
export const HEIGHT = 1080;
/** 0.4 s crossfade, used between beats inside a scene and between scenes. */
export const XFADE = 12;
/** The card that opens every chapter: its title and its agenda, read in one go. */
export const CHAPTER = 120;

/** The cold open's three hard cuts land on beats of the music (MUSIC.coldOpenCuts in audio.ts). */
const [cut1, cut2, cut3] = MUSIC.coldOpenCuts.map((beat) => Math.round(beatTime(beat) * FPS));

/**
 * Beats per scene, in frames. Change a number here and everything else follows. One beat is one shot: a scene never
 * changes its picture inside a beat, so the cuts of the film can be read off this table.
 * A beat gives its captions 12 frames less than its length (the crossfade into the next beat); check.ts says
 * when a part's captions need more than its beats give, when the film no longer ends where the music does, and when
 * the cutting gets too fast (a beat under MIN_BEAT, or more than MAX_CUTS cuts in any CUT_WINDOW).
 */
export const BEATS = {
  'cold-open': {gecko: cut1, thermal: cut2 - cut1, rock: cut3 - cut2},
  title: {title: 132},
  overview: {map: 396, agenda: 105},
  'how-to-use': {console: 708, thermal: 180},
  hardware: {intro: CHAPTER, rock: 186, rack: 180, wifiSetup: 180, wifiProblem: 264, wifiFix: 168},
  camera: {
    intro: CHAPTER,
    pipeline: 198,
    buffer: 168,
    detects: 240,
    latency: 252,
    preRoll: 156,
    preRollReal: 156,
    firstRun: 219,
    thirdRound: 252,
    flickerBefore: 132,
    flickerAfter: 132,
    dayNight: 288,
    unitTests: 162,
  },
  thermal: {intro: CHAPTER, path: 264, readTime: 336, hand: 136, historyQuery: 252, historyPlay: 168},
  server: {intro: CHAPTER, services: 198, liveWrites: 252, backupResult: 132, backupTimer: 156, heat: 264},
  'end-to-end': {intro: CHAPTER, split: 330, record: 183},
  'open-issues': {lines: 204},
  ending: {credits: 173},
} as const;

/**
 * The console walk-through is one shot. These are the frames, counted from its start, at which each of its steps
 * begins: HowToUse.tsx plays its takes to them and the captions below are pinned to them.
 */
export const CONSOLE_STEPS = [0, 114, 234, 354, 474, 582] as const;

/** Pacing (owner, v4): no shot shorter than 3.5 s, and no more than three cuts in any 15 s. The cold open's beat cuts are exempt. */
export const MIN_BEAT = 105;
export const MAX_CUTS = 3;
export const CUT_WINDOW = 450;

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


type BeatOf<K extends SceneId> = keyof (typeof BEATS)[K] & string;

/**
 * Which agenda entry (copy.json) each beat shows. A part's captions run across its beats. Beats left out (the chapter card) belong to no part.
 */
export const PARTS: {[K in SceneId]?: {[B in BeatOf<K>]?: string}} = {
  hardware: {rock: 'rack', rack: 'rack', wifiSetup: 'wifi-test', wifiProblem: 'wifi-test', wifiFix: 'wifi-test'},
  camera: {
    pipeline: 'records',
    buffer: 'records',
    detects: 'detects',
    latency: 'latency',
    preRoll: 'pre-roll',
    preRollReal: 'pre-roll',
    firstRun: 'false-triggers',
    thirdRound: 'false-triggers',
    flickerBefore: 'flicker',
    flickerAfter: 'flicker',
    dayNight: 'day-night',
    unitTests: 'unit-tests',
  },
  thermal: {path: 'pipeline', readTime: 'read-time', hand: 'hand-test', historyQuery: 'history-query', historyPlay: 'history-query'},
  server: {
    services: 'services',
    liveWrites: 'live-writes',
    backupResult: 'backup-restore',
    backupTimer: 'backup-restore',
    heat: 'overheating',
  },
  'end-to-end': {split: 'live', record: 'database'},
};

export const partOf = (id: SceneId, beat: string): string | undefined => (PARTS[id] as Record<string, string> | undefined)?.[beat];

/**
 * Captions that must start with a beat: caption id → [beat, seconds after it starts]. Every other caption follows
 * the one before it, sharing out the time of its part (or of the scene, where there are no parts).
 */
export const PINS: {[K in SceneId]?: Record<string, readonly [BeatOf<K>, number]>} = {
  // With the first cut and the music.
  'cold-open': {hook: ['gecko', 3.1]},
  // After the title has finished arriving.
  title: {tagline: ['title', 1.6]},
  // Where a part has one caption per shot, each caption comes on with its shot.
  'how-to-use': {
    'pick-camera': ['console', CONSOLE_STEPS[1] / FPS],
    'board-strip': ['console', CONSOLE_STEPS[2] / FPS],
    'read-timeline': ['console', CONSOLE_STEPS[3] / FPS],
    'open-clip': ['console', CONSOLE_STEPS[4] / FPS],
    'all-clips': ['console', CONSOLE_STEPS[5] / FPS],
    'open-thermal': ['thermal', 0.2],
  },
  // The Wi-Fi story: the symptom, then the suspected cause in the same shot, then the fix.
  hardware: {'rack-2': ['rack', 0.2], 'wifi-test-2': ['wifiProblem', 0.2], 'wifi-test-3': ['wifiProblem', 4.2], 'wifi-test-4': ['wifiFix', 0.2]},
  camera: {'records-2': ['buffer', 0.2], 'pre-roll-3': ['preRollReal', 0.2], 'false-triggers-3': ['thirdRound', 0.2], 'flicker-2': ['flickerAfter', 0.2]},
  thermal: {'history-query-3': ['historyPlay', 0.2]},
  server: {'backup-restore-3': ['backupTimer', 0.2]},
  // With the third stretch of the side-by-side shot, where the clip opens.
  'end-to-end': {'clip-2': ['split', 7]},
};

/** Captions a scene sets itself (as a title, a tag or a list), so they never show as captions: their ids, or all of them. */
export const DISPLAYED: {[K in SceneId]?: readonly string[] | 'all'} = {
  'cold-open': ['stand-in'],
  title: ['project-title'],
  'open-issues': 'all',
  ending: 'all',
};

export type CaptionCopy = {id: string; part: string | null; text: string; minSeconds: number};

/** Frames a caption has to stay up: what the copy asks for, and never faster than 2.5 words a second. */
export const captionFrames = (caption: CaptionCopy) => Math.round(Math.max(caption.minSeconds, caption.text.split(/\s+/).length / 2.5) * FPS);

/** When each caption is on, in scene frames. */
export const captionWindows = (id: SceneId, captions: CaptionCopy[]): {id: string; from: number; to: number}[] => {
  const beats = Object.keys(BEATS[id]);
  // Captions change over in the middle of the crossfade between two beats.
  const mid = overlap(id) / 2;
  const end = (beat: string) => beatStart(id, beat) + (BEATS[id] as Record<string, number>)[beat] - mid;
  const set = DISPLAYED[id];
  const shown = captions.filter((caption) => set !== 'all' && !set?.includes(caption.id));
  // Runs of captions that share out one stretch of time: a new run starts with each part and at each pinned caption.
  const runs: {from: number; to: number; captions: CaptionCopy[]}[] = [];
  shown.forEach((caption, i) => {
    const pin = (PINS[id] as Record<string, readonly [string, number]> | undefined)?.[caption.id];
    // Without parts, a scene's captions share all its beats but the agenda card, which is read on its own.
    const mine = beats.filter((beat) => (PARTS[id] ? partOf(id, beat) === caption.part : beat !== 'agenda'));
    if (!mine.length) throw new Error(`${id}: caption "${caption.id}" belongs to part "${caption.part}", which no beat in PARTS (timing.ts) shows`);
    if (!pin && i > 0 && shown[i - 1].part === caption.part) return void runs[runs.length - 1].captions.push(caption);
    const from = pin ? beatStart(id, pin[0]) + Math.round(pin[1] * FPS) : beatStart(id, mine[0]) + mid;
    const last = runs[runs.length - 1];
    if (last && last.to > from) last.to = from;
    runs.push({from, to: end(mine[mine.length - 1]), captions: [caption]});
  });
  return runs.flatMap((run) => {
    const need = run.captions.map(captionFrames);
    const scale = (run.to - run.from) / need.reduce((sum, n) => sum + n, 0);
    let at = run.from;
    return run.captions.map((caption, i) => {
      const from = Math.round(at);
      at += need[i] * scale;
      return {id: caption.id, from, to: Math.round(at)};
    });
  });
};
