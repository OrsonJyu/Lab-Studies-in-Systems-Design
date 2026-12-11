#!/usr/bin/env python3
"""Render an A5 recording from a JSON list of source-time cuts."""

import argparse
import json
import subprocess
import tempfile
from pathlib import Path


FPS = 25
FADE = 0.030
LOUDNESS = "I=-16:TP=-1.5:LRA=20"


def ffmpeg(*args, loglevel="error"):
    result = subprocess.run(
        ["ffmpeg", "-hide_banner", "-nostdin", "-loglevel", loglevel, *map(str, args)],
        stdout=subprocess.DEVNULL,
        stderr=subprocess.PIPE,
        text=True,
    )
    if result.returncode:
        raise SystemExit(result.stderr)
    return result.stderr


def probe_video(path):
    return json.loads(
        subprocess.check_output(
            [
                "ffprobe", "-v", "error", "-select_streams", "v:0",
                "-show_entries", "stream=width,height,avg_frame_rate,nb_frames",
                "-of", "json", str(path),
            ],
            text=True,
        )
    )["streams"][0]


def kept_spans(cuts, frame_count):
    previous = 0
    spans = []
    for cut in cuts:
        start = round(cut["start"] * FPS)
        end = round(cut["end"] * FPS)
        if not previous <= start < end <= frame_count:
            raise ValueError("Cuts must be sorted, non-overlapping and inside the source.")
        if previous < start:
            spans.append((previous / FPS, start / FPS))
        previous = end
    if previous < frame_count:
        spans.append((previous / FPS, frame_count / FPS))
    if not spans:
        raise ValueError("The cut list removes the entire recording.")
    return spans


def mask_filters(masks, start, end):
    filters = []
    for mask in masks:
        if mask["end"] <= start or mask["start"] >= end:
            continue
        geometry = ":".join(f"{key}={int(mask[key])}" for key in ("x", "y", "w", "h"))
        since = max(0, mask["start"] - start)
        until = mask["end"] - start
        filters.append(
            f"drawbox={geometry}:color=black:t=fill:enable='gte(t,{since:.6f})*lt(t,{until:.6f})'"
        )
    return filters


def render_audio(source, spans, work):
    joined = work / "joined.wav"
    duration = sum(end - start for start, end in spans)
    inputs = []
    chains = []
    for index, (start, end) in enumerate(spans):
        # Use handles from the removed interval so the fade does not shift A/V sync.
        head = FADE / 2 if index else 0
        tail = FADE / 2 if index < len(spans) - 1 else 0
        inputs.extend([
            "-ss", f"{start - head:.6f}", "-t", f"{end - start + head + tail:.6f}",
            "-i", source,
        ])
        chains.append(f"[{index}:a:0]asetpts=PTS-STARTPTS[a{index}]")
    track = "a0"
    for index in range(1, len(spans)):
        chains.append(f"[{track}][a{index}]acrossfade=d={FADE}:c1=tri:c2=tri[j{index}]")
        track = f"j{index}"
    chains.append(
        f"[{track}]afade=t=in:d={FADE},"
        f"afade=t=out:st={max(0, duration - FADE):.6f}:d={FADE}[audio]"
    )
    ffmpeg(*inputs, "-filter_complex", ";".join(chains), "-map", "[audio]", "-c:a", "pcm_f32le", joined)

    report = ffmpeg(
        "-i", joined, "-af", f"loudnorm={LOUDNESS}:print_format=json",
        "-f", "null", "-", loglevel="info",
    )
    measured = json.loads(report[report.rfind("{") : report.rfind("}") + 1])
    values = {
        "measured_I": measured["input_i"],
        "measured_TP": measured["input_tp"],
        "measured_LRA": measured["input_lra"],
        "measured_thresh": measured["input_thresh"],
        "offset": measured["target_offset"],
    }
    parameters = ":".join(f"{key}={value}" for key, value in values.items())
    return joined, f"loudnorm={LOUDNESS}:{parameters}:linear=true"


def render(source, edits, output):
    video = probe_video(source)
    if (video["width"], video["height"], video["avg_frame_rate"]) != (1920, 1080, "25/1"):
        raise ValueError("Expected a 1920×1080 recording at 25 fps.")
    frame_count = int(video["nb_frames"])
    spans = kept_spans(edits["cuts"], frame_count)
    masks = edits.get("masks", [])
    for mask in masks:
        if not 0 <= mask["start"] < mask["end"] <= frame_count / FPS:
            raise ValueError("A mask lies outside the source timeline.")
        if not (
            0 <= mask["x"] < mask["x"] + mask["w"] <= video["width"]
            and 0 <= mask["y"] < mask["y"] + mask["h"] <= video["height"]
        ):
            raise ValueError("A mask rectangle lies outside the frame.")

    with tempfile.TemporaryDirectory(prefix=".a5-render-", dir=output.parent) as directory:
        work = Path(directory)
        playlist = work / "video.ffconcat"
        with playlist.open("w", encoding="utf-8") as names:
            names.write("ffconcat version 1.0\n")
            for index, (start, end) in enumerate(spans):
                name = f"{index:04d}.mp4"
                print(f"Video {index + 1}/{len(spans)}: {start:.2f} to {end:.2f}s", flush=True)
                filters = mask_filters(masks, start, end)
                ffmpeg(
                    "-ss", f"{start:.2f}", "-i", source,
                    "-map", "0:v:0", "-an", *(
                        ["-vf", ",".join(filters)] if filters else []
                    ),
                    "-frames:v", round((end - start) * FPS), "-r", FPS,
                    "-c:v", "libx264", "-crf", "18", "-preset", "fast",
                    "-pix_fmt", "yuv420p", "-threads", "6", work / name,
                )
                names.write(f"file {name}\n")

        print("Crossfading and normalizing audio", flush=True)
        audio, loudnorm = render_audio(source, spans, work)
        result = work / "result.mp4"
        ffmpeg(
            "-f", "concat", "-i", playlist, "-i", audio,
            "-map", "0:v:0", "-map", "1:a:0", "-c:v", "copy",
            "-af", loudnorm, "-c:a", "aac", "-b:a", "192k", "-ar", "48000",
            "-movflags", "+faststart", result,
        )
        expected_frames = sum(round((end - start) * FPS) for start, end in spans)
        if int(probe_video(result)["nb_frames"]) != expected_frames:
            raise ValueError("The rendered video has an unexpected frame count.")
        result.replace(output)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("source", type=Path)
    parser.add_argument("cuts", type=Path)
    parser.add_argument("output", type=Path)
    args = parser.parse_args()
    if args.output.resolve() == args.source.resolve() or args.output.suffix.lower() != ".mp4":
        parser.error("Choose a separate .mp4 output path.")
    try:
        edits = json.loads(args.cuts.read_text(encoding="utf-8"))
        render(args.source.resolve(), edits, args.output)
    except (KeyError, ValueError) as error:
        parser.error(str(error))


if __name__ == "__main__":
    main()
