// Self-check, run by `npm run check`: film length, and every caption readable for as long as copy.json asks.
import {readFileSync} from 'node:fs';
import {MUSIC, SFX, TARGET_LUFS, musicPasses} from './audio.ts';
import {BEATS, CAPTIONS, FPS, SCENE_ORDER, TOTAL_FRAMES, captionWindows} from './timing.ts';

const must = (ok: boolean, message: string): void => {
  if (!ok) throw new Error(message);
};

type Scene = {id: string; captions: {text: string; minSeconds: number}[]};
const scenes: Scene[] = JSON.parse(readFileSync(new URL('../copy/copy.json', import.meta.url), 'utf8')).scenes;

const seconds = TOTAL_FRAMES / FPS;
must(seconds >= 285 && seconds <= 315, `Film is ${seconds.toFixed(1)} s; it must be 4:45–5:15. Change BEATS in timing.ts.`);

const short: string[] = [];
for (const id of SCENE_ORDER) {
  const scene = scenes.find((s) => s.id === id);
  if (!scene) throw new Error(`copy.json has no scene "${id}"`);
  must(new Set(CAPTIONS[id].map(([index]) => index)).size === CAPTIONS[id].length, `${id}: a caption is scheduled twice`);
  for (const {index, from, to} of captionWindows(id)) {
    const caption: Scene['captions'][number] | undefined = scene.captions[index];
    if (!caption) throw new Error(`${id}: CAPTIONS in timing.ts points at caption #${index}, which copy.json does not have`);
    const lines = caption.text.split('\n');
    must(lines.length <= 2, `${id} caption #${index} has ${lines.length} lines; the limit is 2`);
    const shown = (to - from) / FPS;
    const words = caption.text.split(/\s+/).length;
    const needed = Math.max(caption.minSeconds, words / 2.5);
    if (shown < needed - 0.01) short.push(`${id} caption #${index}: on screen ${shown.toFixed(1)} s, needs ${needed.toFixed(1)} s`);
  }
}
must(short.length === 0, `Captions too short. Move the next caption later or lengthen the beat in timing.ts.\n${short.join('\n')}`);
for (const [name, effect] of Object.entries(SFX)) {
  must(effect.peak < TARGET_LUFS, `Sound effect "${name}" peaks at ${effect.peak} dBFS; it must stay below the music bed (${TARGET_LUFS}). Lower SFX.${name}.peak in audio.ts.`);
}
for (const [shot, frames] of Object.entries(BEATS['cold-open'])) {
  must(frames >= FPS, `Cold-open shot "${shot}" is ${frames} frames; MUSIC.coldOpenCuts in audio.ts must rise by at least a second per shot.`);
}
// A track shorter than the film: every pass starts on a bar line and overlaps the one before by the crossfade.
{
  const bar = (60 / MUSIC.bpm) * MUSIC.beatsPerBar;
  const passes = musicPasses(MUSIC.firstDownbeat + 61, seconds);
  must(passes.length > 1 && passes[0].at === 0, 'musicPasses: a short track must loop, starting at 0');
  passes.slice(1).forEach((pass, i) => {
    const bars = (pass.at + MUSIC.startAt - MUSIC.firstDownbeat) / bar;
    must(Math.abs(bars - Math.round(bars)) < 1e-6, `musicPasses: pass ${i + 1} starts off the bar line`);
    const before = passes[i];
    must(Math.abs(before.at + before.length - pass.at - MUSIC.loopCrossfade) < 1e-6, `musicPasses: pass ${i + 1} does not overlap by the crossfade`);
  });
  const last = passes[passes.length - 1];
  must(last.at + last.length - MUSIC.loopCrossfade >= seconds, 'musicPasses: the film is not covered');
  must(musicPasses(MUSIC.startAt + seconds + 1, seconds).length === 1, 'musicPasses: a long track must play once');
}
if (MUSIC.endAt) {
  const lands = MUSIC.startAt + seconds;
  must(
    Math.abs(lands - MUSIC.endAt) <= 0.25,
    `The film ends ${lands.toFixed(2)} s into the music; it must end at ${MUSIC.endAt} s (MUSIC.endAt in audio.ts). Change BEATS in timing.ts by ${((MUSIC.endAt - lands) * FPS).toFixed(0)} frames.`,
  );
}
console.log(`check ok: ${TOTAL_FRAMES} frames, ${Math.floor(seconds / 60)}:${(seconds % 60).toFixed(1).padStart(4, '0')}`);
