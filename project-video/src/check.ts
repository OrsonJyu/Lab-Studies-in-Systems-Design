// Self-check, run by `npm run check`: film length, and every caption readable for as long as copy.json asks.
import {readFileSync} from 'node:fs';
import {CAPTIONS, FPS, SCENE_ORDER, TOTAL_FRAMES, captionWindows} from './timing.ts';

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
console.log(`check ok: ${TOTAL_FRAMES} frames, ${Math.floor(seconds / 60)}:${(seconds % 60).toFixed(1).padStart(4, '0')}`);
