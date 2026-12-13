# Fact sheet for the Team 02 demo video

Every number or claim on screen must come from this sheet. A fact marked PENDING must not appear in v1.

In this sheet:

- `R` means the repo `/Users/marcoszhu/orca/Lab-Studies-in-Systems-Design`. Read branch files with `git -C R show <branch>:<path>`.
- `CV2` is `origin/code/console-v2`.
- `TH` is `origin/code/thermal-handoff-2026-12-03`.
- `A5` is `/Users/marcoszhu/Desktop/Lab Studies in Systems Design/outcomes/assignment5-presentation-assets`.

## Team and project

| Fact | Source |
| --- | --- |
| Course SD5531 · Team 02 · "Gecko Observation System". | A5 deck |
| Team 02 is the data backbone of the gecko enclosure. It covers the server, the IP cameras, the thermal camera and the wiring. | A5/BRIEF.md:24 |
| The IP cameras are Kecheng's. | A5/script/speaker-script.md:4 |
| The thermal camera and the shared server are Haolin & Eric's. | A5/script/speaker-script.md:4 |
| Hardware integration is Yichen's. | A5/script/speaker-script.md:4 |
| There is no real gecko yet. Hand tests use a hand to simulate the gecko, and desk tests use a toy gecko. Label these shots as such. | owner rule |

## 01 Hardware integration (Yichen)

| Fact | Source |
| --- | --- |
| Rack: a ROCK 4C+ with a fan and a 2 TB external disk on USB 3.0, plus the team router. Cameras are wired to the router. | memory, owner, 10 Dec. Course materials say "2 TB" |
| Interference test (owner, 12 Dec): the ROCK and the 2 TB disk were mounted together on one board and placed next to the router; the 2.4 GHz Wi-Fi came and went while wired links kept working. Fix: the disk moved to the lower shelf, with the router and the ROCK on the shelf above. (Do not say "1–2 m" on screen.) Evidence: photo-rock-disk-board (test setup), photo-rack-router-masked (fixed layout). | owner, 10 and 12 Dec |
| Deck wording for the same test (Yichen, slide 43): on 10 Dec the ROCK and the HDD shared one plate on the second-lowest shelf; the router connection failed with the ROCK, although a laptop could connect. Working hypothesis: interference between the ROCK and the nearby HDD (mechanism not confirmed). On 11 Dec the HDD moved to the lowest shelf and the connection worked again. Photos: 43-…-1 (10 Dec shared plate), 43-…-2 (11 Dec revised layout). | A5 Figma deck (localfiles/final-demo-video/owner-material-2026-12-12/figma-a5/INDEX.md), slide 43 |
| NOT SHOWN (owner, 12 Dec: do not cover): Print-fit tests (Yichen): an 8 mm keyed spacer lowers the camera to clear the frame during rotation; the clearance rose from 0.25 mm to 0.4 mm after a tight trial print (5 Dec); the cable-riser square insert is 61 mm in a 65 mm opening (2 mm per side). | A5 Figma deck (localfiles/final-demo-video/owner-material-2026-12-12/figma-a5/INDEX.md), slides 34, 35, 41 |
| Cooling (Yichen): before cooling ≈80–100 °C (one camera recording; console showed 83.3 °C); after the fan and finned heatsinks ≈45–55 °C (three cameras recording; console showed 51.1 °C). No further overheating shutdowns were reported. | A5 Figma deck (localfiles/final-demo-video/owner-material-2026-12-12/figma-a5/INDEX.md), slide 42 |
| PENDING: any other hardware tests (mount stability, cable strain) | ask Yichen |

## 02 IP cameras (Kecheng)

| Fact | Source |
| --- | --- |
| 3 IP cameras. Main stream 2560×1440 at 20 fps for recording; sub stream 800×448 for detection. | CV2:project-camera/experiments/2026-11-05-home-stream-probe/README.md:35-36 |
| Decoding the sub stream uses about 3.6% of 6 cores. | same file :42 |
| The main stream is cut into 2 s segments, and the last 60 s are kept in RAM. A clip starts 4 s before the motion and ends after 5 s of stillness. The recorder saves an MP4 plus a JSON. | A5/BRIEF.md:49 |
| Capture to ROCK latency is about 0.23 s (0.19–0.29 s). Starting to record only after a trigger would lose at least the first 0.4 s, which is why the system pre-records. | CV2:project-camera/experiments/2026-11-05-home-latency/README.md:37-43; A5/BRIEF.md:29 |
| Hand test (5 Nov): every clip kept 3.70–4.65 s before the hand appeared. Detection latency was 0.45–0.65 s. | CV2:project-camera/experiments/2026-11-05-home-motion-hand-test/README.md:44-51 |
| Night hand clip 20261209-202929-28e833: actual pre-roll 4.962 s. | localfiles/assignment5/video-raw/README.md (V3 section) |
| Detection works in 5 steps: learn the background (about 3 s), compare each frame with it, filter (zone, size, and changes covering ≥30% of the frame count as light, not the gecko), track a box, and record only when the whole box moves. | A5/BRIEF.md:54-56 |
| LED flicker: another team's LED strip, dimmed with 1 kHz PWM, made rolling bands. Vertical smoothing removes about 97% of the bands (PR #20). The strip's PWM was raised to 19 kHz with the same brightness. | A5/README.md:16-19 |
| The console (`/dashboard/camera`) has three live views, Start/Stop recording, a timeline with clip playback, an "All clips" sheet, and a board strip showing CPU, temperature, load and memory. | CV2:project-camera/flows/README.md |
| Recorders run as systemd user services, so they restart on their own. | commit 617fe35 |

