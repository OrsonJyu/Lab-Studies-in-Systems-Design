# Development Process — IP Camera Module

- **Course & Team**: PolyU SD5531 Lab Studies in Systems Design · Team 02 (Project 2 — Video Recording Module)
- **Period covered**: Late October to 9 December 2026 (with September architecture context)
- **Scope**: End-to-end engineering narrative of the IP camera module (hardware baseline, network transport, clock alignment, latency and pre-roll buffering, motion detection and tracking, storage migration, Node-RED/MongoDB integration, operator console, and post-launch debugging), recording both what worked and what failed.
- **Evidence conventions**: Every metric cites its repository experiment folder (`project-camera/experiments/...`), decision record (`docs/DECISIONS.md`, `D001`–`D016`), pull request (`PR #1`–`PR #22`), or Assignment 5 field brief (`BRIEF.md`). Verified on-hardware runs, offline replays, and unverified assumptions are kept explicitly separate. No real IP addresses, credentials, or camera stream URIs appear in this document.

---

## 1. Architecture Pivot: Dropping Cloud and ROCK 5C for ROCK 4C+ and Local Disk (Mid-September – 23 October)

**Goal.** Establish a realistic hardware and software baseline for capturing leopard gecko activity across multiple enclosure zones without depending on external cloud infrastructure or unproven hardware.

**What we tried.** Early course scoping (15 September; `docs/HISTORY.md`, `docs/history/main-videoing.md`) proposed two camera options: a PoE IP camera feeding a Radxa ROCK 5C with an SSD (preferred), or an ESP32-P4 with a UVC camera recording to a local SD card (fallback). September planning slides and Figma diagrams also explored uploading video to a cloud server and showed vendor graphics for an XM530AI + SC2235 5 MP camera. On 23 October, the team initially assumed FFmpeg's built-in input cache could directly provide event-triggered pre-roll recording (`T − n` seconds).

**Result.**
- On 23 October (`D002`), the team locked the actual available hardware to a **Radxa ROCK 4C+ paired with a local SATA mechanical hard disk**, superseding the ROCK 5C, SSD, and cloud storage proposals (the older slides and Figma frames were kept as historical archive only).
- Technical review on the same day (`D004`) showed that FFmpeg's `cache` protocol buffers an input stream for seeking but does not handle event state, pre-event retention windows, segment protection, or garbage collection.
- Physical inspection of the purchased camera on 30 October (`project-camera/environments/home/hardware-observations.json`) showed a **4 MP, 2.8 mm, PoE 48 V / 4 W, ONVIF** label (HTTP port 8899) paired with a non-PoE gigabit switch (TP-Link TL-SG1008D) and an external 48 V / 0.5 A PoE injector. The older 5 MP / XM530AI graphics did not match the actual unit.

**What we changed.** We abandoned cloud storage and ROCK 5C assumptions (`D002`), scoped recording around **FFmpeg for stream reception/segmentation plus custom Python control logic for event retention** (`D003`, `D004`), and kept local raw video on the filesystem while reserving the database strictly for metadata (`D005`). Individual gecko identification and automated health or anomaly diagnosis were placed outside the current deliverable (`D006`).

---

## 2. First Capture and Network Baseline: Home vs School, Ending on an Isolated Wired Switch (30 October – 5 November)

**Goal.** Prove that the ROCK 4C+ could ingest and decode real H.264 video from the physical camera, provide a live preview on a laptop, and move reliably between home and campus without reconfiguring the camera each time.

**What we tried.**
- **Home baseline (30 October, `home`, `D011`, `D012`, `PR #1`)**: To test recording before bringing up the SATA hard disk, we wrote clips to the system microSD (`D012`). We first generated a 60 s synthetic H.264 clip (`2026-10-30-home-system-card/`), then pulled the camera's live RTSP/TCP main stream directly to MP4 (`-c:v copy`, no re-encoding; `2026-10-30-home-camera-recording/`), and forwarded RTSP over SSH to preview on a Mac (`2026-10-30-home-live-preview/`).
- **Campus migration (30 October, `school`, `D013`, `PR #2`)**: At school we tested four wireless workarounds before rewiring: (1) macOS Internet Sharing from campus Wi-Fi, (2) a second laptop's Wi-Fi hotspot with a temporary wired camera IP on the ROCK, (3) an iPhone hotspot with SSH port forwarding to IINA, and (4) the ROCK's own Wi-Fi access point (`rock-lab-ap`).
- **Unified wired recovery (5 November, `home`, `D014`, `PR #3`)**: When the ROCK became unreachable on both old addresses back at home, we inspected the microSD offline on a Mac (`2026-11-05-home-wired-recovery/`).

**Result.**
- **Home capture passed**: Synthetic write/decode succeeded (60.000 s, 900 frames, 640×360 @ 15 fps, 8,915,986 bytes, 60.76 s write+sync, decode exit 0). Real camera capture succeeded (**60.001 s, 1,201 frames, H.264 2560×1440 @ 20 fps, 16,051,971 bytes**, decode exit 0, SHA-256 matched on Mac). However, the on-screen date showed `2026-10-07` and FFmpeg logged unset packet timestamps plus two duplicate-DTS adjustments. For live preview, **IINA connected over SSH forwarding but showed no picture**; switching to FFplay 8.0.1 (`-rtsp_transport tcp -an`, 960×540) produced confirmed updating video.
- **Campus wireless paths failed or degraded (`2026-10-30-school-network-preview/`)**:
  - macOS refused Internet Sharing of an **802.1X-protected** campus Wi-Fi network.
  - On the second laptop's hotspot, the ROCK's temporary wired IPv4 vanished (consistent with NetworkManager DHCP retries), and FFplay opened a **black or frozen window** despite passing a 3 s decode check.
  - On the iPhone hotspot, SSH suffered intermittent timeouts; IINA eventually showed video, **but link quality was too poor for daily use**.
  - The ROCK AP (`rock-lab-ap`) worked for wireless SSH only and was never validated for continuous video.
