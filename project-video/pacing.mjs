// Measures the pacing of a rendered film.  node pacing.mjs <film.mp4> [report.txt]
// A scene change is a frame whose ffmpeg scene score is above 0.06; frames within 0.5 s of a change count with it
// (a crossfade scores on several frames). The report gives the changes per 15 s and the shortest shots.
// It also counts movement inside a shot (a light switching, a handheld camera jolt), so it can read higher than the
// cut count `npm run check` computes. Each change is labelled a cut or not from the current timing.ts, so the labels
// are right only for a film rendered from this source.
import {spawnSync} from 'node:child_process';
import {writeFileSync} from 'node:fs';
import path from 'node:path';
import {BEATS, FPS, SCENE_ORDER, beatStart, sceneStart} from './src/timing.ts';

const [film, out] = process.argv.slice(2);
if (!film) throw new Error('Usage: node pacing.mjs <film.mp4> [report.txt]');
const WINDOW = 15;
const MERGE = 0.5;

const {stderr} = spawnSync('ffmpeg', ['-nostdin', '-hide_banner', '-i', film, '-an', '-vf', "select='gt(scene,0.06)',showinfo", '-f', 'null', '-'], {encoding: 'utf8', maxBuffer: 1 << 28});
const duration = Number(spawnSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', film], {encoding: 'utf8'}).stdout);
if (!duration) throw new Error(`ffprobe gave no duration for ${film}`);

// Frames within MERGE of a counted change belong to it. The film's own first frame is not a change.
const changes = [];
for (const [, t] of stderr.matchAll(/pts_time:([\d.]+)/g)) {
  if (Number(t) > 0.1 && Number(t) - (changes.at(-1) ?? -Infinity) > MERGE) changes.push(Number(t));
}

// A change within 0.6 s of a shot's start is the cut into it (a crossfade lasts 0.4 s).
const starts = SCENE_ORDER.flatMap((id) => Object.keys(BEATS[id]).map((beat) => ({name: `${id}.${beat}`, at: (sceneStart(id) + beatStart(id, beat)) / FPS})));
const cutAt = (t) => starts.find((shot) => Math.abs(shot.at - t) <= 0.6);
const label = (t) => (cutAt(t) ? `cut to ${cutAt(t).name}` : `inside ${starts.findLast((shot) => shot.at <= t).name}`);

const clock = (s) => `${Math.floor(s / 60)}:${(s % 60).toFixed(1).padStart(4, '0')}`;
const edges = [0, ...changes, duration];
const shots = edges.slice(1).map((end, i) => ({start: edges[i], length: end - edges[i]}));
const sorted = shots.map((shot) => shot.length).sort((a, b) => a - b);
const lines = [
  `${path.basename(film)}: ${changes.length} scene changes in ${clock(duration)} (scene > 0.06, merged within ${MERGE} s); ${changes.filter(cutAt).length} are cuts, ${changes.filter((t) => !cutAt(t)).length} are movement inside a shot`,
  `median shot ${sorted[Math.floor(sorted.length / 2)].toFixed(1)} s; ${sorted.filter((s) => s < 3.5).length} shots under 3.5 s, ${sorted.filter((s) => s < 2.5).length} under 2.5 s`,
  '',
  `Changes per ${WINDOW} s (cuts in brackets)`,
];
for (let start = 0; start < duration; start += WINDOW) {
  const n = changes.filter((t) => t >= start && t < start + WINDOW).length;
  const cuts = changes.filter((t) => t >= start && t < start + WINDOW && cutAt(t)).length;
  lines.push(`${clock(start)}–${clock(Math.min(start + WINDOW, duration))}  ${String(n).padStart(2)} (${cuts})  ${'#'.repeat(n)}`);
}
lines.push('', 'Ten shortest stretches between changes');
for (const shot of [...shots].sort((a, b) => a.length - b.length).slice(0, 10)) lines.push(`${shot.length.toFixed(1).padStart(5)} s  from ${clock(shot.start)}  ${shot.start ? label(shot.start) : 'start of film'}`);
lines.push('', 'Every change');
for (const t of changes) lines.push(`${clock(t).padStart(7)}  ${label(t)}`);

const report = `${lines.join('\n')}\n`;
if (out) writeFileSync(out, report);
process.stdout.write(report);
