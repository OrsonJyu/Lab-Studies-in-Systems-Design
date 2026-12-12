"""Replay clips through the baseline and current detector filter.

Same method as the 2026-12-09 background-learning replay (production FFmpeg filter,
FrameAnalyzer, MotionRules, Tracker, source time), day mode only. Each clip is decoded
once per filter version. Reports scene frames and gecko-trigger spans for each.
"""
import argparse
import hashlib
import json
import subprocess
import sys
import types
from pathlib import Path

ROOT = Path(__file__).resolve().parents[3]
SRC = Path('project-camera/src/recorder')
BASELINE = 'd79e17d'
sys.path.insert(0, str(ROOT / SRC))
import recorder


def baseline(name):
    src = subprocess.check_output(['git', 'show', f'{BASELINE}:{SRC / name}'], cwd=ROOT)
    mod = types.ModuleType(f'baseline_{name[:-3]}')
    mod.__file__ = str(ROOT / SRC / name)
    exec(compile(src, str(SRC / name), 'exec'), mod.__dict__)
    return mod


def detector_frames(clip, graph, size):
    cmd = ['ffmpeg', '-v', 'error', '-nostdin', '-protocol_whitelist', 'file,pipe',
           '-i', str(clip.resolve()), '-an', '-vf', graph, '-f', 'rawvideo', '-pix_fmt', 'gray', 'pipe:1']
    with subprocess.Popen(cmd, stdout=subprocess.PIPE) as proc:
        try:
            while data := proc.stdout.read(5 * size):
                if len(data) != 5 * size:
                    raise RuntimeError(f'Truncated detector frame in {clip.name}')
                yield [data[i:i + size] for i in range(0, len(data), size)]
            if proc.wait():
                raise subprocess.CalledProcessError(proc.returncode, cmd)
        finally:
            if proc.poll() is None:
                proc.kill()


def rules(motion):
    return recorder.MotionRules(motion['fps'], motion['persist_s'], motion['max_gap_frames'],
                                motion['scene_cooldown_s'])


def spans(times, fps):
    runs = []
    for t in times:
        if runs and round((t - runs[-1][1]) * fps) <= fps:
            runs[-1][1] = round(t, 1)
        else:
            runs.append([round(t, 1), round(t, 1)])
    return runs


def replay(clip, motion, filters, details):
    out = {'source': clip.name}
    for fname, graph in filters.items():
        analyzer = recorder.FrameAnalyzer(motion, motion['roi'])
        tracker = recorder.tracker.Tracker({}, analyzer.w, analyzer.h, analyzer.area_mask)
        gecko_rules, trigger, rows = rules(motion), [], []
        shares, scenes, frames, moving = [], 0, 0, 0
        for frames, (y_diff, colour_diff, y, u, v) in enumerate(
                detector_frames(clip, graph, analyzer.n), 1):
            t = frames / motion['fps']     # tblend drops the first frame
            verdict = analyzer.analyze(y_diff)
            shares.append(verdict['global_share'])
            scene = verdict['verdict'] == 'scene'
            scenes += scene
            state = tracker.frame(t, y, y_diff, scene=scene, u=u, v=v, colour_change=colour_diff)
            moving += state['state'] == 'moving'
            v_gecko = 'scene' if scene else 'motion' if state['state'] == 'moving' else 'still'
            trigger.extend(gecko_rules.frame(t, v_gecko)[0])
            if details:
                rows.append([round(t, 1), state['state'], state.get('box')])
        shares.sort()
        out[f'{fname}_filter'] = {
            'frames': frames, 'scene_frames': scenes,
            'global_share_median': round(shares[len(shares) // 2], 3) if shares else None,
            'global_share_max': round(shares[-1], 3) if shares else None,
            'moving_frames': moving, 'gecko_trigger_s': spans(trigger, motion['fps']),
            **({'rows': rows} if details else {})}
    return out


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--roi', type=json.loads, help='Detector polygon in full-frame fractions')
    parser.add_argument('--details', action='store_true', help='Include per-frame state and box')
    parser.add_argument('clips', nargs='+', type=Path)
    args = parser.parse_args()
    motion = recorder.load_config(None)['motion']
    roi = recorder.valid_roi(args.roi) if args.roi else None
    if args.roi and roi is None:
        parser.error('Invalid detector polygon')
    motion.update(pixel_threshold=15, size_filter=False, roi=roi)   # as deploy/gecko_rock.py sets them
    filters = {'old': baseline('recorder.py').motion_filter(motion), 'new': recorder.motion_filter(motion)}
    results = []
    for clip in args.clips:
        if not clip.is_file():
            parser.error(f'Not a local file: {clip}')
        results.append(replay(clip, motion, filters, args.details))
    sha = lambda name: hashlib.sha256((ROOT / SRC / name).read_bytes()).hexdigest()
    print(json.dumps({'environment': 'local_replay', 'baseline': BASELINE,
                      'recorder_sha256': sha('recorder.py'), 'tracker_sha256': sha('tracker.py'),
                      'ffmpeg': subprocess.check_output(['ffmpeg', '-version'], text=True).splitlines()[0],
                      'motion': {k: motion[k] for k in ('fps', 'width', 'height', 'pixel_threshold',
                                                       'size_filter', 'roi', 'global_fraction')},
                      'results': results}, indent=2))


if __name__ == '__main__':
    main()