- **All-wired switch worked**: Connecting camera, ROCK, and Mac to one isolated switch while keeping Mac Wi-Fi for Internet gave immediate direct IINA preview (2560×1440 @ 20 fps, 3 s decode exit 0; `D013`). A direct Mac 60 s recording attempt timed out on RTSP at 58 s, but after recovering wired IPv6 SSH to the ROCK at 17:40 (`2026-10-30-school-camera-recording/`), the board saved a clean **60.001 s, 1,200-frame, 37,637,189-byte** clip on microSD (full decode exit 0, SHA-256 verified).
- **Offline microSD recovery (5 November)**: The saved wired profile (`school-camera`) had `autoconnect=false` and the ext4 root filesystem carried `needs_recovery` and `orphan_present` flags. Recovering the journal (`e2fsck` after a 173 MB metadata backup) and flipping `autoconnect=true` restored automatic cold-boot SSH.

**What we changed.** Under `D014`, home and school converged onto one isolated wired switch baseline (`lab-wired`, `autoconnect=yes`, priority 100, `ipv4.never-default=yes`, old Wi-Fi/AP profiles kept manual) verified by a read-only preflight checker (`project-camera/src/network/check_network.py`, 12 guard tests). After unifying the profile, normal reboot SSH recovery and a 3 s / 60-frame decode passed without manual intervention.

---

## 3. Stream Probing and Clock Drift (5 November)

**Goal.** Measure the camera's actual stream parameters, ONVIF capabilities, board decoding load, and clock offsets before building the event recorder.

**What we tried.**
- Ran read-only ONVIF `Get*` queries, 12 s ffprobe packet checks, and 30 s sub-stream / 15 s main-stream software decodes on the ROCK (`2026-11-05-home-stream-probe/`, `PR #4`).
- Synced the ROCK system clock from the Mac over SSH (`2026-11-05-home-board-clock-set/`, `PR #4`) and set the camera clock from the ROCK via ONVIF `SetSystemDateAndTime` (`2026-11-05-home-camera-clock-set/`, `PR #7`).

**Result.**
- **Streams and CPU (`2026-11-05-home-stream-probe/`)**: ONVIF self-reported model string `IPC_GK7205V200_G4H_S38` and firmware `V1.00.T01.000659SQ.10010.141000.S.ONVIF 21.06` (commercial brand still unknown). Main stream was **H.264 Main 2560×1440 @ 20 fps (~5.1 Mbps)** and sub stream **800×448 @ 20 fps (~0.85 Mbps)**, both with GovLength 40 and a measured keyframe interval of **2.000 s** (min/median/max identical across 5 keyframes). Software decoding on the 6-core RK3399 consumed **~0.21 cores (3.6% of 6 cores, ~70 MB peak RAM)** for the sub stream versus **~0.86 cores (14.3%, ~144 MB peak RAM)** for the main stream. Neither OpenCV nor NumPy was installed on the board.
- **ONVIF limits**: The camera advertised PullPoint motion topics (`RuleEngine/CellMotionDetector/Motion`, `VideoSource/MotionAlarm`), **but exposed no ONVIF Recording, Search, or Replay services** (`PersistentNotificationStorage=false`).
- **Severe clock drift on the isolated LAN**: With no reachable NTP server on the isolated switch, the ROCK was **455,720.007 s (~5 days 6 h 35 min) slow** relative to the Mac, and the camera was **2,427,178.8 s (~28 days 2 h 13 min) slow** relative to the ROCK.
- **Sync hurdles and non-persistence**: The first two ROCK clock-sync script runs failed (heredoc stdin blocked `sudo`, and a shared SSH ControlMaster failed to forward TTY input); reading the password locally and piping to `sudo -S` cut ROCK offset to **10.2 ms** (independent 9-sample recheck: **8.4 ms**, within ±15 ms). Setting the camera to `Manual` time via ONVIF reduced camera-to-ROCK offset to **−0.3 s** (OSD confirmed `03:58:12` vs ROCK `03:58:13`). However, when the setup moved to school later the same day (`2026-11-05-school-recorder-first-run/`), **power-cycling wiped the camera's manual clock**: it reverted to NTP and lagged by **29,313 s (~8 h 8 min)** (`camera02` later showed a similar ~25-day lag on 7 December, `project-camera/deploy/README.md`).

**What we changed.**
- Kept the recorder zero-dependency (Python standard library + FFmpeg 5.1) and ran motion analysis strictly on the sub stream while stream-copying the main stream without re-encoding.
- Treated the ROCK clock—never the camera OSD—as the authoritative timestamp for filenames and event records, and automated camera clock re-calibration (`cam_time.py`, `PR #9`, later folded into `gecko_rock.py` in `PR #15`) on every startup whenever drift exceeds 1 s (bringing the 29,313 s school offset down to 0.3 s on 5 November, and 0.4 s on 4 December).

