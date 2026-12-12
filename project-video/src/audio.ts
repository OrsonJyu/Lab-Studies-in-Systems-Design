// Everything about sound lives here. Plain data and arithmetic only: timing.ts and check.ts import it from Node.
//
// To swap the music: put the track in public/media/, set `file`, then fill in bpm, firstDownbeat, lufs, startAt and endAt,
// and empty `cuts` (they belong to this track).
// The cold open's cuts, the loop point and the mix level all follow from these numbers.
//
// The current track is cut from the team's Flow Music file; its last seconds (a generation fault) must stay out:
//   ffmpeg -i gecko-lab-telemetry-flowmusic.wav -vn -t 303.5 -c:a pcm_s16le public/media/gecko-lab-telemetry.wav

/** The whole mix is built around a music bed at this loudness; render.mjs trims the finished file to it. */
export const TARGET_LUFS = -16;

export const MUSIC = {
  file: 'media/gecko-lab-telemetry.wav',
  bpm: 104,
  /** Seconds into the file where bar 1, beat 1 falls. */
  firstDownbeat: 9.2,
  beatsPerBar: 4,
  /** Integrated loudness of the file: ffmpeg -i <file> -af loudnorm=print_format=json -f null -  (read input_i). */
  lufs: -15.02,
  /** Seconds into the file where the film starts. Here it skips most of the quiet swell before the first downbeat. */
  startAt: 6.2,
  /** Seconds into the file where the film's last frame must land (the end of the track's own tail); check.ts enforces it. 0 = no such point. */
  endAt: 302.5,
  /** How long that tail is. The track dies away by itself there, so the dip check in check.ts leaves it alone. */
  tail: 4,
  /**
   * Twice the track fades to nothing and starts again. Each of those is cut out: at file time `at` (a bar line, before
   * the level sags) the bed crossfades, over `cutBars` bars, to file time `to` (the downbeat the music comes back on).
   * The second `to` skips a false start: the file has 0.2 s of digital silence at 212.64 s.
   */
  cuts: [
    {at: 108.43, to: 115.36},
    {at: 198.47, to: 212.86},
  ],
  cutBars: 2,
  /** Cold open: the beats, counted from the first downbeat, on which shot 2, shot 3 and the title cut in. */
  coldOpenCuts: [0, 4, 8],
  /** A track shorter than the film repeats in whole phrases, joined by this crossfade on a bar line. */
  barsPerPhrase: 4,
  loopCrossfade: 2,
  fadeIn: 1,
  fadeOut: 2,
} as const;

/** Film time, in seconds, of a beat counted from the first downbeat. */
export const beatTime = (beat: number) => MUSIC.firstDownbeat - MUSIC.startAt + (beat * 60) / MUSIC.bpm;

export type Pass = {at: number; from: number; length: number; /** Crossfade into this pass, in seconds. */ cross: number};

/**
 * How the track covers the film, as passes over the file: {film time it starts, file time it starts from, length}.
 * With `cuts`, one pass per kept stretch. Without, one pass if the track is long enough, otherwise it repeats in whole
 * phrases. Every pass after the first starts on a bar line and overlaps the one before by its crossfade.
 */
export const musicPasses = (trackSeconds: number, filmSeconds: number, cuts: readonly {at: number; to: number}[] = MUSIC.cuts): Pass[] => {
  const bar = (60 / MUSIC.bpm) * MUSIC.beatsPerBar;
  if (cuts.length) {
    const cross = MUSIC.cutBars * bar;
    const passes: Pass[] = [];
    let [at, from] = [0, MUSIC.startAt as number];
    for (const cut of cuts) {
      passes.push({at, from, length: cut.at - from + cross, cross: passes.length ? cross : 0});
      at += cut.at - from;
      from = cut.to;
    }
    passes.push({at, from, length: filmSeconds - at, cross});
    if (from + filmSeconds - at > trackSeconds + 0.05) {
      throw new Error(`${MUSIC.file} is ${trackSeconds.toFixed(1)} s: with MUSIC.cuts it ends before the film does. Shorten BEATS in timing.ts.`);
    }
    return passes;
  }
  if (trackSeconds - MUSIC.startAt >= filmSeconds) return [{at: 0, from: MUSIC.startAt, length: filmSeconds, cross: 0}];
  const phrase = bar * MUSIC.barsPerPhrase;
  const loop = Math.floor((trackSeconds - MUSIC.firstDownbeat - MUSIC.loopCrossfade) / phrase) * phrase;
  if (loop <= 0) {
    throw new Error(`${MUSIC.file} is ${trackSeconds.toFixed(1)} s: too short to loop one ${MUSIC.barsPerPhrase}-bar phrase with a ${MUSIC.loopCrossfade} s crossfade.`);
  }
  const passes: Pass[] = [{at: 0, from: MUSIC.startAt, length: beatTime(0) + loop + MUSIC.loopCrossfade, cross: 0}];
  for (let at = beatTime(0) + loop; at < filmSeconds; at += loop) {
    passes.push({at, from: MUSIC.firstDownbeat, length: loop + MUSIC.loopCrossfade, cross: MUSIC.loopCrossfade});
  }
  return passes;
};

/** Seconds into the file that are playing as the film ends. */
export const musicEnd = (passes: Pass[], filmSeconds: number) => {
  const last = passes[passes.length - 1];
  return last.from + filmSeconds - last.at;
};

/** Equal-power fade: 0 → 1 as t goes 0 → 1. */
const fade = (t: number) => Math.sin((Math.min(1, Math.max(0, t)) * Math.PI) / 2);

/** Gain of pass `i` at film time `t` (seconds), before the bed level: its crossfades, and the film's own fade in and out. */
export const passGain = (passes: Pass[], i: number, t: number, filmSeconds: number) => {
  const [pass, next] = [passes[i], passes[i + 1]];
  return (
    (pass.cross ? fade((t - pass.at) / pass.cross) : 1) *
    (next ? fade((pass.at + pass.length - t) / next.cross) : 1) *
    Math.min(1, Math.max(0, t / MUSIC.fadeIn), Math.max(0, (filmSeconds - t) / MUSIC.fadeOut))
  );
};

/**
 * Sound effects, in public/media/sfx (not in git; sources and licences in AUDIO-CREDITS.md).
 * `peak` is the level the effect's loudest sample reaches in the mix, in dBFS; `filePeak` is that sample's level
 * with no gain applied (the mono Kenney files land about 3 dB under their own peak when spread to stereo).
 * Every effect peaks below the music bed (TARGET_LUFS); check.ts enforces it.
 */
export const SFX = {
  /** Chapter card, as it comes on. */
  whoosh: {file: 'media/sfx/mixkit-air-woosh-1489.wav', filePeak: -1.5, peak: -18},
  /** How-to-use, as the highlight lands on each area; end-to-end, at "Motion detected". */
  click: {file: 'media/sfx/kenney-click_001.ogg', filePeak: -4.4, peak: -21},
  /** Verification, while the hashes type on. */
  tick: {file: 'media/sfx/kenney-tick_001.ogg', filePeak: -3.0, peak: -25},
  /** Verification, as MATCH turns chartreuse. */
  confirm: {file: 'media/sfx/kenney-confirmation_001.ogg', filePeak: -3.9, peak: -19},
} as const;

export const dbToGain = (db: number) => 10 ** (db / 20);
