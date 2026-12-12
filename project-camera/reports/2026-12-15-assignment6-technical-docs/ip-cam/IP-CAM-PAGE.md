# IP cam · Assignment 6 technical documentation

PolyU SD5531 Lab Studies in Systems Design · Team 02 · Final Report and Technical Documents

Three PoE IP cameras feed independent recorder instances on the ROCK 4C+. This page traces the hardware trials and documents the recorder, console, data and verification.

**For Confluence.** Repository evidence uses absolute GitHub links. A3 filenames refer to the Assignment 3 attachment manifest. A5 filenames are relative to `outcomes/assignment5-presentation-assets/` in the project file library. Upload the media named in the attachment placeholders and inspect the copies for private details before publishing.

## 1. Development process

### Architecture Pivot: Dropping Cloud and ROCK 5C for ROCK 4C+ and Local Disk (Mid-September – 23 October)

**Goal.** Establish a realistic hardware and software baseline for capturing leopard gecko activity across multiple enclosure zones without depending on external cloud infrastructure or unproven hardware.

**What we tried.** Early course scoping (15 September; [`docs/HISTORY.md`](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/blob/ca7a06ebc3bdedf8eb1715e63d5bdc49309db7a8/docs/HISTORY.md), [`docs/history/main-videoing.md`](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/blob/ca7a06ebc3bdedf8eb1715e63d5bdc49309db7a8/docs/history/main-videoing.md)) proposed two camera options: a PoE IP camera feeding a Radxa ROCK 5C with an SSD (preferred), or an ESP32-P4 with a UVC camera recording to a local SD card (fallback). September planning slides and Figma diagrams also explored uploading video to a cloud server and showed vendor graphics for an XM530AI + SC2235 5 MP camera. On 23 October, the team initially assumed FFmpeg's built-in input cache could directly provide event-triggered pre-roll recording (`T − n` seconds).

**Result.**
- On 23 October ([D002](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/blob/ca7a06ebc3bdedf8eb1715e63d5bdc49309db7a8/docs/DECISIONS.md)), the team locked the actual available hardware to a **Radxa ROCK 4C+ paired with a local SATA mechanical hard disk**, superseding the ROCK 5C, SSD, and cloud storage proposals (the older slides and Figma frames were kept as historical archive only).
- Technical review on the same day ([D004](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/blob/ca7a06ebc3bdedf8eb1715e63d5bdc49309db7a8/docs/DECISIONS.md)) showed that FFmpeg's `cache` protocol buffers an input stream for seeking but does not handle event state, pre-event retention windows, segment protection, or garbage collection.
- Physical inspection of the purchased camera on 30 October ([`project-camera/environments/home/hardware-observations.json`](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/blob/ca7a06ebc3bdedf8eb1715e63d5bdc49309db7a8/project-camera/environments/home/hardware-observations.json)) showed a **4 MP, 2.8 mm, PoE 48 V / 4 W, ONVIF** label (HTTP port 8899) paired with a non-PoE gigabit switch (TP-Link TL-SG1008D) and an external 48 V / 0.5 A PoE injector. The older 5 MP / XM530AI graphics did not match the actual unit.

**What we changed.** We abandoned cloud storage and ROCK 5C assumptions ([D002](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/blob/ca7a06ebc3bdedf8eb1715e63d5bdc49309db7a8/docs/DECISIONS.md)), scoped recording around **FFmpeg for stream reception/segmentation plus custom Python control logic for event retention** ([D003](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/blob/ca7a06ebc3bdedf8eb1715e63d5bdc49309db7a8/docs/DECISIONS.md), [D004](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/blob/ca7a06ebc3bdedf8eb1715e63d5bdc49309db7a8/docs/DECISIONS.md)), and kept local raw video on the filesystem while reserving the database strictly for metadata ([D005](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/blob/ca7a06ebc3bdedf8eb1715e63d5bdc49309db7a8/docs/DECISIONS.md)). Individual gecko identification and automated health or anomaly diagnosis were placed outside the current deliverable ([D006](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/blob/ca7a06ebc3bdedf8eb1715e63d5bdc49309db7a8/docs/DECISIONS.md)).

### First Capture and Network Baseline: Home vs School, Ending on an Isolated Wired Switch (30 October – 5 November)

**Goal.** Prove that the ROCK 4C+ could ingest and decode real H.264 video from the physical camera, provide a live preview on a laptop, and move reliably between home and campus without reconfiguring the camera each time.

