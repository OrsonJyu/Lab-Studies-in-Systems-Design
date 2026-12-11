#!/usr/bin/env python3
"""Build silent editing proxies, one-second contact sheets and the temporary score."""

from dataclasses import dataclass
from concurrent.futures import ThreadPoolExecutor
from math import ceil, floor, pi
from pathlib import Path
from tempfile import TemporaryDirectory
import argparse
import fcntl
import json
import re
import shutil
import subprocess

from PIL import Image, ImageDraw, ImageFont
from redaction_tracks import REPLACED, TRACKS


PROJECT = Path(__file__).resolve().parents[1]
MEDIA = PROJECT / "public/media"
NIGHT = "camera01-20261209-202929-28e833-night-hand-19khz"
OWNER_PHOTOS = (
    ("router-disk-spaced-apart-table.jpg", "photo-router-disk-apart.jpg",
     "Router and 2 TB disk dock spaced apart on a table for the Wi-Fi fix."),
    ("rock-and-2tb-disk-on-board.jpg", "photo-rock-disk-board.jpg",
     "ROCK 4C+ and Seagate 2 TB disk on a wooden board."),
    ("rack-router-cables-HAS-WIFI-NOTE.jpg", "photo-rack-router-masked.jpg",
     "Router and cabling in the rack, with the handwritten label covered."),
    ("console-20261204-evening-timeline.png", "photo-console-20261204.png",
     "Early Chinese console showing the evening timeline on 4 December."),
)


@dataclass(frozen=True)
class Shot:
    name: str
    source: Path
    description: str
    stable_ranges: tuple[tuple[float, float], ...] = ()
    phone: bool = False
    portrait: bool = False
    limit: float | None = None
    blur: bool = False
    editorial_use: str | None = None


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
        Shot("raw-router-conduit-masked", phone / "a287febdb5d189009e0d056eaf545af7.mp4",
             "Router ports, cable bundle, conduit and camera bracket, with labels masked.",
             ((0.25, 1.75), (3.8, 8.25), (11.6, 13.5), (17, 17.9)), phone=True, portrait=True),
        Shot("raw-thermal-hand", phone / "e91d88d56da785db7779394ea6706d5f.mp4",
             "Hand test of the thermal sensor beside the laptop heatmap.",
             ((5.8, 9.4),), phone=True),
        Shot("raw-rock-router-hdd-masked", phone / "eab7da0267f1682416eda251075313dd.mp4",
             "ROCK board and fan, router LEDs and disk dock, with router labels masked.",
             ((0.4, 12.2), (15.25, 17.45), (21.4, 22.1)), phone=True),
        Shot("raw-ip-camera-mount-masked", phone / "fc95ed0bbd8524847ab40ec31aa448c6.mp4",
             "Camera mount, ROCK and shelf router, with router labels masked.",
             ((0.3, 5.4), (19.15, 21.0)), phone=True, portrait=True),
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
             editorial_use="do not use (other team)"),
        Shot("a3-ring-buffer-timeline", a3 / "21_Video_ring_buffer_timeline.mp4",
             "Assignment 3 ring buffer and timeline interface.", ((0, 20.9),)),
        Shot("a3-hand-vs-toy-gecko", a3 / "22_Video_hand_vs_gecko_replay.mp4",
             "Assignment 3 hand and toy-gecko comparison replay.", ((0, 26),)),
        Shot("a3-toy-gecko-box", a3 / "23_Video_gecko_box_replay.mp4",
             "Assignment 3 tracked toy gecko in a desk-test enclosure.", ((0, 30),)),
        Shot("a3-toy-gecko-raw", a3 / "24_Video_raw_clip_gecko_pulled.mp4",
             "Assignment 3 raw clip of a toy gecko being pulled across the enclosure.", ((0, 20.9),)),
        *evidence_sources(library),
    ]


