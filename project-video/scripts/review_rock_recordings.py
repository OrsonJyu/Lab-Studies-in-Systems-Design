#!/usr/bin/env python3
"""Stream motion-time thumbnails over an existing SSH master without writing to the ROCK."""

import argparse
import base64
from collections import Counter
import io
import json
from pathlib import Path
import re
import subprocess

from PIL import Image, ImageDraw, ImageFont


MEDIA = Path(__file__).resolve().parents[1] / "public/media"
DAYS = ("20261204", "20261207", "20261208", "20261209", "20261210", "20261211", "20261212")
EVENT = re.compile(r"\d{8}-\d{6}-[0-9a-f]+")
REMOTE = r"""
import base64
from concurrent.futures import ThreadPoolExecutor
import json
import math
import os
from pathlib import Path
import re
import subprocess
import sys

os.nice(12)
root = Path("/mnt/sd5531-data/camera")
inputs = {"camera01": root / "recordings",
          "camera02": root / "camera02/recordings",
          "camera03": root / "camera03/recordings"}
day = sys.argv[1]
limit = int(sys.argv[2])
selected = set(sys.argv[3].split(","))
event = re.compile(day + r"-\d{6}-[0-9a-f]+")

def preview(item):
    camera, path = item
    row = {"camera": camera, "event": path.stem}
    try:
        metadata = json.loads(path.with_suffix(".json").read_text())
        offset = float(metadata["first_motion"]) - float(metadata["clip_window"][0])
        if not math.isfinite(offset) or offset < -0.05:
            raise ValueError("invalid motion offset")
        row["motion_s"] = round(max(0, offset), 4)
        result = subprocess.run(
            ["ffmpeg", "-nostdin", "-v", "error", "-threads", "1", "-ss", str(max(0, offset)),
             "-i", str(path), "-map", "0:v:0", "-frames:v", "1", "-an", "-filter_threads", "1",
             "-vf", "scale=320:-2", "-c:v", "mjpeg", "-threads", "1", "-q:v", "3",
             "-f", "image2pipe", "-"], stdout=subprocess.PIPE,
            stderr=subprocess.DEVNULL, timeout=15, check=True,
        )
        if not result.stdout.startswith(b"\xff\xd8"):
            raise ValueError("no frame at motion offset")
        row["jpeg"] = base64.b64encode(result.stdout).decode("ascii")
    except (OSError, TypeError, KeyError, ValueError, subprocess.SubprocessError):
        row["failure"] = "thumbnail unavailable at motion time"
    return row

work = []
for name, folder in inputs.items():
    if name not in selected:
        continue
    paths = [path for path in sorted(folder.glob(day + "-*.mp4")) if event.fullmatch(path.stem)]
    if limit > 1 and len(paths) > limit:
        paths = [paths[round(i * (len(paths) - 1) / (limit - 1))] for i in range(limit)]
    work.extend((name, path) for path in paths)
with ThreadPoolExecutor(max_workers=1 if limit or len(selected) == 1 else 2) as pool:
    for row in pool.map(preview, work):
        print(json.dumps(row), flush=True)
"""


def write_sheet(group, destination):
    thumb_w, thumb_h, columns = 320, 180, 8
    height = 28 + thumb_h
    rows = (len(group) + columns - 1) // columns
    sheet = Image.new("RGB", (columns * thumb_w, rows * height), "#161b23")
    draw = ImageDraw.Draw(sheet)
    font = ImageFont.load_default(size=15)
    for i, (event, path) in enumerate(group):
        x, y = i % columns * thumb_w, i // columns * height
        with Image.open(path) as image:
            sheet.paste(image, (x, y))
        draw.text((x + 5, y + thumb_h + 3), event, fill="#ffffff", font=font)
    sheet.save(destination, quality=90)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("host", help="SSH user and host of the already open master")
    parser.add_argument("--socket", default="/tmp/sd5531-lab-ssh.sock")
    parser.add_argument("--days", nargs="+", choices=DAYS, default=DAYS)
    parser.add_argument("--per-camera", type=int, default=0,
                        help="Review an evenly spaced sample per camera and date first")
    parser.add_argument("--cameras", nargs="+", choices=("camera01", "camera02", "camera03"),
                        default=("camera01", "camera02", "camera03"))
    args = parser.parse_args()
    if not re.fullmatch(r"[a-z_][a-z0-9_-]*@[a-zA-Z0-9.-]+", args.host):
        parser.error("host must be a user@host")
    if args.per_camera == 1 or args.per_camera < 0:
        parser.error("--per-camera must be 0 (all) or at least 2")
    ssh = ["ssh", "-S", args.socket, "-o", "ControlMaster=no", "-o", "BatchMode=yes",
           "-o", "ProxyCommand=false", "-T", args.host]
    root = MEDIA / "gecko-real"
    sheets = MEDIA / "sheets"
    sheets.mkdir(parents=True, exist_ok=True)
    root.mkdir(parents=True, exist_ok=True)
    for day in dict.fromkeys(args.days):
        sample = "-sample" if args.per_camera else ""
        scan_suffix = sample or ("-" + "-".join(args.cameras) if len(args.cameras) < 3 else "")
        folder = root / "thumbnails" / day
        day_rows = []
        group = {}
        counts = Counter()
        with subprocess.Popen([*ssh, "python3", "-B", "-u", "-", day, str(args.per_camera),
                               ",".join(args.cameras)],
                              stdin=subprocess.PIPE, stdout=subprocess.PIPE, stderr=subprocess.PIPE) as process:
            process.stdin.write(REMOTE.encode())
            process.stdin.close()
            for line in process.stdout:
                row = json.loads(line)
                camera, event = row["camera"], row["event"]
                if camera not in ("camera01", "camera02", "camera03") or not EVENT.fullmatch(event):
                    raise ValueError("Unexpected recording identifier")
                name = f"{camera}-{event}.jpg"
                counts[camera] += 1
                folder.mkdir(parents=True, exist_ok=True)
                if encoded := row.pop("jpeg", None):
                    data = base64.b64decode(encoded, validate=True)
                    with Image.open(io.BytesIO(data)) as thumbnail:
                        thumbnail.verify()
                    path = folder / name
                    path.write_bytes(data)
                    row["thumbnail"] = name
                    group.setdefault(camera, []).append((event, path))
                day_rows.append(row)
            if process.wait():
                raise RuntimeError("The existing SSH master closed, or the ROCK thumbnail command failed")
        for camera, frames in group.items():
            for i in range(0, len(frames), 80):
                write_sheet(frames[i:i + 80], sheets / f"gecko-review-{day}-{camera}{sample}-{i // 80 + 1:02}.jpg")
        (root / f"scan-{day}{scan_suffix}.json").write_text(json.dumps(day_rows, indent=2) + "\n")
        print(day, dict(sorted(counts.items())), "frames", sum(len(g) for g in group.values()), flush=True)


if __name__ == "__main__":
    main()