**What we tried.**
- **Home baseline (30 October, `home`, [D011](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/blob/ca7a06ebc3bdedf8eb1715e63d5bdc49309db7a8/docs/DECISIONS.md), [D012](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/blob/ca7a06ebc3bdedf8eb1715e63d5bdc49309db7a8/docs/DECISIONS.md), [PR #1](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/pull/1))**: To test recording before bringing up the SATA hard disk, we wrote clips to the system microSD ([D012](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/blob/ca7a06ebc3bdedf8eb1715e63d5bdc49309db7a8/docs/DECISIONS.md)). We first generated a 60 s synthetic H.264 clip ([`2026-10-30-home-system-card/`](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/tree/ca7a06ebc3bdedf8eb1715e63d5bdc49309db7a8/project-camera/experiments/2026-10-30-home-system-card)), then pulled the camera's live RTSP/TCP main stream directly to MP4 (`-c:v copy`, no re-encoding; [`2026-10-30-home-camera-recording/`](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/tree/ca7a06ebc3bdedf8eb1715e63d5bdc49309db7a8/project-camera/experiments/2026-10-30-home-camera-recording)), and forwarded RTSP over SSH to preview on a Mac ([`2026-10-30-home-live-preview/`](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/tree/ca7a06ebc3bdedf8eb1715e63d5bdc49309db7a8/project-camera/experiments/2026-10-30-home-live-preview)).
- **Campus migration (30 October, `school`, [D013](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/blob/ca7a06ebc3bdedf8eb1715e63d5bdc49309db7a8/docs/DECISIONS.md), [PR #2](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/pull/2))**: At school we tested four wireless workarounds before rewiring: (1) macOS Internet Sharing from campus Wi-Fi, (2) a second laptop's Wi-Fi hotspot with a temporary wired camera IP on the ROCK, (3) an iPhone hotspot with SSH port forwarding to IINA, and (4) the ROCK's own Wi-Fi access point (`rock-lab-ap`).
- **Unified wired recovery (5 November, `home`, [D014](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/blob/ca7a06ebc3bdedf8eb1715e63d5bdc49309db7a8/docs/DECISIONS.md), [PR #3](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/pull/3))**: When the ROCK became unreachable on both old addresses back at home, we inspected the microSD offline on a Mac ([`2026-11-05-home-wired-recovery/`](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/tree/ca7a06ebc3bdedf8eb1715e63d5bdc49309db7a8/project-camera/experiments/2026-11-05-home-wired-recovery)).

**Result.**
- **Home capture passed**: Synthetic write/decode succeeded (60.000 s, 900 frames, 640×360 @ 15 fps, 8,915,986 bytes, 60.76 s write+sync, decode exit 0). Real camera capture succeeded (**60.001 s, 1,201 frames, H.264 2560×1440 @ 20 fps, 16,051,971 bytes**, decode exit 0, SHA-256 matched on Mac). However, the on-screen date showed `2026-10-07` and FFmpeg logged unset packet timestamps plus two duplicate-DTS adjustments. For live preview, **IINA connected over SSH forwarding but showed no picture**; switching to FFplay 8.0.1 (`-rtsp_transport tcp -an`, 960×540) produced confirmed updating video.
- **Campus wireless paths failed or degraded ([`2026-10-30-school-network-preview/`](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/tree/ca7a06ebc3bdedf8eb1715e63d5bdc49309db7a8/project-camera/experiments/2026-10-30-school-network-preview))**:
  - macOS refused Internet Sharing of an **802.1X-protected** campus Wi-Fi network.
  - On the second laptop's hotspot, the ROCK's temporary wired IPv4 vanished (consistent with NetworkManager DHCP retries), and FFplay opened a **black or frozen window** despite passing a 3 s decode check.
  - On the iPhone hotspot, SSH suffered intermittent timeouts; IINA eventually showed video, **but link quality was too poor for daily use**.
  - The ROCK AP (`rock-lab-ap`) worked for wireless SSH only and was never validated for continuous video.
- **All-wired switch worked**: Connecting camera, ROCK, and Mac to one isolated switch while keeping Mac Wi-Fi for Internet gave immediate direct IINA preview (2560×1440 @ 20 fps, 3 s decode exit 0; [D013](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/blob/ca7a06ebc3bdedf8eb1715e63d5bdc49309db7a8/docs/DECISIONS.md)). A direct Mac 60 s recording attempt timed out on RTSP at 58 s, but after recovering wired IPv6 SSH to the ROCK at 17:40 ([`2026-10-30-school-camera-recording/`](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/tree/ca7a06ebc3bdedf8eb1715e63d5bdc49309db7a8/project-camera/experiments/2026-10-30-school-camera-recording)), the board saved a clean **60.001 s, 1,200-frame, 37,637,189-byte** clip on microSD (full decode exit 0, SHA-256 verified).
- **Offline microSD recovery (5 November)**: The saved wired profile (`school-camera`) had `autoconnect=false` and the ext4 root filesystem carried `needs_recovery` and `orphan_present` flags. Recovering the journal (`e2fsck` after a 173 MB metadata backup) and flipping `autoconnect=true` restored automatic cold-boot SSH.

**What we changed.** Under [D014](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/blob/ca7a06ebc3bdedf8eb1715e63d5bdc49309db7a8/docs/DECISIONS.md), home and school converged onto one isolated wired switch baseline (`lab-wired`, `autoconnect=yes`, priority 100, `ipv4.never-default=yes`, old Wi-Fi/AP profiles kept manual) verified by a read-only preflight checker ([`project-camera/src/network/check_network.py`](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/blob/ca7a06ebc3bdedf8eb1715e63d5bdc49309db7a8/project-camera/src/network/check_network.py), 12 guard tests). After unifying the profile, normal reboot SSH recovery and a 3 s / 60-frame decode passed without manual intervention.

### Stream Probing and Clock Drift (5 November)

**Goal.** Measure the camera's actual stream parameters, ONVIF capabilities, board decoding load, and clock offsets before building the event recorder.

**What we tried.**
- Ran read-only ONVIF `Get*` queries, 12 s ffprobe packet checks, and 30 s sub-stream / 15 s main-stream software decodes on the ROCK ([`2026-11-05-home-stream-probe/`](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/tree/ca7a06ebc3bdedf8eb1715e63d5bdc49309db7a8/project-camera/experiments/2026-11-05-home-stream-probe), [PR #4](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/pull/4)).
- Synced the ROCK system clock from the Mac over SSH ([`2026-11-05-home-board-clock-set/`](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/tree/ca7a06ebc3bdedf8eb1715e63d5bdc49309db7a8/project-camera/experiments/2026-11-05-home-board-clock-set), [PR #4](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/pull/4)) and set the camera clock from the ROCK via ONVIF `SetSystemDateAndTime` ([`2026-11-05-home-camera-clock-set/`](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/tree/ca7a06ebc3bdedf8eb1715e63d5bdc49309db7a8/project-camera/experiments/2026-11-05-home-camera-clock-set), [PR #7](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/pull/7)).

**Result.**
- **Streams and CPU ([`2026-11-05-home-stream-probe/`](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/tree/ca7a06ebc3bdedf8eb1715e63d5bdc49309db7a8/project-camera/experiments/2026-11-05-home-stream-probe))**: ONVIF self-reported model string `IPC_GK7205V200_G4H_S38` and firmware `V1.00.T01.000659SQ.10010.141000.S.ONVIF 21.06` (commercial brand still unknown). Main stream was **H.264 Main 2560×1440 @ 20 fps (~5.1 Mbps)** and sub stream **800×448 @ 20 fps (~0.85 Mbps)**, both with GovLength 40 and a measured keyframe interval of **2.000 s** (min/median/max identical across 5 keyframes). Software decoding on the 6-core RK3399 consumed **~0.21 cores (3.6% of 6 cores, ~70 MB peak RAM)** for the sub stream versus **~0.86 cores (14.3%, ~144 MB peak RAM)** for the main stream. Neither OpenCV nor NumPy was installed on the board.
- **ONVIF limits**: The camera advertised PullPoint motion topics (`RuleEngine/CellMotionDetector/Motion`, `VideoSource/MotionAlarm`), **but exposed no ONVIF Recording, Search, or Replay services** (`PersistentNotificationStorage=false`).
- **Severe clock drift on the isolated LAN**: With no reachable NTP server on the isolated switch, the ROCK was **455,720.007 s (~5 days 6 h 35 min) slow** relative to the Mac, and the camera was **2,427,178.8 s (~28 days 2 h 13 min) slow** relative to the ROCK.
- **Sync hurdles and non-persistence**: The first two ROCK clock-sync script runs failed (heredoc stdin blocked `sudo`, and a shared SSH ControlMaster failed to forward TTY input); reading the password locally and piping to `sudo -S` cut ROCK offset to **10.2 ms** (independent 9-sample recheck: **8.4 ms**, within ±15 ms). Setting the camera to `Manual` time via ONVIF reduced camera-to-ROCK offset to **−0.3 s** (OSD confirmed `03:58:12` vs ROCK `03:58:13`). However, when the setup moved to school later the same day ([`2026-11-05-school-recorder-first-run/`](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/tree/ca7a06ebc3bdedf8eb1715e63d5bdc49309db7a8/project-camera/experiments/2026-11-05-school-recorder-first-run)), **power-cycling wiped the camera's manual clock**: it reverted to NTP and lagged by **29,313 s (~8 h 8 min)** (`camera02` later showed a similar ~25-day lag on 7 December, [`project-camera/deploy/README.md`](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/blob/ca7a06ebc3bdedf8eb1715e63d5bdc49309db7a8/project-camera/deploy/README.md)).

**What we changed.**
- Kept the recorder zero-dependency (Python standard library + FFmpeg 5.1) and ran motion analysis strictly on the sub stream while stream-copying the main stream without re-encoding.
- Treated the ROCK clock—never the camera OSD—as the authoritative timestamp for filenames and event records, and automated camera clock re-calibration (`cam_time.py`, [PR #9](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/pull/9), later folded into `gecko_rock.py` in [PR #15](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/pull/15)) on every startup whenever drift exceeds 1 s (with follow-up offsets recorded at 0.3 s on 5 November and 0.4 s on 4 December).

### Latency Measurement and the RAM Pre-Roll Ring Buffer (5 November)

**Goal.** Quantify capture-to-ROCK latency, test how much event onset is lost if recording starts only after a trigger, and verify a rolling pre-roll buffer on real hardware.

**What we tried.**
- Pointed the camera at a full-screen millisecond clock page (`latency-clock.html`) on the Mac after syncing the ROCK to ±15 ms ([`2026-11-05-home-latency/`](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/tree/ca7a06ebc3bdedf8eb1715e63d5bdc49309db7a8/project-camera/experiments/2026-11-05-home-latency), [PR #4](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/pull/4)). Measured (A) continuous arrival delay over 20 s (400 packets, 9 sampled keyframes) and (B) cold-start delay across 6 fresh FFmpeg launches. Two early runs failed to yield absolute arrival times because FFmpeg reset timestamps to zero; logging arrival time in Python as `framecrc` lines flushed fixed the measurement.
- Built [`project-camera/src/recorder/recorder.py`](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/blob/ca7a06ebc3bdedf8eb1715e63d5bdc49309db7a8/project-camera/src/recorder/recorder.py) (`recorder/0.1`, [PR #5](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/pull/5)): FFmpeg continuously slices the 2560×1440 main stream (`-c:v copy`) into 2 s MPEG-TS segments inside `/dev/shm` (RAM disk, 60 s window) to avoid microSD write wear. Tested three manual triggers against the millisecond clock ([`2026-11-05-home-recorder-manual-trigger/`](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/tree/ca7a06ebc3bdedf8eb1715e63d5bdc49309db7a8/project-camera/experiments/2026-11-05-home-recorder-manual-trigger)): single trigger, two triggers 3 s apart, and a 6 s hold (`pre_roll_s=4`, `still_s=5`).

**Result.**
- **Latency ([`2026-11-05-home-latency/`](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/tree/ca7a06ebc3bdedf8eb1715e63d5bdc49309db7a8/project-camera/experiments/2026-11-05-home-latency))**: Continuous capture-to-ROCK arrival latency was **0.19–0.29 s (median 0.23 s)** (±0.05 s reading uncertainty). On cold start, the camera emitted an immediate keyframe, yet the first decodable frame was still **0.36–0.41 s after launch** across the 4 readable trials, and FFmpeg took **1.95–2.08 s** to emit its first packet. Including ~0.23 s transport and detector delay, trigger-then-record would drop **at least ~0.6 s** of motion onset.
- **Timestamp bug caught on first hardware run ([`2026-11-05-home-recorder-manual-trigger/`](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/tree/ca7a06ebc3bdedf8eb1715e63d5bdc49309db7a8/project-camera/experiments/2026-11-05-home-recorder-manual-trigger))**: `recorder/0.1` initially stamped each segment by the main-loop polling time. Synchronous clip concatenation blocked the loop, causing segment timestamps to drift late cumulatively (**~1.5 s**, then **~3.3 s**), which **truncated the ends of events 2 and 3** and logged false `stream_gap` errors.
- **Re-run after fix**: All 3 events saved as `ok` with full software decode exit 0 (12.0 s, 14.0 s, 18.0 s). Actual pre-roll was **5.0–5.6 s** (always ≥4 s, plus expected 0–2 s keyframe rounding), the 3 s double-trigger merged into one clip, and segment start minus 0.23 s matched the clock frame within ~0.1 s.

**What we changed.** Replaced poll-time stamping with segment file `mtime` (last packet arrival) and previous-segment end times, backed by regression test `test_stamps_come_from_file_mtimes_not_poll_time`. Confirmed the RAM ring buffer as the permanent foundation for all later recording versions.

### Three-Stage Evolution of Motion Detection and Gecko Tracking (5 November – 9 December)

Rather than depending on opaque camera ONVIF motion alarms (unverified sensitivity, no enclosure mask control), we implemented detection in-house on the 800×448 sub stream (sampled at 10 fps and scaled to 160×90) and refined it across three distinct stages as real lab conditions exposed failure modes.

#### Stage 5.1 — Frame Difference and ROI Rules (5 November)

**Goal.** Trigger the ring buffer automatically on movement while ignoring background activity outside the enclosure and sudden lighting changes.

**What we tried.**
- **`recorder/0.2` ([PR #5](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/pull/5), [`2026-11-05-home-motion-hand-test/`](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/tree/ca7a06ebc3bdedf8eb1715e63d5bdc49309db7a8/project-camera/experiments/2026-11-05-home-motion-hand-test))**: Added a second FFmpeg process computing frame-to-frame greyscale differences (`tblend` → `lutyuv` threshold 25 → `signalstats`), masking the OSD clock and name, and triggering when ≥0.5% of pixels changed for 2 consecutive frames.
- **First school run ([PR #8](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/pull/8), [`2026-11-05-school-recorder-first-run/`](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/tree/ca7a06ebc3bdedf8eb1715e63d5bdc49309db7a8/project-camera/experiments/2026-11-05-school-recorder-first-run))**: Ran `recorder/0.3` unattended on the lab bench for ~2.5 h (12:23–14:56) with no gecko present.
- **ROI and four-rule filter ([PR #10](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/pull/10), [`2026-11-05-school-roi-rules-demo/`](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/tree/ca7a06ebc3bdedf8eb1715e63d5bdc49309db7a8/project-camera/experiments/2026-11-05-school-roi-rules-demo), [`2026-11-05-school-motion-sensitivity/`](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/tree/ca7a06ebc3bdedf8eb1715e63d5bdc49309db7a8/project-camera/experiments/2026-11-05-school-motion-sensitivity))**: Moved per-frame binary change maps into Python (~0.25 ms median / 1.5 ms max per frame on RK3399) and added (1) a web-drawn polygon detection zone (ROI), (2) ≥30% whole-frame environment-change suppression with a 2 s cooldown, (3) connected-blob size filtering (`min_blob_px=4`, `max_blob_fraction=0.35`), and (4) 0.5 s persistence. Tested with a white box and green toy lizard stand-in.

**Result.**
- **Home hand test succeeded**: 20 s still baseline had 0 noise frames; 4 hand-wave events recorded automatically with **0.45–0.65 s detection latency** and **3.70–4.65 s pre-roll** before hand entry, cleanly merging a 3.99 s pause (<5 s `still_s`).
- **School bench test flooded with false clips**: In **2.5 hours**, full-frame difference saved **86 events** (20–34/h, ~19 min total, 209 MB), mostly ambient movement and lighting shifts.
- **ROI worked; size filtering failed**: Drawing the ROI eliminated ~2 min (~1,150 frames) of background people walking behind the box, and a 31.4% whole-frame shift was caught as an environment change (though with minimal margin above 30%). However, **frame difference only lights up moving edges**, so a hand waving in the box rarely exceeded 35% of the ROI and still triggered a 22 s false clip. Conversely, the small toy lizard was frequently rejected as "too small" (3–27 rejected frames per 10 s). Turning off `size_filter` and lowering `pixel_threshold` from 25 to 15 ([`2026-11-05-school-motion-sensitivity/`](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/tree/ca7a06ebc3bdedf8eb1715e63d5bdc49309db7a8/project-camera/experiments/2026-11-05-school-motion-sensitivity)) allowed the toy to record cleanly with 0 false frames across 201 still frames, but left the detector vulnerable to hands inside the ROI.

**What we changed.** Kept the polygon ROI, 30% environment-change suppression, 0.5 s persistence, `pixel_threshold=15`, and `size_filter=false` as the school baseline, and moved to background-based object tracking so the system could distinguish the gecko from hands and shadows.

#### Stage 5.2 — Gecko-Only Trigger with Colour Tracking (5 November)

**Goal.** Locate and lock onto the gecko against a learned background, maintain the lock while stationary, and trigger recording **only when the tracked gecko moves** (`motion.trigger: gecko`), keeping legacy area-rule triggers logged as `shadow_motion` for A/B comparison.

**What we tried.** Built a pure-Python tracker (`tracker.py`, [PR #11](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/pull/11)) that learns a median background, absorbs vacated "ghost" blobs, verifies stationary targets every 5 s by appearance, and overlays a green bounding box and 1-minute trail on the live view. Iterated across three live lab sessions with the green toy lizard stand-in ([`2026-11-05-school-gecko-tracker-demo/`](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/tree/ca7a06ebc3bdedf8eb1715e63d5bdc49309db7a8/project-camera/experiments/2026-11-05-school-gecko-tracker-demo), [`2026-11-05-school-gecko-tracker-colour/`](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/tree/ca7a06ebc3bdedf8eb1715e63d5bdc49309db7a8/project-camera/experiments/2026-11-05-school-gecko-tracker-colour), [`2026-11-05-school-gecko-trigger/`](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/tree/ca7a06ebc3bdedf8eb1715e63d5bdc49309db7a8/project-camera/experiments/2026-11-05-school-gecko-trigger)).

**Result.**
- **Greyscale-only tracking failed ([`2026-11-05-school-gecko-tracker-demo/`](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/tree/ca7a06ebc3bdedf8eb1715e63d5bdc49309db7a8/project-camera/experiments/2026-11-05-school-gecko-tracker-demo))**: Lock, follow, and stationary hold ran end-to-end, **but the box captured only the dark tail tip** (x 23–29%, y 81–87% vs actual lizard x 20–45%, y 67–87%) because the body's greyscale luminance (157) overlapped the desk (156–186), whereas U/V chroma separated them cleanly (lizard U≈58–64, V≈68–89 vs desk U≈102–115, V≈137–145). In addition, gradual auto-exposure drift caused a **false `lost` after 1 min 43 s stillness** (appearance diff 18.4 vs threshold 18).
- **Colour foreground + FFmpeg bug fix ([`2026-11-05-school-gecko-tracker-colour/`](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/tree/ca7a06ebc3bdedf8eb1715e63d5bdc49309db7a8/project-camera/experiments/2026-11-05-school-gecko-tracker-colour))**: Adding U/V colour foreground planes, mean-luminance-normalized appearance checks (requiring 3 consecutive misses to declare `lost`), and analysing every 2nd frame cut ROCK median per-frame processing from **63 ms to 8 ms**. During Mac offline replay (FFmpeg 8.0.1), we caught a bug where `blend` followed by `lutyuv` on full-range (`yuvj`) video output a constant 87 on every pixel; splitting U/V to separate greyscale planes with `lut` resolved it across both Mac FFmpeg 8.0.1 and ROCK FFmpeg 5.1.9. Re-testing showed **55 s stillness with no false loss**, correct loss on removal, and **5 of 6 sampled replay frames boxing the whole lizard** (the 8.4 s frame briefly trailed onto the vacated spot during a rapid lift before re-locking ~2 s later).
- **Three rounds of gecko-trigger field testing ([`2026-11-05-school-gecko-trigger/`](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/tree/ca7a06ebc3bdedf8eb1715e63d5bdc49309db7a8/project-camera/experiments/2026-11-05-school-gecko-trigger))**:
  - *Round 1*: A hand entering the ROI caused exposure shimmer on the stationary lizard, generating **3 false 12 s clips** while the box centre stayed at (0.461, 0.794).
  - *Round 2*: After requiring real centre travel (>2 px/s for 0.5 s), a hand's shadow merged with the lizard blob (growing it from 331 to 527 px), shifting its centroid and pulling the tracking box onto the hand (**2 false hand clips**).
  - *Round 3*: After requiring **whole-box translation** (both opposite edges moving in the same direction, taking the smaller shift) plus **stable blob size** (within 1/1.6–1.6× usual size, excluding substrate-coloured ghosts), **all 3 saved clips were genuine lizard movement** (21 s, 12 s, 12 s), while **8 s of hand waving inside the ROI (87 area-rule frames) produced 0 clips**.

**What we changed.** Made `motion.trigger: gecko` with colour foreground, whole-box translation, and size stability the default trigger mode (retaining `motion.trigger: change` as a config fallback).

#### Stage 5.3 — Per-Pixel Background Learning While Objects Move (9 December)

**Goal.** Fix a fragility in the Stage 5.2 background learner where live movement, infrared noise, or reflections prevented the background model from ever finishing after startup or a day/night switch.

**What we tried.** The original background learner required consecutive completely still frames—any single changing pixel restarted learning. Commit `d97a204` switched to **per-pixel sampling** every 2 frames regardless of scene motion: once a pixel accumulates at least 8 still samples (checked from sample 15 onward, falling back to all samples by sample 25), its background value is the lower median of those still samples. Evaluated by offline replay on 3 live-gecko daylight recordings, 3 toy control clips, and simulated day-to-night transitions (desaturated and darkened via FFmpeg `hue`/`eq`; [`2026-12-09-tracker-background-learning/`](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/tree/ca7a06ebc3bdedf8eb1715e63d5bdc49309db7a8/project-camera/experiments/2026-12-09-tracker-background-learning)).

**Result.**
- All 3 live-gecko daylight clips built backgrounds in **3.0 s** (previously 3.0 s, 10.8 s, or never before clip end).
- Simulated night switches rebuilt backgrounds in **3.0–3.2 s** across all 6 clips (previously 4.3–9.1 s, or never on 2 of the 3 live-gecko clips).
- Across **489 daytime frames** where both versions held a lock, bounding boxes and trigger windows matched exactly (**0 px mean/max difference**).
- **Failures kept visible**: Frame-by-frame inspection showed that once detection activates earlier, existing lock/hold behaviour **left the tracking box lingering on a background object after the gecko exited** (`062305`), occasionally **locked onto a finger or nearby object after a simulated night switch**, and daytime colour appearance templates failed in monochrome night video (**appearance scores 27.8, 61.8, and 44.5 vs threshold 18**). Offline precision acceptance was explicitly marked **not passed**; 78 unit tests passed.

**What we changed.** Deployed per-pixel background learning to the ROCK on 9 December at 02:47 to eliminate blind windows during day/night switches, while logging the lingering box and greyscale night template as open engineering issues.

| Stage | Date | Core mechanism | Key measured result | Failure that drove the next change |
| --- | --- | --- | --- | --- |
| 1. Frame difference + ROI | 5 Nov | Sub-stream 160×90 grey diff, ROI, 30% scene cutoff | 0.45–0.65 s latency, 3.70–4.65 s pre-roll (home); ~0.25 ms/frame | 86 saved events in about 2.5 h, most unintended; edge-only size filter missed hands and dropped toy lizard |
| 2. Colour gecko tracker | 5 Nov | Y/U/V background diff, whole-box shift, size stability | 5/6 replay moments boxed whole lizard; Round 3: 3/3 gecko clips, 0 hand clips (8 s) | Still-frame learner stalled indefinitely under motion or IR switches |
| 3. Per-pixel background learning | 9 Dec | Per-pixel still-sample median (15–25 samples) | 3.0 s startup, 3.0–3.2 s simulated night rebuild; 0 false clips overnight (6 h 46 min) | Box lingers after exit; colour template fails in monochrome IR |

### Day/Night Handling and the 6 h 46 min Empty-Enclosure Overnight Run (9 December)

**Goal.** Verify unattended multi-camera stability and false-positive rejection through real infrared night vision, dawn IR-to-colour transition, and morning lab lighting.

**What we tried.** Deployed per-pixel background learning across all **three cameras** (`camera01`–`camera03`, each running an independent recorder with `motion.trigger: gecko`, polygon ROI, `pre_roll_s=4`, `still_s=5`) on the shared ROCK 4C+ watching an empty enclosure overnight ([`2026-12-09-school-overnight-empty-enclosure/`](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/tree/ca7a06ebc3bdedf8eb1715e63d5bdc49309db7a8/project-camera/experiments/2026-12-09-school-overnight-empty-enclosure), commit `d79e17d`).

**Result.**
- Ran unattended for **6 h 46 min (406 min; 02:47:16–09:33:54 HKT)** with **0 false clips across all three cameras** (0 / 0 / 0). Over the same window, the legacy area-change rule (`shadow_motion`) would have triggered **132 times** (52 on `camera01`, 70 on `camera02`, 10 on `camera03`).
- Initial night-vision backgrounds built in **1–2 s** on all three cameras. Dawn IR-to-colour switches (`camera01`: 83.7% pixel change at 06:43:44; `camera02`: 43.9% at 06:57:52) and lab lights-on at 09:17:28 (46.0% / 45.7% / 76.7%) were all classified as environment changes, marked on the timeline without recording, and rebuilt backgrounds in **3–4 s**.
- `camera02` experienced a 31 s stream interruption (04:10:00–04:10:31) and automatically restarted both segmenter and detector by 04:11:34.
- **Limits**: The run ended prematurely at 09:33:54 when the ROCK hit **105 °C** and triggered hardware thermal shutdown. Because the enclosure held no gecko, this test proved zero false positives across night/dawn/lights-on transitions but **did not prove night-time detection or tracking of a real gecko**.

**What we changed.** Added continuous 1-minute board temperature logging to MongoDB (`sd5531.camera_system`, commit `b30de54`) and kept a real-gecko overnight run gated behind installing a heatsink on the ROCK.

### Storage Migration and Decoupled Node-RED / MongoDB Integration (5 November – 8 December)

**Goal.** Move recordings off the small system microSD onto the shared 2 TB nominal SATA hard disk, scale from one to three cameras, and integrate live status and event metadata into the shared class Node-RED and MongoDB platform ([D016](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/blob/ca7a06ebc3bdedf8eb1715e63d5bdc49309db7a8/docs/DECISIONS.md)) without risking recording uptime.

**What we tried.**
- **Temporary Mac offload ([D015](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/blob/ca7a06ebc3bdedf8eb1715e63d5bdc49309db7a8/docs/DECISIONS.md), 5 November, [PR #6](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/pull/6), [PR #9](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/pull/9))**: Before the shared HDD was ready, a Mac script pulled new MP4s over SSH every 10 s, verified SHA-256 against each event JSON, and deleted MP4s from the ROCK while keeping small JSON files on-board for the timeline.
- **Cutover to SATA HDD + Node-RED / MongoDB ([D016](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/blob/ca7a06ebc3bdedf8eb1715e63d5bdc49309db7a8/docs/DECISIONS.md), 4 December, [PR #14](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/pull/14), [PR #15](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/pull/15))**: Although our 21 November integration proposal ([`docs/guides/NODE_RED_MONGODB_INTEGRATION_GUIDE.md`](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/blob/ca7a06ebc3bdedf8eb1715e63d5bdc49309db7a8/docs/guides/NODE_RED_MONGODB_INTEGRATION_GUIDE.md)) originally recommended keeping MongoDB off the ROCK, the 4 December course deployment ([D016](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/blob/ca7a06ebc3bdedf8eb1715e63d5bdc49309db7a8/docs/DECISIONS.md)) placed both Node-RED (`:1880`) and MongoDB 4.4.18 (`sd5531`) on the shared ROCK 4C+. We kept each camera's `recorder.py` + `webview.py` running as an **independent host process** (`:8080`–`:8082`) rather than inside Node-RED, built a one-command deployment script ([`project-camera/deploy/gecko_rock.py`](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/blob/ca7a06ebc3bdedf8eb1715e63d5bdc49309db7a8/project-camera/deploy/gecko_rock.py)), and added a Node-RED tab (`SD5531 · Camera recorder`) that proxies `/camera-api/<id>/*`, uses a 1 s timer with a 1.5 s per-camera request gate for `camera_live`, and a 15 s poll for `camera_events` upserts (by `event_id`, with 30 s retry backoff on failure). Live MJPEG and MP4 playback stream straight from `webview.py` to the browser.
- **Multi-camera and Tailscale support (7–8 December, commits `40d6ec3`, `54b4467`, `843b29c`, `ad0cf53`)**: Isolated per-camera configs, `/dev/shm` ring directories, ROI files, and HDD subdirectories (`/mnt/sd5531-data/camera/recordings`, `.../camera02/recordings`, `.../camera03/recordings`). Added multi-address `web.bind` support so `webview.py` listens on both the lab LAN address and the ROCK's Tailscale address—with specific interface bindings—and made the console load media from whichever hostname opened the page.

**Result.**
- **Mac offload worked as a bridge ([PR #9](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/pull/9))**: 97 clips transferred with verified SHA-256, shrinking the ROCK event directory from **209 MB to 660 KB**.
- **HDD go-live passed (4 December, 19:37 HKT, [PR #15](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/pull/15), [`project-camera/deploy/README.md`](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/blob/ca7a06ebc3bdedf8eb1715e63d5bdc49309db7a8/project-camera/deploy/README.md))**: `gecko_rock.py` copied earlier microSD clips to `/mnt/sd5531-data/camera/recordings`, synced **217/217** events into `sd5531.camera_events`, began writing `sd5531.camera_live` status samples, and recorded a live 12 s gecko-triggered clip (~6 s pre-roll) onto the HDD at 19:40:04. If `/mnt/sd5531-data` is unmounted, `gecko_rock.py` aborts rather than silently writing to microSD.
- **Startup bug caught during two-camera bring-up (7 December, `54b4467`)**: `gecko_rock.py start` crashed with `'float' object is not subscriptable` whenever a camera's clock required setting, because a clock variable shadowed the camera dictionary—blocking both cameras after a ROCK reboot. Fixing the variable name brought `camera01` (`:8080`) and `camera02` (`:8081`) online together at ~1.1 load and 66 °C ([`project-camera/deploy/README.md`](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/blob/ca7a06ebc3bdedf8eb1715e63d5bdc49309db7a8/project-camera/deploy/README.md)); `camera03` (`:8082`) was running concurrently by 8–9 December (`bf49b49`, [`2026-12-09-school-overnight-empty-enclosure/`](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/tree/ca7a06ebc3bdedf8eb1715e63d5bdc49309db7a8/project-camera/experiments/2026-12-09-school-overnight-empty-enclosure)).
- **Decoupling validated**: Because `recorder.py` does not depend on Node-RED or MongoDB, Node-RED deploys and other teams' flow changes never interrupt ongoing capture; failed MongoDB writes back off to ~30–33 s retries and resume automatically without duplicates (`event_id` upsert).

**What we changed.** Retired Mac clip offload in favour of direct HDD storage (1,812.1 GiB free observed on 9 December, [PR #22](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/pull/22)), standardised multi-camera isolation and Tailscale binding, and kept raw MP4s on disk rather than MongoDB GridFS.

### Console Evolution (5 November – 9 December)

**Goal.** Give operators and teammates a clear interface to monitor live streams, edit detection zones, start/stop recording safely, review timelines, and watch ROCK board health—without interfering with other teams' pages on the shared Node-RED Dashboard.

**What we tried.**
- **v0 — Standalone `webview.py` (5 November, [PR #5](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/pull/5), [PR #10](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/pull/10), [PR #11](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/pull/11))**: Zero-dependency Python HTTP server offering on-demand 10 fps MJPEG (auto-stopping 10 s after the last viewer disconnects), recording state, interactive timeline with pre-roll shading and HTTP Range playback, plus later polygon ROI editing and green gecko box/trail overlays.
- **v1 — First Node-RED Dashboard tab (4 December, [PR #14](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/pull/14) → [PR #16](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/pull/16))**: Started as a minimal MJPEG + status line ([PR #14](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/pull/14)), then ported the full recorder UI into `/dashboard/camera` ([`project-camera/flows/camera-console.vue`](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/blob/ca7a06ebc3bdedf8eb1715e63d5bdc49309db7a8/project-camera/flows/camera-console.vue), [PR #16](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/pull/16), adding 7 same-origin `/camera-api/*` proxy nodes).
- **v2 — Three-camera Apple-style console (4 December, [PR #17](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/pull/17))**: Rebuilt `/dashboard/camera` around the team front-end guide ([`docs/guides/FRONTEND_DESIGN_GUIDE.md`](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/blob/c4d8b69424fb385f6bb7c994d03d53acbb23e96a/docs/guides/FRONTEND_DESIGN_GUIDE.md) on `main`): three camera cards on the left, start/stop/status controls top-right, per-camera status cards bottom-right, and a pinned multi-lane timeline along the bottom with clip player and clip table in sheets. Changed `stop.sh` and `webview.py` (`POST /api/recorder`) so stopping recording leaves `webview.py` and live views running, allowing recording to be restarted from the browser.
- **v2.1–v2.2 — Board health, viewport fit, and preflight (8–9 December, `bf49b49`, [PR #19](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/pull/19), [PR #21](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/pull/21), [PR #22](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/pull/22))**: Added `/camera-api/system` CPU/load/memory/temperature monitoring after three live views pushed the ROCK to **87–90 °C** on 8 December; moved the status strip into the console card and matched left-column width to the 16:9 frame ([PR #19](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/pull/19), [PR #21](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/pull/21)); added single-node UI deploy (`update_console.py`) and read-only `preflight.py` ([PR #22](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/pull/22)).

**Result.**
- **Issues caught and fixed**: Early `webview.py` timelines dropped clicks due to 1 Hz full redraws and overlapped labels ([PR #5](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/pull/5)); Dashboard 1.37 warned on Vue `beforeUnmount` even inside comments, requiring strict `unmounted()` cleanup and `.sd5531-cam` CSS scoping to avoid leaking styles into other teams' tabs ([PR #16](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/pull/16), `FRONTEND_DESIGN_GUIDE.md`); the initial v2 layout clipped the live video vertically at **1280×800** and **1920×1080** ([PR #19](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/pull/19)) and left dead horizontal whitespace beside the picture ([PR #21](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/pull/21)).
- **Verified final layout ([PR #19](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/pull/19), [PR #21](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/pull/21))**: Across headless Chrome checks at 900×800, 1280×800, 1512×982, 1836×1060, and 1920×1080 (plus 390 px single-column phone width), the entire 16:9 frame remained visible with **0–1 px side gap**, zero overflow, no internal console scrolling, and clean MJPEG disconnect on tab navigation. On the live ROCK, [PR #16](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/pull/16) rendered 245 clips cleanly, and `update_console.py` dry-run confirmed replacing only 1 of 811 shared Node-RED nodes (`c5531ca000000014`).
- **Preflight check ([PR #22](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/pull/22))**: 17 deployment unit tests passed; live read-only run confirmed HTTP 200, CPU 73.3 °C, 1,812.1 GiB free, and advancing `camera_live` counters while accurately exiting 1 because all three recorder snapshots were stale and reported stopped.

**What we changed.** Made `/dashboard/camera` the sole operator entry (`6ec5007` stopped `gecko_rock.py` from opening individual `:8080`–`:8082` tabs), enforced colour-only-for-state and confirm-only-for-stop UI rules, and separated UI-only updates (`update_console.py`) from recorder deployments.

### Post-Launch Debugging: LED-Strip Flicker Bands and Two-Layer Fix (9 December Evening)

**Goal.** Eliminate false "gecko moving" recordings triggered in low light by rolling horizontal bands without degrading night visibility or missing real motion.

**What we tried.**
On the evening of 9 December with lab lights turned off, `camera01` recorded false clips in an empty enclosure (`20261209-191545-f94ad0`, `20261209-192908-be3c9b`, the latter 22 s). Inspection showed rolling horizontal bands (~36 rows/cycle at 2560×1440, **~2.25 rows/cycle** at 160×90) causing ~17% changed pixels on the live sub stream (~24% on main stream)—below the 30% environment-change cutoff—which the tracker locked onto as jumping blobs ([`2026-12-09-flicker-bands/`](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/tree/ca7a06ebc3bdedf8eb1715e63d5bdc49309db7a8/project-camera/experiments/2026-12-09-flicker-bands), `assignment5-presentation-assets/README.md`).

Toggling the enclosure LED strip revealed that **bands disappeared at full brightness and full off, appearing only at mid brightness**, tracing the root cause to **Team 07's `visled` controller dimming via 12-bit PWM at 1 kHz** beating against the camera's rolling shutter.

We tested four candidate fixes:
1. **Camera 50 Hz anti-flicker setting** (hardware camera menu).
2. **Per-row median subtraction** on frame/background differences (offline replay).
3. **Back-and-forth jitter rejection** ignoring motion when net displacement over 2 s was <30% of path length (offline replay).
4. **Two-layer fix**: (a) vertical `[1 2 1]/4` 1D convolution on the 160×90 greyscale Y plane inside `recorder.py`'s `motion_filter` ([PR #20](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/pull/20), commit `6a8b652`), combined with (b) asking Team 07 to raise the LED strip PWM frequency from **1 kHz to 19 kHz** (the ESP32 ceiling at 12-bit resolution) at the same duty cycle.

**Result.**
- **Three dead ends rejected**:
  1. *50 Hz camera anti-flicker*: removed bands, **but severely overexposed the night image (mean brightness ~205)**, washing out the enclosure floor so a gecko would be unreadable; anti-overexposure could not compensate → reverted (`assignment5-presentation-assets/README.md`).
  2. *Per-row median subtraction*: left **~650 changed pixels/frame** on the reflective floor (band depth varied across each row; 20–40 px segmented medians still left ~420 px) and collapsed true 99–100% light switches down to **0–14%**, breaking environment-change detection → rejected ([`2026-12-09-flicker-bands/`](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/tree/ca7a06ebc3bdedf8eb1715e63d5bdc49309db7a8/project-camera/experiments/2026-12-09-flicker-bands)).
  3. *Back-and-forth jitter rejection*: redundant after smoothing, **dropped real toy movement (`094913`) completely**, and cut hand-motion frames in `192510` from 84 to 36 → rejected ([`2026-12-09-flicker-bands/`](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/tree/ca7a06ebc3bdedf8eb1715e63d5bdc49309db7a8/project-camera/experiments/2026-12-09-flicker-bands)).
- **Software filter ([PR #20](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/pull/20), offline replay + unit tests)**: Vertical `[1 2 1]/4` smoothing on Y only (smoothing U/V hurt toy tracking on `094913`) attenuated ~2.25-row flicker by **~97%** in a single place upstream of all rules and tracking. Across offline main-stream replays ([`2026-12-09-flicker-bands/result.json`](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/blob/ca7a06ebc3bdedf8eb1715e63d5bdc49309db7a8/project-camera/experiments/2026-12-09-flicker-bands/result.json)):
  - Both flicker-only clips (`191545`, `192908`) dropped to **0 triggers** (previously 1 and 5 trigger segments).
  - The dark-room hand clip under flicker (`192510`), which the old filter had blocked with **188/235** false scene-change frames, now triggered cleanly across 3 segments (5.6–9.9 s, 13.0–15.3 s, 16.4–16.9 s).
  - All **8 historical gecko and toy recordings** still triggered (7 identical or near-identical; `094913` ended 1.2 s earlier while remaining covered by the 5 s post-stillness tail).
  - Simulated night switches remained classified as environment changes (**99.6–99.9%** pixel change).
  - All **80 unit tests** passed, including 2 new real-FFmpeg synthetic rolling-band regression tests.
- **Hardware source fix + live confirmation (`assignment5-presentation-assets/README.md`)**: Raising Team 07's PWM to **19 kHz** kept brightness unchanged while averaging hundreds of PWM cycles per camera exposure, removing rolling bands from the video itself. A live low-light test on `camera01` at **20:29:29 on 9 December** (`camera01-20261209-202929-28e833-night-hand-19khz.mp4`, 26 s, 2560×1440, hand simulating the gecko) showed **no flicker bands**, triggered cleanly with **4.96 s pre-roll**, and marked the mid-clip light switch on the timeline. *(Note: the clip records the result with 19 kHz lighting. Confirm the deployed recorder revision. The isolated software-filter check used main-stream replay.)*

**What we changed.** Team 07 kept 19 kHz PWM for the lighting. The camera source includes the vertical Y-plane filter from [PR #20](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/pull/20) as a detector safeguard. Its isolated effect on the ROCK substream remains open.

### Summary: What Worked and What Didn't

#### What worked
- **Two-stream split on ROCK 4C+**: Using the 800×448 sub stream for 10 fps analysis and stream-copying the 2560×1440 main stream to a `/dev/shm` RAM buffer reduced processing and disk writes. The separate substream decode probe used about 3.6% of the six-core board ([`2026-11-05-home-stream-probe/`](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/tree/ca7a06ebc3bdedf8eb1715e63d5bdc49309db7a8/project-camera/experiments/2026-11-05-home-stream-probe), [PR #5](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/pull/5)).
- **RAM pre-roll with file-`mtime` stamping**: The manual-trigger tests measured **5.0–5.6 s** of pre-roll against the trigger. The home hand tests retained **3.70–4.65 s** before the hand was visible ([`2026-11-05-home-latency/`](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/tree/ca7a06ebc3bdedf8eb1715e63d5bdc49309db7a8/project-camera/experiments/2026-11-05-home-latency), [`2026-11-05-home-recorder-manual-trigger/`](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/tree/ca7a06ebc3bdedf8eb1715e63d5bdc49309db7a8/project-camera/experiments/2026-11-05-home-recorder-manual-trigger)).
- **Iterative, evidence-driven detector design**: Moving from raw frame difference → ROI + 30% scene cutoff → colour gecko tracker with whole-box translation → per-pixel background learning improved false-trigger rejection. The first school run saved **86 events**, most unintended. In a later **6 h 46 min** empty-enclosure run, the newer detector saved **0 clips** across three cameras and the earlier rule logged **132** shadow detections ([`2026-12-09-school-overnight-empty-enclosure/`](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/tree/ca7a06ebc3bdedf8eb1715e63d5bdc49309db7a8/project-camera/experiments/2026-12-09-school-overnight-empty-enclosure)).
- **Decoupled standalone recorders + Node-RED proxy**: Isolating `recorder.py`/`webview.py` (`:8080`–`:8082`) from Node-RED ensured recording survived dashboard/flow edits, while direct browser MJPEG/MP4 streaming kept heavy media off Node-RED ([PR #14](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/pull/14)–[PR #17](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/pull/17)).
- **Two-layer LED flicker fix**: Combining Team 07's 19 kHz PWM upgrade with [PR #20](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/pull/20)'s vertical `[1 2 1]/4` Y-plane smoothing (~97% band attenuation) addressed visible flicker in the 19 kHz hand clip and false triggers in offline filter replay ([`2026-12-09-flicker-bands/`](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/tree/ca7a06ebc3bdedf8eb1715e63d5bdc49309db7a8/project-camera/experiments/2026-12-09-flicker-bands)).
- **Reproducible experiment discipline**: 21 dated experiment records with SHA-256 manifests and replay scripts caught subtle regressions (poll-time truncation, `lutyuv` constant 87, shadow-induced box drift, per-row median breaking light-switch detection) before field deployment.

#### What didn't work
- **Cloud storage & ROCK 5C baseline**: Superseded by actual team hardware (`ROCK 4C+ + SATA HDD`, [D002](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/blob/ca7a06ebc3bdedf8eb1715e63d5bdc49309db7a8/docs/DECISIONS.md)); early FFmpeg-cache-only assumption proved insufficient without custom event logic ([D004](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/blob/ca7a06ebc3bdedf8eb1715e63d5bdc49309db7a8/docs/DECISIONS.md)).
- **Campus wireless workarounds**: macOS blocked 802.1X Wi-Fi sharing; laptop hotspot dropped temporary wired IPs and produced frozen/black FFplay windows; iPhone hotspot caused SSH timeouts and unusable video quality ([`2026-10-30-school-network-preview/`](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/tree/ca7a06ebc3bdedf8eb1715e63d5bdc49309db7a8/project-camera/experiments/2026-10-30-school-network-preview)).
- **Relying on camera internal clocks**: The camera did not retain `Manual` time across power cycles, reverting to NTP and drifting ~8 h to ~28 days whenever cut off from NTP ([`2026-11-05-school-recorder-first-run/`](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/tree/ca7a06ebc3bdedf8eb1715e63d5bdc49309db7a8/project-camera/experiments/2026-11-05-school-recorder-first-run)).
- **Poll-time segment stamping**: Synchronous clip concatenation stalled the loop and cumulatively truncated subsequent events ([`2026-11-05-home-recorder-manual-trigger/`](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/tree/ca7a06ebc3bdedf8eb1715e63d5bdc49309db7a8/project-camera/experiments/2026-11-05-home-recorder-manual-trigger)).
- **Simple frame-difference size rules & greyscale-only tracking**: Edge-only blobs let hands slip past max-size rules while rejecting small targets; greyscale-only foreground matched only the toy's tail tip and lost lock under auto-exposure drift ([`2026-11-05-school-roi-rules-demo/`](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/tree/ca7a06ebc3bdedf8eb1715e63d5bdc49309db7a8/project-camera/experiments/2026-11-05-school-roi-rules-demo), [`2026-11-05-school-gecko-tracker-demo/`](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/tree/ca7a06ebc3bdedf8eb1715e63d5bdc49309db7a8/project-camera/experiments/2026-11-05-school-gecko-tracker-demo)).
- **Still-frame-only background learning**: Any moving pixel restarted learning, stalling recovery after startup or night switches ([`2026-12-09-tracker-background-learning/`](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/tree/ca7a06ebc3bdedf8eb1715e63d5bdc49309db7a8/project-camera/experiments/2026-12-09-tracker-background-learning)).
- **Camera 50 Hz anti-flicker, per-row median subtraction, and jitter-ratio rejection**: Anti-flicker washed out night video (mean brightness ~205); per-row medians broke 30% light-switch detection; jitter rejection dropped real toy motion ([`2026-12-09-flicker-bands/`](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/tree/ca7a06ebc3bdedf8eb1715e63d5bdc49309db7a8/project-camera/experiments/2026-12-09-flicker-bands)).

### Open Issues

1. **No automatic recorder restart after ROCK reboot**: Recorders must be restarted manually via `gecko_rock.py start` after a board reboot or hang (demonstrated again after the 9 December ~18:40 ROCK hang; `BRIEF.md`, [PR #22](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/pull/22)).
2. **Real-gecko night recording untested**: The 6 h 46 min overnight zero-false-clip run used an empty enclosure, and the 9 December 20:29:29 low-light clip used a hand stand-in ([`2026-12-09-school-overnight-empty-enclosure/`](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/tree/ca7a06ebc3bdedf8eb1715e63d5bdc49309db7a8/project-camera/experiments/2026-12-09-school-overnight-empty-enclosure), `BRIEF.md`). A daylight test with a real gecko in the enclosure on 12 December triggered a normal event (`20261212-130652-8f679b`, 4.151 s kept before the motion); a real gecko at night is still untested.
3. **Night appearance template uses colour**: When infrared switches the picture to monochrome, daytime colour appearance templates score 27.8–61.8 against the threshold of 18 ([`2026-12-09-tracker-background-learning/`](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/tree/ca7a06ebc3bdedf8eb1715e63d5bdc49309db7a8/project-camera/experiments/2026-12-09-tracker-background-learning)); the night template needs a greyscale mode.
4. **Tracking box lingers after exit**: Offline replay (`062305`) showed the tracking box remaining locked onto a background object after the gecko left the frame ([`2026-12-09-tracker-background-learning/`](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/tree/ca7a06ebc3bdedf8eb1715e63d5bdc49309db7a8/project-camera/experiments/2026-12-09-tracker-background-learning)).
5. **Unauthenticated control endpoints**: `webview.py` ROI and start/stop APIs have no login and depend on restricting `web.bind` to the lab LAN and Tailscale interfaces ([`project-camera/src/recorder/README.md`](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/blob/ca7a06ebc3bdedf8eb1715e63d5bdc49309db7a8/project-camera/src/recorder/README.md)).
6. **Hardware thermal and stability dependencies**: Three-camera continuous operation depends on resolving the ROCK 4C+ hangs and adding a heatsink after the 9 December 09:33 **105 °C** thermal shutdown (covered in the Server module development process).
7. **Software flicker filter under wider bands / ROCK sub stream**: [PR #20](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/pull/20)'s `[1 2 1]/4` smoothing targets ~2.25-row bands and was validated via Mac main-stream replay; wider band periods (≥5 rows at 160×90) would weaken its attenuation, and isolated ROCK sub-stream testing under 1 kHz PWM was not separately logged ([`2026-12-09-flicker-bands/`](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/tree/ca7a06ebc3bdedf8eb1715e63d5bdc49309db7a8/project-camera/experiments/2026-12-09-flicker-bands)).

## 2. Source code

The module uses Python, FFmpeg and Node-RED. ESP32-C3 source is inapplicable.

| File | Responsibility |
| --- | --- |
| [`recorder.py`](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/blob/ca7a06ebc3bdedf8eb1715e63d5bdc49309db7a8/project-camera/src/recorder/recorder.py) | Receives the main RTSP stream, keeps a keyframe-aligned rolling buffer in RAM and assembles event MP4s and JSON sidecars. Decodes a low-resolution detection feed through FFmpeg. Applies luminance smoothing, an area mask and scene-change rules, then passes the frames to the tracker. |
| [`tracker.py`](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/blob/ca7a06ebc3bdedf8eb1715e63d5bdc49309db7a8/project-camera/src/recorder/tracker.py) | Learns a per-pixel background, picks and follows foreground candidates and reports tracking state and displacement. The gecko trigger requires sustained movement of a tracked target. |
| [`webview.py`](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/blob/ca7a06ebc3bdedf8eb1715e63d5bdc49309db7a8/project-camera/src/recorder/webview.py) and [`webview.html`](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/blob/ca7a06ebc3bdedf8eb1715e63d5bdc49309db7a8/project-camera/src/recorder/webview.html) | Run the per-camera HTTP service, on-demand MJPEG preview, playback, standalone browser UI and recorder controls. |
| [`cam_time.py`](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/blob/ca7a06ebc3bdedf8eb1715e63d5bdc49309db7a8/project-camera/src/recorder/cam_time.py), [`config.example.json`](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/blob/ca7a06ebc3bdedf8eb1715e63d5bdc49309db7a8/project-camera/src/recorder/config.example.json), [`start.sh`](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/blob/ca7a06ebc3bdedf8eb1715e63d5bdc49309db7a8/project-camera/src/recorder/start.sh) and [`stop.sh`](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/blob/ca7a06ebc3bdedf8eb1715e63d5bdc49309db7a8/project-camera/src/recorder/stop.sh) | ONVIF clock handling, example settings and per-instance process startup and stop. |
| [`camera-recorder.json`](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/blob/ca7a06ebc3bdedf8eb1715e63d5bdc49309db7a8/project-camera/flows/camera-recorder.json) and [`camera-console.vue`](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/blob/ca7a06ebc3bdedf8eb1715e63d5bdc49309db7a8/project-camera/flows/camera-console.vue) | Importable Node-RED tab and the Vue source embedded in its Camera console node. The flow polls recorders, writes MongoDB, runs the JSON proxy and supplies a console with live views, ROI editing, recorder controls, timelines and playback. |
| [`gecko_rock.py`](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/blob/ca7a06ebc3bdedf8eb1715e63d5bdc49309db7a8/project-camera/deploy/gecko_rock.py), [`update_console.py`](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/blob/ca7a06ebc3bdedf8eb1715e63d5bdc49309db7a8/project-camera/deploy/update_console.py) and [`preflight.py`](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/blob/ca7a06ebc3bdedf8eb1715e63d5bdc49309db7a8/project-camera/deploy/preflight.py) | Deployment and instance management, optional console-only replacement and read-only demo checks. |

At the reviewed commit, deployed defaults target 4 seconds of pre-roll and 5 seconds of stillness before event closure. The main stream uses nominal 2-second segments and a 60-second RAM window. Pending events retain the segments they need. Complete segments can extend the saved window past the requested boundaries. Actual pre-roll and media duration are recorded separately. [Code snapshot `ca7a06e`](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/tree/ca7a06ebc3bdedf8eb1715e63d5bdc49309db7a8/project-camera)

**Source attachment** · `IP-cam-source-875a715.zip` · 153,272 bytes

The archive comes from [`875a715ba7a3b008c7e636f35149db47c188a865`](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/commit/875a715ba7a3b008c7e636f35149db47c188a865) on `main`. Its SHA-256 is `4d82f1e15ed3c86faf44d631178a1228f5df33356802005f88336cb97e233a59`. The archive replaces the lab preflight host with `rock.example.invalid` and uses reserved documentation addresses in the deployment tests.

![Camera console with live view, recorder controls and the event timeline](assets/camera-console.png)

*Camera console on the shared Node-RED Dashboard (9 December).*

## 3. Circuit diagram and PCB layout

No custom PCB or breadboard circuit was built. The cable-level Assignment 3 schematic was drawn in **EasyEDA Standard Edition 6.5.61**. Keep that sheet as the 5 November prototype record. [A3 schematic and attachments](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/blob/ca7a06ebc3bdedf8eb1715e63d5bdc49309db7a8/project-camera/reports/2026-11-06-assignment3-individual/README.md)

| Circuit or connection | A3 schematic | December module |
| --- | --- | --- |
| Camera connections | One camera (U1) on a separate 48 V inline injector (U2), with the injector's LAN port connected to the switch (U3) | Three camera Ethernet drops. The current design uses a PoE switch for data and camera power, replacing the old injector and ordinary non-PoE switch path. Verify the final switch model, occupied ports and whether any injector is still in the rack. |
| LAN and client | Isolated switch shared by the camera, ROCK and wired Mac dock. Mac Wi-Fi provided Internet separately. | PoE switch uplinks to the team router. The ROCK and team clients reach one another on the team LAN. Confirm the actual ROCK Ethernet termination and uplink port from the current rack. |
| ROCK power | MacBook USB-C 5 V supplied the ROCK (U4), Mac charger supplied the Mac | Standalone ROCK supply. The team recorded a supply replacement on 7 December. Verify the installed adapter rating. |
| Recording medium | Early ROCK storage, then verified clip copies to the Mac | SATA HDD attached to the ROCK through external storage hardware. The Server owns the connection, power and mount. |

**December block diagram**

```text
Camera 01 ─┐
Camera 02 ─┼─ Ethernet data + PoE ─ PoE switch ─ Ethernet uplink ─ Team router
Camera 03 ─┘                                                        │
                                                    Team LAN ─ ROCK Ethernet
                                                                  │
                                                             SATA HDD via dock
```

![EasyEDA schematic of the 5 November one-camera prototype](../../2026-11-06-assignment3-individual/attachments/02_EasyEDA_Schematic.png)

*EasyEDA schematic, 5 November one-camera prototype.*

![EasyEDA editor view of the 5 November one-camera prototype](../../2026-11-06-assignment3-individual/attachments/01_EasyEDA_Schematic_Editor_Screenshot.jpg)

*EasyEDA editor view, 5 November one-camera prototype.*

EasyEDA source: [04_EasyEDA_Schematic_Source.zip](../../2026-11-06-assignment3-individual/attachments/04_EasyEDA_Schematic_Source.zip) (open with File → Open → EasyEDA Source).

![Hardware wiring and power of the 5 November one-camera prototype](../../2026-11-06-assignment3-individual/attachments/03_Hardware_Wiring_and_Power.png)

*Hardware wiring and power, 5 November one-camera prototype.*

![Team rack with the router, Ethernet runs, power adapters, PoE injectors and the ROCK 4C+](assets/rack-wiring-20261212-masked.jpg)

*Team rack on 12 December: the router with its Ethernet runs, power adapters and PoE injectors on the lower shelf, and the ROCK 4C+ on the shelf above. A handwritten note on the router is covered.*

## 4. Software environment

Install the recorder on **Debian 12 (Bookworm), ARM64**, on the ROCK 4C+. The course's Ubuntu instructions are a platform reference. This module uses Python 3.9+ and its standard library, FFmpeg and ffprobe on the Debian host. Node-RED runs separately in Docker. The flow's reference versions are Node-RED 5.0.10, FlowFuse Dashboard 1.37.0 and `node-red-contrib-mongodb4` 3.4.0. [Recorder setup](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/blob/ca7a06ebc3bdedf8eb1715e63d5bdc49309db7a8/project-camera/deploy/README.md) · [Node-RED import](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/blob/ca7a06ebc3bdedf8eb1715e63d5bdc49309db7a8/project-camera/flows/README.md)

On a fresh test ROCK, install the tools and verify that FFmpeg offers the current detection filter.

```sh
sudo apt update
sudo apt install python3 ffmpeg
python3 --version
ffmpeg -version
ffprobe -version
ffmpeg -hide_banner -h filter=convolution
findmnt --mountpoint /mnt/sd5531-data
```

Use an authorized computer on the team LAN with OpenSSH, Python 3.9+ and the release checkout. Verify the SSH host key with the maintainer. Create the ignored `.local/rock-deploy.json`, mode 0600. Substitute the actual values locally.

```json
{
  "rock_ip": "<ROCK_IP>",
  "ssh_user": "<ROCK_USER>",
  "ssh_host_key_alias": "<TRUSTED_HOST_KEY_ALIAS>",
  "rtsp_port": 554,
  "onvif_port": 8899,
  "cameras": [
    {"id": "camera01", "ip": "<CAMERA_01_IP>", "port": 8080, "config": "config.json"},
    {"id": "camera02", "ip": "<CAMERA_02_IP>", "port": 8081, "config": "config-camera02.json"},
    {"id": "camera03", "ip": "<CAMERA_03_IP>", "port": 8082, "config": "config-camera03.json"}
  ]
}
```

On first setup, the installer can prompt for camera01 credentials and write `camera_source.json` and `camera_substream.json` in `~/sd5531/private/` with mode 0600. Each file has `profile` and `uri` keys. Use `camera02_` and `camera03_` prefixes for the other instances. Supply those files explicitly if login details or profiles differ. Otherwise the installer can derive missing files from camera01 by changing the host. Keep credentialed URIs on the ROCK.

| Instance | Config under `~/sd5531/recorder/` | Ring under `/dev/shm/` | ROI under `~/sd5531/` | Output under `/mnt/sd5531-data/` |
| --- | --- | --- | --- | --- |
| camera01 · 8080 | `config.json` | `sd5531-ring` | `roi.json` | `camera/recordings` |
| camera02 · 8081 | `config-camera02.json` | `sd5531-ring-camera02` | `roi-camera02.json` | `camera/camera02/recordings` |
| camera03 · 8082 | `config-camera03.json` | `sd5531-ring-camera03` | `roi-camera03.json` | `camera/camera03/recordings` |

In an approved deployment window, run `python3 project-camera/deploy/gecko_rock.py start` from the release checkout. Use `--camera camera02` to scope recorder operations to one registered instance. The installer still updates the shared camera tab against the whole registered list. It checks the HDD mount, backs up configuration, checks or adjusts time, syncs source by hash and verifies the recorders and flow. Recorder processes need a manual start after a ROCK reboot under the documented setup. [Deployment source](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/blob/ca7a06ebc3bdedf8eb1715e63d5bdc49309db7a8/project-camera/deploy/gecko_rock.py)

For manual import on a test instance, install the two palette packages above, import [`camera-recorder.json`](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/blob/ca7a06ebc3bdedf8eb1715e63d5bdc49309db7a8/project-camera/flows/camera-recorder.json) as a new tab and select the target Dashboard base and theme on the Camera page node. On the shared instance use the existing tab and original node IDs. Set tab variable `CAMERAS` (type JSON) to entries of shape `{"id":"camera01","name":"IP camera 01","base":"http://<ROCK_IP>:8080"}` and corresponding entries for the other instances. An empty base means unconfigured. Verify the MongoDB client can reach host loopback, then deploy the camera tab and open `http://<ROCK_IP>:1880/dashboard/camera`. Browser media also needs access to ports 8080–8082.

![Camera tab in the shared Node-RED editor](assets/nodered-editor.png)

*The camera tab in the shared Node-RED editor.*

## 5. 3D models

None

## 6. Fabrication and calibration

Assemble the three camera positions, PoE connections and recorder inputs. Confirm the field of view with the enclosure and cable-routing owners.

| Component | Quantity | Source and compatibility |
| --- | --- | --- |
| PoE IP camera | 3 | Ask the course lab or Team 02 procurement owner for the supplied unit and replacement reference. The inspected A3 label lists 4 MP, 2.8 mm, PoE 48 V / 4 W and ONVIF. The probed unit reported the GK7205V200 family in its ONVIF model string. Confirm each camera's model, PoE compatibility and RTSP profiles before buying an equivalent. [Course IP cam module](https://www.designandmake.org/display/DFL/Demonstration+Module+-+IP+Cam+with+POE) · [Hardware observations](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/blob/ca7a06ebc3bdedf8eb1715e63d5bdc49309db7a8/project-camera/environments/home/hardware-observations.json) · [Stream probe](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/blob/ca7a06ebc3bdedf8eb1715e63d5bdc49309db7a8/project-camera/experiments/2026-11-05-home-stream-probe/README.md) |
| PoE switch and team router | 1 each | Reuse the team's equipment or obtain a gigabit switch with three compatible powered ports and an uplink from the lab's network supplier. Check per-port and total power budgets against the camera labels. |
| Ethernet and mounting hardware | 3 camera drops plus uplink and host leads | Cat5e or better patch leads from the lab or a network supplier. Select brackets, fasteners and strain relief for the enclosure and camera casing with the vivarium team. |
| Recording host and disk | 1 Server | Team 02 ROCK 4C+, Debian boot media and the mounted SATA HDD described on the Server page. |

1. Give each camera a stable ID. Label both ends of each cable and map the physical view to its console card. Mount the cameras to cover the enclosure, including entrances and low areas. Leave clearance for cleaning and keep cables away from moving panels.
2. Connect each camera to a verified compatible PoE port. Connect the switch uplink to the team router and the ROCK to the team LAN. Check link, then configure each camera's address, main and substream profiles and time in the approved bench setup.
3. Confirm all streams decode on the ROCK. Use H.264 on both profiles. Confirm each main and substream comes from the intended camera and measure keyframe spacing against the 2-second segment target. Compare the camera overlay with the ROCK clock and record the offset and time zone.
4. At a steady light level, use a fresh snapshot to draw a per-camera ROI around the usable floor. Exclude strong reflections and moving areas outside the enclosure. Confirm the polygon is visible in live status and admits target entry and exit.
5. Allow the background to settle. Run an empty stationary baseline and a hand-as-gecko trial in each ROI. Confirm an event in the expected lane, visible pre-motion footage and closure after the still interval. Repeat across day/night transitions. Check `/api/scenes` for lighting markers and review any false clip against its footage and log.

Photos of the original camera and bench setup (30 October and 5 November) are on the [Assignment 3 individual page](https://www.designandmake.org/pages/viewpage.action?pageId=318019639).

![A real leopard gecko inside the enclosure in daylight](assets/gecko-in-enclosure-20261212.jpg)

*The enclosure with a real leopard gecko during the 12 December daylight test.*

![Console timeline with the 20:29:29 clip open and its event details](assets/camera-console-playback-202929.png)

*Calibration example: the 20:29:29 clip in the console timeline, with 5.0 s kept before the trigger.*

## 7. Communication protocols

### Camera and browser connections

| Interface | Endpoint or transport | Contract |
| --- | --- | --- |
| RTSP | Camera TCP 554, RTP interleaved over RTSP/TCP | A separate stream for each profile. The installer uses channel 0, stream 0 (main) or stream 1 (substream), and stores each full URI privately on the ROCK. The 5 November unit reported H.264 main at 2560×1440 and substream at 800×448, both 20 fps, with a 2-second keyframe interval. The recorder copies the main stream and processes the substream at 10 fps by default. [Stream probe](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/blob/ca7a06ebc3bdedf8eb1715e63d5bdc49309db7a8/project-camera/experiments/2026-11-05-home-stream-probe/README.md) |
| ONVIF | SOAP over HTTP at `http://<CAMERA_IP>:8899/onvif/device_service` | Use `GetSystemDateAndTime` for a clock check, `SetSystemDateAndTime` for the approved clock calibration and media profile queries for stream discovery. The tested unit advertised PullPoint motion events. The recorder determines motion from decoded images. Media playback comes from the ROCK. [Clock experiment](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/blob/ca7a06ebc3bdedf8eb1715e63d5bdc49309db7a8/project-camera/experiments/2026-11-05-home-camera-clock-set/README.md) · [ONVIF specifications](https://www.onvif.org/profiles/specifications/) |
| DVRIP | Camera TCP 34567 | Vendor management channel, also shown as TCP or Media Port on compatible tooling. For bench setup use the vendor's device manager on the team LAN, select the camera by the privately assigned address and review network/encoding settings. Confirm the IP assignment, media port and two H.264 profiles before saving approved changes. DVRIP is outside the recorder runtime and the per-camera HTTP API. All three installed units returned their settings over DVRIP in the capture below. [Vendor network settings](https://www.xiongmaitech.com/en/index.php/service/problem_info/139/34) |
| MJPEG | Webview `GET /live.mjpg` | HTTP `multipart/x-mixed-replace; boundary=frame` with JPEG frames. Uses the substream, defaults to 10 fps at 800 pixels wide and starts on demand. HTTP 200 opens the stream. Use frame arrival to confirm that live video is advancing. |
| Snapshot | Webview `GET /snapshot.jpg` | Fresh `image/jpeg`, or 503 when a frame cannot be obtained. Used when editing the ROI. |
| Playback | Webview `GET /clips/<filename>.mp4` | `video/mp4`. A valid single `Range: bytes=…` yields 206. A request without a usable range gets the full file. Missing clip gives 404. Use the `file` from the event when `on_board` is true. |

![Main and substream encoding, day/night settings, and network ports for all three lab cameras](assets/camera-settings.png)

*Settings of the three cameras, read over DVRIP without changing anything (12 December, 10:34 HKT). [Configuration values](assets/camera-settings.json) · [DVRIP field reference](https://pkg.go.dev/greendrake.nz/go/dvrip).*

### Recorder HTTP/JSON

Direct base `http://<ROCK_IP>:<WEBVIEW_PORT>`, where camera01, camera02 and camera03 use 8080, 8081 and 8082. All listed JSON operations return 200 on success and JSON responses have `Cache-Control: no-store`. Use `Content-Type: application/json` and a body of at most 4096 bytes for POST.

| Method and direct route | Response or request body |
| --- | --- |
| GET `/api/status` | `{board_time, recorder}`. `board_time` is ROCK Unix seconds. `recorder` is the latest state or null. See state fields below. |
| GET `/api/events` | Array of up to 500 recent sidecars, newest filename first, with `on_board` added based on current MP4 presence. See the MongoDB section for the event fields. |
| GET `/api/scenes` | Recent scene-change records `[{t, global_share}, …]` in log order, up to 500 lines examined. `t` is Unix seconds and `global_share` a fraction of eligible pixels that changed. |
| GET `/api/summary` | `{recorder:{running,fresh,since,pid},disk:{path,free_bytes,total_bytes,clips}}`. `since` is Unix seconds or null, `pid` integer or null and `clips` a count of MP4 files. Disk byte counts become zero when the output path cannot be inspected. |
| POST `/api/roi` | `{"points":[[0.1,0.2],[0.8,0.2],[0.8,0.9],[0.1,0.9]]}` sets a polygon and returns the saved points. Use 3–12 `[x,y]` pairs, normalized to [0,1] from top-left over the full image. Vertices need to enclose a nonzero area and are rounded to four decimal places. `{"points":null}` clears the polygon. A missing `points` field also requests a clear, so always send it explicitly. Invalid input returns 400 with `{error}`. |
| POST `/api/recorder` | `{"action":"start"}` or `{"action":"stop"}`; returns `{running,changed,message}`. Repeating an action on the same state returns `changed:false`. Invalid input returns 400. A process failure or stop timeout returns 409. Stop waits up to 30 seconds and attempts to save any open event as partial while the webview stays available. |

Recorder state fields:

| Fields | Meaning |
| --- | --- |
| `t`, `pre_roll_s`, `still_s`, `ring_seconds` | ROCK Unix time of snapshot, requested pre-roll, still window and current buffered duration, all in seconds. The recorder writes state about twice per second. Consider state fresh at `0 <= board_time - recorder.t < 5`; use summary separately for actual process state. |
| `segmenter_alive`, `detector_enabled`, `detector_alive`, `trigger` | Booleans and trigger mode `gecko`, `motion` or null. |
| `roi`, `global_fraction` | Normalized ROI vertices or null, and the global change threshold as a fraction. |
| `detector` | Null before results, otherwise `at` (Unix seconds), `label` (`still`, `pending`, `motion`, `scene`, `settling`, `small` or `large`), `global_share`, `area_share` (fractions), `box` (normalized `[x0,y0,x1,y1]` or null) and `largest_px` (analysis pixels). |
| `tracker` | Null or state `learning`, `searching`, `moving`, `still` or `lost`. Position and box are normalized. Tracking timestamps are Unix seconds. A learning snapshot can have `progress` and no position. `trail` is an ordered array of normalized `[x,y]` pairs. |
| `open_event`, `pending_events` | Null or `{event_id,first_motion,last_motion,sources}` for the active event, and a count of events waiting for assembly. Motion times are Unix seconds. |

### Shared Node-RED proxy

Base `http://<ROCK_IP>:1880`. GET `/camera-api/cameras` returns `[{id,name,configured,base}, …]`. Discover the configured instances, then query GET `/camera-api/<camera>/status`, `events`, `scenes` or `summary`. POST the same bodies as above to `/camera-api/<camera>/roi` or `recorder`. Summary adds `database:{events_synced,live_written}`, run-time acknowledgement counters. Media goes directly to the webview. When accessing the Dashboard through the authorized Tailscale interface, the console uses the page hostname and the camera's webview port for media.

The proxy preserves a valid upstream JSON status, including recorder 400 and 409. It returns JSON 404 for unknown cameras or routes, 503 for an unconfigured camera and 502 for timeout, connection failure or malformed upstream JSON. Timeout is 4 seconds for ordinary requests and 35 seconds for recorder control. Treat 502 after a control command as an unknown result and recheck the summary before repeating it. The controls are unauthenticated and intended for the authorized team network.

```sh
curl -fsS 'http://<ROCK_IP>:1880/camera-api/cameras'
curl -fsS 'http://<ROCK_IP>:1880/camera-api/camera01/summary'
curl -fsS 'http://<ROCK_IP>:1880/camera-api/camera01/events'
```

[Webview source](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/blob/ca7a06ebc3bdedf8eb1715e63d5bdc49309db7a8/project-camera/src/recorder/webview.py) · [Recorder state and detector](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/blob/ca7a06ebc3bdedf8eb1715e63d5bdc49309db7a8/project-camera/src/recorder/recorder.py) · [Node-RED proxy](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/blob/ca7a06ebc3bdedf8eb1715e63d5bdc49309db7a8/project-camera/flows/camera-recorder.json)

## 8. MongoDB data specifications

The camera flow writes to `sd5531`. MongoDB stores metadata about the clips and sampled state. The MP4s, JSON sidecars, recorder log and scene-change log are files on the ROCK's recording disk. The server flow reads the recorder HTTP API and uses BSON Dates for database time queries. [Camera flow](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/blob/ca7a06ebc3bdedf8eb1715e63d5bdc49309db7a8/project-camera/flows/camera-recorder.json) · [Event assembly](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/blob/ca7a06ebc3bdedf8eb1715e63d5bdc49309db7a8/project-camera/src/recorder/recorder.py)

### `camera_events`

One document per recorder event. Node-RED polls online cameras every 15 seconds and writes new or changed records from the recent sidecar window. The exact update filter is `{event_id: e.event_id}` with `upsert:true`. Use the existing event ID across retries. The per-camera acknowledgement cache advances after a successful database response, so unchanged acknowledged records skip further writes. An event disappearing from the 500-sidecar API window does not delete its MongoDB record.

| Field | BSON type and meaning |
| --- | --- |
| `_id`, `event_id`, `camera_id` | MongoDB ObjectId, string ID of form `YYYYMMDD-HHMMSS-xxxxxx`, and string camera ID. The ID uses ROCK local clock text with a random suffix. Use a Date field for time queries. |
| `source`, `clock` | Strings. Source is a comma-joined sorted list of contributing modes, such as `gecko`, `motion` and `manual`. Clock states that event times use ROCK wall-clock receive time. |
| `first_motion`, `last_motion`, `event_end` | Numbers in Unix seconds. The last is the requested end after the still period, limit, or shutdown. |
| `motions`, `gaps`, `requested_window`, `clip_window` | Motion intervals and media gaps are arrays of pairs of Unix seconds. The requested and actual clip windows are two-element arrays in Unix seconds. `clip_window` is present when segments were selected. |
| `close_reason`, `partial`, `status`, `failure` | String enum `still`, `max_event_s` or `shutdown`; boolean; string enum `ok`, `partial` or `failed`; error string on failure. |
| `pre_roll_s`, `still_s`, `actual_pre_roll_s`, `capture_latency_s_estimate`, `duration_s` | Numbers in seconds. Actual pre-roll measures from the first selected segment to the detected motion, so it can differ from visible pre-motion time. `duration_s` is probed media duration (may be null). Actual pre-roll is present when segments were selected. |
| `segments`, `runs` | Array of selected MPEG-TS segment basenames; array of integer segmenter run numbers. |
| `file`, `bytes`, `sha256`, `on_board`, `clip_url` | MP4 basename, byte count and hex SHA-256 appear when a file was written. `on_board` is a boolean based on current file presence. The flow sets `clip_url` when the clip is present and unsets it after removal is observed. |
| `first_motion_at`, `synced_at` | BSON Dates. `first_motion_at` is derived when the recorder's `first_motion` is numeric. `synced_at` is the latest successful synchronization's write time. |

Synthetic Mongo shell example omitting the generated `_id`:

```javascript
{
  event_id: "20261209-202000-a1b2c3", camera_id: "camera01", source: "gecko",
  clock: "ROCK wall-clock receive time, Unix seconds",
  motions: [[1796818800, 1796818802]], first_motion: 1796818800,
  last_motion: 1796818802, event_end: 1796818807, close_reason: "still",
  pre_roll_s: 4, still_s: 5, requested_window: [1796818796, 1796818807],
  clip_window: [1796818795, 1796818809], actual_pre_roll_s: 5,
  capture_latency_s_estimate: 0.23, segments: ["seg-000001.ts"], runs: [1], gaps: [],
  partial: false, status: "ok", file: "20261209-202000-a1b2c3.mp4", bytes: 1890000,
  sha256: "0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef",
  duration_s: 14, on_board: true,
  clip_url: "http://<ROCK_IP>:8080/clips/20261209-202000-a1b2c3.mp4",
  first_motion_at: ISODate("2026-12-09T12:20:00Z"),
  synced_at: ISODate("2026-12-09T12:20:15Z")
}
```

### `camera_live`

Append-only status samples. The Inject node ticks every second. Its per-camera 1.5-second request gate, timeouts and write backoff mean the cadence is best effort (typically one poll every two timer ticks on an idle flow). The flow suppresses polls for an offline camera for about 30 seconds. Stale recorder state can still yield a row with null or false recorder values. Database errors pause writes to the camera collections for about 30 seconds. Missed live samples are not backfilled. There is no upsert key.

| Field | BSON type and unit |
| --- | --- |
| `_id`, `camera_id` | ObjectId and string camera ID. |
| `received_at`, `board_time` | BSON Dates for receipt in Node-RED and the recorder HTTP server's response clock. |
| `recording`, `trigger` | String open event ID or null; `gecko`, `motion` or null. |
| `tracker` | Null or object with `state` string and `x`, `y` numbers in normalized image coordinates or null. |
| `detector` | Null or object with `label` string and `area_share`, `global_share` numbers in 0–1. |
| `segmenter_alive`, `detector_alive`, `pending_events` | Two booleans and a numeric count of queued events. |

```javascript
{
  camera_id: "camera01", received_at: ISODate("2026-12-09T12:20:02Z"),
  board_time: ISODate("2026-12-09T12:20:02Z"),
  recording: "20261209-202000-a1b2c3", trigger: "gecko",
  tracker: {state: "moving", x: 0.54, y: 0.62},
  detector: {label: "motion", area_share: 0.02, global_share: 0.01},
  segmenter_alive: true, detector_alive: true, pending_events: 0
}
```

### `camera_system` and indexes

`camera_system` is the shared ROCK host telemetry, one insert per minute while data and MongoDB are available, independent of browser activity. Its fields are defined in the Server page.

The reviewed camera flow defines no custom indexes or TTL policy. Verify production index inventory with `getIndexes()`. For owner review, consider a unique `{event_id:1}` only after checking for existing duplicate or missing values, `{camera_id:1,first_motion_at:-1}` for event queries and `{camera_id:1,received_at:-1}` for live status. Each collection has MongoDB's normal `_id` index. Production retention and non-default indexes require confirmation.

![Two camera_events documents with pre-roll, duration, file and SHA-256](assets/V3-mongodb-poster.png)

*Two saved `camera_events` documents in MongoDB.*

## 9. Unit and integration tests

### Local tests

From the repository root, with Python, FFmpeg and ffprobe installed, run these in separate Python processes. They use generated video, temporary files, loopback or stubbed inputs.

```sh
python3 -m unittest project-camera/src/recorder/test_recorder.py project-camera/src/recorder/test_tracker.py
python3 -m unittest discover -s project-camera/src/recorder -p 'test_webview.py'
python3 -m unittest discover -s project-camera/deploy -p 'test_*.py'
python3 -m unittest discover -s project-camera/src/network -p 'test_*.py'
```

| Suite | Coverage |
| --- | --- |
| [`test_recorder.py`](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/blob/ca7a06ebc3bdedf8eb1715e63d5bdc49309db7a8/project-camera/src/recorder/test_recorder.py) | Event closure, window and segment selection, motion/area/scene rules and synthetic FFmpeg recording and trigger tests. |
| [`test_tracker.py`](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/blob/ca7a06ebc3bdedf8eb1715e63d5bdc49309db7a8/project-camera/src/recorder/test_tracker.py) | Background learning and target tracking, color appearance, flicker-only and moving-target-with-flicker FFmpeg regressions. |
| [`test_webview.py`](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/blob/ca7a06ebc3bdedf8eb1715e63d5bdc49309db7a8/project-camera/src/recorder/test_webview.py) | Clip filename and range handling, per-config process control and locks, service bindings, event list and loopback recorder HTTP. |
| [`test_gecko_rock.py`](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/blob/ca7a06ebc3bdedf8eb1715e63d5bdc49309db7a8/project-camera/deploy/test_gecko_rock.py), [`test_preflight.py`](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/blob/ca7a06ebc3bdedf8eb1715e63d5bdc49309db7a8/project-camera/deploy/test_preflight.py) | Local configuration merge, camera list, saved paths, Node-RED/console behavior checks and stubbed demo preflight outcomes. |
| [`test_check_network.py`](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/blob/ca7a06ebc3bdedf8eb1715e63d5bdc49309db7a8/project-camera/src/network/test_check_network.py) | Validation guards for the earlier isolated wired checker. |

For Node-RED integration, import the camera tab into an isolated instance with a test database. Supply two mock or test webview bases and leave the third blank. Assert camera discovery and configured summary return 200, unconfigured camera 503, unknown camera/route 404 and disconnected recorder 502. Save a polygon and repeat start/stop only on the fixture. Advance a test camera state and verify that camera's `camera_live` row. Return one new event, then repeat it unchanged and toggle `on_board`. Confirm one document retains the same MongoDB `_id` and loses its `clip_url` when the MP4 is missing. Bring the test database down and back up to exercise the write backoff and resync. [Flow verification record](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/blob/ca7a06ebc3bdedf8eb1715e63d5bdc49309db7a8/project-camera/flows/README.md)

Use the documented [flicker replay](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/blob/ca7a06ebc3bdedf8eb1715e63d5bdc49309db7a8/project-camera/experiments/2026-12-09-flicker-bands/README.md) and [background-learning replay](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/blob/ca7a06ebc3bdedf8eb1715e63d5bdc49309db7a8/project-camera/experiments/2026-12-09-tracker-background-learning/README.md) with their listed archived clips for detector regressions. They replay original footage through the detector; they do not measure live RTSP behavior.

### Preflight and hand-trigger acceptance

On the team LAN, the owner runs `python3 project-camera/deploy/preflight.py` before the demo or a scheduled field test. [Preflight, PR #22](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/pull/22)

- It uses HTTP GET and a TCP port reachability probe with no login. The console must open, CPU must be below 85 °C and each camera needs fresh status (0 to less than 5 s old), active segmenter and detector, `gecko` trigger mode and at least 500 MiB free.
- It samples `camera_live` acknowledgement counters twice, separated by 3 seconds plus request time. A counter must increase where exposed. A missing counter displays N/A. Exit 0 means every applicable check passed; review N/A separately. PR #22's read-only live run failed for stale recorder snapshots despite advancing write counters.
- In an approved hardware session, warm the buffers and put a hand low inside the selected ROI to simulate the animal. Hold still for at least the configured 5 seconds and allow the closing segment to flush. Open the new marker in the correct camera lane. Check visible footage before the hand moves against the configured 4-second target, event end time, `status`, `gaps`, MP4 readability and one matching MongoDB `event_id` after the event poll.
- For a saved sample on a test workstation, use `ffprobe -v error -show_streams -show_format <CLIP.mp4>`, then `ffmpeg -v error -i <CLIP.mp4> -f null -` and compare a local SHA-256 with the sidecar if the clip is unchanged. Quote or substitute the local filename before running.

### Recorded hardware evidence

**Real gecko in the enclosure (12 December, daylight).** CAM01 saved event `20261212-130652-8f679b`: first motion at 13:06:52 HKT, 4.151 s kept before the motion, a 42.4 s MP4 whose SHA-256 matches the record in MongoDB. The event is marked partial because the recorder was stopped while it was still open.

**Video** · [gecko-enclosure-event-20261212.mp4](assets/gecko-enclosure-event-20261212.mp4)

*The CAM01 clip of the real gecko, re-encoded to 1280 px wide for this page; the SHA-256 above is for the original 1080p file.*

![Read-only MongoDB lookup of event 20261212-130652-8f679b with its actual pre-roll and SHA-256 prefix](assets/ev-mongodb-gecko-event.png)

*Read-only lookup of the same event in `camera_events`.*

![MongoDB camera event count and latest event with actual pre-roll and a SHA-256 prefix](assets/mongodb-query.png)

*Read-only MongoDB check on 12 December: 3,904 camera events stored, with the newest one shown.*

| Run | Recorded result |
| --- | --- |
| Early home hand test | Four triggered events kept 3.7–4.65 s before the hand was visible. Detection took 0.45–0.65 s in those trials. [Hand test](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/blob/ca7a06ebc3bdedf8eb1715e63d5bdc49309db7a8/project-camera/experiments/2026-11-05-home-motion-hand-test/README.md) |
| School empty-enclosure overnight | Three cameras observed 6 h 46 min, including IR/dawn and a room light change. Zero clips were saved. The logs recorded 132 shadow-rule detections. The run ended in a 105 °C ROCK shutdown and camera02 had a stream gap. The enclosure was empty. [Overnight test](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/blob/ca7a06ebc3bdedf8eb1715e63d5bdc49309db7a8/project-camera/experiments/2026-12-09-school-overnight-empty-enclosure/README.md) |
| Assignment 5 night hand artifact | The local A5 sidecar for `20261209-202929-28e833` records segment pre-roll and status `ok`. This is a hand simulation under low light. A live gecko night trial and full post-reboot recovery still need validation. |

For an overnight repeat, keep the enclosure empty, record light transitions and camera IDs, collect scene and shadow logs, count saved MP4s per camera and log any missing minutes and reason for the stop. Solve the thermal issue before attempting the next unattended run.

**Video** · [V2-motion-trigger.mp4](assets/V2-motion-trigger.mp4)

*Motion trigger test: a hand simulates the gecko; the clip keeps about 4 s before the motion.*

**Video** · [24_Video_raw_clip_gecko_pulled.mp4](../../2026-11-06-assignment3-individual/attachments/24_Video_raw_clip_gecko_pulled.mp4)

*Raw clip saved by the recorder (5 November 18:45:26).*
