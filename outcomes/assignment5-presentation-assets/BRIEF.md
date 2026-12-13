# Assignment 5 — camera part: shared brief for all workers

Owner: the student who built the camera system (Team 02, SD5531 Lab Studies in Systems Design, PolyU). Everything delivered is in **English**.

## Deadlines

- **Fri 11 Dec 14:30 (HK)**: slides (PDF) for the 15-minute team presentation and one demo video per module, uploaded to the Team 02 submission page (no cloud links). The owner uploads.
- **Sat 12 Dec morning**: live demo — operate the console and prove the data is in MongoDB on the ROCK.
- Marks: presentation 10, demo 10.

## Who presents what

- Owner: the camera part, about 9 minutes, sections ①–⑥ below.
- Teammates: server framework (ROCK 4C+ + hard disk, Docker with Node-RED and MongoDB), thermal camera, wiring — about 6 minutes. Not in scope here.

## Style

Slides follow the Assignment 3 deck: Figma file "SD5531 Super Gecko Team", section "Final PPT" (https://www.figma.com/design/sxi53cbglPTcFEPPy2EYiu/SD5531-Super-Gecko-Team?node-id=2045-87), Part 01 · IP Camera = slides 05–15. Same layout, type, colours, section divider style, page numbers "NN / total", progress bar top right, one key line per slide. Its script and notes: repo `project-camera/reports/2026-11-06-assignment3-presentation/README.md`. Existing images: this folder's sibling `../assignment3-presentation-assets/`.

## Final structure: follows assignment items 1a–1f (owner, 9 Dec; supersedes the ①–⑥ order below)

The facts below the structure stay the source; only the order and grouping change. Total about 9 minutes.

- **a · Scope and intended outcomes (~0:30)** — Team 02 is the data backbone of the gecko enclosure (server, IP cameras, thermal camera, wiring). The camera module's intended outcome: three cameras automatically record the gecko's movement, keeping 4 s before it starts; clips on the ROCK's hard disk, events and live status in the shared MongoDB, live view and playback in a Node-RED UI, so behaviour can be reviewed and analysed later. Out of scope for this delivery: individual identification and automatic behaviour or health judgement.
- **b · Technical exploration (~1:30)** — choices and why, each from the repo's decision log and experiments:
  - Hardware: ROCK 4C+ with a SATA hard disk (decided 23 Oct), after exploring ROCK 5C, SSD and cloud options.
  - Recording design: FFmpeg receives and segments the stream; our own control logic decides events and what to keep.
  - Stream probe (5 Nov): main 2560×1440 / sub 800×448 at 20 fps, keyframe every 2 s; sub-stream decoding about 3.6% of 6 cores; the camera announces ONVIF motion events but has no recording or playback service.
  - Latency: capture to ROCK about 0.23 s; starting to record only after a trigger would lose the first ≥0.4 s, so a rolling buffer is needed.
  - Trigger: ONVIF motion events compared with our own frame difference on the sub stream; frame difference chosen, then improved in three stages (frame difference → gecko tracking → background learning; numbers in section ② below).
  - Storage: system microSD for early tests (30 Oct), then the 1.8 TB hard disk.
  - Network: laptop hotspot, iPhone and the ROCK's own access point tried at school; settled on an all-wired independent switch (5 Nov).
  - Software frame: Node-RED + MongoDB on the ROCK (course deployment, 4 Dec).
- **c · Module details (~2:30)** — the module card (requirements, components, protocols), the two-streams swimlane, the data types table, the five-step pipeline.
- **d · How it works with other modules (~1:30)** — decoupled recorder, `/camera-api` proxy, MongoDB writes and retry; all teams' flows on one Node-RED, Hiding as the example. One sentence only on UI: the console follows the team front-end design guide (colour only for state, confirmation only for irreversible actions, no secrets shown).
- **e · Demo videos (~1:30)** — V1 console, V2 motion trigger with pre-roll (also the night clip), V3 MongoDB, V4 server, V6 Hiding; the three stages and day vs night results can sit next to V2.
- **f · Technical issues (~1:30)** — ROCK hangs and the 105 °C shutdown, LED-strip flicker (two-layer fix), then the open issues summary slide. One sentence only on the repository: every test has its own record with the evidence, so each result here can be traced.

## Outline (camera part, ~9 min) — facts by topic

**Module card: requirements and protocols (one slide before ①; assignment 1c asks for functional and non-functional requirements, major components, protocols and internal logic)**
- Functional: three IP cameras; record only when the gecko moves, keeping 4 s before the motion; live view, start/stop and timeline playback in a Node-RED UI; events and status stored in MongoDB on the ROCK.
- Non-functional: detection latency 0.45–0.65 s; capture-to-ROCK latency about 0.23 s; pre-roll at least 4 s; zero false clips in the 6 h 46 min empty-enclosure night; runs unattended on the ROCK 4C+ (sub-stream decoding about 3.6% of 6 cores); clips on the 1.8 TB hard disk; CPU temperature logged every minute.
- Major components: IP cameras (main 2560×1440 / sub 800×448, 20 fps), recorder per camera on the ROCK (Python + FFmpeg), hard disk, Node-RED flow + console, MongoDB 4.4.
- Protocols: RTSP (camera streams), ONVIF (camera clock), HTTP/JSON (recorder API to Node-RED), MJPEG over HTTP (live view to the browser), MongoDB (Node-RED writes), SSH (deployment), Tailscale (remote viewing).

**① Recording principle and data flow (0:00–2:00; assignment 1c, 1d)**
- One line: when the gecko moves, the picture travels from the lens all the way into the database.
- Swimlane: two streams — sub stream 10 fps for detection only, main stream 2560×1440 20 fps for recording only. Main stream cut into 2 s segments kept 60 s in RAM. When "gecko is moving", stitch MP4 + JSON from 4 s before the motion onto the hard disk; event ends after 5 s still. Node-RED reads status every 1 s → `camera_live`; syncs events every 15 s → `camera_events`. Live picture goes recorder → browser (MJPEG), not through Node-RED.
- Information table: recording, detection picture, event record, live status, environment change, detection zone — what, how often, where stored.
- Video: V2 motion trigger with 4 s pre-roll.

**② Motion capture and debugging (2:00–4:30; 1b, 1f)**
- Five steps: learn background → compare with background → filter (zone, environment change, size) → track and lock → record only when the gecko moves.
- Three stages: (1) early Nov, frame difference: records on any change; latency 0.45–0.65 s, pre-roll 3.7–4.65 s; on site, pixel shimmer and shadows were taken as motion, 2–3 false hand clips per round. (2) 5 Nov, record only the gecko: whole-box translation + stable size; grey-only tracking boxed just the tail → colour appearance, 5 of 6 moments boxed the whole gecko. (3) 9 Dec, background learning: background in ~3 s, rebuilt 3–4 s after lights on or dawn.
- Day vs night: ≥30% of pixels changing at once = environment change, not recorded. Empty enclosure overnight 6 h 46 min, three cameras, zero false clips (the old rule would have fired 132 times that night).
- Night video: 9 Dec 20:29:29, hand simulating the gecko in low light, triggers normally with 5 s pre-roll; light switching is only marked on the timeline. File: `camera01-20261209-202929-28e833-night-hand-19khz.mp4`, now in the file library's `localfiles/assignment5/`. (The hand is used to simulate the gecko; that is intended.)
- Still open: box lingers after the gecko leaves; night appearance template should use grey.

**③ Integration with Node-RED and the server (4:30–6:00; 1d)**
- Why this split: the recorder runs on its own; Node-RED only reads its API, writes the database and draws the UI. If Node-RED stops, recording continues.
- Ports 8080/8081/8082 proxied as `/camera-api/<camera>/…`; the console uses that one entry; one-click deploy `gecko_rock.py`.
- Database writes: upsert by `event_id` (no duplicates), on failure wait 30 s and retry; remote viewing over Tailscale.
- All teams' flows run on this one Node-RED (assignment requirement 4); Hiding team as the example: heater switch and history in the same MongoDB.
- Videos: V1 console (new layout), V3 data reaching MongoDB, V6 Hiding integration.

**④ Console and UI design principles (6:00–7:00; 1c, 1e)**
- Team front-end design guide (`docs/guides/FRONTEND_DESIGN_GUIDE.md`, Apple style), eight principles: purpose, control, responsibility, familiarity, flexibility, simplicity, care, delight.
- Colour only for state; confirmation only for irreversible actions; no passwords or stream URLs shown.
- Screenshots: camera console (new layout) and Hiding page.

**⑤ Managing progress and tests in the repository (7:00–7:30)**
- project-standards: status, decisions, workstreams each have a place. One experiment folder per test (date, environment, method, result, SHA-256); camera has 21 records (30 Oct–9 Dec). Branches, PRs, tests with code.

**⑥ Debugging after go-live (7:30–9:00; 1f)**
- ROCK stability: three hangs 7–8 Dec; 9 Dec 09:33 CPU 105 °C thermal shutdown → temperature logged every minute and shown in the console.
- LED strip flicker (9 Dec evening): rolling horizontal bands in low light, taken as a moving gecko → bands only at mid brightness → another team's LED strip dimmed by 1 kHz PWM → camera anti-flicker removed bands but over-exposed the night picture (rejected) → two-layer fix: vertical smoothing before detection removes ~97% of bands (PR #20), and the strip's PWM raised to 19 kHz with the same duty cycle, so brightness is unchanged and the picture no longer flickers. Notes: `README.md` in this folder; repo record `project-camera/experiments/2026-12-09-flicker-bands/`.
- **Closing slide: summary of open technical issues (assignment 1f)** — stated honestly: recorders do not start by themselves after the ROCK reboots (on 9 Dec ~18:40 the ROCK hung again, rebooted, and recording had to be restarted by hand); root cause of the ROCK hangs not found; cooling still needs a heatsink (105 °C shutdown); the tracking box lingers after the gecko leaves; the night appearance template should use grey; night recording with a real gecko not yet tested.
- Keep the total at about 9 minutes: the two added slides take time from ① and ③.

## Videos

| ID | Shows | Source |
| --- | --- | --- |
| V1 | Console: start/stop recording, three live views, timeline playback (new layout) | screen recording |
| V2 | Motion trigger: hand simulating the gecko, clip includes 4 s before motion, timeline marker appears | ROCK clips, e.g. the 20:29:29 file here |
| V3 | New records appearing in `camera_events`, `camera_live`, `camera_system` | screen recording |
| V4 | Server: CPU and temperature; all teams' flows on one Node-RED | screen recording |
| V5 | Thermal camera | teammates |
| V6 | Hiding team's heater switch and history in the same MongoDB | screen recording (view only) |

Each final video 30–45 s, 1080p H.264, English captions.

Recorders on the ROCK are left as they are (owner's decision, 9 Dec): videos use earlier recordings, not new start/stop. Earlier phone footage may also be cut in (owner OK, 9 Dec): `/Users/marcoszhu/Desktop/Lab Studies in Systems Design/localdata/presentation-raw/` — `Photos-Videos/IMG_1818–1822.MOV` (29 Oct), `IMG_1901–1903.MOV` (4 Nov), `IMG_1907–1908.MOV` (5 Nov), and `confluence-only/IMG_1821_full_walkthrough.mp4`, `IMG_1907_lab_webview_with_classmate.mp4`. They show the older console UI.

## Where things are and go

- This folder: `/Users/marcoszhu/Desktop/Lab Studies in Systems Design/outcomes/assignment5-presentation-assets/` — put outputs in subfolders: `script/`, `images/`, `video-raw/` (now in the file library's `localfiles/assignment5/`), `video/`, `slides/`, `demo/`.
- Repo: `/Users/marcoszhu/orca/Lab-Studies-in-Systems-Design` (branch `code/console-v2`). Do not edit or switch branches in that checkout: the owner's own chat works there. Code changes go in your own worktree, PR into `code/console-v2`.
- Shared server (other teams depend on it): ROCK `192.168.1.161`, Node-RED `http://192.168.1.161:1880` (camera console `/dashboard/camera`, Hiding `/dashboard/habitat`), recorders `:8080–8082`. Read-only unless your task says otherwise: never deploy flows, never press controls that send commands to other teams' devices (e.g. the Hiding heater switch), never change camera settings.
