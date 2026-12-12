// Renders stills for review: one per scene (default), one per beat (--beats), or the frames you list.
//   npm run stills            npm run stills -- --beats            npm run stills -- 120 4000
import {mkdirSync} from 'node:fs';
import path from 'node:path';
import {bundle} from '@remotion/bundler';
import {renderStill, selectComposition} from '@remotion/renderer';
import {BEATS, SCENE_ORDER, beatStart, sceneFrames, sceneStart} from './src/timing.ts';

const args = process.argv.slice(2);
const shots = [];
if (args.some((a) => /^\d+$/.test(a))) {
  for (const a of args.filter((a) => /^\d+$/.test(a))) shots.push({name: `frame-${a.padStart(5, '0')}`, frame: Number(a)});
} else if (args.includes('--beats')) {
  SCENE_ORDER.forEach((id, i) => {
    for (const [beat, frames] of Object.entries(BEATS[id])) {
      // Late in the beat, so entrances have finished.
      shots.push({name: `${String(i).padStart(2, '0')}-${id}-${beat}`, frame: sceneStart(id) + beatStart(id, beat) + Math.round(frames * 0.8)});
    }
  });
} else {
  SCENE_ORDER.forEach((id, i) => shots.push({name: `${String(i).padStart(2, '0')}-${id}`, frame: sceneStart(id) + Math.round(sceneFrames(id) * 0.6)}));
}

const out = path.resolve('tmp/stills');
mkdirSync(out, {recursive: true});
const serveUrl = await bundle({entryPoint: path.resolve('src/index.ts')});
const composition = await selectComposition({serveUrl, id: 'GeckoDemo'});
for (const {name, frame} of shots) {
  await renderStill({composition, serveUrl, frame, output: path.join(out, `${name}.jpg`), imageFormat: 'jpeg', jpegQuality: 88});
  console.log(`${name}.jpg  frame ${frame}`);
}
process.exit(0);
