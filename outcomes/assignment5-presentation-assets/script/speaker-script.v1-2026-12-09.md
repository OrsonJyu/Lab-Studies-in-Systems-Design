# Assignment 5 · Camera Part — Speaker Script (English)

- **Course & Team**: PolyU SD5531 Lab Studies in Systems Design · Team 02
- **Scope**: Camera part following assignment items **1a–1f** (14 slides), ~9 minutes (1,379 spoken words at ~150 words/min). Teammates follow with ~6 minutes on the server framework (ROCK 4C+ + hard disk, Docker with Node-RED and MongoDB), thermal camera, and wiring.
- **Deck style**: Matches Assignment 3 (`Final PPT`, Part 01 · IP Camera): one key line per slide, plain spoken English, page numbers `NN / total`, top-right progress bar, plus assignment item tag (`1a`–`1f`) on each slide.
- **How to read**: The **Key line** under each slide is the single point the audience should remember (12 words max). Text in `[brackets]` is a delivery cue, not read aloud. Arrows (`→`) mark the spoken transition to the next slide.

## One-Sentence Arc

When the gecko moves, the picture travels from the lens all the way into the database — grounded in hardware and stream exploration, built on decoupled modules, verified by five demos, and closed with honest technical issues.

## Section & Slide Map (~9:00 · 14 Slides)

| Item | Section | Time | Slides | Focus |
| --- | --- | --- | --- | --- |
| **1a** | Scope and intended outcomes | 0:00–0:30 | 01 | Team 02 backbone, camera goals, explicit out-of-scope limits |
| **1b** | Technical exploration | 0:30–2:00 | 02–03 | Hardware/storage/network/platform choices; stream probe, latency & trigger choice |
| **1c** | Module details | 2:00–4:30 | 04–07 | Module card, two-streams swimlane, six data types table, five-step pipeline |
| **1d** | How it works with other modules | 4:30–6:00 | 08–09 | Decoupled recorder, proxy, MongoDB sync; shared Node-RED & Hiding (+ 1 UI sentence) |
| **1e** | Demo videos | 6:00–7:30 | 10–11 | V2 + three stages & day/night validation; V1, V3, V4, V6 demos |
| **1f** | Technical issues | 7:30–9:00 | 12–14 | ROCK 105 °C shutdown, LED flicker two-layer fix, open issues (+ 1 repo sentence) |

---

## Full Script (~9 Minutes)

### 1a · Scope and Intended Outcomes (0:00–0:30)

#### Slide 01 [1a] · Camera Scope & Intended Outcomes *(0:00–0:30 · ~30 s)*
- **Assignment item**: 1a
- **Key line**: Three cameras capture gecko motion from lens to database automatically.
- **What to say**:
  I'm presenting Team 02's camera module — part of the enclosure's data backbone with our server, thermal camera, and wiring. When the gecko moves, three cameras automatically record it with 4 seconds pre-roll, saving clips on the ROCK's disk, events and status in MongoDB, and live view and playback in Node-RED for later behaviour review. Individual identification and automatic behaviour or health judgement are out of scope.
- **Transition**:
  → First, how we explored hardware, network, and stream choices.

---

### 1b · Technical Exploration (0:30–2:00)

#### Slide 02 [1b] · Hardware, Storage, Network & Platform Choices *(0:30–1:15 · ~45 s)*
- **Assignment item**: 1b
- **Key line**: Tests led us to ROCK 4C+, wired switch, and Node-RED.
- **What to say**:
  Every core choice came from testing alternatives. On hardware, we explored ROCK 5C, SSD, and cloud options before settling on a ROCK 4C+ with a SATA hard disk on 23 October. For storage, we ran early tests on the system microSD on 30 October, then moved clips to the 1.8-terabyte hard disk. For networking at school, we tried a laptop hotspot, an iPhone hotspot, and the ROCK's own access point before settling on an all-wired independent switch on 5 November. Finally, for the software framework, we deployed on Node-RED and MongoDB on the ROCK on 4 December.