---

## 4. Latency Measurement and the RAM Pre-Roll Ring Buffer (5 November)

**Goal.** Quantify capture-to-ROCK latency, test how much event onset is lost if recording starts only after a trigger, and verify a rolling pre-roll buffer on real hardware.

**What we tried.**
- Pointed the camera at a full-screen millisecond clock page (`latency-clock.html`) on the Mac after syncing the ROCK to ±15 ms (`2026-11-05-home-latency/`, `PR #4`). Measured (A) continuous arrival delay over 20 s (400 packets, 9 sampled keyframes) and (B) cold-start delay across 6 fresh FFmpeg launches. Two early runs failed to yield absolute arrival times because FFmpeg reset timestamps to zero; logging arrival time in Python as `framecrc` lines flushed fixed the measurement.
- Built `project-camera/src/recorder/recorder.py` (`recorder/0.1`, `PR #5`): FFmpeg continuously slices the 2560×1440 main stream (`-c:v copy`) into 2 s MPEG-TS segments inside `/dev/shm` (RAM disk, 60 s window) to avoid microSD write wear. Tested three manual triggers against the millisecond clock (`2026-11-05-home-recorder-manual-trigger/`): single trigger, two triggers 3 s apart, and a 6 s hold (`pre_roll_s=4`, `still_s=5`).

**Result.**
- **Latency (`2026-11-05-home-latency/`)**: Continuous capture-to-ROCK arrival latency was **0.19–0.29 s (median 0.23 s)** (±0.05 s reading uncertainty). On cold start, the camera emitted an immediate keyframe, yet the first decodable frame was still **0.36–0.41 s after launch** across the 4 readable trials, and FFmpeg took **1.95–2.08 s** to emit its first packet. Including ~0.23 s transport and detector delay, trigger-then-record would drop **at least ~0.6 s** of motion onset.
- **Timestamp bug caught on first hardware run (`2026-11-05-home-recorder-manual-trigger/`)**: `recorder/0.1` initially stamped each segment by the main-loop polling time. Synchronous clip concatenation blocked the loop, causing segment timestamps to drift late cumulatively (**~1.5 s**, then **~3.3 s**), which **truncated the ends of events 2 and 3** and logged false `stream_gap` errors.
- **Re-run after fix**: All 3 events saved as `ok` with full software decode exit 0 (12.0 s, 14.0 s, 18.0 s). Actual pre-roll was **5.0–5.6 s** (always ≥4 s, plus expected 0–2 s keyframe rounding), the 3 s double-trigger merged into one clip, and segment start minus 0.23 s matched the clock frame within ~0.1 s.

**What we changed.** Replaced poll-time stamping with segment file `mtime` (last packet arrival) and previous-segment end times, backed by regression test `test_stamps_come_from_file_mtimes_not_poll_time`. Confirmed the RAM ring buffer as the permanent foundation for all later recording versions.

---

## 5. Three-Stage Evolution of Motion Detection and Gecko Tracking (5 November – 9 December)

Rather than depending on opaque camera ONVIF motion alarms (unverified sensitivity, no enclosure mask control), we implemented detection in-house on the 800×448 sub stream (sampled at 10 fps and scaled to 160×90) and refined it across three distinct stages as real lab conditions exposed failure modes.

### Stage 5.1 — Frame Difference and ROI Rules (5 November)

**Goal.** Trigger the ring buffer automatically on movement while ignoring background activity outside the enclosure and sudden lighting changes.

**What we tried.**
- **`recorder/0.2` (`PR #5`, `2026-11-05-home-motion-hand-test/`)**: Added a second FFmpeg process computing frame-to-frame greyscale differences (`tblend` → `lutyuv` threshold 25 → `signalstats`), masking the OSD clock and name, and triggering when ≥0.5% of pixels changed for 2 consecutive frames.
- **First school run (`PR #8`, `2026-11-05-school-recorder-first-run/`)**: Ran `recorder/0.3` unattended on the lab bench for ~2.5 h (12:23–14:56) with no gecko present.
- **ROI and four-rule filter (`PR #10`, `2026-11-05-school-roi-rules-demo/`, `2026-11-05-school-motion-sensitivity/`)**: Moved per-frame binary change maps into Python (~0.25 ms median / 1.5 ms max per frame on RK3399) and added (1) a web-drawn polygon detection zone (ROI), (2) ≥30% whole-frame environment-change suppression with a 2 s cooldown, (3) connected-blob size filtering (`min_blob_px=4`, `max_blob_fraction=0.35`), and (4) 0.5 s persistence. Tested with a white box and green toy lizard stand-in.

**Result.**
- **Home hand test succeeded**: 20 s still baseline had 0 noise frames; 4 hand-wave events recorded automatically with **0.45–0.65 s detection latency** and **3.70–4.65 s pre-roll** before hand entry, cleanly merging a 3.99 s pause (<5 s `still_s`).
- **School bench test flooded with false clips**: In **2.5 hours**, full-frame difference saved **86 events** (20–34/h, ~19 min total, 209 MB), mostly ambient movement and lighting shifts.
- **ROI worked; size filtering failed**: Drawing the ROI eliminated ~2 min (~1,150 frames) of background people walking behind the box, and a 31.4% whole-frame shift was caught as an environment change (though with minimal margin above 30%). However, **frame difference only lights up moving edges**, so a hand waving in the box rarely exceeded 35% of the ROI and still triggered a 22 s false clip. Conversely, the small toy lizard was frequently rejected as "too small" (3–27 rejected frames per 10 s). Turning off `size_filter` and lowering `pixel_threshold` from 25 to 15 (`2026-11-05-school-motion-sensitivity/`) allowed the toy to record cleanly with 0 false frames across 201 still frames, but left the detector vulnerable to hands inside the ROI.

