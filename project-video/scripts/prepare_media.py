#!/usr/bin/env python3
"""Build silent editing proxies, one-second contact sheets and the temporary score."""

from dataclasses import dataclass
from math import ceil, pi
from pathlib import Path
from tempfile import TemporaryDirectory
import argparse
import json
import re
import shutil
import subprocess

from PIL import Image, ImageDraw, ImageFont


PROJECT = Path(__file__).resolve().parents[1]
MEDIA = PROJECT / "public/media"
NIGHT = "camera01-20261209-202929-28e833-night-hand-19khz"


@dataclass(frozen=True)
class Shot:
    name: str
    source: Path
    description: str
    stable_ranges: tuple[tuple[float, float], ...] = ()
    phone: bool = False
    portrait: bool = False
    limit: float | None = None


def sources(library, archive):
    phone = library / "Video clips raw"
    a5 = library / "outcomes/assignment5-presentation-assets"
    screen = a5 / "video-raw"
    a3 = archive / "project-camera/reports/2026-11-06-assignment3-individual/attachments"
    return [
        Shot("raw-camera-wiring", phone / "7d08917cbf88be9450602ffb2a734943.mp4",
             "Camera mount, white cable duct and terminal wiring.",
             ((0.3, 3.8), (8.5, 11.5), (20.4, 22.3)), phone=True, portrait=True),
        Shot("raw-undershelf-wiring", phone / "88fba1d68265bcde2ca6a21da47243d5.mp4",
             "Wiring below the rack shelf.", ((0.2, 2.7),),
             phone=True, portrait=True, limit=6),
        Shot("raw-router-conduit", phone / "a287febdb5d189009e0d056eaf545af7.mp4",
             "Router ports, cable bundle, conduit and camera bracket.",
             ((11.6, 13.5),), phone=True, portrait=True),
        Shot("raw-thermal-hand", phone / "e91d88d56da785db7779394ea6706d5f.mp4",
             "Hand test of the thermal sensor beside the laptop heatmap.",
             ((5.8, 9.4),), phone=True),
        Shot("raw-rock-router-hdd", phone / "eab7da0267f1682416eda251075313dd.mp4",
             "ROCK board and fan, router LEDs and external disk dock.",
             ((0.4, 12.2), (21.4, 22.1)), phone=True),
        Shot("raw-ip-camera-mount", phone / "fc95ed0bbd8524847ab40ec31aa448c6.mp4",
             "Close-ups of the IP camera mount, ROCK and router.",
             ((0.3, 5.4),), phone=True, portrait=True),
        Shot("night-hand-19khz", a5 / f"{NIGHT}.mp4",
             "Night-time hand test with the 19 kHz enclosure lights.",
             ((0, 14.4), (17.8, 23.3), (25.2, 26.1))),
        Shot("a5-mongodb", screen / "V3-mongodb.mp4",
             "Read-only mongosh views of event records and advancing live counts.",
             ((22.5, 31.7), (36, 44), (49, 51), (59, 64))),
        Shot("a5-server", screen / "V4-server.mp4",
             "Board metrics in the old console, followed by the Node-RED editor.",
             ((73.3, 80.7),)),
        Shot("a5-hiding", screen / "V6-hiding.mp4",
             "Hiding dashboard and stored history during a device outage.",
             ((3, 28), (30.5, 40), (41.4, 46), (48.5, 53), (66.2, 75))),
        Shot("a3-ring-buffer-timeline", a3 / "21_Video_ring_buffer_timeline.mp4",
             "Assignment 3 ring buffer and timeline interface.", ((0, 20.9),)),
        Shot("a3-hand-vs-toy-gecko", a3 / "22_Video_hand_vs_gecko_replay.mp4",
             "Assignment 3 hand and toy-gecko comparison replay.", ((0, 26),)),
        Shot("a3-toy-gecko-box", a3 / "23_Video_gecko_box_replay.mp4",
             "Assignment 3 tracked toy gecko in a desk-test enclosure.", ((0, 30),)),
        Shot("a3-toy-gecko-raw", a3 / "24_Video_raw_clip_gecko_pulled.mp4",
             "Assignment 3 raw clip of a toy gecko being pulled across the enclosure.", ((0, 20.9),)),
    ]


