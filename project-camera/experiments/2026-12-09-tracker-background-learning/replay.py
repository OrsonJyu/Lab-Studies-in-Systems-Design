"""Compare two tracker versions on identical local FFmpeg detector frames."""
import argparse
import hashlib
import json
import statistics
import subprocess
import sys
import time
import types
from pathlib import Path

ROOT = Path(__file__).resolve().parents[3]
TRACKER_PATH = Path('project-camera/src/recorder/tracker.py')
BASELINE = 'ad0cf53'
sys.path.insert(0, str((ROOT / TRACKER_PATH).parent))
import recorder


def baseline_tracker():
    src = subprocess.check_output(['git', 'show', f'{BASELINE}:{TRACKER_PATH}'], cwd=ROOT)
    mod = types.ModuleType('baseline_tracker')
    exec(compile(src, str(TRACKER_PATH), 'exec'), mod.__dict__)
    return mod.Tracker


def detector_frames(clip, motion, switch):
    graph = recorder.motion_filter(motion)
    if switch is not None:
        graph = (f"hue=s='if(gte(t,{switch}),0,1)',"
                 f"eq=brightness=-0.23:enable='gte(t,{switch})'," + graph)
    cmd = ['ffmpeg', '-v', 'error', '-nostdin', '-protocol_whitelist', 'file,pipe',
           '-i', str(clip.resolve()), '-an', '-vf', graph,
           '-f', 'rawvideo', '-pix_fmt', 'gray', 'pipe:1']
    size = motion['width'] * motion['height']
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


def through_replay(clip, motion, switch, old_tracker, details):
    analyzer = recorder.FrameAnalyzer(motion, motion['roi'])
    trackers = {name: cls({}, analyzer.w, analyzer.h, analyzer.area_mask)
                for name, cls in [('old', old_tracker), ('new', recorder.tracker.Tracker)]}
    gecko_rules = {name: rules(motion) for name in trackers}
    area_rules = rules(motion)
    rows = {name: [] for name in trackers}
    trigger = {name: [] for name in trackers}
    shadow, scenes = [], []
    fps = motion['fps']
    for frame, (y_diff, colour_diff, y, u, v) in enumerate(detector_frames(clip, motion, switch), 1):
        # tblend drops the first frame. Use source time instead of arrival time.
        t = frame / fps
        verdict = analyzer.analyze(y_diff)
        times, scene = area_rules.frame(t, verdict['verdict'])
        shadow.extend(times)
        if scene:
            scenes.append({'frame': frame, 'time_s': t, 'global_share': round(verdict['global_share'], 3)})
        for name, tracker in trackers.items():
            scene_frame = verdict['verdict'] == 'scene'
            had_bg = tracker.bg is not None
            start = time.process_time_ns()
            state = tracker.frame(t, y, y_diff, scene=scene_frame, u=u, v=v, colour_change=colour_diff)
            build_ms = (time.process_time_ns() - start) / 1e6 if not had_bg else None
            target = tracker.target or {}
            rows[name].append({'frame': frame, 'time_s': t, 'state': state['state'],
                               'ready': tracker.bg is not None, 'scene': scene_frame,
                               'box': target.get('box'), 'seen': target.get('seen'),
                               'confirmed': target.get('confirmed'), 'checked': target.get('checked'),
                               'match': target.get('match'), 'misses': target.get('misses'),
                               'build_ms': build_ms})
            v_gecko = 'scene' if scene_frame else 'motion' if state['state'] == 'moving' else 'still'
            trigger[name].extend(gecko_rules[name].frame(t, v_gecko)[0])
    versions = {name: summarize(frames, scenes, trigger[name], fps) for name, frames in rows.items()}
    out = {'source': clip.name, 'mode': 'day' if switch is None else 'night_simulation',
           'scene_changes': scenes, 'frames': len(rows['old']), 'tracker': versions,
           'box_difference_px': box_difference(rows), 'area_trigger_s': spans(shadow, fps)}
    if details:
        out['rows'] = rows
    return out


def spans(times, fps):
    runs = []
    for t in times:
        if runs and round((t - runs[-1][1]) * fps) <= fps:
            runs[-1][1] = t
        else:
            runs.append([t, t])
    return runs