**What we changed.** Kept the polygon ROI, 30% environment-change suppression, 0.5 s persistence, `pixel_threshold=15`, and `size_filter=false` as the school baseline, and moved to background-based object tracking so the system could distinguish the gecko from hands and shadows.

### Stage 5.2 — Gecko-Only Trigger with Colour Tracking (5 November)

**Goal.** Locate and lock onto the gecko against a learned background, maintain the lock while stationary, and trigger recording **only when the tracked gecko moves** (`motion.trigger: gecko`), keeping legacy area-rule triggers logged as `shadow_motion` for A/B comparison.

**What we tried.** Built a pure-Python tracker (`tracker.py`, `PR #11`) that learns a median background, absorbs vacated "ghost" blobs, verifies stationary targets every 5 s by appearance, and overlays a green bounding box and 1-minute trail on the live view. Iterated across three live lab sessions with the green toy lizard stand-in (`2026-11-05-school-gecko-tracker-demo/`, `2026-11-05-school-gecko-tracker-colour/`, `2026-11-05-school-gecko-trigger/`).

**Result.**
- **Greyscale-only tracking failed (`2026-11-05-school-gecko-tracker-demo/`)**: Lock, follow, and stationary hold ran end-to-end, **but the box captured only the dark tail tip** (x 23–29%, y 81–87% vs actual lizard x 20–45%, y 67–87%) because the body's greyscale luminance (157) overlapped the desk (156–186), whereas U/V chroma separated them cleanly (lizard U≈58–64, V≈68–89 vs desk U≈102–115, V≈137–145). In addition, gradual auto-exposure drift caused a **false `lost` after 1 min 43 s stillness** (appearance diff 18.4 vs threshold 18).
- **Colour foreground + FFmpeg bug fix (`2026-11-05-school-gecko-tracker-colour/`)**: Adding U/V colour foreground planes, mean-luminance-normalized appearance checks (requiring 3 consecutive misses to declare `lost`), and analysing every 2nd frame cut ROCK median per-frame processing from **63 ms to 8 ms**. During Mac offline replay (FFmpeg 8.0.1), we caught a bug where `blend` followed by `lutyuv` on full-range (`yuvj`) video output a constant 87 on every pixel; splitting U/V to separate greyscale planes with `lut` resolved it across both Mac FFmpeg 8.0.1 and ROCK FFmpeg 5.1.9. Re-testing showed **55 s stillness with no false loss**, correct loss on removal, and **5 of 6 sampled replay frames boxing the whole lizard** (the 8.4 s frame briefly trailed onto the vacated spot during a rapid lift before re-locking ~2 s later).
- **Three rounds of gecko-trigger field testing (`2026-11-05-school-gecko-trigger/`)**:
  - *Round 1*: A hand entering the ROI caused exposure shimmer on the stationary lizard, generating **3 false 12 s clips** while the box centre stayed at (0.461, 0.794).
  - *Round 2*: After requiring real centre travel (>2 px/s for 0.5 s), a hand's shadow merged with the lizard blob (growing it from 331 to 527 px), shifting its centroid and pulling the tracking box onto the hand (**2 false hand clips**).
  - *Round 3*: After requiring **whole-box translation** (both opposite edges moving in the same direction, taking the smaller shift) plus **stable blob size** (within 1/1.6–1.6× usual size, excluding substrate-coloured ghosts), **all 3 saved clips were genuine lizard movement** (21 s, 12 s, 12 s), while **8 s of hand waving inside the ROI (87 area-rule frames) produced 0 clips**.

**What we changed.** Made `motion.trigger: gecko` with colour foreground, whole-box translation, and size stability the default trigger mode (retaining `motion.trigger: change` as a config fallback).

### Stage 5.3 — Per-Pixel Background Learning While Objects Move (9 December)

**Goal.** Fix a fragility in the Stage 5.2 background learner where live movement, infrared noise, or reflections prevented the background model from ever finishing after startup or a day/night switch.

**What we tried.** The original background learner required consecutive completely still frames—any single changing pixel restarted learning. Commit `d97a204` switched to **per-pixel sampling** every 2 frames regardless of scene motion: once a pixel accumulates at least 8 still samples (checked from sample 15 onward, falling back to all samples by sample 25), its background value is the lower median of those still samples. Evaluated by offline replay on 3 live-gecko daylight recordings, 3 toy control clips, and simulated day-to-night transitions (desaturated and darkened via FFmpeg `hue`/`eq`; `2026-12-09-tracker-background-learning/`).

**Result.**
- All 3 live-gecko daylight clips built backgrounds in **3.0 s** (previously 3.0 s, 10.8 s, or never before clip end).
- Simulated night switches rebuilt backgrounds in **3.0–3.2 s** across all 6 clips (previously 4.3–9.1 s, or never on 2 of the 3 live-gecko clips).
- Across **489 daytime frames** where both versions held a lock, bounding boxes and trigger windows matched exactly (**0 px mean/max difference**).
- **Failures kept visible**: Frame-by-frame inspection showed that once detection activates earlier, existing lock/hold behaviour **left the tracking box lingering on a background object after the gecko exited** (`062305`), occasionally **locked onto a finger or nearby object after a simulated night switch**, and daytime colour appearance templates failed in monochrome night video (**appearance scores 27.8, 61.8, and 44.5 vs threshold 18**). Offline precision acceptance was explicitly marked **not passed**; 78 unit tests passed.

