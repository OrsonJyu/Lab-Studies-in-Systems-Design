// Self-check, run by `npm run check`. Everything here is a rule the film must keep; each failure says what to change.
import {spawnSync} from 'node:child_process';
import {existsSync, readFileSync, readdirSync} from 'node:fs';
import {MUSIC, SFX, TARGET_LUFS, beatTime, musicEnd, musicPasses, passGain} from './audio.ts';
import {BEATS, CONSOLE_STEPS, CUT_WINDOW, DISPLAYED, FPS, HARD_CUT, MAX_CUTS, MIN_BEAT, PARTS, PINS, SCENE_ORDER, TOTAL_FRAMES, beatStart, captionFrames, captionWindows, sceneStart, type CaptionCopy} from './timing.ts';

const problems: string[] = [];
const must = (ok: boolean, message: string): void => {
  if (!ok) problems.push(message);
};
const here = (file: string) => new URL(file, import.meta.url);

type Scene = {id: string; agenda: {id: string; kind: string}[]; captions: CaptionCopy[]};
const copyText = readFileSync(here('../copy/copy.json'), 'utf8');
const scenes: Scene[] = JSON.parse(copyText).scenes;

// ---- Length -------------------------------------------------------------------------------------------------------
const seconds = TOTAL_FRAMES / FPS;
must(seconds >= 270 && seconds <= 315, `Film is ${seconds.toFixed(1)} s; it must be 4:30–5:15. Change BEATS in timing.ts.`);

// ---- Pacing (owner, v4: shots too short and too many made the film hard to watch) ------------------------------------
const clock = (frame: number) => `${Math.floor(frame / FPS / 60)}:${((frame / FPS) % 60).toFixed(1).padStart(4, '0')}`;
// Every beat is one shot, so the cuts are where the beats start. The cold open cuts on the music and is exempt,
// and so is the cut out of it into the title.
const cuts: {at: number; name: string}[] = [];
for (const id of SCENE_ORDER.filter((scene) => !HARD_CUT.includes(scene))) {
  for (const [beat, frames] of Object.entries(BEATS[id])) {
    must(frames >= MIN_BEAT, `${id}.${beat} is ${(frames / FPS).toFixed(1)} s; no shot may be shorter than ${MIN_BEAT / FPS} s. Lengthen it in BEATS (timing.ts) by ${MIN_BEAT - frames} frames, or merge it into the shot beside it.`);
    cuts.push({at: sceneStart(id) + beatStart(id, beat), name: `${id}.${beat}`});
  }
}
cuts.shift();
for (let i = 0; i + MAX_CUTS < cuts.length; i++) {
  const [first, last] = [cuts[i], cuts[i + MAX_CUTS]];
  must(
    last.at - first.at >= CUT_WINDOW,
    `${MAX_CUTS + 1} cuts in ${((last.at - first.at) / FPS).toFixed(1)} s, from ${first.name} (${clock(first.at)}) to ${last.name} (${clock(last.at)}); at most ${MAX_CUTS} are allowed in any ${CUT_WINDOW / FPS} s. Lengthen the shots between them in BEATS (timing.ts) by ${CUT_WINDOW - (last.at - first.at)} frames in all, or drop one.`,
  );
}

// ---- Captions and parts -------------------------------------------------------------------------------------------
for (const id of SCENE_ORDER) {
  const scene = scenes.find((s) => s.id === id);
  if (!scene) throw new Error(`copy.json has no scene "${id}"`);
  const ids = scene.captions.map((c) => c.id);
  for (const pinned of Object.keys(PINS[id] ?? {})) must(ids.includes(pinned), `${id}: PINS in timing.ts names caption "${pinned}", which copy.json does not have`);
  const set = DISPLAYED[id];
  for (const shown of set && set !== 'all' ? set : []) must(ids.includes(shown), `${id}: DISPLAYED in timing.ts names caption "${shown}", which copy.json does not have`);

  // Every agenda entry gets its beats, in the agenda's order, and no beat shows a part the agenda does not list.
  const parts = Object.values((PARTS[id] ?? {}) as Record<string, string>);
  const order = parts.filter((part, i) => part !== parts[i - 1]);
  const agenda = scene.agenda.filter((entry) => entry.kind !== 'section').map((entry) => entry.id);
  must(order.join(' ') === agenda.join(' '), `${id}: beats in PARTS (timing.ts) show the parts [${order.join(', ')}], but the agenda in copy.json is [${agenda.join(', ')}]`);

  for (const caption of scene.captions) must(caption.text.split('\n').length <= 2, `${id} caption "${caption.id}" has more than 2 lines`);
  const windows = captionWindows(id, scene.captions);
  for (const {id: captionId, from, to} of windows) {
    const needed = captionFrames(scene.captions.find((c) => c.id === captionId)!);
    must(
      to - from >= needed - 1,
      `${id} caption "${captionId}": on screen ${((to - from) / FPS).toFixed(1)} s, needs ${(needed / FPS).toFixed(1)} s. Lengthen its beat in timing.ts by ${needed - (to - from)} frames (or the beats of its part).`,
    );
  }
}