- **Transition**:
  → Next, we probed the camera streams to design recording and motion triggers.

#### Slide 03 [1b] · Stream Probe, Latency & Trigger Exploration *(1:15–2:00 · ~45 s)*
- **Assignment item**: 1b
- **Key line**: Stream probing and 0.23 s latency proved we needed RAM buffering.
- **What to say**:
  FFmpeg receives and segments the stream while our own control logic chooses events and what to keep. Our 5 November stream probe found a 2560-by-1440 main stream and 800-by-448 sub stream at 20 fps with 2-second keyframes, sub-stream decoding at about 3.6 percent of six cores, and ONVIF motion events with no recording or playback service. Capture-to-ROCK latency is about 0.23 seconds; starting after a trigger loses at least 0.4 seconds, proving we needed a rolling buffer. We compared ONVIF motion against sub-stream frame difference, chose our own detector, and evolved it across three stages: frame difference, gecko tracking, and background learning.
- **Transition**:
  → Next, the full camera module details.

---

### 1c · Module Details (2:00–4:30)

#### Slide 04 [1c] · Module Card: Requirements, Components & Protocols *(2:00–2:45 · ~45 s)*
- **Assignment item**: 1c
- **Key line**: Requirements, components, and protocols define our unattended ROCK 4C+ camera module.
- **What to say**:
  Functionally, three IP cameras record only when the gecko moves with at least 4 seconds pre-roll, offering live view, start-stop, and timeline playback in Node-RED, with events and status in MongoDB 4.4 on the ROCK. Non-functionally, detection takes 0.45 to 0.65 seconds, capture-to-ROCK is about 0.23 seconds, empty-enclosure overnight false clips are zero over 6 hours and 46 minutes, unattended sub-stream decoding uses about 3.6 percent of six cores, clips sit on a 1.8-terabyte disk, and CPU temperature logs every minute. Each camera runs Python plus FFmpeg, linked via RTSP, ONVIF, HTTP/JSON, MJPEG over HTTP, MongoDB, SSH, and Tailscale.
- **Transition**:
  → Inside the recorder, two streams split the work.

#### Slide 05 [1c] · Two Streams, One Event Pipeline *(2:45–3:25 · ~40 s)*
- **Assignment item**: 1c
- **Key line**: Sub stream detects; main stream buffers in RAM and stitches clips.
- **What to say**:
  Two streams split the work, and each has one clear job. The sub stream runs at 10 frames per second for detection only. The main stream runs at 2560 by 1440 and 20 frames per second for recording only, cut into 2-second segments kept 60 seconds in RAM. When detection reports the gecko is moving, the recorder stitches an MP4 clip and a JSON file onto the hard disk from 4 seconds before motion until 5 seconds still. Node-RED reads status every 1 second into `camera_live` and syncs events every 15 seconds into `camera_events`, while live MJPEG goes straight from recorder to browser, never through Node-RED.
- **Transition**:
  → To keep those paths straight, all six data types sit in one table.

#### Slide 06 [1c] · Six Data Types, Fixed Schedules *(3:25–3:55 · ~30 s)*
- **Assignment item**: 1c
- **Key line**: Each camera signal has a clear update rate and storage home.
- **What to say**:
  Six types of information move through the system on fixed schedules. Recordings are MP4 clips written to the hard disk per motion event. Detection pictures run continuously at 10 fps in memory, with live MJPEG going straight to the browser. Event records save as JSON beside the clip and sync to `camera_events` every 15 seconds. Live status reads every 1 second into `camera_live`. Environment changes mark the timeline without saving a video clip. Finally, the detection zone stays in the recorder to filter every frame.
- **Transition**:
  → Next, let's see the five-step pipeline that triggers each recording.