**What we changed.** Deployed per-pixel background learning to the ROCK on 9 December at 02:47 to eliminate blind windows during day/night switches, while logging the lingering box and greyscale night template as open engineering issues.

| Stage | Date | Core mechanism | Key measured result | Failure that drove the next change |
| --- | --- | --- | --- | --- |
| 1. Frame difference + ROI | 5 Nov | Sub-stream 160×90 grey diff, ROI, 30% scene cutoff | 0.45–0.65 s latency, 3.70–4.65 s pre-roll (home); ~0.25 ms/frame | 86 false bench clips in 2.5 h; edge-only size filter missed hands and dropped toy lizard |
| 2. Colour gecko tracker | 5 Nov | Y/U/V background diff, whole-box shift, size stability | 5/6 replay moments boxed whole lizard; Round 3: 3/3 gecko clips, 0 hand clips (8 s) | Still-frame learner stalled indefinitely under motion or IR switches |
| 3. Per-pixel background learning | 9 Dec | Per-pixel still-sample median (15–25 samples) | 3.0 s startup, 3.0–3.2 s simulated night rebuild; 0 false clips overnight (6 h 46 min) | Box lingers after exit; colour template fails in monochrome IR |

---

## 6. Day/Night Handling and the 6 h 46 min Empty-Enclosure Overnight Run (9 December)

**Goal.** Verify unattended multi-camera stability and false-positive rejection through real infrared night vision, dawn IR-to-colour transition, and morning lab lighting.

**What we tried.** Deployed per-pixel background learning across all **three cameras** (`camera01`–`camera03`, each running an independent recorder with `motion.trigger: gecko`, polygon ROI, `pre_roll_s=4`, `still_s=5`) on the shared ROCK 4C+ watching an empty enclosure overnight (`2026-12-09-school-overnight-empty-enclosure/`, commit `d79e17d`).

**Result.**
- Ran unattended for **6 h 46 min (406 min; 02:47:16–09:33:54 HKT)** with **0 false clips across all three cameras** (0 / 0 / 0). Over the same window, the legacy area-change rule (`shadow_motion`) would have triggered **132 times** (52 on `camera01`, 70 on `camera02`, 10 on `camera03`).
- Initial night-vision backgrounds built in **1–2 s** on all three cameras. Dawn IR-to-colour switches (`camera01`: 83.7% pixel change at 06:43:44; `camera02`: 43.9% at 06:57:52) and lab lights-on at 09:17:28 (46.0% / 45.7% / 76.7%) were all classified as environment changes, marked on the timeline without recording, and rebuilt backgrounds in **3–4 s**.
- `camera02` experienced a 31 s stream interruption (04:10:00–04:10:31) and automatically restarted both segmenter and detector by 04:11:34.
- **Limits**: The run ended prematurely at 09:33:54 when the ROCK hit **105 °C** and triggered hardware thermal shutdown. Because the enclosure held no gecko, this test proved zero false positives across night/dawn/lights-on transitions but **did not prove night-time detection or tracking of a real gecko**.

**What we changed.** Added continuous 1-minute board temperature logging to MongoDB (`sd5531.camera_system`, commit `b30de54`) and kept a real-gecko overnight run gated behind installing a heatsink on the ROCK.

---

## 7. Storage Migration and Decoupled Node-RED / MongoDB Integration (5 November – 8 December)

**Goal.** Move recordings off the small system microSD onto the shared 2 TB (1.8 TB usable) SATA hard disk, scale from one to three cameras, and integrate live status and event metadata into the shared class Node-RED and MongoDB platform (`D016`) without risking recording uptime.

**What we tried.**
- **Temporary Mac offload (`D015`, 5 November, `PR #6`, `PR #9`)**: Before the shared HDD was ready, a Mac script pulled new MP4s over SSH every 10 s, verified SHA-256 against each event JSON, and deleted MP4s from the ROCK while keeping small JSON files on-board for the timeline.
- **Cutover to SATA HDD + Node-RED / MongoDB (`D016`, 4 December, `PR #14`, `PR #15`)**: Although our 21 November integration proposal (`docs/guides/NODE_RED_MONGODB_INTEGRATION_GUIDE.md`) originally recommended keeping MongoDB off the ROCK, the 4 December course deployment (`D016`) placed both Node-RED (`:1880`) and MongoDB 4.4.18 (`sd5531`) on the shared ROCK 4C+. We kept each camera's `recorder.py` + `webview.py` running as an **independent host process** (`:8080`–`:8082`) rather than inside Node-RED, built a one-command deployment script (`project-camera/deploy/gecko_rock.py`), and added a Node-RED tab (`SD5531 · Camera recorder`) that proxies `/camera-api/<id>/*`, writes `camera_live` every 1 s, and upserts `camera_events` every 15 s (by `event_id`, with 30 s retry backoff on failure). Live MJPEG and MP4 playback stream straight from `webview.py` to the browser.
- **Multi-camera and Tailscale support (7–8 December, commits `40d6ec3`, `54b4467`, `843b29c`, `ad0cf53`)**: Isolated per-camera configs, `/dev/shm` ring directories, ROI files, and HDD subdirectories (`/mnt/sd5531-data/camera/recordings`, `.../camera02/recordings`, `.../camera03/recordings`). Added multi-address `web.bind` support so `webview.py` listens on both the lab LAN address and the ROCK's Tailscale address—never `0.0.0.0`—and made the console load media from whichever hostname opened the page.

