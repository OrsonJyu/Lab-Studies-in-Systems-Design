# Development Process — Server Module (ROCK 4C+ and SATA HDD)

- **Course & Team**: PolyU SD5531 Lab Studies in Systems Design · Team 02 (Project 2 — Data Backbone Server)
- **Period covered**: Late October to 9 December 2026 (with September architecture context)
- **Scope**: End-to-end engineering narrative of the shared ROCK 4C+ server and external SATA mechanical hard disk (hardware choice, microSD bring-up and boot recovery, network evolution, Docker Node-RED and MongoDB 4.4 deployment, hosting all teams' flows and data, one-click deployment tooling, stability/thermal debugging, and unsolved operational gaps).
- **Team roles (owner-confirmed)**: **Haolin Yang** installed and operated the server stack on the ROCK 4C+ (Docker, Node-RED, MongoDB, external disk migration, and backup/watchdog maintenance) and worked on the thermal camera with **Eric James Liu**; **Yichen Zhang** handled physical wiring, hardware accessories, and cross-team communication; **ZHU Kecheng** built the IP camera module, debugged Node-RED and MongoDB integration, built the one-click deployment and thermal-telemetry tooling, and helped each team connect and store its data on the shared server.
- **Evidence conventions**: Every metric and event cites its repository experiment folder (`project-camera/experiments/...`), decision record (`docs/DECISIONS.md`, `D001`–`D016`), pull request (`PR #1`–`PR #22`, including server handoff logs on `PR #13` / branch `code/thermal-handoff-2026-12-03`), or Assignment 5 field brief (`BRIEF.md`). Verified observations and unconfirmed root causes are kept strictly apart. No real IP addresses, credentials, SSIDs, or personal machine paths appear in this document.

---

## 1. Hardware Selection: ROCK 4C+ and Local SATA Hard Disk (Mid-September – 23 October)

**Goal.** Choose a local host and storage tier capable of running continuous multi-camera recording, sensor ingestion, workflow orchestration, and a shared class database without depending on cloud connectivity.

**What we tried.** Early course proposals (15 September; `docs/HISTORY.md`, `docs/history/main-videoing.md`) considered three routes: (1) a Radxa ROCK 5C with an SSD, (2) a distributed ESP32-P4 + local SD card architecture, and (3) uploading recorded video to a cloud server. On 23 October, the team also compared database and backend candidates (PostgreSQL vs MongoDB, Node-RED vs custom Node.js/Python services; `D005`).

**Result.**
- On 23 October (`D002`), the team confirmed the actual hardware baseline as a **Radxa ROCK 4C+ (6-core RK3399, ARMv8.0 / `aarch64`, Debian 12) paired with a local 2 TB (1.8 TB usable) SATA mechanical hard disk**, superseding the ROCK 5C, SSD, and cloud storage proposals.
- Keeping video and telemetry on local disk eliminated dependency on campus Internet uplink bandwidth and avoided recording loss during external network outages.
- To isolate storage variables during early bring-up, the team intentionally staged storage across three phases: first testing on the **system microSD** (`D012`, 30 October), then temporarily offloading MP4 clips to a Mac while keeping JSON metadata on the ROCK (`D015`, 5 November, freeing 209 MB down to 660 KB across 97 clips; `PR #9`), before cutting production recording and database storage over to the mounted SATA HDD (`/mnt/sd5531-data`) in early December (`D016`, `PR #15`).

**What we changed.** Treated the ROCK 4C+ as the single shared on-site server hosting orchestration, database, and recording services (`D002`, `D005`), while keeping video files on the external disk filesystem rather than inside the database (`docs/guides/NODE_RED_MONGODB_INTEGRATION_GUIDE.md`).

---

## 2. microSD Bring-Up, Unreachable-Board Recovery, and Early Dropouts (30 October – 5 November)

**Goal.** Verify that the ROCK 4C+ booted cleanly, wrote and decoded video reliably on Debian 12, and recovered SSH automatically across reboots and site moves.

**What we tried.**
- **Initial microSD verification (30 October, `PR #1`, `PR #2`)**: Ran synthetic H.264 encode/decode (`2026-10-30-home-system-card/`) and 60 s real camera captures at home and school (`2026-10-30-home-camera-recording/`, `2026-10-30-school-camera-recording/`).
- **Offline microSD recovery (5 November, `PR #3`, `2026-11-05-home-wired-recovery/`)**: After returning home from campus, the ROCK was unreachable on both its old home address and school static IPv4/IPv6, even though the Ethernet link LED stayed lit and direct connection negotiated gigabit speed. The team pulled the microSD and inspected it offline on a Mac.
- **First sustained lab run (5 November, `PR #8`, `2026-11-05-school-recorder-first-run/`, `2026-11-05-school-gecko-trigger/`)**: Operated the ROCK on campus powered via Mac USB-C while running the recorder and web interface.

**Result.**
- **Basic storage I/O worked**: Synthetic write/decode (60.000 s, 900 frames, 8,915,986 bytes, 60.76 s write+sync) and real 60 s clips at home (16,051,971 bytes) and school (37,637,189 bytes) all decoded cleanly with exit code 0 and matching SHA-256 hashes.
- **Offline recovery exposed two defects (`2026-11-05-home-wired-recovery/`)**:
  1. The only saved wired NetworkManager profile (`school-camera`) had **`autoconnect=false`**, so booting without manual intervention left the Ethernet interface unconfigured.
  2. The `ext4` root partition carried **`needs_recovery` and `orphan_present`** flags, with free-block count discrepancies when read without replaying the journal.
  3. Three diagnostic traps surfaced during recovery: macOS labelled its built-in SD card slot as `internal` (so filtering for `external` disks initially missed the card), Finder's inability to mount `ext4` did not indicate card failure, and Ethernet link LEDs / gigabit link negotiation did not prove Linux had booted cleanly.
- After backing up the network profiles and **~173 MB** of filesystem metadata, replaying the `ext4` journal with undo logs (`e2fsck`), and changing the single `autoconnect=true` line (preserving `root:root` and `0600`), the ROCK cold-booted straight to SSH and passed a subsequent normal reboot (`PR #3`). Because both defects were repaired together, no single-variable test isolated one unique root cause.
- **Early board stability warning (5 November)**: Powered via Mac USB-C at school, the ROCK suffered **two sudden dropouts under light/idle load** (around **12:15** and **18:30 HKT**), recovering only after power-cycling. While the camera remained reachable on the same switch, the ROCK stopped responding to ping and SSH; the 18:30 dropout left **107 bytes of zero-filled tail** in `track.jsonl` (unflushed writes from an abrupt halt or power loss; CPU temperature at the midday check had been only **56.7 °C**). Power instability was suspected but could not be confirmed because system logs required `adm` group permissions not collected that day.

**What we changed.** Replaced manual `nmcli connection up` procedures with persistent `autoconnect=yes` profiles, mandated clean shutdowns (`sudo systemctl poweroff`) before cutting power (`docs/guides/SHARED_WIRED_NETWORK_GUIDE.md`), and flagged board power delivery and kernel logging as reliability priorities.

---

## 3. Network Evolution: From Temporary IPs and Isolated Switch to Team Router and Tailscale (30 October – 8 December)

**Goal.** Give the ROCK 4C+ stable LAN reachability for cameras, ESP32 sensors, and student laptops, plus accurate system time and safe remote access from off campus.

**What we tried.** The server's networking went through five distinct phases:
1. **Home DHCP + temporary secondary IPv4 (30 October, `D011`)**: Managed the ROCK over home router DHCP while adding a temporary `ip addr add` address for the camera subnet.
2. **Campus wireless workarounds (30 October, `D013`, `2026-10-30-school-network-preview/`)**: Tried macOS Internet Sharing over campus Wi-Fi, a second laptop's hotspot, an iPhone hotspot, and the ROCK's own Wi-Fi AP (`rock-lab-ap`).
3. **Unified isolated wired switch (5 November, `D014`, `PR #3`)**: Renamed the preserved wired UUID to `lab-wired` (`autoconnect=yes`, priority 100, `ipv4.never-default=yes`) on an isolated switch with no external uplink, leaving the three old Wi-Fi/AP profiles manual.
4. **Shared team router (early December, `D016`, `PR #13`, `PR #15`)**: Moved the single shared ROCK 4C+ onto a dedicated team router carrying IP cameras, ESP32 sensors, student laptops, and Internet uplink, with `systemd-timesyncd` NTP and mDNS (`rock-4c-plus.local`).
5. **Tailscale remote access (7–8 December, commit `ad0cf53`, `2026-12-07-rock-debug.md`, `2026-12-08-server-reliability-report.md`)**: Enabled `tailscaled` for authorized off-campus SSH and dashboard access, and updated host camera webviews to bind explicitly to both the lab LAN address and the Tailscale address (never `0.0.0.0`).

**Result.**
- **Phases 1–2 failed for repeatability**: Temporary `ip addr add` addresses disappeared on reboot or NetworkManager DHCP retries; macOS refused to share 802.1X campus Wi-Fi; hotspots suffered SSH timeouts and unusable media streaming; and manual `school-camera` / `rock-lab-ap` profiles failed to auto-recover after reboot.
- **Phase 3 fixed mobility but broke time sync**: The isolated `lab-wired` switch passed 9/9 local read-only network checks at school (`2026-11-05-school-recorder-first-run/`), **but having no default route cut the ROCK off from NTP**, causing its system clock to lag by **455,720.007 s (~5 days 6 h 35 min)** until manually synced from a Mac over SSH to **10.2 ms** (independent recheck: **8.4 ms**; `2026-11-05-home-board-clock-set/`).
- **Phase 4 restored continuous NTP and multi-device LAN**: On the team router, `systemd-timesyncd` synced cleanly to **`stdtime.gov.hk` (Stratum 1)** with **−808 µs** offset and **4.928 ms** delay (`Asia/Hong_Kong`), written to the hardware clock via `hwclock --systohc --utc` (`2026-12-07-rock-debug.md` on `PR #13`). However, ESP32 mDNS discovery remained unverified, so field devices continued using static addresses (`D016`).
- **Phase 5 enabled remote access, with one observed DERP drop**: Binding recorder pages to lab + Tailscale addresses allowed remote live viewing and playback without exposing unauthenticated control endpoints on Wi-Fi (`ad0cf53`). On **8 December (12:36:53–12:41 HKT)**, Tailscale logged repeated DERP peer-route errors that interrupted remote SSH until 12:41:42, while the ROCK's local network failure counter stayed at **0** and heartbeats succeeded at 12:38:39 and 12:40:40 (`2026-12-08-server-reliability-report.md` on `PR #13`)—showing that remote tunnel outages can occur independently of local LAN stability.

**What we changed.** Standardized on the dedicated team router for all on-site modules plus Tailscale for remote administration, keeping unauthenticated services off wildcard `0.0.0.0` bindings and retaining static LAN addresses until ESP32 mDNS is proven.

---

## 4. Docker Node-RED + MongoDB 4.4 Deployment and Backup Hardening (`D016`, 19 November – 8 December)

**Goal.** Deploy a shared, persistent orchestration and database stack on the ROCK 4C+ with external HDD storage, mount guards, and verified backup/restore procedures.

**What we tried.**
- **Initial architecture shift (19 November – 4 December)**: An earlier 21 November integration proposal (`docs/guides/NODE_RED_MONGODB_INTEGRATION_GUIDE.md`) advised keeping MongoDB off the ROCK (e.g., on a laptop) out of concern for board memory. Meanwhile, **Haolin Yang** installed and operated Docker, Node-RED, and MongoDB on the ROCK 4C+: in the 19 November milestone referenced by `2026-12-08-server-reliability-report.md`, the server demonstrated standalone thermal capture, display, and database storage without a MacBook (with **Haolin Yang** and **Eric James Liu** on the thermal module); on 3 December, **Haolin Yang** migrated MongoDB storage onto the external SATA disk (`PR #13`); and on **4 December (`D016`)**, the course finalized running both **Node-RED (`:1880`, Docker container `sd5531-nodered`, Node-RED 5.0.10, FlowFuse Dashboard 2.0 `1.37.0`, `node-red-contrib-mongodb4 3.4.0`)** and **MongoDB 4.4.18 (`mongodb://127.0.0.1:27017/?directConnection=true`, database `sd5531`)** on the single shared ROCK 4C+.
- **Reliability and backup hardening (7–8 December, `2026-12-08-server-reliability-report.md`, `docs/commands/README.md` on `PR #13`)**: **Haolin Yang** placed MongoDB under a guarded systemd unit (`sd5531-mongo44.service`, Docker restart policy `no`) that verifies `/mnt/sd5531-data` mount identity and UUID before starting, while Node-RED uses Docker's `unless-stopped` policy; configured multi-user mode with sleep targets masked, a 60 s PID 1 hardware watchdog, a 60 s network watchdog (`sd5531-network-watchdog.timer`), a 120 s application watchdog (`sd5531-app-watchdog.timer`, alerting below 30 GiB system free or ≥70% external disk usage), and a daily 04:00 HKT cross-disk backup (`sd5531-backup.timer`, 7-generation retention); and tested restoring the 8 December 04:00 backups inside isolated containers.

**Result.**
- **ARMv8.0 CPU constraint forced MongoDB 4.4.18**: Official MongoDB 5.0+ ARM64 binaries require **ARMv8.2-A** and crash immediately on the ROCK 4C+'s **RK3399 (ARMv8.0)** with `Illegal instruction` (`docs/guides/NODE_RED_MONGODB_INTEGRATION_GUIDE.md`). Pinning to **MongoDB 4.4.18** resolved startup, at the trade-off of losing native 5.0 time-series collections (requiring standard indexed collections) and running an end-of-life release branch.
- **Cross-disk backup and isolated restore passed (8 December, `2026-12-08-server-reliability-report.md` on `PR #13`)**:
  - Scheduled 04:00 backup finished in **46 s** (04:00:00–04:00:46 HKT): **11 MiB** MongoDB dump written to system microSD (`/var/backups/sd5531/mongodb/`) and **75 MiB** Node-RED backup written to external HDD (`/mnt/sd5531-data/backups/nodered/`), both passing SHA-256 verification.
  - Isolated MongoDB restore passed **15/15 collection checks** recovering **112,022 documents** without perturbing production counters.
  - Isolated Node-RED restore booted **Node-RED 5.0.10** with Docker status `healthy` and flows stopped in safe mode.
  - External alerting delivered the test failure email and logged a recovery heartbeat at 12:48:35, **but receipt of the recovery email remained unconfirmed**.
- **Unfinished hardening items**: Both running containers still used Docker `json-file` logging with **no size/file cap** (`20m` × 5 files was drafted and JSON-validated but not yet applied to live containers); both backup copies sit on the same physical host (no verified off-host copy of the 8 December backup); and a full supervised reboot test confirming end-to-end auto-recovery of all services was deferred because nobody was physically beside the board.

**What we changed.** Standardized on MongoDB 4.4.18 behind `sd5531-mongo44.service` (prohibiting manual `docker start` on the database container so unmounted-disk writes cannot happen), scheduled cross-disk backups, and documented non-disruptive read-only health checks (`docs/commands/README.md`).

---

## 5. Hosting Every Team's Flows and Data on One Shared Server (3 – 9 December)

**Goal.** Satisfy the course requirement to host every team's Node-RED flows, dashboards, and MongoDB collections on the single shared ROCK 4C+ without cross-team interference or performance collapse.

**What we tried.** With **Haolin Yang** operating the shared Docker/Node-RED/MongoDB server, **Yichen Zhang** handling physical wiring, hardware accessories, and cross-team communication, and **ZHU Kecheng** debugging Node-RED/MongoDB integration and helping each team connect and ingest its data, the team consolidated multiple modules onto `sd5531-nodered` and the `sd5531` database:
- **Thermal array** (**Haolin Yang** and **Eric James Liu**; `thermal_frames`, beta and history playback flows; `PR #13`).
- **IP cameras** (**ZHU Kecheng**; `camera01`–`camera03` decoupled host recorders on `:8080`–`:8082`, proxied through `/camera-api/<id>/*`, writing `camera_events`, `camera_live`, and `camera_system`; `PR #14`–`PR #17`, `40d6ec3`, `b30de54`).
- **Other teams' modules** on the same instance, including audio (`docs/guides/NODE_RED_MONGODB_INTEGRATION_GUIDE.md`) and the **Hiding team** (`hiding_events`, `hiding_weights`, heater master switch on `/dashboard/habitat`, and history tables/CSV export on `/dashboard/habitat-history`, connected with **ZHU Kecheng**'s assistance in `PR #18`).
- Adopted shared operational conventions: team front-end style guide (`docs/guides/FRONTEND_DESIGN_GUIDE.md` on `main`, scoping CSS to per-team root classes), collection prefixes (`camera_*`, `hiding_*`), and per-tab deployment scripts that never overwrite other teams' tabs.