#### Slide 07 [1c] · Five-Step Motion Pipeline *(3:55–4:30 · ~35 s)*
- **Assignment item**: 1c
- **Key line**: Five filtering steps ensure we record only real gecko motion.
- **What to say**:
  Our internal detection logic runs in five steps. First, learn the background. Second, compare each new frame with that background. Third, filter using three checks: the detection zone, environment change, and object size. Fourth, track and lock onto the target. Fifth, record only when the gecko itself moves. Separating these five steps stops outside activity, sudden lighting shifts, and pixel noise from waking up the recorder.
- **Transition**:
  → Next, how this camera module works with Node-RED and the other teams.

---

### 1d · How It Works With Other Modules (4:30–6:00)

#### Slide 08 [1d] · Decoupled Recorder, Proxy & MongoDB Sync *(4:30–5:15 · ~45 s)*
- **Assignment item**: 1d
- **Key line**: The recorder runs independently, so recording continues if Node-RED stops.
- **What to say**:
  We decoupled recording from the web layer on purpose. Each recorder runs on its own process; Node-RED only reads its API, writes to MongoDB, and draws the UI, so if Node-RED stops, recording continues without interruption. Three recorder ports — 8080, 8081, and 8082 — are proxied behind one path, `/camera-api/<camera>/…`, giving the console one single entry point, deployed in one click with `gecko_rock.py`. Database writes upsert by `event_id` so retries never create duplicates; if a write fails, it waits 30 seconds and retries, populating `camera_events`, `camera_live`, and `camera_system`, with remote viewing over Tailscale.
- **Transition**:
  → That same Node-RED and MongoDB server also runs the rest of the class.

#### Slide 09 [1d] · Shared Node-RED Across All Teams *(5:15–6:00 · ~45 s)*
- **Assignment item**: 1d
- **Key line**: All teams share one Node-RED server and one MongoDB database.
- **What to say**:
  Assignment requirement four puts all teams' flows onto this one Node-RED server. Rather than isolating our camera module, every team runs on the same Node-RED instance and shares the same MongoDB database. The Hiding team is our concrete integration example: their heater switch and its history run on this Node-RED and store records in the exact same MongoDB alongside our camera events and live status. For the interface itself, the console follows our team front-end design guide: colour is used only for state, confirmation appears only for irreversible actions, and no passwords or stream URLs are shown.
- **Transition**:
  → Now let's see the working system through our five demo videos.

---

### 1e · Demo Videos (6:00–7:30)

#### Slide 10 [1e] · Demo V2: Motion Trigger, Three Stages & Night Validation *(6:00–6:50 · ~50 s)*
- **Assignment item**: 1e
- **Key line**: V2 shows reliable low-light triggers and zero overnight false clips.
- **What to say**:
  [Play V2] V2 shows motion-triggered recording using a hand to simulate the gecko — intentionally — keeping 4 seconds pre-roll and adding a timeline marker. Three stages built this: early November frame difference (0.45 to 0.65 second latency, 3.7 to 4.65 second pre-roll) gave 2 to 3 false hand clips per round from shimmer and shadows; on 5 November, whole-box translation, stable size, and colour appearance fixed tail-only grey tracking so 5 of 6 moments boxed the whole gecko; on 9 December, background learning modelled scenes in ~3 seconds and rebuilt in 3 to 4 seconds after lights on or dawn. Ignoring ≥30 percent whole-frame shifts yielded zero false clips across 6 hours and 46 minutes overnight on three cameras versus 132 under the old rule, and the 9 December 20:29:29 night clip triggers with 5 seconds pre-roll while marking light switches on the timeline.
- **Transition**:
  → Four more demos verify console, database, server, and Hiding.

#### Slide 11 [1e] · Demo Videos: Console, MongoDB, Server & Hiding *(6:50–7:30 · ~40 s)*
- **Assignment item**: 1e
- **Key line**: Four more demos verify console control, MongoDB writes, server, and Hiding.
- **What to say**:
  [Show V1, V3, V4, V6] Each demo runs 30 to 45 seconds in 1080p with English captions. V1 shows the new console: start-stop, three live views, and timeline playback. V3 shows new records arriving in `camera_events`, `camera_live`, and `camera_system`. V4 shows ROCK CPU, temperature, and all teams' flows on one Node-RED. V6 is a view-only clip of the Hiding team's heater switch and history in the same MongoDB; teammates cover V5 for thermal.