**Result.**
- **Mac offload worked as a bridge (`PR #9`)**: 97 clips transferred with verified SHA-256, shrinking the ROCK event directory from **209 MB to 660 KB**.
- **HDD go-live passed (4 December, 19:37 HKT, `PR #15`, `project-camera/deploy/README.md`)**: `gecko_rock.py` copied earlier microSD clips to `/mnt/sd5531-data/camera/recordings`, synced **217/217** events into `sd5531.camera_events`, began 1 Hz writes to `sd5531.camera_live`, and recorded a live 12 s gecko-triggered clip (~6 s pre-roll) onto the HDD at 19:40:04. If `/mnt/sd5531-data` is unmounted, `gecko_rock.py` aborts rather than silently writing to microSD.
- **Startup bug caught during two-camera bring-up (7 December, `54b4467`)**: `gecko_rock.py start` crashed with `'float' object is not subscriptable` whenever a camera's clock required setting, because a clock variable shadowed the camera dictionary—blocking both cameras after a ROCK reboot. Fixing the variable name brought `camera01` (`:8080`) and `camera02` (`:8081`) online together at ~1.1 load and 66 °C (`project-camera/deploy/README.md`); `camera03` (`:8082`) was running concurrently by 8–9 December (`bf49b49`, `2026-12-09-school-overnight-empty-enclosure/`).
- **Decoupling validated**: Because `recorder.py` does not depend on Node-RED or MongoDB, Node-RED deploys and other teams' flow changes never interrupt ongoing capture; failed MongoDB writes back off to ~30–33 s retries and resume automatically without duplicates (`event_id` upsert).

**What we changed.** Retired Mac clip offload in favour of direct HDD storage (1,812.1 GiB free observed on 9 December, `PR #22`), standardised multi-camera isolation and Tailscale binding, and kept raw MP4s on disk rather than MongoDB GridFS.

---

## 8. Console Evolution (5 November – 9 December)

**Goal.** Give operators and teammates a clear interface to monitor live streams, edit detection zones, start/stop recording safely, review timelines, and watch ROCK board health—without interfering with other teams' pages on the shared Node-RED Dashboard.

**What we tried.**
- **v0 — Standalone `webview.py` (5 November, `PR #5`, `PR #10`, `PR #11`)**: Zero-dependency Python HTTP server offering on-demand 10 fps MJPEG (auto-stopping 10 s after the last viewer disconnects), recording state, interactive timeline with pre-roll shading and HTTP Range playback, plus later polygon ROI editing and green gecko box/trail overlays.
- **v1 — First Node-RED Dashboard tab (4 December, `PR #14` → `PR #16`)**: Started as a minimal MJPEG + status line (`PR #14`), then ported the full recorder UI into `/dashboard/camera` (`project-camera/flows/camera-console.vue`, `PR #16`, adding 7 same-origin `/camera-api/*` proxy nodes).
- **v2 — Three-camera Apple-style console (4 December, `PR #17`)**: Rebuilt `/dashboard/camera` around the team front-end guide (`docs/guides/FRONTEND_DESIGN_GUIDE.md` on `main`): three camera cards on the left, start/stop/status controls top-right, per-camera status cards bottom-right, and a pinned multi-lane timeline along the bottom with clip player and clip table in sheets. Changed `stop.sh` and `webview.py` (`POST /api/recorder`) so stopping recording leaves `webview.py` and live views running, allowing recording to be restarted from the browser.
- **v2.1–v2.2 — Board health, viewport fit, and preflight (8–9 December, `bf49b49`, `PR #19`, `PR #21`, `PR #22`)**: Added `/camera-api/system` CPU/load/memory/temperature monitoring after three live views pushed the ROCK to **87–90 °C** on 8 December; moved the status strip into the console card and matched left-column width to the 16:9 frame (`PR #19`, `PR #21`); added single-node UI deploy (`update_console.py`) and read-only `preflight.py` (`PR #22`).

**Result.**
- **Issues caught and fixed**: Early `webview.py` timelines dropped clicks due to 1 Hz full redraws and overlapped labels (`PR #5`); Dashboard 1.37 warned on Vue `beforeUnmount` even inside comments, requiring strict `unmounted()` cleanup and `.sd5531-cam` CSS scoping to avoid leaking styles into other teams' tabs (`PR #16`, `FRONTEND_DESIGN_GUIDE.md`); the initial v2 layout clipped the live video vertically at **1280×800** and **1920×1080** (`PR #19`) and left dead horizontal whitespace beside the picture (`PR #21`).
- **Verified final layout (`PR #19`, `PR #21`)**: Across headless Chrome checks at 900×800, 1280×800, 1512×982, 1836×1060, and 1920×1080 (plus 390 px single-column phone width), the entire 16:9 frame remained visible with **0–1 px side gap**, zero overflow, no internal console scrolling, and clean MJPEG disconnect on tab navigation. On the live ROCK, `PR #16` rendered 245 clips cleanly, and `update_console.py` dry-run confirmed replacing only 1 of 811 shared Node-RED nodes (`c5531ca000000014`).
- **Preflight check (`PR #22`)**: 17 deployment unit tests passed; live read-only run confirmed HTTP 200, CPU 73.3 °C, 1,812.1 GiB free, and advancing `camera_live` counters while accurately exiting 1 because all three recorder snapshots were stale and reported stopped.

