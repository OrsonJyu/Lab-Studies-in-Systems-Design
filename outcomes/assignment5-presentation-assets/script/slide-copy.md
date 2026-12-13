# Assignment 5 · Camera Part — Slide Copy (Figma)

> **Layout note for designer**: Match Assignment 3 (`Final PPT`, Part 01 · IP Camera, slides 05–15): same typography, colours, section divider layout, page numbers `NN / total`, top-right progress bar, and one key line per slide. Structure follows assignment items **1a–1f** (**14 slides** total; final `NN / total` page numbers are assigned once merged with teammates' slides, ~6 min). Include the `1a`–`1f` item badge on each slide header.

---

## 1a · Scope and Intended Outcomes *(0:00–0:30)*

### Slide 01 [1a] · Camera Scope & Intended Outcomes
- **Assignment item**: `1a`
- **Title**: Camera Scope & Intended Outcomes
- **Key line**: Three cameras capture gecko motion from lens to database automatically.
- **Bullets**:
  - Team 02 is the enclosure's data backbone (server, IP cameras, thermal camera, wiring).
  - Goal: 3 cameras record gecko motion (`4 s` pre-roll) to ROCK disk, MongoDB, and Node-RED UI.
  - Out of scope: individual identification and automatic behaviour or health judgement.
- **Diagram labels — Part 01 Roadmap (`1a`–`1f`)**:
  - `1a · Scope & Outcomes` · `1b · Technical Exploration` · `1c · Module Details` · `1d · Integration` · `1e · Demo Videos` · `1f · Technical Issues`
  - **One-line arc**: `Gecko moves → Lens → Recorder (ROCK) → Hard disk & MongoDB → Node-RED UI`

---

## 1b · Technical Exploration *(0:30–2:00)*

### Slide 02 [1b] · Hardware, Storage, Network & Platform Choices
- **Assignment item**: `1b`
- **Title**: Hardware, Storage, Network & Platform Choices
- **Key line**: Tests led us to ROCK 4C+, wired switch, and Node-RED.
- **Bullets**:
  - Hardware (`23 Oct`): chose ROCK 4C+ + SATA disk after exploring ROCK 5C, SSD, and cloud.
  - Storage & network: microSD (`30 Oct`) → `1.8 TB` disk; school wireless tests → wired switch (`5 Nov`).
  - Software frame (`4 Dec`): deployed on Node-RED + MongoDB on the ROCK.
- **Table — Exploration & Final Decisions**:

| Area | Options Explored | Final Choice & Date |
| --- | --- | --- |
| Hardware | ROCK 5C · SSD · cloud | ROCK 4C+ + SATA hard disk (`23 Oct`) |
| Storage | System microSD (early tests, `30 Oct`) | `1.8 TB` hard disk |
| Network (school) | Laptop hotspot · iPhone · ROCK access point | All-wired independent switch (`5 Nov`) |
| Software frame | Course deployment stack | Node-RED + MongoDB on ROCK (`4 Dec`) |

### Slide 03 [1b] · Stream Probe, Latency & Trigger Exploration
- **Assignment item**: `1b`
- **Title**: Stream Probe, Latency & Trigger Exploration
- **Key line**: Stream probing and 0.23 s latency proved we needed RAM buffering.
- **Bullets**:
  - FFmpeg receives and segments; our control logic decides events and what to keep.
  - Capture-to-ROCK latency is `~0.23 s`; starting after trigger loses `≥0.4 s` → rolling buffer needed.
  - Compared ONVIF motion vs sub-stream frame difference; built our own 3-stage detector.
- **Table — Stream Probe (`5 Nov`) & Trigger Choice**:

| Probe / Test | Finding | Design Decision |
| --- | --- | --- |
| Streams (`5 Nov`) | Main `2560×1440` / sub `800×448`, `20 fps`, keyframe every `2 s` | Dual-stream split; `2 s` segments |
| CPU load | Sub-stream decoding `~3.6%` of `6` cores | Runs unattended on ROCK 4C+ |
| Camera ONVIF | Announces motion events; no recording or playback service | Recorder & control logic on ROCK |
| Latency & trigger | Capture `~0.23 s`; post-trigger loses `≥0.4 s` | RAM ring buffer + 3-stage sub-stream detector (`frame diff → gecko tracking → background learning`) |

---

## 1c · Module Details *(2:00–4:30)*

### Slide 04 [1c] · Module Card: Requirements, Components & Protocols
- **Assignment item**: `1c`
- **Title**: Module Card: Requirements, Components & Protocols
- **Key line**: Requirements, components, and protocols define our unattended ROCK 4C+ camera module.
- **Bullets**:
  - Functional: `3` IP cameras, gecko-only clips (`≥4 s` pre-roll), Node-RED UI, MongoDB on ROCK.
  - Non-functional: `~0.23 s` capture, `0.45–0.65 s` detection, `0` false night clips, `~3.6%` of `6` cores.
  - Runs unattended on ROCK 4C+ (`1.8 TB` disk, CPU temperature logged every `1 min`).
- **Table — Camera Module Card (`1c`)**:

| Category | Specification |
| --- | --- |
| Functional requirements | `3` IP cameras · record only when gecko moves (`≥4 s` before motion) · live view, start/stop & timeline playback in Node-RED UI · events & status in MongoDB on ROCK |
| Non-functional requirements | Detection `0.45–0.65 s` · capture-to-ROCK `~0.23 s` · pre-roll `≥4 s` · `0` false clips (`6 h 46 min` empty night) · unattended on ROCK 4C+ (sub-stream decoding `~3.6%` of `6` cores) · `1.8 TB` hard disk · CPU temp logged every `1 min` |
| Major components | IP cameras (main `2560×1440` / sub `800×448`, `20 fps`) · recorder per camera on ROCK (`Python + FFmpeg`) · `1.8 TB` hard disk · Node-RED flow + console · `MongoDB 4.4` |
| Protocols | `RTSP` (camera streams) · `ONVIF` (camera clock) · `HTTP/JSON` (recorder API → Node-RED) · `MJPEG over HTTP` (live view → browser) · `MongoDB` (Node-RED writes) · `SSH` (deployment) · `Tailscale` (remote viewing) |

### Slide 05 [1c] · Two Streams, One Event Pipeline
- **Assignment item**: `1c`
- **Title**: Two Streams, One Event Pipeline
- **Key line**: Sub stream detects; main stream buffers in RAM and stitches clips.
- **Bullets**:
  - Sub stream (`10 fps`) detects only; main stream (`2560×1440`, `20 fps`) records only.
  - `2 s` segments stay `60 s` in RAM; clip stitches `4 s` pre-roll to `5 s` still.
  - Live MJPEG goes recorder → browser directly, bypassing Node-RED.
- **Diagram labels — Swimlane**:
  - Lane `IP Camera`: `Sub stream · 10 fps (detection only)` | `Main stream · 2560×1440 · 20 fps (recording only)`
  - Lane `Recorder (ROCK 4C+)`: `2 s segments · 60 s RAM ring` → `State: "gecko is moving"` → `Stitch MP4 + JSON (4 s pre-roll → 5 s still)` → `Hard disk (1.8 TB)`
  - Lane `Node-RED → MongoDB`: `Read status every 1 s → camera_live` | `Sync events every 15 s → camera_events`
  - Lane `Browser`: `Live picture (MJPEG) ← direct from recorder`

### Slide 06 [1c] · Six Data Types, Fixed Schedules
- **Assignment item**: `1c`
- **Title**: Six Data Types, Fixed Schedules
- **Key line**: Each camera signal has a clear update rate and storage home.
- **Bullets**:
  - Video clips stay on the hard disk; live frames bypass Node-RED.
  - Status (`1 s`) and event records (`15 s`) sync to MongoDB on fixed intervals.
- **Table — Camera Data Inventory**:

| Data | What | How often | Where stored |
| --- | --- | --- | --- |
| Recording | MP4 clip (`2560×1440`, `20 fps`; `4 s` pre-roll to `5 s` still) | Per motion event (`2 s` segments, `60 s` RAM ring) | Hard disk |
| Detection picture | Sub stream (`10 fps`) for detection; live MJPEG view | Continuous (`10 fps` / live stream) | RAM only (direct to browser; not via Node-RED) |
| Event record | JSON metadata stitched with MP4 (`event_id`) | Per event; synced every `15 s` | Hard disk (JSON) & MongoDB `camera_events` |
| Live status | Current camera & recorder status | Read every `1 s` | MongoDB `camera_live` |
| Environment change | Whole-frame shift (`≥30%` pixels at once) | On lighting / exposure change | Timeline marker only (no video clip) |
| Detection zone | Watched region inside frame | Configured on demand; checked every frame | Recorder |

### Slide 07 [1c] · Five-Step Motion Pipeline
- **Assignment item**: `1c`
- **Title**: Five-Step Motion Pipeline
- **Key line**: Five filtering steps ensure we record only real gecko motion.
- **Bullets**:
  - Filters reject outside-zone activity, lighting shifts, and invalid object sizes.
  - Recording starts only after the tracker locks onto a moving gecko.
- **Diagram labels — 5-Step Internal Logic**:
  - `1 · Learn background` → `2 · Compare with background` → `3 · Filter (zone · env change · size)` → `4 · Track & lock` → `5 · Record only gecko motion`

---

## 1d · How It Works With Other Modules *(4:30–6:00)*

### Slide 08 [1d] · Decoupled Recorder, Proxy & MongoDB Sync
- **Assignment item**: `1d`
- **Title**: Decoupled Recorder, Proxy & MongoDB Sync
- **Key line**: The recorder runs independently, so recording continues if Node-RED stops.
- **Bullets**:
  - Ports `8080`, `8081`, `8082` proxied as `/camera-api/<camera>/…` (one console entry).
  - Upsert by `event_id` (no duplicates); wait `30 s` and retry on failure.
  - One-click deploy (`gecko_rock.py`); remote viewing over Tailscale.
- **Diagram labels — Service Architecture**:
  - `Recorders (:8080 · :8081 · :8082)` → `Proxy (/camera-api/<camera>/…)` → `Console UI (single entry)`
  - `Node-RED` (`Read API · Write DB · Draw UI`) → `MongoDB 4.4 (camera_events · camera_live · camera_system)`
  - Callout badges: `If Node-RED stops, recording continues` | `Upsert by event_id · 30 s retry` | `Deploy: gecko_rock.py` | `Remote: Tailscale`

### Slide 09 [1d] · Shared Node-RED Across All Teams
- **Assignment item**: `1d`
- **Title**: Shared Node-RED Across All Teams
- **Key line**: All teams share one Node-RED server and one MongoDB database.
- **Bullets**:
  - All teams' flows run on this single Node-RED server (assignment requirement 4).
  - Hiding team example: heater switch and history live in the same MongoDB.
  - UI follows our team front-end guide: colour only for state, confirm only irreversible actions, no secrets shown.
- **Diagram / Screenshot labels**:
  - `One Node-RED Server`: `Camera flows` | `Hiding team flows (heater switch & history)` | `Other teams' flows`
  - `Same MongoDB`: `camera_events · camera_live · camera_system` | `Hiding heater history`
  - Screenshots: `Camera Console (new layout)` | `Hiding Page`

---

## 1e · Demo Videos *(6:00–7:30)*

### Slide 10 [1e] · Demo V2: Motion Trigger, Three Stages & Night Validation
- **Assignment item**: `1e`
- **Title**: Demo V2: Motion Trigger, Three Stages & Night Validation
- **Key line**: V2 shows reliable low-light triggers and zero overnight false clips.
- **Bullets**:
  - V2 (`9 Dec 20:29:29`): hand simulating gecko triggers cleanly (`4 s` target / `5 s` night pre-roll); light switches mark timeline only.
  - `≥30%` pixels changing at once = environment change, not recorded.
  - Overnight empty enclosure (`6 h 46 min`, `3` cameras): `0` false clips vs `132` under old rule.
- **Table — Three Detection Stages (beside V2)**:

| Stage & Date | Method | Key Numbers | Outcome |
| --- | --- | --- | --- |
| Stage 1 · Early Nov | Frame difference (any change) | Latency `0.45–0.65 s` · Pre-roll `3.7–4.65 s` | Shimmer & shadows → `2–3` false hand clips/round |
| Stage 2 · 5 Nov | Whole-box shift + stable size + colour | `5 of 6` moments boxed whole gecko | Fixed grey-only tracking (tail only) |
| Stage 3 · 9 Dec | Background learning | Background `~3 s` · Rebuild `3–4 s` | Adapts after lights on or dawn |

- **Media & KPI labels**:
  - Video slot: `Video V2 · Motion trigger & night clip (camera01-20261209-202929-28e833-night-hand-19khz.mp4)`
  - KPI callout: `6 h 46 min · 3 cameras` | `132 → 0 false clips`

### Slide 11 [1e] · Demo Videos: Console, MongoDB, Server & Hiding
- **Assignment item**: `1e`
- **Title**: Demo Videos: Console, MongoDB, Server & Hiding
- **Key line**: Four more demos verify console control, MongoDB writes, server, and Hiding.
- **Bullets**:
  - Format: `30–45 s` each, `1080p H.264`, English captions (`V5` thermal camera by teammates).
  - `V1` & `V3` demonstrate live console control and new MongoDB records.
  - `V4` & `V6` verify server thermal monitoring, shared Node-RED flows, and Hiding integration.
- **Table / Grid — Demo Video Slots**:

| Video | On-Screen Content | Source |
| --- | --- | --- |
| `V1` · Console | Start/stop recording, `3` live views, timeline playback (new layout) | Screen recording |
| `V3` · MongoDB | New records arriving in `camera_events`, `camera_live`, `camera_system` | Screen recording |
| `V4` · Server | ROCK CPU & temperature; all teams' flows on one Node-RED | Screen recording |
| `V6` · Hiding | Hiding heater switch & history in the same MongoDB | Screen recording (view only) |

---

## 1f · Technical Issues *(7:30–9:00)*

### Slide 12 [1f] · Post-Launch Debug 1: ROCK Hangs & 105 °C Shutdown
- **Assignment item**: `1f`
- **Title**: Post-Launch Debug 1: ROCK Hangs & 105 °C Shutdown
- **Key line**: After a 105 °C shutdown, temperature is logged every minute.
- **Bullets**:
  - ROCK hung `3` times across `7–8 Dec`.
  - `9 Dec 09:33`: CPU reached `105 °C` and triggered a thermal shutdown.
  - Fix: temperature logged every minute and shown directly in the console.
- **Diagram labels — Incident Timeline**:
  - `7–8 Dec`: `3 ROCK hangs` → `9 Dec 09:33`: `CPU 105 °C · thermal shutdown` → `Monitoring fix`: `Logged every 1 min · shown in console`

### Slide 13 [1f] · Post-Launch Debug 2: LED Strip Flicker
- **Assignment item**: `1f`
- **Title**: Post-Launch Debug 2: LED Strip Flicker
- **Key line**: Vertical smoothing and 19 kHz PWM removed LED flicker cleanly.
- **Bullets**:
  - `9 Dec` evening: rolling horizontal bands in low light triggered false gecko motion.
  - Bands appeared only at mid brightness (`1 kHz` LED PWM); camera anti-flicker over-exposed night video (rejected).
  - Two-layer fix: vertical smoothing (`~97%` removed, `PR #20`) + `19 kHz` PWM (same duty cycle).
- **Diagram labels — Root Cause & Two-Layer Fix**:
  - `Symptom`: `Rolling horizontal bands in low light (false motion)`
  - `Diagnosis`: `Mid brightness only → another team's LED strip at 1 kHz PWM`
  - `Rejected`: `Camera anti-flicker (over-exposed night picture)`
  - `Layer 1 · Detection`: `Vertical smoothing → ~97% bands removed (PR #20)`
  - `Layer 2 · Source`: `PWM 1 kHz → 19 kHz (same duty cycle · same brightness · no flicker)`

### Slide 14 [1f] · Open Technical Issues
- **Assignment item**: `1f`
- **Title**: Open Technical Issues
- **Key line**: Open technical issues remain in ROCK reliability, cooling, and night tracking.
- **Bullets**:
  - ROCK: recorders do not auto-start after reboot (`9 Dec ~18:40` manual restart); hang root cause unknown; cooling needs a heatsink.
  - Tracking & night: box lingers after exit; night template should use grey; real-gecko night run not yet tested.
  - Traceability: every test has its own repository record with evidence and SHA-256 (`21` camera records, `30 Oct–9 Dec`).
- **Table — Summary of Open Technical Issues (`1f`)**:

| Area | Open Issue | Current Status / Evidence |
| --- | --- | --- |
| ROCK recovery | Recorders do not start automatically after reboot | `9 Dec ~18:40` hang + reboot required manual restart |
| ROCK stability | Root cause of ROCK hangs not found | Hangs on `7–8 Dec` and `9 Dec ~18:40` |
| ROCK cooling | Cooling still needs a heatsink | `105 °C` thermal shutdown (`9 Dec 09:33`) |
| Tracking box | Tracking box lingers after the gecko leaves | Open tracking limit |
| Night template | Night appearance template should use grey | Open tracking limit |
| Night validation | Night recording with a real gecko not yet tested | Low-light clip used a hand simulating the gecko |