// ---- Sound --------------------------------------------------------------------------------------------------------
for (const [name, effect] of Object.entries(SFX)) {
  must(effect.peak < TARGET_LUFS, `Sound effect "${name}" peaks at ${effect.peak} dBFS; it must stay below the music bed (${TARGET_LUFS}). Lower SFX.${name}.peak in audio.ts.`);
}
for (const [shot, frames] of Object.entries(BEATS['cold-open'])) {
  must(frames >= FPS, `Cold-open shot "${shot}" is ${frames} frames; MUSIC.coldOpenCuts in audio.ts must rise by at least a second per shot.`);
}
const bar = (60 / MUSIC.bpm) * MUSIC.beatsPerBar;
const onBar = (fileSeconds: number) => Math.abs((fileSeconds - MUSIC.firstDownbeat) / bar - Math.round((fileSeconds - MUSIC.firstDownbeat) / bar)) < 0.05;
// A track shorter than the film (and with no cuts): every pass starts on a bar line and overlaps the one before by the crossfade.
{
  const passes = musicPasses(MUSIC.firstDownbeat + 61, seconds, []);
  must(passes.length > 1 && passes[0].at === 0, 'musicPasses: a short track must loop, starting at 0');
  passes.slice(1).forEach((pass, i) => {
    must(onBar(pass.at + MUSIC.startAt), `musicPasses: pass ${i + 1} starts off the bar line`);
    const before = passes[i];
    must(Math.abs(before.at + before.length - pass.at - pass.cross) < 1e-6, `musicPasses: pass ${i + 1} does not overlap by its crossfade`);
  });
  const last = passes[passes.length - 1];
  must(last.at + last.length - MUSIC.loopCrossfade >= seconds, 'musicPasses: the film is not covered');
  must(musicPasses(MUSIC.startAt + seconds + 1, seconds, []).length === 1, 'musicPasses: a long track must play once');
}
for (const cut of MUSIC.cuts) must(onBar(cut.at), `MUSIC.cuts: ${cut.at} s is not on a bar line of the track (audio.ts)`);

/** The music file as mono samples, or undefined where the file or ffmpeg is missing (a fresh clone has no media). */
const RATE = 8000;
const decode = (): Float32Array | undefined => {
  const file = here(`../public/${MUSIC.file}`);
  if (!existsSync(file)) return undefined;
  const {stdout, status} = spawnSync('ffmpeg', ['-v', 'error', '-i', file.pathname, '-ac', '1', '-ar', String(RATE), '-f', 'f32le', '-'], {maxBuffer: 1 << 28});
  if (status !== 0 || !stdout?.length) return undefined;
  return new Float32Array(stdout.buffer, stdout.byteOffset, Math.floor(stdout.length / 4));
};
const track = decode();
if (!track) {
  console.log(`check: music checks skipped (no public/${MUSIC.file}, or no ffmpeg)`);
} else {
  const passes = musicPasses(track.length / RATE, seconds);
  if (MUSIC.endAt) {
    const lands = musicEnd(passes, seconds);
    must(
      Math.abs(lands - MUSIC.endAt) <= 0.25,
      `The film ends ${lands.toFixed(2)} s into the music; it must end at ${MUSIC.endAt} s (MUSIC.endAt in audio.ts). Change BEATS in timing.ts by ${Math.round((MUSIC.endAt - lands) * FPS)} frames.`,
    );
  }
  // The bed as the film plays it, then its level every 0.1 s (over 0.4 s). It may never sag more than 12 dB under
  // its own running median for over a second: that is the music dropping out from under the captions.
  // Left alone: the quiet swell before the first downbeat, and the track's own tail at the very end.
  const [block, span, sag, longest] = [RATE / 10, 150, 12, 1];
  const power = new Float64Array(Math.floor((seconds * RATE) / block));
  passes.forEach((pass, i) => {
    const [first, end] = [Math.round(pass.at * RATE), Math.min(Math.round((pass.at + pass.length) * RATE), power.length * block)];
    const bed = new Float64Array(end - first);
    for (let n = first; n < end; n++) bed[n - first] = (track[Math.round(pass.from * RATE) + n - first] ?? 0) * passGain(passes, i, n / RATE, seconds);
    // Passes overlap only inside crossfades, where adding powers is close enough for a level reading.
    for (let n = first; n < end; n++) power[Math.floor(n / block)] += bed[n - first] ** 2 / block;
  });
  const level = Array.from(power, (_, b) => 10 * Math.log10((power[b] + (power[b + 1] ?? 0) + (power[b + 2] ?? 0) + (power[b + 3] ?? 0)) / 4 + 1e-12));
  const quietUntil = Math.ceil(beatTime(0) * 10);
  const tailFrom = Math.floor((seconds - MUSIC.tail) * 10);
  let run = 0;
  for (let b = quietUntil; b < tailFrom; b++) {
    const around = level.slice(Math.max(quietUntil, b - span), Math.min(tailFrom, b + span)).sort((x, y) => x - y);
    run = level[b] < around[around.length >> 1] - sag ? run + 1 : 0;
    if (run === longest * 10 + 1) {
      const at = (b - run + 1) / 10;
      problems.push(`Music: the bed drops more than ${sag} dB under its usual level for over ${longest} s from ${Math.floor(at / 60)}:${(at % 60).toFixed(1).padStart(4, '0')}. Cut that stretch out with MUSIC.cuts in audio.ts.`);
    }
  }
}

