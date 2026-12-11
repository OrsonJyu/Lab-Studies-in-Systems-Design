# A5 recording trim

Requires Python 3, FFmpeg with libx264, and FFprobe. Run from the repository root.

```sh
python3 scripts/a5-trim/render.py "source.mp4" "cuts.json" "a5-presentation-trimmed.mp4"
```

Edit one row in the `cuts` array to change a cut. Each row removes the half-open
source-time interval from `start` to `end` in seconds. Keep the rows in source
order and use 0.04-second frame boundaries. The renderer uses `start` and `end`
and ignores descriptive fields. Choose points between words and on stable
frames. The audio joins use 30 ms crossfades centered at the video cuts.

The optional `masks` array applies black rectangles to source-time intervals.
Each mask needs `start`, `end`, `x`, `y`, `w`, and `h`. Coordinates are in
source pixels and measured from the top left.

The source is read-only. A successful render replaces the destination MP4.