def evidence_sources(library):
    files = library / "localdata/presentation-raw/Photos-Videos"
    return [
        Shot("ev-latency-clock", files / "IMG_1901.MOV",
             "IP camera pointed at a running laptop clock during the home latency test.",
             ((0.5, 8), (11.5, 16.3), (20, 29.8)), phone=True, portrait=True),
        Shot("ev-handtest-1", files / "IMG_1902.MOV",
             "Home hand-trigger test in the early web view; development terminal obscured.",
             ((3.5, 12), (22, 29), (38, 48), (52.5, 58)), phone=True),
        Shot("ev-handtest-2", files / "IMG_1903.MOV",
             "Early web-view replay showing pre-roll and hand entry; desktop details obscured.",
             ((7.5, 13), (26, 35), (43, 50), (60.5, 67.5)), phone=True),
        Shot("ev-toygecko-onsite", files / "IMG_1908.MOV",
             "On-site test of motion-triggered recording with a bright green toy gecko.",
             ((0.2, 1.85), (18, 24), (36, 44), (61, 74)), phone=True),
        Shot("ev-hand-onsite", files / "IMG_1907.MOV",
             "On-site hand comparison in the early web view; face blurred in the camera feed.",
             ((0.1, 1.3), (3.5, 7.8), (8.75, 13), (24.3, 27.5), (30.5, 37.6)),
             phone=True, blur=True),
        Shot("ev-filtering-20261204", Path.home() / "Downloads/IMG_2395.MOV",
             "Hand movement and detection overlays on the early camera console on 4 December.",
             ((0.2, 3.6), (6.7, 7.55), (9.35, 13.3), (15.0, 18.8),
              (19.3, 23.5), (24.1, 26), (30.8, 33.5)),
             phone=True),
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


def box_at(keys, time, scale, width, height):
    if time < keys[0][0] or time > keys[-1][0]:
        return None
    before, after = next((left, right) for left, right in zip(keys, keys[1:])
                         if left[0] <= time <= right[0])
    progress = (time - before[0]) / (after[0] - before[0])
    x0, y0, x1, y1 = [(a + (b - a) * progress) * factor
                      for a, b, factor in zip(before[1:], after[1:], scale * 2)]
    pad_x = 0.15 * (x1 - x0) + 12
    pad_y = 0.15 * (y1 - y0) + 12
    return (max(0, floor(x0 - pad_x)), max(0, floor(y0 - pad_y)),
            min(width, ceil(x1 + pad_x)), min(height, ceil(y1 + pad_y)))


def redaction_commands(name, stage, width, height):
    (basis_width, basis_height), tracks = TRACKS[name]
    scale = (width / basis_width, height / basis_height)
    commands = stage / f"{name}.commands"
    with commands.open("w", encoding="ascii") as out:
        for index, track in enumerate(tracks):
            target = f"drawbox@mask{index}"
            for frame in range(ceil(track[0][0] * 30), floor(track[-1][0] * 30) + 2):
                # Timestamp before the frame by a fraction of a tick to avoid rounding ties.
                time = frame / 30
                box = box_at(track, time, scale, width, height)
                x0, y0, x1, y1 = box or (width, height, width + 2, height + 2)
                options = ", ".join(f"{target} {param} {value}" for param, value in
                                    zip(("x", "y", "w", "h"), (x0, y0, x1 - x0, y1 - y0)))
                out.write(f"{max(0, time - 0.001):.6f} {options};\n")
    return commands, scale, tracks


def make_review_sheet(video, output, duration, width, height, scale, tracks):
    all_boxes = [box_at(track, time, scale, width, height)
                 for track in tracks for time, *_ in track]
    tile_w = min(width, max(x1 - x0 for x0, _, x1, _ in all_boxes) + 56)
    tile_h = min(height, max(y1 - y0 for _, y0, _, y1 in all_boxes) + 56)
    if any(left[0][0] < right[-1][0] and right[0][0] < left[-1][0]
           for i, left in enumerate(tracks) for right in tracks[i + 1:]):
        # Both labels may be visible on diagonally opposite parts of the router.
        tile_w = min(width, max(tile_w, round(width * 0.72)))
        tile_h = min(height, max(tile_h, round(height * 0.94)))
    columns = 8
    count = ceil(duration * 4)
    sheet = Image.new("RGB", (columns * tile_w, ceil(count / columns) * (tile_h + 25)), "#171b20")
    draw = ImageDraw.Draw(sheet)
    font = ImageFont.load_default(size=16)
    with TemporaryDirectory(dir=output.parent) as frames:
        ffmpeg("-v", "error", "-i", video, "-vf", "fps=4:round=up", "-q:v", "3",
               Path(frames) / "%05d.jpg")
        for i, frame in enumerate(sorted(Path(frames).glob("*.jpg"))):
            boxes = [box for track in tracks
                     if (box := box_at(track, i / 4, scale, width, height))]
            cx = (min(b[0] for b in boxes) + max(b[2] for b in boxes)) // 2 if boxes else width // 2
            cy = (min(b[1] for b in boxes) + max(b[3] for b in boxes)) // 2 if boxes else height // 2
            left = max(0, min(width - tile_w, cx - tile_w // 2))
            top = max(0, min(height - tile_h, cy - tile_h // 2))
            x, y = (i % columns) * tile_w, (i // columns) * (tile_h + 25)
            with Image.open(frame) as image:
                sheet.paste(image.crop((left, top, left + tile_w, top + tile_h)), (x, y))
            draw.text((x + 7, y + tile_h + 3), f"{i / 4:.2f} s", font=font, fill="white")
    sheet.save(output, quality=86)


def prepare_owner_photos(directory, stage):
    rows = []
    for original, filename, description in OWNER_PHOTOS:
        source = directory / original
        output = stage / "images" / filename
        with Image.open(source) as original_image:
            width, height = original_image.size
            review = {}
            if filename == "photo-rack-router-masked.jpg":
                if (width, height) != (2000, 1500) or original_image.getexif().get(274, 1) != 1:
                    raise ValueError("Review the router photo mask after a change in dimensions or orientation")
                image = original_image.convert("RGB")
                x0, y0, x1, y1 = (865, 380, 1190, 465)
                mx, my = ceil((x1 - x0) * 0.15), ceil((y1 - y0) * 0.15)
                bounds = (x0 - mx, y0 - my, x1 + mx, y1 + my)
                ImageDraw.Draw(image).rectangle(bounds, fill="#15191f")
                image.save(output, quality=96, subsampling=0)
                check = "sheets/mask-check-photo-rack-router.jpg"
                with Image.open(output) as masked_image:
                    masked_image.crop((bounds[0] - 100, bounds[1] - 75,
                                       bounds[2] + 100, bounds[3] + 85)).save(stage / check, quality=96)
                review["mask_check"] = check
            else:
                shutil.copyfile(source, output)
            if filename == "photo-console-20261204.png":
                review["editorial_use"] = "Small inset only; early Chinese console."
        rows.append({"name": f"images/{filename}", "source": str(source), "duration_s": None,
                     "width": width, "height": height,
                     "orientation": "portrait" if height > width else "landscape",
                     "description": description, "stable_ranges": [], **review})
    return rows


def filtering_router_review(video, output):
    """Show the router once per quarter second at native proxy crop resolution."""
    width, height = 768, 504
    start, last = 7, 13
    columns = 5
    count = (last - start) * 4 + 1
    sheet = Image.new("RGB", (columns * width, ceil(count / columns) * (height + 24)), "#171b20")
    draw = ImageDraw.Draw(sheet)
    font = ImageFont.load_default(size=16)
    with TemporaryDirectory(dir=output.parent) as folder:
        ffmpeg("-v", "error", "-ss", start, "-i", video, "-frames:v", count,
               "-vf", f"fps=4:round=up,crop={width}:{height}:1152:250",
               "-q:v", "2", Path(folder) / "%03d.jpg")
        frames = sorted(Path(folder).glob("*.jpg"))
        if len(frames) != count:
            raise ValueError(f"Router review needs {count} frames; got {len(frames)}")
        for i, frame in enumerate(frames):
            x, y = (i % columns) * width, (i // columns) * (height + 24)
            with Image.open(frame) as image:
                sheet.paste(image, (x, y))
            draw.text((x + 7, y + height + 3), f"{start + i / 4:.2f} s", font=font, fill="white")
    sheet.save(output, quality=90)


def proxy(shot, stage):
    width, height = (1080, 1920) if shot.portrait else (1920, 1080)
    high_resolution_phone = shot.phone and shot.source.suffix.lower() == ".mov"
    filters = []
    if shot.phone and not high_resolution_phone:
        filters += ["deshake=rx=16:ry=16:edge=mirror"]
    if not shot.portrait:
        filters += ["crop=w='trunc(min(iw,ih*16/9)/2)*2':h='trunc(min(ih,iw*9/16)/2)*2'"]
    filters += [f"scale={width}:{height}:flags=lanczos:out_range=tv", "setsar=1", "fps=30"]
    if high_resolution_phone:
        filters += ["deshake=rx=16:ry=16:edge=mirror:search=less"]
    source_duration = None
    if shot.name in TRACKS:
        command, scale, tracks = redaction_commands(shot.name, stage, width, height)
        color = "white" if shot.blur else "0x15191f"
        redaction = [f"sendcmd=f='{command}'"]
        redaction += [f"drawbox@mask{i}=x={width}:y={height}:w=2:h=2:color={color}:t=fill"
                      for i in range(len(tracks))]
        if shot.blur:
            source_duration = float(probe(shot.source)["format"]["duration"])
            channel = "if(gt(val,0),255,0)"
            mask = (f"color=black:s={width}x{height}:r=30:d={source_duration},format=yuv420p,"
                    f"lutyuv=y=0:u=0:v=0,{','.join(redaction)},"
                    f"lutyuv=y='{channel}':u='{channel}':v='{channel}'[mask]")
            graph = (f"[0:v]{','.join(filters)},split[body][soft];"
                     f"[soft]boxblur=luma_radius=42:luma_power=5:chroma_radius=22:chroma_power=5[blur];"
                     f"{mask};[body][blur][mask]maskedmerge[out]")
        else:
            filters += redaction
    name = f"{shot.name}.mp4"
    output = stage / name
    limit = shot.limit or source_duration
    trim = ["-t", str(limit)] if limit else []
    video_filter = (["-filter_complex", graph, "-map", "[out]"] if shot.blur else
                    ["-map", "0:v:0", "-vf", ",".join(filters)])
    ffmpeg("-v", "error", "-threads", "3", "-filter_threads", "2", "-filter_complex_threads", "2",
           "-i", shot.source, *trim, *video_filter, "-c:v", "libx264", "-preset", "fast", "-threads", "5",
           "-profile:v", "high", "-pix_fmt", "yuv420p", "-color_range", "tv",
           "-crf", "18", "-movflags", "+faststart",
           "-an", output)
    result = probe(output)
    stream = result["streams"][0]
    duration = float(stream.get("duration", result["format"]["duration"]))
    make_sheet(output, stage / "sheets" / f"{shot.name}.jpg", duration, width, height)
    entry = {
        "name": name,
        "source": str(shot.source),
        "duration_s": round(duration, 3),
        "width": stream["width"],
        "height": stream["height"],
        "orientation": "portrait" if shot.portrait else "landscape",
        "description": shot.description,
        "stable_ranges": shot.stable_ranges,
    }
    if shot.name in TRACKS:
        check = "face-check" if shot.blur else "mask-check"
        sheet = f"sheets/{check}-{shot.name}.jpg"
        make_review_sheet(output, stage / sheet, duration, width, height, scale, tracks)
        entry["mask_check"] = sheet
        command.unlink()
    if shot.editorial_use:
        entry["editorial_use"] = shot.editorial_use
    if shot.name == "ev-filtering-20261204":
        review = "sheets/router-check-ev-filtering-20261204.jpg"
        filtering_router_review(output, stage / review)
        entry["router_review"] = review
        entry["detection_box_ranges"] = [[15.0, 18.8], [19.3, 23.5], [24.1, 26.0]]
        entry["editing_notes"] = ("Use 20–23 s for the clearest moving hand and detection boxes; "
                                  "crop to the camera pane to avoid the early Chinese interface.")
    if shot.name == "night-hand-19khz":
        entry["day_night_transition"] = {
            "proxy_fps": 30,
            "frame_index_base": 0,
            "start_frame": 704,
            "end_frame_exclusive": 747,
            "start_s": round(704 / 30, 6),
            "end_s": 747 / 30,
            "description": "Exposure jumps on frame 704 and returns to a stable image at frame 747.",
        }
    return entry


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


def first_run_grid(library, stage):
    recordings = library / "localdata/Video_SD5531/recordings"
    candidates = [path for path in sorted(recordings.glob("20261105-*.mp4"))
                  if "042300" <= path.stem.split("-")[1] <= "065659"]
    # Filenames use UTC. This is the 12:23–14:56 Hong Kong school run.
    def no_toy_in_excerpt(path):
        if float(probe(path)["format"]["duration"]) < 8:
            return False
        frames = ffmpeg("-v", "error", "-threads", "2", "-i", path, "-t", "8", "-an",
                        "-filter_threads", "1", "-vf", "fps=2,scale=96:54,format=rgb24",
                        "-f", "rawvideo", "-", stdout=subprocess.PIPE).stdout
        # Select excerpts without the fluorescent green toy visible on the desk.
        stride = 96 * 54 * 3
        for offset in range(0, len(frames), stride):
            rgb = frames[offset:offset + stride]
            green = sum(g > 150 and g - r > 49 and g - b > 43
                        for r, g, b in zip(rgb[0::3], rgb[1::3], rgb[2::3]))
            if green >= 7:
                return False
        return bool(frames)

    with ThreadPoolExecutor(max_workers=4) as pool:
        candidates = [p for p, usable in zip(candidates, pool.map(no_toy_in_excerpt, candidates)) if usable]
    if len(candidates) < 24:
        raise ValueError(f"Only {len(candidates)} first-run clips passed the eight-second empty-view check")
    chosen = [candidates[round(i * (len(candidates) - 1) / 23)] for i in range(24)]
    with TemporaryDirectory(dir=stage) as folder:
        def tile(item):
            i, source = item
            output = Path(folder) / f"{i:02}.mp4"
            ffmpeg("-v", "error", "-threads", "2", "-filter_threads", "1", "-i", source,
                   "-an", "-t", "8", "-vf",
                   "fps=30,crop=iw:trunc(ih*0.96/2)*2:0:trunc(ih*0.04/2)*2,"
                   "scale=320:270:force_original_aspect_ratio=increase,crop=320:270,setsar=1",
                   "-c:v", "libx264", "-preset", "fast", "-threads", "2", "-crf", "16", output)
            return output

        with ThreadPoolExecutor(max_workers=4) as pool:
            tiles = list(pool.map(tile, enumerate(chosen)))
        inputs = [part for path in tiles for part in ("-threads", "1", "-i", path)]
        positions = "|".join(f"{i % 6 * 320}_{i // 6 * 270}" for i in range(24))
        stacks = "".join(f"[{i}:v]" for i in range(24))
        output = stage / "ev-firstrun-grid.mp4"
        ffmpeg("-v", "error", *inputs, "-filter_complex_threads", "2", "-filter_complex",
               f"{stacks}xstack=inputs=24:layout={positions}:shortest=1[grid]", "-map", "[grid]",
               "-t", "8", "-an", "-c:v", "libx264", "-preset", "fast", "-threads", "5",
               "-profile:v", "high", "-pix_fmt", "yuv420p", "-color_range", "tv",
               "-crf", "18", "-movflags", "+faststart", output)
    make_sheet(output, stage / "sheets/ev-firstrun-grid.jpg", 8, 1920, 1080)
    return {"name": output.name, "source": str(recordings), "source_files": [p.name for p in chosen],
            "duration_s": 8, "width": 1920, "height": 1080, "orientation": "landscape",
            "description": "24 separate clips from the 5 November school run, played simultaneously.",
            "stable_ranges": [[0, 8]]}


def retained_take(name, stage):
    video = MEDIA / name
    payload = probe(video)
    stream = payload["streams"][0]
    duration = float(stream.get("duration", payload["format"]["duration"]))
    width, height = stream["width"], stream["height"]
    description = ("Actual local run of the four tracker and recorder test modules."
                   if name == "ev-unittests.mp4" else "Hiding dashboard and stored history.")
    result = {"name": name, "source": "origin/code/console-v2 (temporary Git archive)"
              if name == "ev-unittests.mp4" else "Node-RED /dashboard/habitat",
              "duration_s": round(duration, 3), "width": width, "height": height,
              "orientation": "landscape", "description": description}
    if name == "ev-unittests.mp4":
        make_sheet(video, stage / "sheets/ev-unittests.jpg", duration, width, height)
        result["stable_ranges"] = [[0, round(duration, 3)]]
    else:
        result["editorial_use"] = "do not use (other team)"
        result["stable_ranges"] = []
    return result


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--library", type=Path,
                        default=Path.home() / "Desktop/Lab Studies in Systems Design")
    parser.add_argument("--archive", type=Path, default=Path.home() / "orca/Lab-Studies-in-Systems-Design")
    parser.add_argument("--gecko-source", type=Path, help="Optional verified 4 Dec source clip")
    parser.add_argument("--only", nargs="+", metavar="NAME", help="Rebuild just these proxy stems")
    args = parser.parse_args()
    shots = sources(args.library, args.archive)
    owner_dir = args.library / "outcomes/final-demo-video/owner-material-2026-12-12"
    build_owner_photos = not args.only or "owner-photos" in args.only
    if args.gecko_source:
        shots.append(Shot("gecko-live-20261204", args.gecko_source.resolve(),
                          "Live animal event from the 4 Dec deployment."))
    metadata = shots[6].source.with_name("camera01-20261209-202929-28e833.json")
    build_grid = not args.only or "ev-firstrun-grid" in args.only
    index_takes = ["ev-unittests.mp4", "screens/hiding-habitat.mp4"]
    if args.only:
        unknown = (set(args.only) - {shot.name for shot in shots}
                   - {"ev-firstrun-grid", "ev-unittests", "owner-photos"})
        if unknown:
            parser.error("unknown proxy stems: " + ", ".join(sorted(unknown)))
        if "ev-unittests" in args.only and not (MEDIA / "ev-unittests.mp4").is_file():
            parser.error("run capture_unittests.mjs before indexing ev-unittests")
        shots = [shot for shot in shots if shot.name in args.only]
    images = args.library / "outcomes/assignment5-presentation-assets/images"
    stills = [images / name for name in (
        "cover/cover-server-codex.png", "cover/cover-camera-codex.png",
        "ai_flicker_bands.png", "ai_background_learning.png", "ai_data_flow_hero.png",
    )]
    required = [shot.source for shot in shots]
    if build_owner_photos:
        required += [owner_dir / original for original, _, _ in OWNER_PHOTOS]
    if not args.only:
        required += [*stills, metadata]
    missing = [str(path) for path in required
               if not path.is_file()]
    if missing:
        parser.error("missing source files:\n" + "\n".join(missing))

    MEDIA.mkdir(parents=True, exist_ok=True)
    with TemporaryDirectory(prefix=".prepare-", dir=MEDIA) as temp:
        stage = Path(temp)
        for directory in ("images", "sheets"):
            (stage / directory).mkdir()
        index = []
        def build(shot):
            print(shot.name, flush=True)
            return proxy(shot, stage)

        with ThreadPoolExecutor(max_workers=2) as pool:
            index.extend(pool.map(build, shots))
        if build_owner_photos:
            index.extend(prepare_owner_photos(owner_dir, stage))
        if build_grid:
            print("ev-firstrun-grid", flush=True)
            index.append(first_run_grid(args.library, stage))
        for name in index_takes:
            if (MEDIA / name).is_file():
                index.append(retained_take(name, stage))
        if not args.only:
            for path in stills:
                shutil.copyfile(path, stage / "images" / path.name)
            shutil.copyfile(metadata, stage / "night-hand-19khz.json")
            music(stage)
        with (MEDIA / ".index.lock").open("a") as lock:
            fcntl.flock(lock, fcntl.LOCK_EX)
            if args.only and (old_index := MEDIA / "index.json").is_file():
                replaced = {row["name"] for row in index}
                replaced.update(f"{REPLACED[shot.name]}.mp4" for shot in shots if shot.name in REPLACED)
                index = [row for row in json.loads(old_index.read_text()) if row["name"] not in replaced] + index
            (stage / "index.json").write_text(json.dumps(index, indent=2) + "\n", encoding="utf-8")
            for path in sorted(stage.rglob("*")):
                if path.is_file() and path.name != "index.json":
                    target = MEDIA / path.relative_to(stage)
                    target.parent.mkdir(parents=True, exist_ok=True)
                    path.replace(target)
            (stage / "index.json").replace(MEDIA / "index.json")
            for shot in shots:
                if old := REPLACED.get(shot.name):
                    (MEDIA / f"{old}.mp4").unlink(missing_ok=True)
                    (MEDIA / "sheets" / f"{old}.jpg").unlink(missing_ok=True)


if __name__ == "__main__":
    main()