## 03 Thermal camera (Haolin & Eric)

| Fact | Source |
| --- | --- |
| The MLX90642 sensor measures a 32 × 24 temperature field (768 values). An ESP32-C3 sends it over WebSocket to Node-RED on the ROCK. The live heatmap is in the browser, and MongoDB keeps selected frames. | TH:project-thermal/README.md:3 |
| The 3 Dec history query returned 61 frames with 768 values per frame. | TH:project-thermal/README.md (Dec 7 handoff paragraph) |
| Thermal read time (Haolin): array reads fell from 489 ms (100 kHz I²C, 5 Nov HTTP test) to 157–162 ms (400 kHz I²C), −68%, within a 250 ms target cycle; a short serial trace showed ~4 send attempts per second. | A5 Figma deck (localfiles/final-demo-video/owner-material-2026-12-12/figma-a5/INDEX.md), slide 20 |
| Thermal history playback (Eric): on 10 Dec a range query returned 215 frames (21:03:38–21:08:38 HKT) and played back at 4×; the cursor advanced from 2 to 42 and redrew the heatmap. The screenshot's labels are Chinese: crop to the heatmap only. | A5 Figma deck (localfiles/final-demo-video/owner-material-2026-12-12/figma-a5/INDEX.md), slide 30 |
| Thermal live-page capture: `/dashboard/page1` on 2026-12-12 13:03:50–13:04:05 HKT; the heatmap updated and at least 53 distinct displayed frame IDs were observed. UI in Chinese, accepted by owner 12 Dec. | `ev-thermal-live-page.mp4` |
| Thermal history capture: `/dashboard/page2` on 2026-12-12 13:04:19 HKT. The query for 2026-12-11 17:20:00–17:25:00 HKT returned 205 frames. At 4×, the cursor moved from frame 89 to 124. UI in Chinese, accepted by owner 12 Dec. | `ev-thermal-history-4x.mp4` |
| Partly sourced: read time and send rate above (slide 20). End-to-end display latency is still unmeasured. | A5 Figma deck (localfiles/final-demo-video/owner-material-2026-12-12/figma-a5/INDEX.md) |

## 04 Shared server (Haolin & Eric)