**What we changed.** Made `/dashboard/camera` the sole operator entry (`6ec5007` stopped `gecko_rock.py` from opening individual `:8080`–`:8082` tabs), enforced colour-only-for-state and confirm-only-for-stop UI rules, and separated UI-only updates (`update_console.py`) from recorder deployments.

---

## 9. Post-Launch Debugging: LED-Strip Flicker Bands and Two-Layer Fix (9 December Evening)

**Goal.** Eliminate false "gecko moving" recordings triggered in low light by rolling horizontal bands without degrading night visibility or missing real motion.

**What we tried.**
On the evening of 9 December with lab lights turned off, `camera01` recorded false clips in an empty enclosure (`20261209-191545-f94ad0`, `20261209-192908-be3c9b`, the latter 22 s). Inspection showed rolling horizontal bands (~36 rows/cycle at 2560×1440, **~2.25 rows/cycle** at 160×90) causing ~17% changed pixels on the live sub stream (~24% on main stream)—below the 30% environment-change cutoff—which the tracker locked onto as jumping blobs (`2026-12-09-flicker-bands/`, `assignment5-presentation-assets/README.md`).

Toggling the enclosure LED strip revealed that **bands disappeared at full brightness and full off, appearing only at mid brightness**, tracing the root cause to **Team 07's `visled` controller dimming via 12-bit PWM at 1 kHz** beating against the camera's rolling shutter.

We tested four candidate fixes:
1. **Camera 50 Hz anti-flicker setting** (hardware camera menu).
2. **Per-row median subtraction** on frame/background differences (offline replay).
3. **Back-and-forth jitter rejection** ignoring motion when net displacement over 2 s was <30% of path length (offline replay).
4. **Two-layer fix**: (a) vertical `[1 2 1]/4` 1D convolution on the 160×90 greyscale Y plane inside `recorder.py`'s `motion_filter` (`PR #20`, commit `6a8b652`), combined with (b) asking Team 07 to raise the LED strip PWM frequency from **1 kHz to 19 kHz** (the ESP32 ceiling at 12-bit resolution) at the same duty cycle.

**Result.**
- **Three dead ends rejected**:
  1. *50 Hz camera anti-flicker*: removed bands, **but severely overexposed the night image (mean brightness ~205)**, washing out the enclosure floor so a gecko would be unreadable; anti-overexposure could not compensate → reverted (`assignment5-presentation-assets/README.md`).
  2. *Per-row median subtraction*: left **~650 changed pixels/frame** on the reflective floor (band depth varied across each row; 20–40 px segmented medians still left ~420 px) and collapsed true 99–100% light switches down to **0–14%**, breaking environment-change detection → rejected (`2026-12-09-flicker-bands/`).
  3. *Back-and-forth jitter rejection*: redundant after smoothing, **dropped real toy movement (`094913`) completely**, and cut hand-motion frames in `192510` from 84 to 36 → rejected (`2026-12-09-flicker-bands/`).
- **Software filter (`PR #20`, offline replay + unit tests)**: Vertical `[1 2 1]/4` smoothing on Y only (smoothing U/V hurt toy tracking on `094913`) attenuated ~2.25-row flicker by **~97%** in a single place upstream of all rules and tracking. Across offline main-stream replays (`2026-12-09-flicker-bands/result.json`):
  - Both flicker-only clips (`191545`, `192908`) dropped to **0 triggers** (previously 1 and 5 trigger segments).
  - The dark-room hand clip under flicker (`192510`), which the old filter had blocked with **188/235** false scene-change frames, now triggered cleanly across 3 segments (5.6–9.9 s, 13.0–15.3 s, 16.4–16.9 s).
  - All **8 historical gecko and toy recordings** still triggered (7 identical or near-identical; `094913` ended 1.2 s earlier while remaining covered by the 5 s post-stillness tail).
  - Simulated night switches remained classified as environment changes (**99.6–99.9%** pixel change).
  - All **80 unit tests** passed, including 2 new real-FFmpeg synthetic rolling-band regression tests.
- **Hardware source fix + live confirmation (`assignment5-presentation-assets/README.md`)**: Raising Team 07's PWM to **19 kHz** kept brightness unchanged while averaging hundreds of PWM cycles per camera exposure, removing rolling bands from the video itself. A live low-light test on `camera01` at **20:29:29 on 9 December** (`camera01-20261209-202929-28e833-night-hand-19khz.mp4`, 26 s, 2560×1440, hand simulating the gecko) showed **no flicker bands**, triggered cleanly with **4.96 s pre-roll**, and marked the mid-clip light switch on the timeline. *(Note: because both fixes were in place for the 20:29:29 clip, an isolated on-board ROCK sub-stream check of the software filter alone under 1 kHz PWM was not separately archived.)*

**What we changed.** Kept both layers active—19 kHz PWM eliminates bands at the optical source for human viewers, while `PR #20`'s vertical Y-plane filter acts as an upstream software safeguard for the detector.

---

## Summary: What Worked and What Didn't