def summarize(rows, scenes, times, fps):
    def first(frames, predicate):
        return next((r for r in frames if predicate(r)), None)

    def instant(r):
        return {k: r[k] for k in ('frame', 'time_s')} if r else None

    locked = lambda r: r['ready'] and r['box'] is not None and r['state'] != 'lost'
    resets = []
    for i, scene in enumerate(scenes):
        boundary = scenes[i + 1]['frame'] if i + 1 < len(scenes) else len(rows) + 1
        window = rows[scene['frame'] - 1:boundary - 1]

        def elapsed(r):
            if r is None:
                return None
            delta = r['frame'] - scene['frame']
            return {**instant(r), 'after_scene_frames': delta, 'after_scene_s': delta / fps}

        checks = [r for r in window if r['ready'] and r['checked'] == r['time_s'] and
                  r['seen'] != r['time_s'] and r['match'] is not None]
        resets.append({'scene_frame': scene['frame'],
                       'locked_before': scene['frame'] > 1 and locked(rows[scene['frame'] - 2]),
                       'background': elapsed(first(window, lambda r: r['ready'])),
                       'confirmed': elapsed(first(window, lambda r: locked(r) and r['confirmed'] == r['time_s'])),
                       'followed': elapsed(first(window, lambda r: locked(r) and r['seen'] == r['time_s'])),
                       'appearance_checks': [{**instant(r), 'score': r['match'], 'misses': r['misses']}
                                             for r in checks],
                       'lost': elapsed(first(window, lambda r: r['state'] == 'lost'))})

    finishes = [round(r['build_ms'], 3) for r in rows if r['ready'] and r['build_ms'] is not None]
    return {'first_background': instant(first(rows, lambda r: r['ready'])),
            'first_lock': instant(first(rows, locked)), 'background_finish_cpu_ms': finishes,
            'after_scene': resets, 'gecko_trigger_s': spans(times, fps)}


def box_difference(rows):
    pairs = [(a['box'], b['box']) for a, b in zip(rows['old'], rows['new'])
             if all(r['ready'] and r['state'] in ('moving', 'still') for r in (a, b))]
    # Pixel error for the four bounding-box edges, with stale positions excluded
    # while either tracker is rebuilding or reports a lost target.
    diffs = [abs(a - b) for old, new in pairs for a, b in zip(old, new)]
    return {'compared_frames': len(pairs), 'identical_frames': sum(a == b for a, b in pairs),
            'mean_abs_edge': round(statistics.mean(diffs), 3) if diffs else None,
            'max_abs_edge': max(diffs, default=None)}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--switch', type=float, default=3.0, help='Night switch time in source seconds')
    parser.add_argument('--roi', type=json.loads, help='Detector polygon in full-frame fractions')
    parser.add_argument('--details', action='store_true', help='Include per-frame rows for local review')
    parser.add_argument('clips', nargs='+', type=Path)
    args = parser.parse_args()
    motion = recorder.load_config(None)['motion']
    roi = recorder.valid_roi(args.roi) if args.roi else None
    if args.roi and roi is None:
        parser.error('Invalid detector polygon')
    motion.update(pixel_threshold=15, size_filter=False, roi=roi)
    old = baseline_tracker()
    results = []
    for clip in args.clips:
        if not clip.is_file():
            parser.error(f'Not a local file: {clip}')
        results.extend(through_replay(clip, motion, switch, old, args.details) for switch in (None, args.switch))
    print(json.dumps({'environment': 'local_replay', 'baseline': BASELINE,
                      'tracker_sha256': hashlib.sha256((ROOT / TRACKER_PATH).read_bytes()).hexdigest(),
                      'ffmpeg': subprocess.check_output(['ffmpeg', '-version'], text=True).splitlines()[0],
                      'motion': {k: motion[k] for k in ('fps', 'width', 'height', 'pixel_threshold',
                                                       'size_filter', 'mask', 'roi', 'global_fraction')},
                      'night_switch_s': args.switch, 'results': results}, indent=2))


if __name__ == '__main__':
    main()
