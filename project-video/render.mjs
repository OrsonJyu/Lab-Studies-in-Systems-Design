// Renders the film and sets its loudness.  npm run render [-- <output.mp4>]
// Default output: the project file library, outcomes/final-demo-video/gecko-demo-v1.mp4.
import {execFileSync, spawnSync} from 'node:child_process';
import {mkdirSync} from 'node:fs';
import path from 'node:path';

const TARGET_LUFS = -16;
const out = path.resolve(process.argv[2] ?? '../library/outcomes/final-demo-video/gecko-demo-v1.mp4');
const raw = path.resolve('tmp/render.mp4');
mkdirSync(path.dirname(raw), {recursive: true});
mkdirSync(path.dirname(out), {recursive: true});

// SKIP_RENDER=1 reuses tmp/render.mp4 and only redoes the loudness pass.
if (!process.env.SKIP_RENDER) execFileSync('npx', ['remotion', 'render', 'src/index.ts', 'GeckoDemo', raw], {stdio: 'inherit'});

const loudness = (file) => {
  const {stderr} = spawnSync('ffmpeg', ['-nostdin', '-hide_banner', '-i', file, '-vn', '-af', 'loudnorm=print_format=json', '-f', 'null', '-'], {encoding: 'utf8'});
  const report = stderr.match(/\{[^{}]*"input_i"[^{}]*\}/);
  if (!report) throw new Error(`ffmpeg gave no loudness report for ${file}:\n${stderr.slice(-600)}`);
  return JSON.parse(report[0]);
};

// One fixed gain keeps the fades as rendered. A limiter then shaves only the few peaks above −1.5 dBFS,
// which leaves room for the AAC encode: the finished file must stay under −1 dBTP.
const before = loudness(raw);
const gain = TARGET_LUFS - Number(before.input_i);
execFileSync(
  'ffmpeg',
  ['-nostdin', '-hide_banner', '-loglevel', 'error', '-y', '-i', raw, '-c:v', 'copy', '-af', `volume=${gain.toFixed(2)}dB,alimiter=limit=0.841:attack=5:release=50:level=disabled`, '-c:a', 'aac', '-b:a', '256k', '-movflags', '+faststart', out],
  {stdio: 'inherit'},
);
const after = loudness(out);
console.log(`${out}\nloudness ${before.input_i} → ${after.input_i} LUFS (target ${TARGET_LUFS}), true peak ${after.input_tp} dBTP`);
if (Number(after.input_tp) > -1) throw new Error(`True peak is ${after.input_tp} dBTP; it must stay under −1. Lower the limiter's limit in render.mjs.`);