- **Transition**:
  → Going live on the ROCK also surfaced real technical issues.

---

### 1f · Technical Issues (7:30–9:00)

#### Slide 12 [1f] · Post-Launch Debug 1: ROCK Hangs & 105 °C Shutdown *(7:30–7:55 · ~25 s)*
- **Assignment item**: 1f
- **Key line**: After a 105 °C shutdown, temperature is logged every minute.
- **What to say**:
  Our first post-launch issue was ROCK stability. The board hung three times on 7 and 8 December, and then on 9 December at 09:33 the CPU hit 105 degrees Celsius and triggered a thermal shutdown. To make thermal stress visible early, we added CPU temperature logging every minute and displayed it directly in the console.
- **Transition**:
  → That same evening, low-light testing revealed a second bug.

#### Slide 13 [1f] · Post-Launch Debug 2: LED Strip Flicker *(7:55–8:28 · ~33 s)*
- **Assignment item**: 1f
- **Key line**: Vertical smoothing and 19 kHz PWM removed LED flicker cleanly.
- **What to say**:
  On the evening of 9 December, rolling horizontal bands appeared in low light and triggered false gecko clips — only at mid brightness, caused by another team's 1-kilohertz PWM LED strip. Camera anti-flicker removed the bands but over-exposed the night picture, so we rejected it. Our two-layer fix added vertical smoothing before detection in PR 20 (~97 percent removed) and raised PWM to 19 kilohertz at the same duty cycle, keeping brightness unchanged with no flicker.
- **Transition**:
  → Finally, an honest summary of open issues.

#### Slide 14 [1f] · Open Technical Issues *(8:28–9:00 · ~32 s)*
- **Assignment item**: 1f
- **Key line**: Open technical issues remain in ROCK reliability, cooling, and night tracking.
- **What to say**:
  Six issues stay open: recorders do not auto-start after a ROCK reboot (after another hang on 9 December around 18:40, recording was restarted by hand), the hang root cause is unknown, cooling still needs a heatsink after the 105-degree shutdown, the tracking box lingers after exit, the night template should use grey, and night recording with a real gecko is untested. Every test has its own repository record with evidence and SHA-256 across 21 camera records, so each result here can be traced.
- **Transition**:
  → Next, my teammates will cover the server framework, thermal camera, and wiring. [Hand over to teammates]

---

## 5-Minute Short Version (717 Spoken Words)

Use this version if the team presentation runs tight on time. It follows the exact **1a–1f** order.

**What was cut**: Condensed the exploration timeline in 1b, skipped reading all six rows of the 1c data table aloud, kept V1/V3/V4/V6 to one sentence each in 1e, and tightened the two post-launch debug narratives in 1f while preserving all six open issues plus the one-sentence UI and repository statements.

### 1a · Scope and Intended Outcomes *(0:00–0:20 · ~50 words)*
I'm presenting the camera module for Team 02, the enclosure's data backbone. When the gecko moves, three cameras automatically record it with 4 seconds pre-roll, saving clips on the ROCK's hard disk, events and status in MongoDB, and live view in Node-RED. Individual identification and automatic behaviour or health judgement are out of scope.

→ First, our technical exploration.

### 1b · Technical Exploration *(0:20–1:10 · ~125 words)*
We tested alternatives before locking the design: ROCK 4C+ with a SATA disk on 23 October after ROCK 5C, SSD, and cloud; microSD on 30 October then the 1.8-terabyte disk; hotspot, iPhone, and ROCK AP tried at school before an all-wired switch on 5 November; and Node-RED plus MongoDB on 4 December.