**Result.**
- The shared Node-RED instance grew cleanly from **566 → 573 → 811 nodes** across teams by 9 December (`PR #16`, `PR #17`, `PR #19`) while remaining responsive (Node-RED ~204 MiB and MongoDB ~173 MiB RAM observed during the 7 December 18:05 diagnostic snapshot; `2026-12-07-rock-debug.md`).
- **Hiding integration verified live (9 December, `PR #18`)**: Deployed Hiding tab only via `deploy_hiding.py` (which verified every other team's node unchanged; 26 Node tests + 12 deploy tests passed); live checks confirmed all `/hiding-api/history/*` endpoints, 31-day climate bucketing, weigh-in migration from browser storage to MongoDB, and heater switch sync (noting a known ESP32 switch-on chatter of ~1 Hz with null probes reported back to the Hiding team).
- **Multi-camera scaling on the shared board**: `camera01` went live on the HDD on 4 December (`PR #15`, 217/217 events synced); `camera02` joined on 7 December (`40d6ec3`, two cameras ran at **~1.1 load and 66 °C**); all three cameras ran concurrently by 8–9 December (`bf49b49`, `2026-12-09-school-overnight-empty-enclosure/`).
- **Decoupling paid off**: Keeping `recorder.py` and `webview.py` outside Docker and sending MJPEG/MP4 directly from host ports `:8080`–`:8082` to browsers prevented Node-RED flow deploys by any team from interrupting video capture or saturating the Node-RED process.

**What we changed.** Enforced strict shared-server hygiene: never click full-flow overwrite imports, always back up all flows locally before any update, verify the Node-RED `rev` hash to block clobbering concurrent edits, and validate read-back integrity of untouched nodes.

---

## 6. One-Click Deployment and Safe Operations Tooling (5 November – 9 December)

**Goal.** Eliminate manual SSH configuration errors when deploying or inspecting services on the shared ROCK.

**What we tried.** To support safe camera deployment and shared-board maintenance on **Haolin Yang**'s server stack, **ZHU Kecheng** built three layers of Python tooling:
- **Standalone switch installer (`PR #12`, 5 November)**: Built `project-camera/demo/demo.py` (`setup` / `start` / `stop` / `status` / `sync`) for the isolated switch phase.
- **Shared-server one-command deploy (`PR #15`, 4 December; extended 7–8 December in `40d6ec3`, `54b4467`, `ad0cf53`)**: Built `project-camera/deploy/gecko_rock.py` (Python stdlib only, zero network modifications) to run idempotently from any laptop on the team router: checks SSH/Node-RED/RTSP/ONVIF reachability, opens a 4 h SSH ControlMaster, verifies `/mnt/sd5531-data` is mounted (refusing to proceed if unmounted), syncs ROCK and camera clocks, deploys code by SHA-256 with on-board self-test, updates per-camera configs after timestamped backups, restarts only changed instances, updates only Team 02's namespaced Node-RED nodes (`c5531ca...`) with `rev` conflict protection and local full-flow backup, and verifies MongoDB write acknowledgements.
- **Surgical UI deploy and read-only preflight (`PR #19`, `PR #22`, 9 December)**: Added `update_console.py` (replaces only node `c5531ca000000014` without restarting recorders) and `preflight.py` (read-only health audit of ROCK reachability, CPU temp <85 °C, recorder freshness, trigger mode, HDD free space, and advancing `camera_live` counters).

**Result.**
- `demo.py setup` completed in **13 s** on real hardware (`PR #12`).
- `gecko_rock.py` passed local simulation against Node-RED 5.0.10 / Dashboard 1.37.0 / mongodb4 3.4.0 (idempotent second run reported up-to-date; MongoDB-down backoff verified at ~33 s) and completed end-to-end on the live ROCK on 4 December (`PR #15`) and two-camera deployment on 7 December (`40d6ec3`, `54b4467`).
- **Bug caught in the field (7 December, `54b4467`)**: `gecko_rock.py start` crashed with `'float' object is not subscriptable` whenever a camera clock needed setting because a timestamp variable shadowed the camera dictionary, leaving both cameras stopped after a reboot until patched.
- `update_console.py` dry-run against the live 811-node Node-RED confirmed only 1 node would change (`PR #19`), and `preflight.py` (17 unit tests) caught stopped/stale recorders on the live ROCK while reporting HTTP 200, **73.3 °C**, **1,812.1 GiB free** on the HDD, and advancing write counters (`PR #22`).

**What we changed.** Separated full recorder deployment (`gecko_rock.py`), UI-only updates (`update_console.py`), and read-only pre-demo verification (`preflight.py`) so routine checks and UI tweaks never disturb live capture or other teams' flows.

---

## 7. Field Instability: Three Hangs, 105 °C Thermal Shutdown, and Temperature Logging (7 – 9 December)

**Goal.** Diagnose sudden ROCK lockups and overheating under multi-camera load, and add persistent telemetry so future incidents leave clear pre-failure evidence.

**What we tried.**
- **7–8 December hang investigation (`BRIEF.md`, `2026-12-07-rock-debug.md` on `PR #13`)**: After a Node-RED access loss was first reported on 6 December (`PR #13`) and the ROCK hung **three times across 7–8 December** (`BRIEF.md`), **Haolin Yang** and the on-site team inspected connectivity, memory, CPU load, NIC counters, and kernel logs during a brief recovery window on 7 December evening, replaced the power supply (~18:16 HKT), and enabled 1-minute `sysstat` (`sar`) sampling (~18:36 HKT).
- **Live thermal monitoring (8 December, commit `bf49b49`)**: After running three cameras with three live views open pushed CPU temperature to **87–90 °C**, **ZHU Kecheng** added `GET /camera-api/system` reading `/proc` and the `cpu-thermal` zone inside the Node-RED container (exposing CPU %, load, memory, temperature, and RK3399's **100 °C passive throttle** / **105 °C critical shutdown** thresholds) and displayed a 5 s live status strip on `/dashboard/camera`.
- **Unattended 1-minute MongoDB telemetry (9 December, commit `b30de54`)**: After the overnight run ended in a thermal shutdown with no saved temperature history, **ZHU Kecheng** wired a 60 s Node-RED timer to persist the same `/camera-api/system` payload continuously into **`sd5531.camera_system`** even when no browser is open.

**Result.**
- **7 December evening diagnostics (`2026-12-07-rock-debug.md`)**: At ~17:00 and ~18:11–18:18 HKT, the router stayed pingable and the ROCK NIC LED stayed lit, yet the board was unresponsive. During a brief 18:05 window, resources looked completely healthy (**3.1 GiB free RAM**, load **0.07 / 0.17 / 0.17**, CPU **96–99% idle**, `end0` errors/drops **0**, Node-RED ~204 MiB, MongoDB ~173 MiB). Logs ended abruptly at 18:08:05 with **no OOM killer, USB disconnect, or disk I/O error**, and `pstore` was empty. Replacing the power supply at ~18:16 restored boot (boot logs noted a `PCIe link training gen1 timeout`, not proven causal). Enabling `sysstat` at 18:36 came **too late to capture the hang**, leaving root cause unproven.
- **9 December 09:33:54 HKT — 105 °C thermal shutdown (`2026-12-09-school-overnight-empty-enclosure/`, commit `b30de54`)**: Starting at **~70 °C** at 02:47 with three cameras recording unattended, the bare ROCK 4C+ climbed until **09:33:54 HKT**, when the kernel executed a hardware protection shutdown (`cpu-thermal: critical temperature reached, shutting down` at **105 °C**). Because `/camera-api/system` previously polled only while a browser tab was open, **no temperature curve existed** to show when or why the climb accelerated.
- **1-minute logging verified (`b30de54`)**: `sd5531.camera_system` began recording one document per minute on the ROCK (with 30 s MongoDB failure backoff), making thermal trends visible retroactively.
- **Another hang on 9 December (~18:40 HKT, `BRIEF.md`, `speaker-script.md`)**: The ROCK hung again around 18:40 and required a manual reboot, after which all three camera recorders had to be restarted by hand—confirming that neither the 7 December power swap nor basic watchdogs have yet resolved the underlying hang cause.

| Incident / milestone | Date (HKT) | Observed state / numbers | Outcome & diagnostic gap |
| --- | --- | --- | --- |
| Two light-load dropouts (`school`) | 5 Nov (~12:15, ~18:30) | Powered via Mac USB-C; 56.7 °C midday; 107 zero bytes in `track.jsonl` | Recovered by power cycle; kernel logs unread (`adm` permission) |
| Three hangs on shared ROCK | 7–8 Dec | 7 Dec 18:05: 3.1 GiB free RAM, 0.07–0.17 load, empty `pstore`; PSU swapped 18:16 | `sysstat` enabled after hang; root cause unproven |
| Thermal spike under 3 live views | 8 Dec | **87–90 °C** on bare RK3399 (vs 66 °C with 2 cameras on 7 Dec) | Added live `/camera-api/system` console strip (`bf49b49`) |
| Hardware thermal shutdown | 9 Dec 09:33:54 | Climbed from ~70 °C (02:47) to **105 °C** critical trip during 6 h 46 min run | No pre-shutdown curve captured → added 1 min `camera_system` DB logging (`b30de54`) |
| Further hang & reboot | 9 Dec ~18:40 | Board hung again and rebooted | Recorders stayed stopped until manually restarted (`BRIEF.md`, `PR #22`) |

**What we changed.** Added continuous 1-minute host temperature/load logging to `sd5531.camera_system`, exposed throttle (100 °C) and shutdown (105 °C) margins prominently in the console and `preflight.py` (warning at ≥85 °C), and elevated physical cooling (heatsink) and root-cause hang analysis to top open items.

---

## Summary: What Worked and What Didn't

### What worked
- **Consolidating onto ROCK 4C+ + local 2 TB SATA HDD (`D002`, `D016`)**: Provided ~1.8 TB (1,812.1 GiB free) of local capacity for three 2560×1440 cameras plus multi-team MongoDB storage without cloud upload dependencies.
- **Dedicated team router + Stratum-1 NTP + Tailscale**: Replaced fragile hotspots and time-drifting isolated switches with stable LAN routing, sub-millisecond NTP sync (`stdtime.gov.hk`, −808 µs), and off-campus access without opening `0.0.0.0` (`2026-12-07-rock-debug.md`, `ad0cf53`).
- **Guarded persistence and verified backups**: Running MongoDB 4.4.18 behind `sd5531-mongo44.service` (mount + UUID check) and verifying the **46 s** 04:00 cross-disk backup in isolated containers (**15/15 collections, 112,022 documents**; Node-RED 5.0.10 healthy safe-mode boot) protected shared class data (`2026-12-08-server-reliability-report.md` on `PR #13`).
- **Shared multi-team Node-RED hygiene**: Scaling `sd5531-nodered` to **811 nodes** across teams worked safely once deployments used local backups, `rev` locking, namespaced node IDs, scoped CSS, and decoupled host camera recorders (`PR #15`–`PR #19`).
- **One-click deploy and read-only preflight**: `gecko_rock.py`, `update_console.py`, and `preflight.py` removed manual SSH error, prevented accidental microSD writes when the HDD is unmounted, and caught stopped services quickly (`PR #15`, `PR #19`, `PR #22`).
- **Always-on 1-minute host telemetry**: Logging CPU temperature, load, and memory into `sd5531.camera_system` closed the observability blind spot revealed by the 9 December thermal shutdown (`b30de54`).

### What didn't work
- **MongoDB 5.0+ on RK3399**: Crashed with `Illegal instruction` because official ARM64 builds require ARMv8.2-A while ROCK 4C+ is ARMv8.0, forcing a pin to EOL MongoDB 4.4.18 (`docs/guides/NODE_RED_MONGODB_INTEGRATION_GUIDE.md`).
- **Manual network profiles and campus hotspots**: `autoconnect=false` left the board unreachable after moving sites (`2026-11-05-home-wired-recovery/`); 802.1X Wi-Fi sharing was blocked; hotspots were too unstable for SSH/video (`2026-10-30-school-network-preview/`).
- **Isolated switch without an NTP server**: Caused the ROCK clock to drift ~5 days behind real time until manually synced (`2026-11-05-home-stream-probe/`).
- **Bare-board operation under three cameras**: Reached **87–90 °C** with three live views on 8 December (`bf49b49`) and triggered a **105 °C** hardware thermal shutdown after 6 h 46 min overnight on 9 December (`2026-12-09-school-overnight-empty-enclosure/`).
- **Browser-dependent system polling**: Polling `/camera-api/system` only while the console page was open meant no temperature curve was recorded before the 09:33 thermal shutdown (`b30de54`).
- **Power supply swap and basic watchdogs alone**: Restored access on 7 December, **but did not stop hangs from recurring** (including the 9 December ~18:40 hang; `BRIEF.md`).

---

## Open Issues

1. **No auto-start after reboot for camera recorders (and full-reboot recovery unverified)**: Whenever the ROCK reboots or recovers from a hang (as on 9 December ~18:40), all three camera recorders remain stopped until `gecko_rock.py start` is run manually (`BRIEF.md`, `project-camera/deploy/README.md`, `PR #22`). A supervised full-reboot acceptance test confirming mount order, MongoDB, Node-RED, Tailscale, sensor ingestion continuity, and recorder auto-start together has not yet been completed (`2026-12-08-server-reliability-report.md`).
2. **Root cause of ROCK hangs remains unknown**: Two light-load dropouts on 5 November (leaving 107 zero bytes), three hangs on 7–8 December, and a further hang around 18:40 on 9 December all occurred without conclusive kernel, OOM, or disk I/O errors (`pstore` empty; `PCIe link training gen1 timeout` on boot is unproven as a cause; `2026-12-07-rock-debug.md`, `BRIEF.md`).
3. **Thermal cooling requires a heatsink (and airflow)**: The bare RK3399 hit **87–90 °C** under three live views and **105 °C** critical shutdown during unattended three-camera recording (`bf49b49`, `2026-12-09-school-overnight-empty-enclosure/`). Continuous multi-camera operation is not thermally sustainable without hardware cooling.
4. **Docker container log rotation not yet applied**: Both `sd5531-nodered` and MongoDB still use unbounded `json-file` logs; the `20m` × 5 files configuration is saved and parsed but pending live rollout (`2026-12-08-server-reliability-report.md`).
5. **Backup and alert gaps**: Both scheduled cross-disk backups still reside on the same physical host (no verified off-host copy of the 8 December backup), and receipt of the external recovery alert email remains unconfirmed (`2026-12-08-server-reliability-report.md`).
6. **Runtime HDD disconnect and ESP32 mDNS untested**: Behaviour if `/mnt/sd5531-data` disconnects mid-run has not been tested (`project-camera/deploy/README.md`), and mDNS (`.local`) discovery has not been verified on ESP32 sensor nodes (`D016`).
