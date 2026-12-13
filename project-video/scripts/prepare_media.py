#!/usr/bin/env python3
"""Build silent editing proxies, one-second contact sheets and the temporary score."""

from dataclasses import dataclass
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime
from math import ceil, floor, pi
from pathlib import Path
from tempfile import TemporaryDirectory
from zoneinfo import ZoneInfo
import argparse
import fcntl
import hashlib
import io
import json
import re
import shutil
import subprocess

from PIL import Image, ImageDraw, ImageFont
from redaction_tracks import REPLACED, TRACKS


PROJECT = Path(__file__).resolve().parents[1]
MEDIA = PROJECT / "public/media"
NIGHT = "camera01-20261209-202929-28e833-night-hand-19khz"
# Phone takes and screen recordings from 12 Dec, inside the file library.
RAW_CLIPS = "localdata/presentation-raw/2026-12/video-clips-raw"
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
FLICKER_PHOTO = "flicker-before-fix-20261209-console-photo.jpg"
THERMAL_TAKES = ("ev-thermal-live-page", "ev-thermal-history-4x")
CONSOLE_SCREEN_SYNC = Path(__file__).with_name("sync-20261212.json")
CONSOLE_SCREEN_CROP = (3432, 2036, 120, 184)
EARLY_CONSOLE_SCREEN = "ev-screen-console-20261212-130501"
RESHOOT_PHOTO = "gecko-in-enclosure-20261212-photo.jpg"
ENCLOSURE_EVENT = "20261212-130652-8f679b"
ENCLOSURE_EVENT_STEM = "gecko-enclosure-event-20261212"
ENCLOSURE_CARD_STEM = "ev-mongodb-gecko-event"
ENCLOSURE_RANGES = (
    (0.0, 1.8, "Pre-roll shows the gecko resting along the right rail."),
    (1.8, 4.15, "The gecko starts turning along the rail before the first logged motion."),
    (4.15, 8.5, "The gecko moves on the rail; a hand is briefly visible at the right edge."),
    (16.8, 23.2, "The gecko turns and crawls along the white enclosure ledge."),
    (27.0, 34.3, "The gecko raises its head and turns beside the white duct."),
)
RESHOOT_RANGES = {
    "ev-gecko-enclosure-20261212": (
        (0.6, 3.0, "The gecko turns and steps down from the white enclosure edge."),
        (7.7, 8.9, "The gecko walks across the front rail."),
        (13.9, 15.1, "Close side view of the gecko walking along the rail."),
        (22.0, 25.3, "The gecko advances along the rail before the hand enters."),
        (25.4, 27.1, "A hand gestures close to the gecko as it turns at the rail."),
        (29.5, 37.7, "The gecko climbs onto the sensor ledge beside the white duct."),
        (43.5, 48.0, "English CAM01 dashboard shows the gecko and its green tracking overlay."),
        (62.6, 65.7, "Close view of the gecko at the sensor ledge before the pan to the laptop."),
        (71.7, 76.8, "The CAM01 timeline popup replays the gecko by the rail."),
    ),
    "ev-rack-pan-20261212": (
        (0.15, 2.35, "Router antennas, white power strip and connected cables."),
        (3.65, 5.15, "Pan over the control electronics, board and wiring."),
        (5.2, 6.75, "Rack base with the disk and connected wiring."),
        (7.55, 8.65, "Enclosure interior and white duct above the rack electronics."),
        (15.55, 18.25, "Router, power strip and rack cabling, with the label covered."),
    ),
}
LOCAL_GECKOS = (
    ("20261112-062114-5ee7a7", "gecko-20261112-hand-supported",
     "Daytime CAM01 desk test. A hand brings the live gecko in; it lowers its head over the palm.",
     ((0.0, 3.2), (3.3, 7.0), (10.7, 13.7)), (1.5, 3.2, 4.5, 6.5, 12.0)),
    ("20261112-062255-a9bb21", "gecko-20261112-edge-entry",
     "Daytime CAM01 desk test. The live gecko enters from the lower-right edge, crawls left and turns.",
     ((0.0, 3.5), (3.7, 11.8)), (1.75, 3.6, 5.1, 7.8, 10.0)),
    ("20261112-062305-029af3", "gecko-20261112-table-crawl",
     "Daytime CAM01 desk test. The live gecko turns and walks across the table toward the laptop.",
     ((0.0, 7.0),), (1.1, 2.3, 3.1, 4.0, 6.0)),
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
    crop: tuple[int, int, int, int] | None = None


def sources(library, archive):
    phone = library / RAW_CLIPS
    a5 = library / "localfiles/assignment5"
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
        Shot("a5-hiding", library / "localdata/other-teams/hiding/video-raw/V6-hiding.mp4",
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
    phone = library / RAW_CLIPS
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
        Shot("ev-filtering-20261204", phone / "IMG_2395.MOV",
             "Hand movement and detection overlays on the early camera console on 4 December.",
             ((0.2, 3.6), (6.7, 7.55), (9.35, 13.3), (15.0, 18.8),
              (19.3, 23.5), (24.1, 26), (30.8, 33.5)),
             phone=True),
        Shot("ev-gecko-enclosure-20261212", phone / "IMG_2525.MOV",
             "12 Dec 13:06:39 HKT. Leopard gecko on the enclosure rail, CAM01 dashboard and replay.",
             tuple((start, end) for start, end, _ in RESHOOT_RANGES["ev-gecko-enclosure-20261212"])),
        Shot("ev-rack-pan-20261212", phone / "IMG_2531.MOV",
             "12 Dec 13:08:46 HKT. Rack hardware, router, power strip and cabling with privacy masks.",
             tuple((start, end) for start, end, _ in RESHOOT_RANGES["ev-rack-pan-20261212"])),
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


def make_review_sheet(video, output, duration, width, height, scale, tracks, max_tile_width=None):
    all_boxes = [box_at(track, time, scale, width, height)
                 for track in tracks for time, *_ in track]
    tile_w = min(width, max(x1 - x0 for x0, _, x1, _ in all_boxes) + 56)
    tile_h = min(height, max(y1 - y0 for _, y0, _, y1 in all_boxes) + 56)
    if any(left[0][0] < right[-1][0] and right[0][0] < left[-1][0]
           for i, left in enumerate(tracks) for right in tracks[i + 1:]):
        # Both labels may be visible on diagonally opposite parts of the router.
        tile_w = min(width, max(tile_w, round(width * 0.72)))
        tile_h = min(height, max(tile_h, round(height * 0.94)))
    draw_w = min(tile_w, max_tile_width) if max_tile_width else tile_w
    draw_h = round(tile_h * draw_w / tile_w)
    columns = 8
    count = ceil(duration * 4)
    sheet = Image.new("RGB", (columns * draw_w, ceil(count / columns) * (draw_h + 25)), "#171b20")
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
            x, y = (i % columns) * draw_w, (i // columns) * (draw_h + 25)
            with Image.open(frame) as image:
                crop = image.crop((left, top, left + tile_w, top + tile_h))
                if max_tile_width:
                    crop = crop.resize((draw_w, draw_h), Image.Resampling.LANCZOS)
                sheet.paste(crop, (x, y))
            draw.text((x + 7, y + draw_h + 3), f"{i / 4:.2f} s", font=font, fill="white")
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


def prepare_flicker_photo(source, stage):
    name = "images/ev-flicker-before-photo.jpg"
    check = "sheets/crop-check-ev-flicker-before-photo.jpg"
    # Inset CAM01 corners in the 2000×1500 source, clockwise from upper left:
    # (194, 613), (1284, 488), (1314, 1026), (298, 1193).
    # Coefficients map 1280×720 target pixels back to that quadrilateral.
    perspective = (0.952379366248, 0.1736118297301, 194, -0.0596689597583,
                   0.9226390977034, 613, 0.0000779992702, 0.0000972029832)
    width, height = 1280, 720
    with Image.open(source) as original:
        if original.size != (2000, 1500) or original.getexif().get(274, 1) != 1:
            raise ValueError("Review the CAM01 crop after a change in photo dimensions or orientation")
        corrected = original.convert("RGB").transform(
            (width, height), Image.Transform.PERSPECTIVE, perspective, Image.Resampling.BICUBIC)
    corrected.save(stage / name, quality=96, subsampling=0)
    sheet = Image.new("RGB", (width, height + 180), "#161b23")
    sheet.paste(corrected, (0, 0))
    corners = [(0, 0), (width - 320, 0), (0, height - 180), (width - 320, height - 180)]
    for i, (x, y) in enumerate(corners):
        sheet.paste(corrected.crop((x, y, x + 320, y + 180)), (320 * i, height))
    sheet.save(stage / check, quality=95, subsampling=0)
    return {"name": name, "source": str(source), "duration_s": None, "width": width, "height": height,
            "orientation": "landscape", "description": "Perspective-corrected CAM01 crop showing "
            "rolling light bands before the LED flicker fix.", "stable_ranges": [], "crop_check": check}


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
    if shot.crop:
        crop_width, crop_height, *_ = shot.crop
        width = 2 * round(crop_width * height / crop_height / 2)
        filters += ["crop=" + ":".join(map(str, shot.crop))]
    elif not shot.portrait:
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
    metadata_filter = ["-map_metadata", "-1"] if shot.crop else []
    ffmpeg("-v", "error", "-threads", "3", "-filter_threads", "2", "-filter_complex_threads", "2",
           "-i", shot.source, *trim, *video_filter, "-c:v", "libx264", "-preset", "fast", "-threads", "5",
           "-profile:v", "high", "-pix_fmt", "yuv420p", "-color_range", "tv",
           "-crf", "18", "-movflags", "+faststart",
           *metadata_filter, "-an", output)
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
        tile_limit = 320 if shot.name in RESHOOT_RANGES else None
        make_review_sheet(output, stage / sheet, duration, width, height, scale, tracks, tile_limit)
        entry["mask_check"] = sheet
        command.unlink()
    if shot.editorial_use:
        entry["editorial_use"] = shot.editorial_use
    if shot.name in RESHOOT_RANGES:
        entry["range_descriptions"] = [
            {"range_s": [start, end], "description": description}
            for start, end, description in RESHOOT_RANGES[shot.name]
        ]
    if shot.name == "ev-gecko-enclosure-20261212":
        entry["editing_notes"] = (
            "English dashboard. The camera image and large headings read at 1080p, while "
            "small metadata can be difficult to read. Browser chrome and faces at the edge "
            "are covered. Do not use the stop confirmation around 48–50 s."
        )
        entry["popup_evidence"] = {
            "event_id": "20261212-130652-8f679b",
            "camera_id": "camera01",
            "first_motion_hkt_displayed": "2026-12-12T13:06:52+08:00",
            "clip_window_hkt_displayed": ["13:06:48", "13:07:30"],
            "pre_roll_s_displayed": 4.2,
            "duration_s_displayed": 42,
            "status_displayed": "Incomplete",
        }
    if shot.name == "ev-rack-pan-20261212":
        entry["excluded_from_stable_ranges"] = [
            {"range_s": [11.75, 15.45], "reason": "Classmates and a second laptop; details covered."},
        ]
        entry["router_label_mask_ranges"] = [[0, 4.3], [9, 11.65], [14.5, 18.5]]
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


def thermal_take(stem, stage):
    details = json.loads((MEDIA / f"{stem}.json").read_text())
    name = f"{stem}.mp4"
    path = MEDIA / name
    stream = probe(path)["streams"][0]
    width, height = stream["width"], stream["height"]
    duration = details["duration_s"]
    if not (MEDIA / details["still"]).is_file():
        raise ValueError(f"Missing thermal still for {stem}")
    make_sheet(path, stage / "sheets" / f"{stem}.jpg", duration, width, height)
    return {key: value for key, value in details.items() if key != "usable"} | {
        "name": name, "source": f"Node-RED {details['path']}",
        "width": width, "height": height, "orientation": "landscape",
    }


def prepare_local_geckos(recordings, stage):
    output = stage / "gecko-real"
    output.mkdir(exist_ok=True)
    tile_w, tile_h, label_h = 384, 216, 40
    sheet = Image.new("RGB", (tile_w * 5, (tile_h + label_h) * len(LOCAL_GECKOS)), "#161b23")
    draw = ImageDraw.Draw(sheet)
    font = ImageFont.load_default(size=17)
    entries = []
    for row, (event_id, stem, description, stable, picks) in enumerate(LOCAL_GECKOS):
        source = recordings / f"{event_id}.mp4"
        sidecar = source.with_suffix(".json")
        meta = json.loads(sidecar.read_text())
        if meta["event_id"] != event_id or hashlib.sha256(source.read_bytes()).hexdigest() != meta["sha256"]:
            raise ValueError(f"Local clip does not match its event JSON: {event_id}")
        entry = proxy(Shot(stem, source, description, stable), stage)
        filename = entry["name"]
        (stage / filename).replace(output / filename)
        shutil.copyfile(sidecar, output / f"{stem}.json")
        first_motion = datetime.fromtimestamp(meta["first_motion"], ZoneInfo("Asia/Hong_Kong"))
        entry.update(
            name=f"gecko-real/{filename}",
            event_id=event_id,
            camera_id=meta["camera_id"],
            first_motion_hkt=first_motion.isoformat(timespec="milliseconds"),
            lighting="daytime",
            recorded_pre_roll_s=round(meta["first_motion"] - meta["clip_window"][0], 3),
            event_json=f"gecko-real/{stem}.json",
            contact_sheet="sheets/gecko-real-picks.jpg",
        )
        entries.append(entry)
        for col, second in enumerate(picks):
            frame = ffmpeg("-v", "error", "-ss", second, "-i", output / filename,
                           "-frames:v", "1", "-vf", f"scale={tile_w}:{tile_h}",
                           "-f", "image2pipe", "-c:v", "mjpeg", "-", stdout=subprocess.PIPE).stdout
            x, y = col * tile_w, row * (tile_h + label_h)
            with Image.open(io.BytesIO(frame)) as image:
                sheet.paste(image, (x, y))
            caption = f"CAM01 · {first_motion:%H:%M:%S} HKT · {second:.2f} s"
            draw.text((x + 8, y + tile_h + 4), caption, font=font, fill="white")
            if col == 0:
                draw.text((x + 8, y + tile_h + 22), stem, font=font, fill="#bdc7d6")
    sheet.save(stage / "sheets/gecko-real-picks.jpg", quality=93)
    return entries


def render_enclosure_event_card(database_row, stage):
    width, height, duration = 1920, 1080, 6
    still = stage / "images" / f"{ENCLOSURE_CARD_STEM}.png"
    title = "MongoDB · Read-only event lookup"
    command = (
        'db.getSiblingDB("sd5531").camera_events.find(\n'
        f'  {{event_id: "{database_row["event_id"]}"}},\n'
        '  {_id: 0, event_id: 1, actual_pre_roll_s: 1, sha256: 1}\n'
        ')'
    )
    result = {
        "event_id": database_row["event_id"],
        "actual_pre_roll_s": database_row["actual_pre_roll_s"],
        "sha256": f'{database_row["sha256"][:12]}…',
    }
    terminal = Image.new("RGB", (width, height), "#0d131b")
    draw = ImageDraw.Draw(terminal)
    font = ImageFont.truetype("Menlo.ttc", 35)
    small = ImageFont.truetype("Menlo.ttc", 25)
    draw.text((105, 86), title, font=small, fill="#bdc7d6")
    draw.text((105, 150), "> ", font=font, fill="#caff7a")
    draw.multiline_text((148, 150), command, font=font, fill="#e7edfa", spacing=16)
    draw.multiline_text((148, 435), json.dumps(result, indent=2, ensure_ascii=False),
                        font=font, fill="#e7edfa", spacing=16)
    draw.text((148, 741), "SHA-256 prefix  ·  Original MP4 hash verified", font=small, fill="#bdc7d6")
    terminal.save(still)
    video = stage / f"{ENCLOSURE_CARD_STEM}.mp4"
    ffmpeg("-v", "error", "-loop", "1", "-framerate", "30", "-i", still, "-t", duration,
           "-c:v", "libx264", "-profile:v", "high", "-pix_fmt", "yuv420p", "-crf", "18",
           "-movflags", "+faststart", "-an", video)
    return {"name": video.name, "source": "sd5531.camera_events, read-only find",
            "description": "Read-only MongoDB query and verified event ID, pre-roll and SHA-256 prefix.",
            "still": f"images/{still.name}", "event_id": database_row["event_id"],
            "width": width, "height": height, "orientation": "landscape",
            "duration_s": duration, "stable_ranges": [[0, duration]]}


def prepare_enclosure_event(source, stage):
    sidecar = source.with_suffix(".json")
    meta = json.loads(sidecar.read_text())
    database = json.loads(source.with_suffix(".mongo.json").read_text())
    comparable = ("event_id", "camera_id", "first_motion", "clip_window", "actual_pre_roll_s",
                  "sha256", "duration_s", "status", "partial", "close_reason")
    if (meta["event_id"] != ENCLOSURE_EVENT or meta["camera_id"] != "camera01"
            or any(meta[key] != database[key] for key in comparable)
            or hashlib.sha256(source.read_bytes()).hexdigest() != meta["sha256"]):
        raise ValueError("Enclosure clip, event sidecar and MongoDB result must agree")
    entry = proxy(Shot(ENCLOSURE_EVENT_STEM, source, "CAM01 leopard gecko event in the enclosure.",
                       tuple((start, end) for start, end, _ in ENCLOSURE_RANGES)), stage)
    output = stage / "gecko-real"
    output.mkdir(exist_ok=True)
    filename = entry["name"]
    (stage / filename).replace(output / filename)
    zone = ZoneInfo("Asia/Hong_Kong")
    entry.update(
        name=f"gecko-real/{filename}",
        event_id=meta["event_id"],
        camera_id=meta["camera_id"],
        first_motion_hkt=datetime.fromtimestamp(meta["first_motion"], zone).isoformat(timespec="milliseconds"),
        clip_window_hkt=[datetime.fromtimestamp(t, zone).isoformat(timespec="milliseconds")
                         for t in meta["clip_window"]],
        recorded_pre_roll_s=meta["actual_pre_roll_s"],
        sha256=meta["sha256"],
        status=meta["status"],
        close_reason=meta["close_reason"],
        event_json=f"gecko-real/{sidecar.name}",
        contact_sheet=f"sheets/{ENCLOSURE_EVENT_STEM}.jpg",
        range_descriptions=[{"range_s": [start, end], "description": description}
                            for start, end, description in ENCLOSURE_RANGES],
    )
    return [entry, render_enclosure_event_card(database, stage)]


def reshoot_picks(photo, stage):
    photo_path = f"images/{RESHOOT_PHOTO}"
    shutil.copyfile(photo, stage / photo_path)
    output = "sheets/reshoot-1212-picks.jpg"
    picks = [
        ("ev-gecko-enclosure-20261212", 2.8, "Gecko on the enclosure edge"),
        ("ev-gecko-enclosure-20261212", 14.4, "Walking along the front rail"),
        ("ev-gecko-enclosure-20261212", 26.4, "Hand gestures near the rail"),
        ("ev-gecko-enclosure-20261212", 35.5, "Climbing onto the sensor ledge"),
        ("ev-gecko-enclosure-20261212", 45, "English CAM01 console"),
        ("ev-gecko-enclosure-20261212", 73, "CAM01 replay popup"),
        ("ev-rack-pan-20261212", 4.75, "Control electronics"),
        ("ev-rack-pan-20261212", 16.5, "Rack router, label covered"),
    ]
    tile = (480, 270)
    row_height = tile[1] + 28
    sheet = Image.new("RGB", (tile[0] * 3, row_height * 3), "#15191f")
    draw = ImageDraw.Draw(sheet)
    font = ImageFont.load_default(size=18)
    for i, (stem, second, caption) in enumerate(picks):
        video = stage / f"{stem}.mp4"
        if not video.is_file():
            video = MEDIA / video.name
        frame = ffmpeg("-v", "error", "-ss", second, "-i", video, "-frames:v", "1",
                       "-vf", "scale=480:270", "-f", "image2pipe", "-c:v", "png", "-",
                       stdout=subprocess.PIPE).stdout
        x, y = (i % 3) * tile[0], (i // 3) * row_height
        with Image.open(io.BytesIO(frame)) as image:
            sheet.paste(image, (x, y))
        draw.text((x + 8, y + tile[1] + 4), f"{second:g} s · {caption}", fill="white", font=font)
    with Image.open(photo) as image:
        width, height = image.size
        image.thumbnail(tile, Image.Resampling.LANCZOS)
        sheet.paste(image, (2 * tile[0] + (tile[0] - image.width) // 2, 2 * row_height))
    draw.text((2 * tile[0] + 8, 2 * row_height + tile[1] + 4),
              "Owner photo · gecko in the enclosure", fill="white", font=font)
    sheet.save(stage / output, quality=92)
    return {"name": photo_path, "source": str(photo), "width": width, "height": height,
            "orientation": "landscape", "stable_ranges": [], "contact_sheet": output,
            "description": "12 Dec owner photo of the leopard gecko beside the enclosure duct."}


def prepare_console_screens(sources, sync, stage):
    late, early = sources
    shots = (
        Shot(Path(sync["screen"]).stem, late,
             "CAM01 live tracking, recording state and 13:06:52 event replay.",
             tuple(tuple(item["screen_s"]) for item in sync["stable_ranges"]), crop=CONSOLE_SCREEN_CROP),
        Shot(EARLY_CONSOLE_SCREEN, early,
             "Earlier CAM01 hand test with the gecko at the edge of the camera view.",
             ((0.3, 5.5), (8.5, 20.8), (26.0, 33.4), (35.5, 46.7), (47.6, 62.0)),
             blur=True, crop=CONSOLE_SCREEN_CROP),
    )
    entries = []
    for shot in shots:
        stream = probe(shot.source)["streams"][0]
        if (stream["width"], stream["height"]) != (3672, 2390):
            raise ValueError("Confirm the console page crop against the source dimensions")
        entry = proxy(shot, stage)
        entry["crop_xywh"] = [*CONSOLE_SCREEN_CROP[2:], *CONSOLE_SCREEN_CROP[:2]]
        entry["privacy_crop"] = "macOS menu and Safari chrome, including the URL, tabs and bookmarks"
        entries.append(entry)
    entries[0]["sync_file"] = CONSOLE_SCREEN_SYNC.name
    shutil.copyfile(CONSOLE_SCREEN_SYNC, stage / CONSOLE_SCREEN_SYNC.name)
    picks = (
        ((2.9, "Gecko steps off the edge"), (15.7, "CAM01 records"), (33.2, "Live gecko tracking"),
         (45.9, "Tracking and recording status"), (70.6, "Event popup"), (73.8, "Recorded CAM01 playback")),
        ((0.7, "Hand enters the camera image"), (9.5, "Hand on the mat"), (14.2, "Hand test"),
         (26.2, "Gecko at the right edge"), (39.4, "Hand passes over the mat"), (58.5, "CAM01 idle")),
    )
    tile_width, tile_height = 480, 285
    row_height = tile_height + 29
    sheet = Image.new("RGB", (tile_width * 3, row_height * 4), "#15191f")
    draw = ImageDraw.Draw(sheet)
    label_font = ImageFont.load_default(size=16)
    for entry, take_picks, label, row_start in zip(entries, picks, ("13:06:38", "13:05:01"), (0, 2)):
        for i, (second, caption) in enumerate(take_picks):
            frame = ffmpeg("-v", "error", "-ss", second, "-i", stage / entry["name"], "-frames:v", "1",
                           "-vf", f"scale={tile_width}:-2", "-f", "image2pipe", "-c:v", "png", "-",
                           stdout=subprocess.PIPE).stdout
            x, y = (i % 3) * tile_width, (row_start + i // 3) * row_height
            with Image.open(io.BytesIO(frame)) as image:
                sheet.paste(image, (x, y))
            draw.text((x + 6, y + tile_height + 4), f"{label}  ·  {second:g} s  ·  {caption}",
                      font=label_font, fill="white")
    sheet.save(stage / "sheets" / "screenrec-1212.jpg", quality=93)
    return entries


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--library", type=Path,
                        default=Path.home() / "Desktop/Lab Studies in Systems Design")
    parser.add_argument("--archive", type=Path, default=Path.home() / "orca/Lab-Studies-in-Systems-Design")
    parser.add_argument("--gecko-source", type=Path, help="Optional verified 4 Dec source clip")
    parser.add_argument("--only", nargs="+", metavar="NAME", help="Rebuild just these proxy stems")
    args = parser.parse_args()
    shots = sources(args.library, args.archive)
    owner_dir = args.library / "localdata/presentation-raw/2026-12/owner-photos"
    local_recordings = args.library / "localdata/Video_SD5531/recordings"
    gecko_sources = [local_recordings / f"{event}{suffix}" for event, *_ in LOCAL_GECKOS
                     for suffix in (".mp4", ".json")]
    build_owner_photos = not args.only or "owner-photos" in args.only
    build_flicker = "flicker-photo" in (args.only or ()) or (not args.only and (owner_dir / FLICKER_PHOTO).is_file())
    build_geckos = "gecko-real" in (args.only or ()) or (not args.only and all(p.is_file() for p in gecko_sources))
    enclosure_sources = [MEDIA / "gecko-real" / f"{ENCLOSURE_EVENT}{suffix}"
                         for suffix in (".mp4", ".json", ".mongo.json")]
    build_enclosure_event = ("gecko-real-event" in (args.only or ())
                             or (not args.only and all(p.is_file() for p in enclosure_sources)))
    reshoot_photo = owner_dir / RESHOOT_PHOTO
    build_reshoot = "reshoot-picks" in (args.only or ()) or (not args.only and reshoot_photo.is_file())
    screen_sync = json.loads(CONSOLE_SCREEN_SYNC.read_text())
    console_screens = [args.library / RAW_CLIPS / filename for filename in
                       (screen_sync["screen_source"], "录屏2026-12-12 13.05.01.mov")]
    build_console_screens = ("screenrec-1212" in (args.only or ())
                             or (not args.only and all(p.is_file() for p in console_screens)))
    if args.gecko_source:
        shots.append(Shot("gecko-live-20261204", args.gecko_source.resolve(),
                          "Live animal event from the 4 Dec deployment."))
    metadata = shots[6].source.with_name("camera01-20261209-202929-28e833.json")
    build_grid = not args.only or "ev-firstrun-grid" in args.only
    index_takes = ["ev-unittests.mp4", "screens/hiding-habitat.mp4"]
    thermal_takes = [stem for stem in THERMAL_TAKES
                     if (MEDIA / f"{stem}.mp4").is_file() and (MEDIA / f"{stem}.json").is_file()]
    if args.only:
        unknown = (set(args.only) - {shot.name for shot in shots}
                   - {"ev-firstrun-grid", "ev-unittests", "owner-photos", "flicker-photo", "gecko-real", "thermal-pages",
                      "reshoot-picks", "gecko-real-event", "screenrec-1212"})
        if unknown:
            parser.error("unknown proxy stems: " + ", ".join(sorted(unknown)))
        if "ev-unittests" in args.only and not (MEDIA / "ev-unittests.mp4").is_file():
            parser.error("run capture_unittests.mjs before indexing ev-unittests")
        if "thermal-pages" in args.only and not thermal_takes:
            parser.error("record thermal-pages with capture_screens.mjs before indexing")
        shots = [shot for shot in shots if shot.name in args.only]
    images = args.library / "outcomes/assignment5-presentation-assets/images"
    stills = [images / name for name in (
        "cover/cover-server-codex.png", "cover/cover-camera-codex.png",
        "ai_flicker_bands.png", "ai_background_learning.png", "ai_data_flow_hero.png",
    )]
    required = [shot.source for shot in shots]
    if build_owner_photos:
        required += [owner_dir / original for original, _, _ in OWNER_PHOTOS]
    if build_flicker:
        required.append(owner_dir / FLICKER_PHOTO)
    if build_geckos:
        required.extend(gecko_sources)
    if build_enclosure_event:
        required.extend(enclosure_sources)
    if build_reshoot:
        required.append(reshoot_photo)
    if build_console_screens:
        required.extend(console_screens)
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
        if build_flicker:
            index.append(prepare_flicker_photo(owner_dir / FLICKER_PHOTO, stage))
        if build_geckos:
            index.extend(prepare_local_geckos(local_recordings, stage))
        if build_enclosure_event:
            index.extend(prepare_enclosure_event(enclosure_sources[0], stage))
        if build_reshoot:
            index.append(reshoot_picks(reshoot_photo, stage))
        if build_console_screens:
            index.extend(prepare_console_screens(console_screens, screen_sync, stage))
        if build_grid:
            print("ev-firstrun-grid", flush=True)
            index.append(first_run_grid(args.library, stage))
        for name in index_takes:
            if (MEDIA / name).is_file():
                index.append(retained_take(name, stage))
        if not args.only or "thermal-pages" in args.only:
            index.extend(thermal_take(stem, stage) for stem in thermal_takes)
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