| Fact | Source |
| --- | --- |
| The ROCK 4C+ runs Node-RED and MongoDB 4.4.18 in Docker, with database `sd5531`. | A5/BRIEF.md:44; explore |
| All teams' flows (19 flow tabs) run on this one Node-RED. | localfiles/assignment5/video-raw/README.md (V4 section) |
| DO NOT SHOW (owner, 11 Dec: Hiding is another team's work): the Hiding team's heater, scale and climate history are in the same MongoDB. | localfiles/assignment5/video-raw/README.md (V6 section) |
| Backup: on 8 Dec, the 04:00 job took 46 s (MongoDB 11 MiB, Node-RED 75 MiB, SHA-256 checked). | TH:docs/handoffs/2026-12-08-server-reliability-report.md §2 |
| Isolated restore: MongoDB passed 15/15 collection checks (112,022 documents). Node-RED 5.0.10 came up healthy in safe mode. | same |
| Live data, read-only shell on 9 Dec: `camera_live` went from 220,313 to 220,329 documents in seconds. `camera_events` held 339 events. | localfiles/assignment5/video-raw/README.md (V3 section) |
| Overheating: on 9 Dec at 09:33 the CPU reached 105 °C and the board shut down. A heatsink and fan were added, and CPU temperature is now logged every minute and shown in the console. | A5/BRIEF.md:76 |
| Now sourced: "CPU now around 50 °C with heatsink + fan" (slide 15); range ≈45–55 °C (slide 42). | A5 Figma deck (localfiles/final-demo-video/owner-material-2026-12-12/figma-a5/INDEX.md), slides 15, 42 |

## System verification

| Fact | Source |
| --- | --- |
| One event, end to end: 20261209-202929-28e833. The hand clip has 4.962 s of pre-roll, the timeline marker is in lane 01, and the `camera_events` document carries the same event_id. Its sha256 matches the MP4 (4980b030…bf74a). | localfiles/assignment5/video-raw/README.md (V3 section) |
| NOT SHOWN (owner, 12 Dec: no timeline evidence; replaced by the simulated day/night test below): Overnight (9 Dec): the enclosure was empty for 6 h 46 min with 3 cameras, through IR night mode, dawn and lights on. Result: 0 clips. The old rule would have fired 132 times. The background rebuilds in 3–4 s after each light change. | CV2:project-camera/experiments/2026-12-09-school-overnight-empty-enclosure/README.md:13,30,35 |
| False-trigger history. First run (5 Nov, full-frame rule, no gecko): 86 events in about 2.5 h. Third on-site round: the hand in the zone for 8 s was not recorded, and all 3 toy-gecko moves were recorded. Overnight 9 Dec: 0. The three come from different test conditions; label each with its date and condition. | CV2:…/2026-11-05-school-recorder-first-run/README.md:22,28; …/2026-11-05-school-gecko-trigger/README.md:92-100 |
| Day/night test, simulated (owner, 12 Dec: use this instead of the overnight numbers): in the 9 Dec night hand clip (20261209-202929-28e833), the room light switches on mid-event and the console logs it as an environment change (light on/off), which is not recorded as motion. | A5/video/README.md (V2 section); console timeline legend |
| The table photo with the router and disk dock apart is an earlier bench setup, not the Wi-Fi fix. | owner, 12 Dec |
| Real gecko, desk test (12 Nov, CAM01, daytime, on a desk, not in the enclosure): three recorder clips, 20261112-062114 (held on a hand), -062255 (enters from the edge) and -062305 (crawls across the desk). With the new background-learning tracker the gecko triggered at 3.6–5.3 s, 4.2–5.5 s and 4.2–5.5 s; the background was ready at 3.0 s in each. | CV2:project-camera/experiments/2026-12-09-tracker-background-learning/README.md:28-30; files in localdata/Video_SD5531/recordings/ |
| Real leopard gecko in the enclosure (12 Dec, daylight): owner phone take starts at 13:06:39 HKT. The animal walks along the front rail, a hand guides it around 13:07:05, and it climbs onto the ledge beside the white duct. The English CAM01 console shows the gecko and its tracking box. | IMG_2525.MOV, capture metadata and 13.9–37.7 s, 43.5–48.0 s |
| Enclosure replay (12 Dec): the phone popup, CAM01 timeline, ROCK event JSON and MongoDB match `20261212-130652-8f679b`. First motion 13:06:52.333 HKT, clip window 13:06:48.183–13:07:30.647 HKT, 4.151 s recorded pre-roll and 42.400 s MP4 duration. The opening 0–1.8 s shows the gecko resting along the rail before it begins to turn. Status `partial`, close reason `shutdown`, shown as `Incomplete` in the popup. The original MP4 SHA-256 matched `adccc9c207979034c4e42b779bf45acb827c11ad3261d502021bc24c22f4ea76`. | IMG_2525.MOV, popup at 69.65–76.8 s; ROCK CAM01 recorder sidecar and MP4; read-only `sd5531.camera_events` result at 18:23 HKT |
| Console screen recording (12 Dec, 13:06:38 HKT): the English CAM01 page shows the gecko live, its tracking box, the recording state and timeline. The replay popup for `20261212-130652-8f679b` opens at 70.27 s and shows its first recorded image at 72.33 s. Screen time = IMG_2525 phone time + 1.3 s, verified on the stop confirmation and replay popup. | 录屏2026-12-12 13.06.38.mov; `sync-20261212.json` |
| Console screen recording (12 Dec, file label 13:05:01 HKT, embedded creation time 13:05:02 HKT): an earlier English CAM01 hand test, with the live gecko visible at the right edge. The proxy retains the console page and removes the browser bars. | 录屏2026-12-12 13.05.01.mov |
| Backup still runs daily: on 12 Dec `systemctl list-timers` showed the last sd5531-backup run on Sat 12 Dec 04:00 HKT (next 13 Dec 04:00), and `systemctl show` gave Result=success, ExecMainStatus=0. Read-only capture, about 10:50 HKT. | ROCK, read-only, 12 Dec |
| LED flicker before the fix: owner phone photo of the 9 Dec console, camera01 picture showing rolling bands. | owner, 12 Dec |
| Unit tests: "Ran 78 tests … OK" (9 Dec). | CV2:project-camera/experiments/2026-12-09-tracker-background-learning/README.md:72 |
| Unit tests re-run on 12 Dec on the current code (console-v2 ab19f9f): "Ran 84 tests … OK" in 86.9 s. This is what `ev-unittests.mp4` shows; use it whenever that clip is on screen. | W2 capture, 12 Dec |

## Still open (say honestly)

| Fact | Source |
| --- | --- |
| The root cause of the ROCK hangs has not been found. A full reboot-recovery test has not been done. | A5/BRIEF.md:78; TH reliability report |
| The tracking box lingers for a while after the gecko leaves. | A5/BRIEF.md:78 |
| The 12 Dec enclosure recording is in daylight. A night recording of a real gecko in the enclosure is still unverified. | A5/BRIEF.md:78 and 12 Dec owner reshoot above |