// ---- What may and may not be on screen ------------------------------------------------------------------------------
const sources = readdirSync(here('.'), {recursive: true, encoding: 'utf8'})
  .filter((file) => /\.tsx?$/.test(file) && file !== 'check.ts')
  .map((file) => ({file: `src/${file}`, text: readFileSync(here(`./${file}`), 'utf8')}));
// Another team's page: not ours to show, anywhere.
const theirs = /hiding|habitat/i;
for (const {file, text} of [...sources, {file: 'copy/copy.json', text: copyText}]) {
  const line = text.split('\n').findIndex((l) => theirs.test(l));
  must(line < 0, `${file}:${line + 1} mentions the Hiding team's page or data. Remove it: the film shows other teams only as "Other teams' flows".`);
}

const media = sources.find((s) => s.file === 'src/media.ts')!.text;
const scenesText = sources.filter((s) => s.file !== 'src/media.ts').map((s) => s.text).join('\n');
const shotKeys = [...media.slice(media.indexOf('export const SHOTS')).matchAll(/^  (\w+): (?:shot|still)\(/gm)].map((m) => m[1]);
// A beat that changes its picture halfway is a cut the pacing check above cannot see.
// (The cold open is exempt: it cuts on the music.)
for (const {file, text} of sources.filter((s) => s.file.startsWith('src/scenes/') && s.file !== 'src/scenes/ColdOpen.tsx')) {
  const line = text.split('\n').findIndex((l) => /<(Series|Sequence)\b/.test(l));
  must(line < 0, `${file}:${line + 1} changes its picture inside a beat. Make each shot its own beat in BEATS (timing.ts), so the pacing check counts the cut.`);
}

// The console walk-through keeps every operation (owner, v5): six steps in one shot, each with a caption pinned to its start.
const stepPins = Object.values(PINS['how-to-use'] ?? {}).filter(([beat]) => beat === 'console').map(([, at]) => Math.round(at * FPS));
must(
  CONSOLE_STEPS.length === 6 && stepPins.join(' ') === CONSOLE_STEPS.slice(1).join(' '),
  `how-to-use: the console walk-through must keep its six steps, each with a caption pinned to its start. CONSOLE_STEPS (timing.ts) is [${CONSOLE_STEPS.join(', ')}], but the console captions are pinned at [0, ${stepPins.join(', ')}]. Restore the missing step or pin in timing.ts; do not drop a step to save time.`,
);
// Nobody has confirmed why the Wi-Fi dropped (FACTS.md). Where the copy names a cause, the picture must tag it as suspected.
if (/can add noise/i.test(copyText)) {
  must(
    /WIFI\.suspected/.test(sources.find((s) => s.file === 'src/scenes/Hardware.tsx')!.text) && /suspected: '[^']*not yet confirmed/i.test(sources.find((s) => s.file === 'src/labels.ts')!.text),
    'copy.json names a cause for the Wi-Fi drop-outs, but Hardware.tsx does not show the "Suspected · not yet confirmed" tag (WIFI.suspected in labels.ts). Show the tag with that caption, or remove the cause from the copy.',
  );
}