def ffmpeg(*args, **kwargs):
    return subprocess.run(
        ["ffmpeg", "-nostdin", "-hide_banner", "-y", *map(str, args)],
        check=True, **kwargs,
    )


def probe(path):
    return json.loads(subprocess.check_output([
        "ffprobe", "-v", "error", "-select_streams", "v:0",
        "-show_entries", "stream=width,height,duration:format=duration", "-of", "json", path,
    ]))


def make_sheet(video, output, duration, width, height):
    thumb_width = 144 if height > width else 224
    thumb_height = round(thumb_width * height / width)
    columns = 6
    total = ceil(duration)
    row_height = thumb_height + 24
    sheet = Image.new("RGB", (columns * (thumb_width + 8), ceil(total / columns) * row_height),
                      "#15191f")
    draw = ImageDraw.Draw(sheet)
    font = ImageFont.load_default(size=14)
    with TemporaryDirectory(dir=output.parent) as frames:
        # Round up so the frame at n seconds maps to label n, including a partial final second.
        ffmpeg("-v", "error", "-i", video, "-vf", f"fps=1:round=up,scale={thumb_width}:{thumb_height}",
               "-q:v", "2", Path(frames) / "%04d.jpg")
        for index, frame in enumerate(sorted(Path(frames).glob("*.jpg"))):
            x = (index % columns) * (thumb_width + 8) + 4
            y = (index // columns) * row_height + 3
            with Image.open(frame) as image:
                sheet.paste(image, (x, y))
            draw.text((x, y + thumb_height + 2), f"{index // 60:02d}:{index % 60:02d}",
                      font=font, fill="white")
    sheet.save(output, quality=91)


def proxy(shot, stage):
    width, height = (1080, 1920) if shot.portrait else (1920, 1080)
    filters = ["deshake=rx=16:ry=16:edge=mirror"] if shot.phone else []
    if not shot.portrait:
        filters += ["crop=w='trunc(min(iw,ih*16/9)/2)*2':h='trunc(min(ih,iw*9/16)/2)*2'"]
    filters += [f"scale={width}:{height}:flags=lanczos:out_range=tv", "setsar=1", "fps=30"]
    name = f"{shot.name}.mp4"
    output = stage / name
    trim = ["-t", str(shot.limit)] if shot.limit else []
    ffmpeg("-v", "error", "-filter_threads", "2", "-i", shot.source, *trim, "-map", "0:v:0",
           "-vf", ",".join(filters), "-c:v", "libx264", "-preset", "fast", "-threads", "5",
           "-profile:v", "high", "-pix_fmt", "yuv420p", "-color_range", "tv",
           "-crf", "18", "-movflags", "+faststart",
           "-an", output)
    result = probe(output)
    stream = result["streams"][0]
    duration = float(stream.get("duration", result["format"]["duration"]))
    make_sheet(output, stage / "sheets" / f"{shot.name}.jpg", duration, width, height)
    return {
        "name": name,
        "source": str(shot.source),
        "duration_s": round(duration, 3),
        "width": stream["width"],
        "height": stream["height"],
        "orientation": "portrait" if shot.portrait else "landscape",
        "description": shot.description,
        "stable_ranges": shot.stable_ranges,
    }


def music(stage):
    # Four chords, four bars each at 100 BPM. Smooth envelopes hide the loop seam.
    chords = [(110, 130.81, 164.81, 246.94), (87.31, 130.81, 164.81, 220),
              (130.81, 164.81, 196, 293.66), (98, 146.83, 220, 261.63)]
    pad = []
    for index, notes in enumerate(chords):
        start = 9.6 * index
        envelope = f"if(between(t,{start:.1f},{start + 9.6:.1f}),sin(PI*(t-{start:.1f})/9.6)^0.45,0)"
        voices = "+".join(f"0.029*sin({2*pi*f:.9f}*t)+0.006*sin({4*pi*f:.9f}*t)" for f in notes)
        pad.append(f"({envelope})*({voices})")
    bed = "+".join(pad)
    pulse = "0.021*sin(2*PI*55*t)*sin(PI*min(mod(t,0.6)/0.24,1))^2"
    side = "0.013*sin(2*PI*329.63*t)*sin(PI*t/38.4)^2"
    loop = f"aevalsrc='{bed}+{pulse}+{side}|{bed}+{pulse}-{side}':s=48000:d=38.4"
    filters = ("aloop=loop=-1:size=1843200,atrim=end=330,afade=d=2.4,"
               "afade=t=out:st=325:d=5")
    measure = "loudnorm=I=-16:TP=-1.5:LRA=8:print_format=json"
    result = ffmpeg("-f", "lavfi", "-i", loop, "-af", f"{filters},{measure}",
                    "-f", "null", "-", stderr=subprocess.PIPE, text=True)
    stats = json.loads(re.search(r'\{\s*"input_i".*?\}', result.stderr, re.S)[0])
    gain = -16 - float(stats["input_i"])
    if float(stats["input_tp"]) + gain > -1.5:
        gain = -1.5 - float(stats["input_tp"])
    output = stage / "music-placeholder.wav"
    ffmpeg("-v", "error", "-f", "lavfi", "-i", loop, "-af", f"{filters},volume={gain:.3f}dB",
           "-ar", "48000", "-ac", "2", "-c:a", "pcm_s24le", output)
    measured = ffmpeg("-i", output, "-af", measure, "-f", "null", "-",
                      stderr=subprocess.PIPE, text=True)
    final = json.loads(re.search(r'\{\s*"input_i".*?\}', measured.stderr, re.S)[0])
    print(f"music-placeholder.wav: {final['input_i']} LUFS, {final['input_tp']} dBTP", flush=True)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--library", type=Path,
                        default=Path.home() / "Desktop/Lab Studies in Systems Design")
    parser.add_argument("--archive", type=Path, default=Path.home() / "orca/Lab-Studies-in-Systems-Design")
    parser.add_argument("--gecko-source", type=Path, help="Optional verified 4 Dec source clip")
    args = parser.parse_args()
    shots = sources(args.library, args.archive)
    if args.gecko_source:
        shots.append(Shot("gecko-live-20261204", args.gecko_source.resolve(),
                          "Live animal event from the 4 Dec deployment."))
    images = args.library / "outcomes/assignment5-presentation-assets/images"
    stills = [images / name for name in (
        "cover/cover-server-codex.png", "cover/cover-camera-codex.png",
        "ai_flicker_bands.png", "ai_background_learning.png", "ai_data_flow_hero.png",
    )]
    metadata = shots[6].source.with_name("camera01-20261209-202929-28e833.json")
    missing = [str(path) for path in [*(shot.source for shot in shots), *stills, metadata]
               if not path.is_file()]
    if missing:
        parser.error("missing source files:\n" + "\n".join(missing))

    MEDIA.mkdir(parents=True, exist_ok=True)
    with TemporaryDirectory(prefix=".prepare-", dir=MEDIA) as temp:
        stage = Path(temp)
        for directory in ("images", "sheets"):
            (stage / directory).mkdir()
        index = []
        for shot in shots:
            print(shot.name, flush=True)
            index.append(proxy(shot, stage))
        for path in stills:
            shutil.copyfile(path, stage / "images" / path.name)
        shutil.copyfile(metadata, stage / "night-hand-19khz.json")
        music(stage)
        (stage / "index.json").write_text(json.dumps(index, indent=2) + "\n", encoding="utf-8")
        for path in sorted(stage.rglob("*")):
            if path.is_file() and path.name != "index.json":
                target = MEDIA / path.relative_to(stage)
                target.parent.mkdir(parents=True, exist_ok=True)
                path.replace(target)
        (stage / "index.json").replace(MEDIA / "index.json")


if __name__ == "__main__":
    main()