### What worked
- **Two-stream split on ROCK 4C+**: Decoding only the 800×448 sub stream at 10 fps (~3.6% of 6 cores) while stream-copying the 2560×1440 main stream into a `/dev/shm` RAM ring buffer kept CPU load modest and protected storage from continuous wear (`2026-11-05-home-stream-probe/`, `PR #5`).
- **RAM pre-roll with file-`mtime` stamping**: Reliably preserved **4–5.6 s** of footage before motion onset across manual, hand, and live tests, eliminating the ≥0.6 s onset loss of trigger-then-record (`2026-11-05-home-latency/`, `2026-11-05-home-recorder-manual-trigger/`).
- **Iterative, evidence-driven detector design**: Moving from raw frame difference → ROI + 30% scene cutoff → colour gecko tracker with whole-box translation → per-pixel background learning reduced false clips from **86 in 2.5 h** (and **132** projected overnight) to **0 in 6 h 46 min** across three cameras (`2026-12-09-school-overnight-empty-enclosure/`).
- **Decoupled standalone recorders + Node-RED proxy**: Isolating `recorder.py`/`webview.py` (`:8080`–`:8082`) from Node-RED ensured recording survived dashboard/flow edits, while direct browser MJPEG/MP4 streaming kept heavy media off Node-RED (`PR #14`–`PR #17`).
- **Two-layer LED flicker fix**: Combining Team 07's 19 kHz PWM upgrade with `PR #20`'s vertical `[1 2 1]/4` Y-plane smoothing (~97% band attenuation) eliminated flicker false clips while preserving night image quality and real-motion sensitivity (`2026-12-09-flicker-bands/`).
- **Reproducible experiment discipline**: 21 dated experiment records with SHA-256 manifests and replay scripts caught subtle regressions (poll-time truncation, `lutyuv` constant 87, shadow-induced box drift, per-row median breaking light-switch detection) before field deployment.

### What didn't work
- **Cloud storage & ROCK 5C baseline**: Superseded by actual team hardware (`ROCK 4C+ + SATA HDD`, `D002`); early FFmpeg-cache-only assumption proved insufficient without custom event logic (`D004`).
- **Campus wireless workarounds**: macOS blocked 802.1X Wi-Fi sharing; laptop hotspot dropped temporary wired IPs and produced frozen/black FFplay windows; iPhone hotspot caused SSH timeouts and unusable video quality (`2026-10-30-school-network-preview/`).
- **Relying on camera internal clocks**: The camera did not retain `Manual` time across power cycles, reverting to NTP and drifting ~8 h to ~28 days whenever cut off from NTP (`2026-11-05-school-recorder-first-run/`).
- **Poll-time segment stamping**: Synchronous clip concatenation stalled the loop and cumulatively truncated subsequent events (`2026-11-05-home-recorder-manual-trigger/`).
- **Simple frame-difference size rules & greyscale-only tracking**: Edge-only blobs let hands slip past max-size rules while rejecting small targets; greyscale-only foreground matched only the toy's tail tip and lost lock under auto-exposure drift (`2026-11-05-school-roi-rules-demo/`, `2026-11-05-school-gecko-tracker-demo/`).
- **Still-frame-only background learning**: Any moving pixel restarted learning, stalling recovery after startup or night switches (`2026-12-09-tracker-background-learning/`).
- **Camera 50 Hz anti-flicker, per-row median subtraction, and jitter-ratio rejection**: Anti-flicker washed out night video (mean brightness ~205); per-row medians broke 30% light-switch detection; jitter rejection dropped real toy motion (`2026-12-09-flicker-bands/`).

---

## Open Issues

1. **No automatic recorder restart after ROCK reboot**: Recorders must be restarted manually via `gecko_rock.py start` after a board reboot or hang (demonstrated again after the 9 December ~18:40 ROCK hang; `BRIEF.md`, `PR #22`).
2. **Real-gecko night recording untested**: The 6 h 46 min overnight zero-false-clip run used an empty enclosure, and the 9 December 20:29:29 low-light clip used a hand stand-in (`2026-12-09-school-overnight-empty-enclosure/`, `BRIEF.md`). A daylight test with a real gecko in the enclosure on 12 December triggered a normal event (`20261212-130652-8f679b`, 4.151 s kept before the motion); a real gecko at night is still untested.
3. **Night appearance template uses colour**: When infrared switches the picture to monochrome, daytime colour appearance templates score 27.8–61.8 against the threshold of 18 (`2026-12-09-tracker-background-learning/`); the night template needs a greyscale mode.
4. **Tracking box lingers after exit**: Offline replay (`062305`) showed the tracking box remaining locked onto a background object after the gecko left the frame (`2026-12-09-tracker-background-learning/`).
5. **Unauthenticated control endpoints**: `webview.py` ROI and start/stop APIs have no login and depend on restricting `web.bind` to the lab LAN and Tailscale interfaces (`project-camera/src/recorder/README.md`).
6. **Hardware thermal and stability dependencies**: Three-camera continuous operation depends on resolving the ROCK 4C+ hangs and adding a heatsink after the 9 December 09:33 **105 °C** thermal shutdown (covered in the Server module development process).
7. **Software flicker filter under wider bands / ROCK sub stream**: `PR #20`'s `[1 2 1]/4` smoothing targets ~2.25-row bands and was validated via Mac main-stream replay; wider band periods (≥5 rows at 160×90) would weaken its attenuation, and isolated ROCK sub-stream testing under 1 kHz PWM was not separately logged (`2026-12-09-flicker-bands/`).
