# Demo video v2: revised structure (owner feedback, 11 Dec)

## What the owner asked for
1. Smooth the two places where the music fades out and restarts.
2. Fix the order. Each test belongs to its own module; the day/night overnight test, for example, belongs to IP Cameras. Back every test with video evidence wherever any exists, and list for the owner what is missing.
3. Hiding is another team's work, which the owner helped with. **Do not show the Hiding page or Hiding data anywhere.** At most say that the server also runs other teams' flows.
4. Use every clip the owner gave (`localdata/presentation-raw/2026-12/video-clips-raw/`, 6 clips) at least once.
5. The top-right progress bar must cover the whole film, not stop after the modules. Each chapter opens by saying what it will cover, so the logic is clear.

Everything else in PLAN.md (look, transitions, captions only plus music, facts from FACTS.md) still applies.

## Structure (about 5:00; fit the end to the music's natural end)

The progress bar runs from Overview to Still open and shows every section:

`How to use · Hardware · IP Cameras · Thermal · Server · End-to-end · Still open`

The current section is chartreuse. The bar is hidden only on the cold open, the title and the ending. Inside a chapter, a small sub-label under the bar names the current part, for example "Function" or "Test 3 / 6 · LED flicker".

| # | Section | Length | Content |
|---|---|---|---|
| 0 | Cold open | 8 s | Night hand clip, thermal hand, ROCK fan LEDs, cut on the beat |
| 1 | Title | 6 s | As v1.1 |
| 2 | Overview | 20 s | System map. Other teams appear only as one grey node, "Other teams' flows"; no Hiding nodes. Ends on the film's agenda: the seven sections above |
| 3 | How to use | 30 s | Console only: live views, switch camera, board strip, timeline, open a clip, All clips. Then the thermal live heatmap (crop). **No Hiding page** |
| 4 | 01 Hardware (Yichen) | 30 s | Agenda card. Function: rack, ROCK + 2 TB disk, router, camera mounts, cable duct, wiring, using **all six raw clips**, with the Wi-Fi sticky note masked. Test: Wi-Fi interference |
| 5 | 02 IP Cameras (Kecheng) | 85 s | Agenda card. Function: dual-stream pipeline, then detection in 5 steps (toy gecko replay). Tests T1–T6 below, each with its clip |
| 6 | 03 Thermal (Haolin & Eric) | 30 s | Agenda card. Function: MLX90642 → ESP32-C3 → WebSocket → Node-RED → MongoDB. Tests: hand test (clip); history query 61 frames × 768 |
| 7 | 04 Server (Haolin & Eric) | 35 s | Agenda card. Function: Node-RED + MongoDB in Docker; one Node-RED runs 19 flow tabs for all teams (tab bar only). Tests: live write rate (mongosh clip), backup and restore, overheating → heatsink + per-minute CPU temperature (console board strip) |
| 8 | 05 End-to-end | 25 s | One event, 20261209-202929-28e833, from clip → timeline → `camera_events` → sha256 MATCH |
| 9 | Still open | 10 s | Three lines |
| 10 | Ending | 10 s | As v1.1 |

### Agenda cards
Each chapter opens, right after the navigator transition, with a short card that lists its parts in order, for example:

- **02 IP Cameras**: How it records · How it detects · Tests: latency · pre-roll · false triggers · LED flicker · day and night · unit tests.

Then each part carries a sub-label, so the viewer always knows where they are.

### IP Cameras tests (each with evidence)

| Test | What it shows | Evidence clip |
|---|---|---|
| T1 Latency | Camera to ROCK about 0.23 s | `localdata/presentation-raw/Photos-Videos/IMG_1901.MOV`: phone filming the camera pointed at a running clock (5 Nov, home). Also the crops in `project-camera/experiments/2026-11-05-home-latency/*.jpg` (CV2) |
| T2 Pre-roll | Clips keep 3.70–4.65 s before the hand; night clip keeps 4.962 s | `IMG_1902.MOV`, `IMG_1903.MOV` (5 Nov hand test, early build, label it so) plus the night hand clip with the time ruler |
| T3 False triggers | First run: 86 events in about 2.5 h, empty enclosure. Third on-site round: hand ignored, 3/3 toy-gecko moves recorded | First run: a fast grid montage of real clips from `localdata/Video_SD5531/recordings/20261105-*.mp4`. Third round: `IMG_1908.MOV` (toy gecko on site), `IMG_1907.MOV` (hand; **blur the classmate's face**), A3 clips 22 and 24 |
| T4 LED flicker | 1 kHz PWM bands; vertical smoothing removes about 97%; PWM raised to 19 kHz | A before-fix clip with bands, if one can be fetched read-only from the console's clip list; the after state is the night hand clip. `ai_flicker_bands.png` is an AI illustration: label it "Illustration" or drop it |
| T5 Day and night | Overnight 9 Dec, 6 h 46 min, 3 cameras: 0 clips against 132 under the old rule; the background rebuilds in 3–4 s | A read-only console capture of the 9 Dec night timeline showing no clips, if the console can show that date. Otherwise the cards only, and it goes on the missing list |
| T6 Unit tests | "Ran 78 tests … OK" | A terminal recording of the real test run, from a temporary checkout of the tested commit |

The old A5 "verification" chapter no longer exists: the overnight, history and unit-test parts move into IP Cameras, and the end-to-end trace becomes chapter 05.

## Clip use

All six raw clips appear in Hardware, or in the cold open where it already uses them:
- `7d0891` camera mount, duct and wiring
- `88fba1`: only its first ~6 s, the under-shelf wiring. The phone-filmed screen part stays out.
- `a287fe` router, bundle, conduit and bracket, **masked**
- `e91d88` thermal hand
- `eab7da` ROCK, fan LEDs, router and disk dock, **masked**
- `fc95ed` mounts, ROCK and router on the shelf, masked wherever the note appears

**The sticky note on the router shows the Wi-Fi name and key. It must never be readable in any frame.** Mask it with a tracked, opaque blur or box over the whole note plus a margin, in every frame where any part of it is visible. Never transcribe its text anywhere.

## Music
Smooth the two dips at 1:45–1:49 and 3:19–3:25 (v1.1 times). Cut out the near-silent tail and the restart, and crossfade the next segment in on a bar line over about 2 bars, so the bed never drops below the caption-reading level. Keep the cold-open beat cuts and the natural ending.