FFmpeg receives and segments while our logic chooses events. Our 5 November probe found 2560-by-1440 main and 800-by-448 sub streams at 20 fps with 2-second keyframes, sub-stream decoding at about 3.6 percent of six cores, and ONVIF motion with no recording service. With 0.23-second capture latency, starting after a trigger would lose at least 0.4 seconds, so we built a rolling buffer and our own three-stage detector.

→ Next, module details.

### 1c · Module Details *(1:10–2:25 · ~185 words)*
Our module card links three IP cameras, Python and FFmpeg recorders on the ROCK 4C+, the 1.8-terabyte disk, Node-RED, and MongoDB 4.4 over RTSP, ONVIF, HTTP/JSON, MJPEG over HTTP, MongoDB, SSH, and Tailscale — achieving 0.45 to 0.65 second detection latency, 4-second pre-roll, and minute-by-minute CPU temperature logging.

Two streams split the job: the 10-fps sub stream detects only, while the 2560-by-1440, 20-fps main stream buffers 2-second segments for 60 seconds in RAM. On motion, it stitches MP4 and JSON from 4 seconds before motion until 5 seconds still. Node-RED reads status every 1 second into `camera_live` and syncs events every 15 seconds into `camera_events`, while live MJPEG goes straight from recorder to browser. All six data types sit in the table on screen.

Detection runs five steps: learn background, compare, filter by zone, environment change and size, track and lock, then record only gecko motion.

→ Next, how this integrates with other modules.

### 1d · How It Works With Other Modules *(2:25–3:10 · ~110 words)*
The recorder runs independently; Node-RED reads its API, writes MongoDB, and draws the UI, so if Node-RED stops, recording continues. Ports 8080, 8081, and 8082 proxy through `/camera-api/<camera>/…`, deployed with one-click `gecko_rock.py`. Writes upsert by `event_id` with no duplicates, retry after 30 seconds on failure, and support remote viewing over Tailscale. All teams' flows share this one Node-RED server, with the Hiding team's heater switch and history stored in the same MongoDB. The console follows our team front-end design guide: colour only for state, confirmation only for irreversible actions, and no passwords or stream URLs shown.

→ Next, our demo videos.

### 1e · Demo Videos *(3:10–4:05 · ~140 words)*
[Show V2, V1, V3, V4, V6] V2 shows a hand simulating the gecko triggering 4-second pre-roll recording. Across three stages — early November frame difference (2 to 3 false hand clips/round), 5 November colour tracking (5 of 6 moments boxed the whole gecko), and 9 December background learning (~3 seconds, rebuilt in 3 to 4 seconds) — plus ignoring ≥30 percent whole-frame lighting shifts, an empty overnight test of 6 hours and 46 minutes across three cameras produced zero false clips instead of 132. The 9 December 20:29:29 night clip triggers normally with 5 seconds pre-roll while marking light switches on the timeline. V1 shows the console, V3 shows records in `camera_events`, `camera_live`, and `camera_system`, V4 shows CPU temperature and all teams' flows on Node-RED, and V6 shows Hiding in MongoDB.

→ Finally, technical issues.

### 1f · Technical Issues *(4:05–5:00 · ~135 words)*
After three ROCK hangs on 7 and 8 December, the CPU hit 105 degrees Celsius on 9 December at 09:33 and thermally shut down, so temperature now logs every minute and displays in the console. That evening, low-light rolling bands from another team's 1-kilohertz PWM LED strip triggered false clips; camera anti-flicker over-exposed night video and was rejected, so PR 20 added vertical smoothing (~97 percent removed) and strip PWM moved to 19 kilohertz at the same duty cycle.

Six issues remain open: recorders do not auto-start after a reboot (restarted by hand after another hang on 9 December around 18:40), hang root cause is unknown, cooling needs a heatsink, the tracking box lingers, the night template should use grey, and a real-gecko night run is untested. Every test has its own record with evidence in the repository so each result can be traced.

→ Next, my teammates will cover the server framework, thermal camera, and wiring. [Hand over to teammates]