for (const key of shotKeys) must(new RegExp(`SHOTS\\.${key}\\b`).test(scenesText), `media.ts: SHOTS.${key} is not used by any scene. Use it or delete it.`);

// A test whose evidence slot still shows a SHOT NEEDED card: allowed only when the library's reshoot list names it.
const reshootFile = here('../../library/outcomes/final-demo-video/RESHOOT.md');
const reshoot = existsSync(reshootFile) ? readFileSync(reshootFile, 'utf8') : '';
for (const [, scene, id] of scenesText.matchAll(/<Needed scene="([\w-]+)" id="([\w-]+)"/g)) {
  must(reshoot.includes(`\`${scene}.${id}\``), `The film shows a SHOT NEEDED card for ${scene}.${id}. Put the evidence in its place, or list \`${scene}.${id}\` in RESHOOT.md (library, outcomes/final-demo-video) if it is left open on purpose.`);
}

const mediaDir = here('../public/media/');
if (existsSync(mediaDir)) {
  for (const [, image] of media.matchAll(/'media\/(images\/[\w./-]+)'/g)) {
    must(existsSync(here(`../public/media/${image}`)), `media.ts uses ${image}, which is not in public/media. Fix the name, or build it with scripts/prepare_media.py.`);
    // The router's label again: photos of the rack router only as their masked copy.
    must(!/rack-router/.test(image) || /-masked\.\w+$/.test(image), `media.ts uses ${image}, an unmasked photo of the rack router. Use its "-masked" copy.`);
    // The A5 deck export, named by slide number. Off limits: AI renders (1, 4, 45), other teams' data (12, 14, 16, 22,
    // 27, 28), the Wi-Fi name (21), unmasked router video (44), and the cooling screenshots with Chinese labels.
    must(!/^images\/(?:(?:01|04|12|14|16|21|22|27|28|44|45)-|42-rock-cooling-[23])/.test(image), `media.ts uses ${image}, a deck image that may not be shown (see "Never use" in README.md). Pick another image.`);
  }
}

const indexFile = here('../public/media/index.json');
if (!existsSync(indexFile)) {
  console.log('check: media checks skipped (no public/media/index.json; run scripts/prepare_media.py)');
} else {
  const index: {name: string; source: string}[] = JSON.parse(readFileSync(indexFile, 'utf8'));
  // What the film shows, and what it leaves out on purpose (DROPPED, with its reason).
  const [shown, dropped] = media.split('export const DROPPED');
  must(dropped !== undefined, 'media.ts has no DROPPED list. Put it back: it says which proxies the film leaves out, and why.');
  const used = new Set([...shown.matchAll(/'(?:media\/)?([\w./-]+\.(?:mp4|jpg|png))'/g)].map((m) => m[1]));
  const left = new Set([...(dropped ?? '').matchAll(/^  '([\w./-]+)':/gm)].map((m) => m[1]));
  for (const name of used) must(existsSync(here(`../public/media/${name}`)), `media.ts uses ${name}, which is not in public/media. Fix the name, or build it with scripts/prepare_media.py.`);
  for (const {name} of index) {
    // Another team's recordings are covered by the rule above: never shown, never named.
    if (theirs.test(name)) continue;
    must(used.has(name) || left.has(name), `${name} is in public/media/index.json but the film neither uses it nor lists it as dropped. Use it in SHOTS or IMAGES (media.ts), or add it to DROPPED there with the reason.`);
    must(!(used.has(name) && left.has(name)), `${name} is both used and listed in DROPPED (media.ts). Take it out of DROPPED.`);
  }
  // The router's sticky note shows the network name and key: these three clips only ever as their masked proxies.
  for (const entry of index.filter((e) => /a287fe|eab7da|fc95ed/.test(e.source) && used.has(e.name))) {
    must(entry.name.endsWith('-masked.mp4'), `media.ts uses ${entry.name}, an unmasked proxy of a clip that shows the router's sticky note. Use its "-masked" proxy.`);
  }
}

if (problems.length) {
  console.error(`check failed (${problems.length}):\n- ${problems.join('\n- ')}`);
  process.exit(1);
}
console.log(`check ok: ${TOTAL_FRAMES} frames, ${Math.floor(seconds / 60)}:${(seconds % 60).toFixed(1).padStart(4, '0')}`);
