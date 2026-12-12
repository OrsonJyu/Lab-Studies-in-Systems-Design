# Server · Assignment 6 technical documentation

Haolin, ZHU Kecheng's agents drafted this page from the repository records for you to edit and publish. You installed and operate the shared Server stack. The draft's account of the **3 December MongoDB disk migration**, **systemd mount guard**, **hardware and service watchdogs**, and **scheduled backups and isolated restore** comes from the project records in [PR #13](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/pull/13). Please confirm the sequence and who performed each step before using it in your own account.

- **MongoDB.** Confirm the deployed indexes, uniqueness and TTL settings, and actual retention or deletion policy for the shared collections.
- **Runtime inventory.** Add a sanitized list of production containers, versions, exact ARM64 image IDs or digests, network modes, volumes, mounts and restart policies.
- **Mount guard and 3 December migration.** Check the external ext4 HDD paths, startup order, systemd mount and disk-identity checks, old-container disposition and cutover evidence. Share a sanitized unit or summary with the real disk UUID omitted.
- **Watchdogs and backups.** Confirm which systemd units and timers, hardware watchdog, monitor intervals, log limits and alerts are active. Check the 04:00 HKT backup schedule, destinations, generation retention, restore results, any off-host copy and receipt of the recovery alert.
- **Hardware and photos.** Add a current overview of the ROCK, HDD and dock or adapter, router and PoE switch with their connected data and power paths. Confirm equipment models, adapter ratings, the dock-to-ROCK link, the Ethernet port map, supply or purchase references, and current cooling and airflow.
- **Acceptance.** Add evidence from a successful preflight, a verified HDD event and matching MongoDB row, and any completed full-reboot recovery check. Update the recorded status of recurring hangs, sustained temperatures, disk disconnect and ESP32 mDNS if you have newer evidence.

PolyU SD5531 Lab Studies in Systems Design · Team 02 · Final Report and Technical Documents

**For Confluence.** Repository evidence uses absolute GitHub links. A3 filenames refer to the Assignment 3 attachment manifest. A5 filenames are relative to `outcomes/assignment5-presentation-assets/` in the project file library. Upload the media named in the attachment placeholders and inspect the copies for private details before publishing.

## 1. Development process

### Hardware Selection: ROCK 4C+ and Local SATA Hard Disk (Mid-September – 23 October)

**Goal.** Choose a local host and storage tier capable of running continuous multi-camera recording, sensor ingestion, workflow orchestration, and a shared class database without depending on cloud connectivity.

**What we tried.** Early course proposals (15 September; [`docs/HISTORY.md`](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/blob/ca7a06ebc3bdedf8eb1715e63d5bdc49309db7a8/docs/HISTORY.md), [`docs/history/main-videoing.md`](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/blob/ca7a06ebc3bdedf8eb1715e63d5bdc49309db7a8/docs/history/main-videoing.md)) considered three routes: (1) a Radxa ROCK 5C with an SSD, (2) a distributed ESP32-P4 + local SD card architecture, and (3) uploading recorded video to a cloud server. On 23 October, the team also compared database and backend candidates (PostgreSQL vs MongoDB, Node-RED vs custom Node.js/Python services; [D005](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/blob/ca7a06ebc3bdedf8eb1715e63d5bdc49309db7a8/docs/DECISIONS.md)).

**Result.**
- On 23 October ([D002](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/blob/ca7a06ebc3bdedf8eb1715e63d5bdc49309db7a8/docs/DECISIONS.md)), the team confirmed the actual hardware baseline as a **Radxa ROCK 4C+ (6-core RK3399, ARMv8.0 / `aarch64`, Debian 12) paired with a local 2 TB nominal SATA mechanical hard disk**, superseding the ROCK 5C, SSD, and cloud storage proposals.
- Keeping video and telemetry on local disk eliminated dependency on campus Internet uplink bandwidth and avoided recording loss during external network outages.
- To isolate storage variables during early bring-up, the team intentionally staged storage across three phases: first testing on the **system microSD** ([D012](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/blob/ca7a06ebc3bdedf8eb1715e63d5bdc49309db7a8/docs/DECISIONS.md), 30 October), then temporarily offloading MP4 clips to a Mac while keeping JSON metadata on the ROCK ([D015](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/blob/ca7a06ebc3bdedf8eb1715e63d5bdc49309db7a8/docs/DECISIONS.md), 5 November, freeing 209 MB down to 660 KB across 97 clips; [PR #9](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/pull/9)), before cutting production recording and database storage over to the mounted SATA HDD (`/mnt/sd5531-data`) in early December ([D016](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/blob/ca7a06ebc3bdedf8eb1715e63d5bdc49309db7a8/docs/DECISIONS.md), [PR #15](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/pull/15)).

**What we changed.** Treated the ROCK 4C+ as the single shared on-site server hosting orchestration, database, and recording services ([D002](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/blob/ca7a06ebc3bdedf8eb1715e63d5bdc49309db7a8/docs/DECISIONS.md), [D005](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/blob/ca7a06ebc3bdedf8eb1715e63d5bdc49309db7a8/docs/DECISIONS.md)), while keeping video files on the external disk filesystem rather than inside the database ([`docs/guides/NODE_RED_MONGODB_INTEGRATION_GUIDE.md`](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/blob/ca7a06ebc3bdedf8eb1715e63d5bdc49309db7a8/docs/guides/NODE_RED_MONGODB_INTEGRATION_GUIDE.md)).

### microSD Bring-Up, Unreachable-Board Recovery, and Early Dropouts (30 October – 5 November)

**Goal.** Verify that the ROCK 4C+ booted cleanly, wrote and decoded video reliably on Debian 12, and recovered SSH automatically across reboots and site moves.

**What we tried.**
- **Initial microSD verification (30 October, [PR #1](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/pull/1), [PR #2](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/pull/2))**: Ran synthetic H.264 encode/decode ([`2026-10-30-home-system-card/`](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/tree/ca7a06ebc3bdedf8eb1715e63d5bdc49309db7a8/project-camera/experiments/2026-10-30-home-system-card)) and 60 s real camera captures at home and school ([`2026-10-30-home-camera-recording/`](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/tree/ca7a06ebc3bdedf8eb1715e63d5bdc49309db7a8/project-camera/experiments/2026-10-30-home-camera-recording), [`2026-10-30-school-camera-recording/`](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/tree/ca7a06ebc3bdedf8eb1715e63d5bdc49309db7a8/project-camera/experiments/2026-10-30-school-camera-recording)).
- **Offline microSD recovery (5 November, [PR #3](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/pull/3), [`2026-11-05-home-wired-recovery/`](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/tree/ca7a06ebc3bdedf8eb1715e63d5bdc49309db7a8/project-camera/experiments/2026-11-05-home-wired-recovery))**: After returning home from campus, the ROCK was unreachable on both its old home address and school static IPv4/IPv6, even though the Ethernet link LED stayed lit and direct connection negotiated gigabit speed. The team pulled the microSD and inspected it offline on a Mac.
- **First sustained lab run (5 November, [PR #8](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/pull/8), [`2026-11-05-school-recorder-first-run/`](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/tree/ca7a06ebc3bdedf8eb1715e63d5bdc49309db7a8/project-camera/experiments/2026-11-05-school-recorder-first-run), [`2026-11-05-school-gecko-trigger/`](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/tree/ca7a06ebc3bdedf8eb1715e63d5bdc49309db7a8/project-camera/experiments/2026-11-05-school-gecko-trigger))**: Operated the ROCK on campus powered via Mac USB-C while running the recorder and web interface.

**Result.**
- **Basic storage I/O worked**: Synthetic write/decode (60.000 s, 900 frames, 8,915,986 bytes, 60.76 s write+sync) and real 60 s clips at home (16,051,971 bytes) and school (37,637,189 bytes) all decoded cleanly with exit code 0 and matching SHA-256 hashes.
- **Offline recovery exposed two defects ([`2026-11-05-home-wired-recovery/`](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/tree/ca7a06ebc3bdedf8eb1715e63d5bdc49309db7a8/project-camera/experiments/2026-11-05-home-wired-recovery))**:
  1. The only saved wired NetworkManager profile (`school-camera`) had **`autoconnect=false`**, so booting without manual intervention left the Ethernet interface unconfigured.
  2. The `ext4` root partition carried **`needs_recovery` and `orphan_present`** flags, with free-block count discrepancies when read without replaying the journal.
  3. Three diagnostic traps surfaced during recovery: macOS labelled its built-in SD card slot as `internal` (so filtering for `external` disks initially missed the card), Finder's inability to mount `ext4` did not indicate card failure, and Ethernet link LEDs / gigabit link negotiation did not prove Linux had booted cleanly.
- After backing up the network profiles and **~173 MB** of filesystem metadata, replaying the `ext4` journal with undo logs (`e2fsck`), and changing the single `autoconnect=true` line (preserving `root:root` and `0600`), the ROCK cold-booted straight to SSH and passed a subsequent normal reboot ([PR #3](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/pull/3)). Because both defects were repaired together, no single-variable test isolated one unique root cause.
- **Early board stability warning (5 November)**: Powered via Mac USB-C at school, the ROCK suffered **two sudden dropouts under light/idle load** (around **12:15** and **18:30 HKT**), recovering only after power-cycling. While the camera remained reachable on the same switch, the ROCK stopped responding to ping and SSH; the 18:30 dropout left **107 bytes of zero-filled tail** in `track.jsonl` (unflushed writes from an abrupt halt or power loss; CPU temperature at the midday check had been only **56.7 °C**). Power instability was suspected but could not be confirmed because system logs required `adm` group permissions not collected that day.

**What we changed.** Replaced manual `nmcli connection up` procedures with persistent `autoconnect=yes` profiles, mandated clean shutdowns (`sudo systemctl poweroff`) before cutting power ([`docs/guides/SHARED_WIRED_NETWORK_GUIDE.md`](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/blob/ca7a06ebc3bdedf8eb1715e63d5bdc49309db7a8/docs/guides/SHARED_WIRED_NETWORK_GUIDE.md)), and flagged board power delivery and kernel logging as reliability priorities.

### Network Evolution: From Temporary IPs and Isolated Switch to Team Router and Tailscale (30 October – 8 December)

**Goal.** Give the ROCK 4C+ stable LAN reachability for cameras, ESP32 sensors, and student laptops, plus accurate system time and safe remote access from off campus.

**What we tried.** The server's networking went through five distinct phases:
1. **Home DHCP + temporary secondary IPv4 (30 October, [D011](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/blob/ca7a06ebc3bdedf8eb1715e63d5bdc49309db7a8/docs/DECISIONS.md))**: Managed the ROCK over home router DHCP while adding a temporary `ip addr add` address for the camera subnet.
2. **Campus wireless workarounds (30 October, [D013](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/blob/ca7a06ebc3bdedf8eb1715e63d5bdc49309db7a8/docs/DECISIONS.md), [`2026-10-30-school-network-preview/`](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/tree/ca7a06ebc3bdedf8eb1715e63d5bdc49309db7a8/project-camera/experiments/2026-10-30-school-network-preview))**: Tried macOS Internet Sharing over campus Wi-Fi, a second laptop's hotspot, an iPhone hotspot, and the ROCK's own Wi-Fi AP (`rock-lab-ap`).
3. **Unified isolated wired switch (5 November, [D014](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/blob/ca7a06ebc3bdedf8eb1715e63d5bdc49309db7a8/docs/DECISIONS.md), [PR #3](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/pull/3))**: Renamed the preserved wired UUID to `lab-wired` (`autoconnect=yes`, priority 100, `ipv4.never-default=yes`) on an isolated switch with no external uplink, leaving the three old Wi-Fi/AP profiles manual.
4. **Shared team router (early December, [D016](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/blob/ca7a06ebc3bdedf8eb1715e63d5bdc49309db7a8/docs/DECISIONS.md), [PR #13](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/pull/13), [PR #15](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/pull/15))**: Moved the single shared ROCK 4C+ onto a dedicated team router carrying IP cameras, ESP32 sensors, student laptops, and Internet uplink, with `systemd-timesyncd` NTP and mDNS (`rock-4c-plus.local`).
5. **Tailscale remote access (7–8 December, commit `ad0cf53`, [`2026-12-07-rock-debug.md`](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/blob/c4d8b69424fb385f6bb7c994d03d53acbb23e96a/docs/handoffs/2026-12-07-rock-debug.md), [`2026-12-08-server-reliability-report.md`](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/blob/c4d8b69424fb385f6bb7c994d03d53acbb23e96a/docs/handoffs/2026-12-08-server-reliability-report.md))**: Enabled `tailscaled` for authorized off-campus SSH and dashboard access, and updated host camera webviews to bind explicitly to both the lab LAN address and the Tailscale address (with specific interface bindings).

**Result.**
- **Phases 1–2 failed for repeatability**: Temporary `ip addr add` addresses disappeared on reboot or NetworkManager DHCP retries; macOS refused to share 802.1X campus Wi-Fi; hotspots suffered SSH timeouts and unusable media streaming; and manual `school-camera` / `rock-lab-ap` profiles failed to auto-recover after reboot.
- **Phase 3 fixed mobility but broke time sync**: The isolated `lab-wired` switch passed 9/9 local read-only network checks at school ([`2026-11-05-school-recorder-first-run/`](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/tree/ca7a06ebc3bdedf8eb1715e63d5bdc49309db7a8/project-camera/experiments/2026-11-05-school-recorder-first-run)), **but having no default route cut the ROCK off from NTP**, causing its system clock to lag by **455,720.007 s (~5 days 6 h 35 min)** until manually synced from a Mac over SSH to **10.2 ms** (independent recheck: **8.4 ms**; [`2026-11-05-home-board-clock-set/`](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/tree/ca7a06ebc3bdedf8eb1715e63d5bdc49309db7a8/project-camera/experiments/2026-11-05-home-board-clock-set)).
- **Phase 4 restored continuous NTP and multi-device LAN**: On the team router, `systemd-timesyncd` synced cleanly to **`stdtime.gov.hk` (Stratum 1)** with **−808 µs** offset and **4.928 ms** delay (`Asia/Hong_Kong`), written to the hardware clock via `hwclock --systohc --utc` ([`2026-12-07-rock-debug.md`](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/blob/c4d8b69424fb385f6bb7c994d03d53acbb23e96a/docs/handoffs/2026-12-07-rock-debug.md) on [PR #13](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/pull/13)). However, ESP32 mDNS discovery remained unverified, so field devices continued using static addresses ([D016](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/blob/ca7a06ebc3bdedf8eb1715e63d5bdc49309db7a8/docs/DECISIONS.md)).
- **Phase 5 enabled remote access, with one observed DERP drop**: Binding recorder pages to lab + Tailscale addresses allowed remote live viewing and playback without exposing unauthenticated control endpoints on Wi-Fi (`ad0cf53`). On **8 December (12:36:53–12:41 HKT)**, Tailscale logged repeated DERP peer-route errors that interrupted remote SSH until 12:41:42, while the ROCK's local network failure counter stayed at **0** and heartbeats succeeded at 12:38:39 and 12:40:40 ([`2026-12-08-server-reliability-report.md`](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/blob/c4d8b69424fb385f6bb7c994d03d53acbb23e96a/docs/handoffs/2026-12-08-server-reliability-report.md) on [PR #13](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/pull/13))—showing that remote tunnel outages can occur independently of local LAN stability.

**What we changed.** Standardized on the dedicated team router for all on-site modules plus Tailscale for remote administration, binding the recorder webviews to the intended interfaces and retaining static LAN addresses until ESP32 mDNS is proven.

### Docker Node-RED + MongoDB 4.4 Deployment and Backup Hardening ([D016](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/blob/ca7a06ebc3bdedf8eb1715e63d5bdc49309db7a8/docs/DECISIONS.md), 19 November – 8 December)

**Goal.** Deploy a shared, persistent orchestration and database stack on the ROCK 4C+ with external HDD storage, mount guards, and verified backup/restore procedures.

**What we tried.**
- **Initial architecture shift (19 November – 4 December)**: An earlier 21 November integration proposal ([`docs/guides/NODE_RED_MONGODB_INTEGRATION_GUIDE.md`](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/blob/ca7a06ebc3bdedf8eb1715e63d5bdc49309db7a8/docs/guides/NODE_RED_MONGODB_INTEGRATION_GUIDE.md)) advised keeping MongoDB off the ROCK (e.g., on a laptop) out of concern for board memory. Meanwhile, **Haolin Yang** installed and operated Docker, Node-RED, and MongoDB on the ROCK 4C+: in the 19 November milestone referenced by [`2026-12-08-server-reliability-report.md`](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/blob/c4d8b69424fb385f6bb7c994d03d53acbb23e96a/docs/handoffs/2026-12-08-server-reliability-report.md), the server demonstrated standalone thermal capture, display, and database storage without a MacBook (with **Haolin Yang** and **Eric James Liu** on the thermal module); the 3 December operator record shows MongoDB storage moving to the external SATA disk ([PR #13](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/pull/13)); and on **4 December ([D016](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/blob/ca7a06ebc3bdedf8eb1715e63d5bdc49309db7a8/docs/DECISIONS.md))**, the course finalized running both **Node-RED (`:1880`, Docker container `sd5531-nodered`, Node-RED 5.0.10, FlowFuse Dashboard 2.0 `1.37.0`, `node-red-contrib-mongodb4 3.4.0`)** and **MongoDB 4.4.18 (`mongodb://<HOST_LOOPBACK>:27017/?directConnection=true`, database `sd5531`)** on the single shared ROCK 4C+.
- **Reliability and backup hardening (7–8 December, [`2026-12-08-server-reliability-report.md`](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/blob/c4d8b69424fb385f6bb7c994d03d53acbb23e96a/docs/handoffs/2026-12-08-server-reliability-report.md), [`docs/commands/README.md`](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/blob/c4d8b69424fb385f6bb7c994d03d53acbb23e96a/docs/commands/README.md) on [PR #13](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/pull/13))**: The support records describe MongoDB running under a guarded systemd unit (`sd5531-mongo44.service`, Docker restart policy `no`) that verifies `/mnt/sd5531-data` mount identity and UUID before starting, while Node-RED uses Docker's `unless-stopped` policy. They record multi-user mode with sleep targets masked, a 60 s PID 1 hardware watchdog, a 60 s network watchdog (`sd5531-network-watchdog.timer`), a 120 s application watchdog (`sd5531-app-watchdog.timer`, alerting below 30 GiB system free or ≥70% external disk usage), and a daily 04:00 HKT cross-disk backup (`sd5531-backup.timer`, 7-generation retention). They also document an isolated restore of the 8 December 04:00 backups.

**Result.**
- **ARMv8.0 CPU constraint forced MongoDB 4.4.18**: Official MongoDB 5.0+ ARM64 binaries require **ARMv8.2-A** and crash immediately on the ROCK 4C+'s **RK3399 (ARMv8.0)** with `Illegal instruction` ([`docs/guides/NODE_RED_MONGODB_INTEGRATION_GUIDE.md`](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/blob/ca7a06ebc3bdedf8eb1715e63d5bdc49309db7a8/docs/guides/NODE_RED_MONGODB_INTEGRATION_GUIDE.md)). Pinning to **MongoDB 4.4.18** resolved startup, at the trade-off of losing native 5.0 time-series collections (requiring standard indexed collections) and running an end-of-life release branch.
- **Cross-disk backup and isolated restore passed (8 December, [`2026-12-08-server-reliability-report.md`](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/blob/c4d8b69424fb385f6bb7c994d03d53acbb23e96a/docs/handoffs/2026-12-08-server-reliability-report.md) on [PR #13](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/pull/13))**:
  - Scheduled 04:00 backup finished in **46 s** (04:00:00–04:00:46 HKT): **11 MiB** MongoDB dump written to system microSD (`/var/backups/sd5531/mongodb/`) and **75 MiB** Node-RED backup written to external HDD (`/mnt/sd5531-data/backups/nodered/`), both passing SHA-256 verification.
  - Isolated MongoDB restore passed **15/15 collection checks** recovering **112,022 documents** without perturbing production counters.
  - Isolated Node-RED restore booted **Node-RED 5.0.10** with Docker status `healthy` and flows stopped in safe mode.
  - External alerting delivered the test failure email and logged a recovery heartbeat at 12:48:35, **but receipt of the recovery email remained unconfirmed**.
- **Unfinished hardening items**: Both running containers still used Docker `json-file` logging with **no size/file cap** (`20m` × 5 files was drafted and JSON-validated but not yet applied to live containers); both backup copies sit on the same physical host (no verified off-host copy of the 8 December backup); and a full supervised reboot test confirming end-to-end auto-recovery of all services was deferred because nobody was physically beside the board.

**What we changed.** Standardized on MongoDB 4.4.18 behind `sd5531-mongo44.service` (prohibiting manual `docker start` on the database container so unmounted-disk writes cannot happen), scheduled cross-disk backups, and documented non-disruptive read-only health checks ([`docs/commands/README.md`](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/blob/c4d8b69424fb385f6bb7c994d03d53acbb23e96a/docs/commands/README.md)).

### Hosting Every Team's Flows and Data on One Shared Server (3 – 9 December)

**Goal.** Satisfy the course requirement to host every team's Node-RED flows, dashboards, and MongoDB collections on the single shared ROCK 4C+ without cross-team interference or performance collapse.

**What we tried.** With **Haolin Yang** operating the shared Docker/Node-RED/MongoDB server, **Yichen Zhang** handling physical wiring, hardware accessories, and cross-team communication, and **ZHU Kecheng** debugging Node-RED/MongoDB integration and helping each team connect and ingest its data, the team consolidated multiple modules onto `sd5531-nodered` and the `sd5531` database:
- **Thermal array** (**Haolin Yang** and **Eric James Liu**; `thermal_frames`, beta and history playback flows; [PR #13](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/pull/13)).
- **IP cameras** (**ZHU Kecheng**; `camera01`–`camera03` decoupled host recorders on `:8080`–`:8082`, proxied through `/camera-api/<id>/*`, writing `camera_events`, `camera_live`, and `camera_system`; [PR #14](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/pull/14)–[PR #17](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/pull/17), `40d6ec3`, `b30de54`).
- **Other teams' modules** on the same instance, including audio ([`docs/guides/NODE_RED_MONGODB_INTEGRATION_GUIDE.md`](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/blob/ca7a06ebc3bdedf8eb1715e63d5bdc49309db7a8/docs/guides/NODE_RED_MONGODB_INTEGRATION_GUIDE.md)) and the **Hiding team** (`hiding_events`, `hiding_weights`, heater master switch on `/dashboard/habitat`, and history tables/CSV export on `/dashboard/habitat-history`, connected with **ZHU Kecheng**'s assistance in [PR #18](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/pull/18)).
- Adopted shared operational conventions: team front-end style guide ([`docs/guides/FRONTEND_DESIGN_GUIDE.md`](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/blob/c4d8b69424fb385f6bb7c994d03d53acbb23e96a/docs/guides/FRONTEND_DESIGN_GUIDE.md) on `main`, scoping CSS to per-team root classes), collection prefixes (`camera_*`, `hiding_*`), and per-tab deployment scripts that never overwrite other teams' tabs.

**Result.**
- The shared Node-RED instance grew cleanly from **566 → 573 → 811 nodes** across teams by 9 December ([PR #16](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/pull/16), [PR #17](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/pull/17), [PR #19](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/pull/19)) while remaining responsive (Node-RED ~204 MiB and MongoDB ~173 MiB RAM observed during the 7 December 18:05 diagnostic snapshot; [`2026-12-07-rock-debug.md`](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/blob/c4d8b69424fb385f6bb7c994d03d53acbb23e96a/docs/handoffs/2026-12-07-rock-debug.md)).
- **Hiding integration verified live (9 December, [PR #18](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/pull/18))**: Deployed Hiding tab only via `deploy_hiding.py` (which verified every other team's node unchanged; 26 Node tests + 12 deploy tests passed); live checks confirmed all `/hiding-api/history/*` endpoints, 31-day climate bucketing, weigh-in migration from browser storage to MongoDB, and heater switch sync (noting a known ESP32 switch-on chatter of ~1 Hz with null probes reported back to the Hiding team).
- **Multi-camera scaling on the shared board**: `camera01` went live on the HDD on 4 December ([PR #15](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/pull/15), 217/217 events synced); `camera02` joined on 7 December (`40d6ec3`, two cameras ran at **~1.1 load and 66 °C**); all three cameras ran concurrently by 8–9 December (`bf49b49`, [`2026-12-09-school-overnight-empty-enclosure/`](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/tree/ca7a06ebc3bdedf8eb1715e63d5bdc49309db7a8/project-camera/experiments/2026-12-09-school-overnight-empty-enclosure)).
- **Decoupling paid off**: Keeping `recorder.py` and `webview.py` outside Docker and sending MJPEG/MP4 directly from host ports `:8080`–`:8082` to browsers prevented Node-RED flow deploys by any team from interrupting video capture or saturating the Node-RED process.

**What we changed.** Enforced strict shared-server hygiene: never click full-flow overwrite imports, always back up all flows locally before any update, verify the Node-RED `rev` hash to block clobbering concurrent edits, and validate read-back integrity of untouched nodes.

### One-Click Deployment and Safe Operations Tooling (5 November – 9 December)

**Goal.** Eliminate manual SSH configuration errors when deploying or inspecting services on the shared ROCK.

**What we tried.** To support safe camera deployment and shared-board maintenance on **Haolin Yang**'s server stack, **ZHU Kecheng** built three layers of Python tooling:
- **Standalone switch installer ([PR #12](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/pull/12), 5 November)**: Built `project-camera/demo/demo.py` (`setup` / `start` / `stop` / `status` / `sync`) for the isolated switch phase.
- **Shared-server one-command deploy ([PR #15](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/pull/15), 4 December; extended 7–8 December in `40d6ec3`, `54b4467`, `ad0cf53`)**: Built [`project-camera/deploy/gecko_rock.py`](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/blob/ca7a06ebc3bdedf8eb1715e63d5bdc49309db7a8/project-camera/deploy/gecko_rock.py) (Python stdlib only, zero network modifications) to run idempotently from any laptop on the team router: checks SSH/Node-RED/RTSP/ONVIF reachability, opens a 4 h SSH ControlMaster, verifies `/mnt/sd5531-data` is mounted (refusing to proceed if unmounted), syncs ROCK and camera clocks, deploys code by SHA-256 with on-board self-test, updates per-camera configs after timestamped backups, restarts only changed instances, updates only Team 02's namespaced Node-RED nodes (`c5531ca...`) with `rev` conflict protection and local full-flow backup, and verifies MongoDB write acknowledgements.
- **Surgical UI deploy and read-only preflight ([PR #19](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/pull/19), [PR #22](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/pull/22), 9 December)**: Added `update_console.py` (replaces only node `c5531ca000000014` without restarting recorders) and `preflight.py` (read-only health audit of ROCK reachability, CPU temp <85 °C, recorder freshness, trigger mode, HDD free space, and advancing `camera_live` counters).

**Result.**
- `demo.py setup` completed in **13 s** on real hardware ([PR #12](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/pull/12)).
- `gecko_rock.py` passed local simulation against Node-RED 5.0.10 / Dashboard 1.37.0 / mongodb4 3.4.0 (idempotent second run reported up-to-date; MongoDB-down backoff verified at ~33 s) and completed end-to-end on the live ROCK on 4 December ([PR #15](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/pull/15)) and two-camera deployment on 7 December (`40d6ec3`, `54b4467`).
- **Bug caught in the field (7 December, `54b4467`)**: `gecko_rock.py start` crashed with `'float' object is not subscriptable` whenever a camera clock needed setting because a timestamp variable shadowed the camera dictionary, leaving both cameras stopped after a reboot until patched.
- `update_console.py` dry-run against the live 811-node Node-RED confirmed only 1 node would change ([PR #19](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/pull/19)), and `preflight.py` (three preflight tests within the 17-test deployment suite) caught stopped/stale recorders on the live ROCK while reporting HTTP 200, **73.3 °C**, **1,812.1 GiB free** on the HDD, and advancing write counters ([PR #22](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/pull/22)).

**What we changed.** Separated full recorder deployment (`gecko_rock.py`), UI-only updates (`update_console.py`), and read-only pre-demo verification (`preflight.py`) so routine checks and UI tweaks never disturb live capture or other teams' flows.

### Field Instability: Three Hangs, 105 °C Thermal Shutdown, and Temperature Logging (7 – 9 December)

**Goal.** Diagnose sudden ROCK lockups and overheating under multi-camera load, and add persistent telemetry so future incidents leave clear pre-failure evidence.

**What we tried.**
- **7–8 December hang investigation (`BRIEF.md`, [`2026-12-07-rock-debug.md`](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/blob/c4d8b69424fb385f6bb7c994d03d53acbb23e96a/docs/handoffs/2026-12-07-rock-debug.md) on [PR #13](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/pull/13))**: After a Node-RED access loss was first reported on 6 December ([PR #13](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/pull/13)) and the ROCK hung **three times across 7–8 December** (`BRIEF.md`), **Haolin Yang** and the on-site team inspected connectivity, memory, CPU load, NIC counters, and kernel logs during a brief recovery window on 7 December evening, replaced the power supply (~18:16 HKT), and enabled 1-minute `sysstat` (`sar`) sampling (~18:36 HKT).
- **Live thermal monitoring (8 December, commit `bf49b49`)**: After running three cameras with three live views open pushed CPU temperature to **87–90 °C**, **ZHU Kecheng** added `GET /camera-api/system` reading `/proc` and the `cpu-thermal` zone inside the Node-RED container (exposing CPU %, load, memory, temperature, and RK3399's **100 °C passive throttle** / **105 °C critical shutdown** thresholds) and displayed a 5 s live status strip on `/dashboard/camera`.
- **Unattended 1-minute MongoDB telemetry (9 December, commit `b30de54`)**: After the overnight run ended in a thermal shutdown with no saved temperature history, **ZHU Kecheng** wired a 60 s Node-RED timer to persist the same `/camera-api/system` payload continuously into **`sd5531.camera_system`** even when no browser is open.

**Result.**
- **7 December evening diagnostics ([`2026-12-07-rock-debug.md`](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/blob/c4d8b69424fb385f6bb7c994d03d53acbb23e96a/docs/handoffs/2026-12-07-rock-debug.md))**: At ~17:00 and ~18:11–18:18 HKT, the router stayed pingable and the ROCK NIC LED stayed lit, yet the board was unresponsive. During a brief 18:05 window, resources looked completely healthy (**3.1 GiB free RAM**, load **0.07 / 0.17 / 0.17**, CPU **96–99% idle**, `end0` errors/drops **0**, Node-RED ~204 MiB, MongoDB ~173 MiB). Logs ended abruptly at 18:08:05 with **no OOM killer, USB disconnect, or disk I/O error**, and `pstore` was empty. Replacing the power supply at ~18:16 restored boot (boot logs noted a `PCIe link training gen1 timeout`, not proven causal). Enabling `sysstat` at 18:36 came **too late to capture the hang**, leaving root cause unproven.
- **9 December 09:33:54 HKT — 105 °C thermal shutdown ([`2026-12-09-school-overnight-empty-enclosure/`](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/tree/ca7a06ebc3bdedf8eb1715e63d5bdc49309db7a8/project-camera/experiments/2026-12-09-school-overnight-empty-enclosure), commit `b30de54`)**: During an unattended three-camera recording run, the ROCK reached its critical temperature. At **09:33:54 HKT**, the kernel executed a hardware protection shutdown (`cpu-thermal: critical temperature reached, shutting down` at **105 °C**). Because `/camera-api/system` previously polled only while a browser tab was open, **no temperature curve existed** to show when or why the climb accelerated.
- **1-minute logging verified (`b30de54`)**: `sd5531.camera_system` began recording one document per minute on the ROCK (with 30 s MongoDB failure backoff), making thermal trends visible from that point onward.
- **Another hang on 9 December (~18:40 HKT, `BRIEF.md`, `speaker-script.md`)**: The ROCK hung again around 18:40 and required a manual reboot, after which all three camera recorders had to be restarted by hand—confirming that neither the 7 December power swap nor basic watchdogs have yet resolved the underlying hang cause.

| Incident / milestone | Date (HKT) | Observed state / numbers | Outcome & diagnostic gap |
| --- | --- | --- | --- |
| Two light-load dropouts (`school`) | 5 Nov (~12:15, ~18:30) | Powered via Mac USB-C; 56.7 °C midday; 107 zero bytes in `track.jsonl` | Recovered by power cycle; kernel logs unread (`adm` permission) |
| Three hangs on shared ROCK | 7–8 Dec | 7 Dec 18:05: 3.1 GiB free RAM, 0.07–0.17 load, empty `pstore`; PSU swapped 18:16 | `sysstat` enabled after hang; root cause unproven |
| Thermal spike under 3 live views | 8 Dec | **87–90 °C** on bare RK3399 (vs 66 °C with 2 cameras on 7 Dec) | Added live `/camera-api/system` console strip (`bf49b49`) |
| Hardware thermal shutdown | 9 Dec 09:33:54 | Reached the **105 °C** critical trip during the 6 h 46 min run | No pre-shutdown curve captured → added 1 min `camera_system` DB logging (`b30de54`) |
| Further hang & reboot | 9 Dec ~18:40 | Board hung again and rebooted | Recorders stayed stopped until manually restarted (`BRIEF.md`, [PR #22](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/pull/22)) |

**What we changed.** Added continuous 1-minute host temperature/load logging to `sd5531.camera_system`, exposed throttle (100 °C) and shutdown (105 °C) margins prominently in the console and `preflight.py` (warning at ≥85 °C), and elevated physical cooling (heatsink) and root-cause hang analysis to top open items.

### Summary: What Worked and What Didn't

#### What worked
- **Consolidating onto ROCK 4C+ + local 2 TB SATA HDD ([D002](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/blob/ca7a06ebc3bdedf8eb1715e63d5bdc49309db7a8/docs/DECISIONS.md), [D016](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/blob/ca7a06ebc3bdedf8eb1715e63d5bdc49309db7a8/docs/DECISIONS.md))**: Provided about 1.8 TiB (1,812.1 GiB free at preflight) of local capacity for three 2560×1440 cameras plus multi-team MongoDB storage without cloud upload dependencies.
- **Dedicated team router + Stratum-1 NTP + Tailscale**: Replaced fragile hotspots and time-drifting isolated switches with stable LAN routing, sub-millisecond NTP sync (`stdtime.gov.hk`, −808 µs), and off-campus access with the recorder webviews bound to specific interfaces ([`2026-12-07-rock-debug.md`](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/blob/c4d8b69424fb385f6bb7c994d03d53acbb23e96a/docs/handoffs/2026-12-07-rock-debug.md), `ad0cf53`).
- **Guarded persistence and verified backups**: Running MongoDB 4.4.18 behind `sd5531-mongo44.service` (mount + UUID check) and verifying the **46 s** 04:00 cross-disk backup in isolated containers (**15/15 collections, 112,022 documents**; Node-RED 5.0.10 healthy safe-mode boot) demonstrated that those two backups were restorable in isolation ([`2026-12-08-server-reliability-report.md`](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/blob/c4d8b69424fb385f6bb7c994d03d53acbb23e96a/docs/handoffs/2026-12-08-server-reliability-report.md) on [PR #13](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/pull/13)).
- **Shared multi-team Node-RED hygiene**: Scaling `sd5531-nodered` to **811 nodes** across teams worked safely once deployments used local backups, `rev` locking, namespaced node IDs, scoped CSS, and decoupled host camera recorders ([PR #15](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/pull/15)–[PR #19](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/pull/19)).
- **One-click deploy and read-only preflight**: `gecko_rock.py`, `update_console.py`, and `preflight.py` removed manual SSH error, prevented accidental microSD writes when the HDD is unmounted, and caught stopped services quickly ([PR #15](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/pull/15), [PR #19](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/pull/19), [PR #22](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/pull/22)).
- **Always-on 1-minute host telemetry**: Logging CPU temperature, load, and memory into `sd5531.camera_system` closed the observability blind spot revealed by the 9 December thermal shutdown (`b30de54`).

#### What didn't work
- **MongoDB 5.0+ on RK3399**: Crashed with `Illegal instruction` because official ARM64 builds require ARMv8.2-A while ROCK 4C+ is ARMv8.0, forcing a pin to EOL MongoDB 4.4.18 ([`docs/guides/NODE_RED_MONGODB_INTEGRATION_GUIDE.md`](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/blob/ca7a06ebc3bdedf8eb1715e63d5bdc49309db7a8/docs/guides/NODE_RED_MONGODB_INTEGRATION_GUIDE.md)).
- **Manual network profiles and campus hotspots**: `autoconnect=false` left the board unreachable after moving sites ([`2026-11-05-home-wired-recovery/`](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/tree/ca7a06ebc3bdedf8eb1715e63d5bdc49309db7a8/project-camera/experiments/2026-11-05-home-wired-recovery)); 802.1X Wi-Fi sharing was blocked; hotspots were too unstable for SSH/video ([`2026-10-30-school-network-preview/`](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/tree/ca7a06ebc3bdedf8eb1715e63d5bdc49309db7a8/project-camera/experiments/2026-10-30-school-network-preview)).
- **Isolated switch without an NTP server**: Caused the ROCK clock to drift ~5 days behind real time until manually synced ([`2026-11-05-home-stream-probe/`](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/tree/ca7a06ebc3bdedf8eb1715e63d5bdc49309db7a8/project-camera/experiments/2026-11-05-home-stream-probe)).
- **Bare-board operation under three cameras**: Reached **87–90 °C** with three live views on 8 December (`bf49b49`) and triggered a **105 °C** hardware thermal shutdown after 6 h 46 min overnight on 9 December ([`2026-12-09-school-overnight-empty-enclosure/`](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/tree/ca7a06ebc3bdedf8eb1715e63d5bdc49309db7a8/project-camera/experiments/2026-12-09-school-overnight-empty-enclosure)).
- **Browser-dependent system polling**: Polling `/camera-api/system` only while the console page was open meant no temperature curve was recorded before the 09:33 thermal shutdown (`b30de54`).
- **Power supply swap and basic watchdogs alone**: Restored access on 7 December, **but did not stop hangs from recurring** (including the 9 December ~18:40 hang; `BRIEF.md`).

### Open Issues

1. **No auto-start after reboot for camera recorders (and full-reboot recovery unverified)**: Whenever the ROCK reboots or recovers from a hang (as on 9 December ~18:40), all three camera recorders remain stopped until `gecko_rock.py start` is run manually (`BRIEF.md`, [`project-camera/deploy/README.md`](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/blob/ca7a06ebc3bdedf8eb1715e63d5bdc49309db7a8/project-camera/deploy/README.md), [PR #22](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/pull/22)). A supervised full-reboot acceptance test confirming mount order, MongoDB, Node-RED, Tailscale, sensor ingestion continuity, and recorder auto-start together has not yet been completed ([`2026-12-08-server-reliability-report.md`](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/blob/c4d8b69424fb385f6bb7c994d03d53acbb23e96a/docs/handoffs/2026-12-08-server-reliability-report.md)).
2. **Root cause of ROCK hangs remains unknown**: Two light-load dropouts on 5 November (leaving 107 zero bytes), three hangs on 7–8 December, and a further hang around 18:40 on 9 December all occurred without conclusive kernel, OOM, or disk I/O errors (`pstore` empty; `PCIe link training gen1 timeout` on boot is unproven as a cause; [`2026-12-07-rock-debug.md`](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/blob/c4d8b69424fb385f6bb7c994d03d53acbb23e96a/docs/handoffs/2026-12-07-rock-debug.md), `BRIEF.md`).
3. **Thermal cooling requires a heatsink (and airflow)**: The bare RK3399 hit **87–90 °C** under three live views and **105 °C** critical shutdown during unattended three-camera recording (`bf49b49`, [`2026-12-09-school-overnight-empty-enclosure/`](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/tree/ca7a06ebc3bdedf8eb1715e63d5bdc49309db7a8/project-camera/experiments/2026-12-09-school-overnight-empty-enclosure)). Continuous multi-camera operation is not thermally sustainable without hardware cooling.
4. **Docker container log rotation not yet applied**: Both `sd5531-nodered` and MongoDB still use unbounded `json-file` logs; the `20m` × 5 files configuration is saved and parsed but pending live rollout ([`2026-12-08-server-reliability-report.md`](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/blob/c4d8b69424fb385f6bb7c994d03d53acbb23e96a/docs/handoffs/2026-12-08-server-reliability-report.md)).
5. **Backup and alert gaps**: Both scheduled cross-disk backups still reside on the same physical host (no verified off-host copy of the 8 December backup), and receipt of the external recovery alert email remains unconfirmed ([`2026-12-08-server-reliability-report.md`](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/blob/c4d8b69424fb385f6bb7c994d03d53acbb23e96a/docs/handoffs/2026-12-08-server-reliability-report.md)).
6. **Runtime HDD disconnect and ESP32 mDNS untested**: Behaviour if `/mnt/sd5531-data` disconnects mid-run has not been tested ([`project-camera/deploy/README.md`](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/blob/ca7a06ebc3bdedf8eb1715e63d5bdc49309db7a8/project-camera/deploy/README.md)), and mDNS (`.local`) discovery has not been verified on ESP32 sensor nodes ([D016](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/blob/ca7a06ebc3bdedf8eb1715e63d5bdc49309db7a8/docs/DECISIONS.md)).

## 2. Source code

Debian runs Python camera processes directly. Docker runs the shared Node-RED and MongoDB services. ESP32-C3 source is inapplicable to the Server.

| Source | Role |
| --- | --- |
| [`gecko_rock.py`](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/blob/ca7a06ebc3bdedf8eb1715e63d5bdc49309db7a8/project-camera/deploy/gecko_rock.py) | Operator-side deployment. Checks the mount, syncs source by hash, preserves per-camera tuning, starts selected instances and installs or updates only the camera tab with a Node-RED revision check. |
| [`camera-recorder.json`](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/blob/ca7a06ebc3bdedf8eb1715e63d5bdc49309db7a8/project-camera/flows/camera-recorder.json) | Node-RED flow with MongoDB writers, per-camera proxy and Linux host metrics. The metrics branch serves request-time readings and separately samples host telemetry for history. |
| [`camera-console.vue`](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/blob/ca7a06ebc3bdedf8eb1715e63d5bdc49309db7a8/project-camera/flows/camera-console.vue) and [`update_console.py`](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/blob/ca7a06ebc3bdedf8eb1715e63d5bdc49309db7a8/project-camera/deploy/update_console.py) | Console UI embedded in the flow and tool for updating that one template node. |
| [Recorder package](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/blob/ca7a06ebc3bdedf8eb1715e63d5bdc49309db7a8/project-camera/src/recorder/README.md) | Python/FFmpeg recorder and HTTP web service, run directly on Debian per camera. The Server supplies RAM, the recording mount and network reachability. |
| [`preflight.py`](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/blob/ca7a06ebc3bdedf8eb1715e63d5bdc49309db7a8/project-camera/deploy/preflight.py) and [network checker](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/blob/ca7a06ebc3bdedf8eb1715e63d5bdc49309db7a8/project-camera/src/network/README.md) | Read-only checks at different layers. Preflight checks the December service endpoints. The network checker covers the earlier isolated wired profile. |
| [Server maintenance and sensor onboarding, PR #13](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/pull/13) | Dated host and storage configuration, service dependencies, backup and restore procedure, and how to onboard a team flow. The repository snapshot does not include a sanitized production volume export or complete production service configuration. |
| [Hiding flow and deploy tool, PR #18](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/pull/18) | A separate team tab using the shared Node-RED instance and database. Its code and collection conventions are documented with that module. |

Camera source reviewed at [`ca7a06e`](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/tree/ca7a06ebc3bdedf8eb1715e63d5bdc49309db7a8). PRs [#14](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/pull/14) and [#15](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/pull/15) describe the original flow and HDD deployment. PRs [#16](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/pull/16) and [#17](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/pull/17) trace the console and API revisions. [PR #22](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/pull/22) adds preflight.

**Attach after the post-demo merge into `main` — `Server-source.zip`** (proposed filename). Note the merge SHA and include the Server-relevant deploy and preflight scripts, camera flow and console, and approved sanitized Server configuration if available. Exclude the live shared flow backup, data volumes, credential files, database dumps and footage.

**Attach — A5 `images/screens/nodered-flows-list.png`.** Use a sanitized crop of the shared editor's workspace list to show the separate team tabs.

## 3. Circuit diagram and PCB layout

No custom Server PCB is documented. The module uses the ROCK 4C+ board, a SATA hard disk, an external drive connection and commercial networking equipment. Assignment 3 modeled the original cable connections in **EasyEDA Standard Edition 6.5.61**.

| Connection | A3 sheet | December Server |
| --- | --- | --- |
| ROCK network | ROCK RJ45 to an isolated, ordinary eight-port switch with no router uplink | ROCK on the team LAN. The team router connects the camera PoE switch and team clients. Confirm final patching at the rack. |
| Camera power | One mains-fed 48 V injector powered one camera | Three cameras receive PoE from the current switch design. The PoE switch and team router have their own supply path. Verify the switch power rating and physical ports. |
| ROCK power | Mac USB-C supplied 5 V to the ROCK | Separate board supply. A December handoff records a replacement and restored access. The adapter identity and electrical rating are open. |
| Disk data and power | No SATA HDD or disk dock on the sheet. Mac received event files. | SATA mechanical HDD through external USB storage hardware. The maintenance handoff refers to a dock and an earlier unstable USB-A adapter. Confirm the current dock model, connector and supply before drawing the final as-built circuit. |
| Laptop | Hardwired through a USB-C Ethernet dock and part of the power and file-retention chain | A team-LAN client for setup, display and authorized administration. The ROCK receives video and stores media locally. |

**December block diagram**

```text
Mains ── ROCK supply ── USB-C ── ROCK 4C+ ── USB storage dock ── SATA HDD
                                      │                         │
                                  Ethernet                Verify dock power
                                      │
Team clients ── Team LAN ── Team router ── PoE switch ── Ethernet + PoE ── 3 cameras
```

**Attach — A3 `02_EasyEDA_Schematic.png` and `03_Hardware_Wiring_and_Power.png`.** Caption them as the original single-camera prototype. The second image is a wiring illustration.

**Attach — current Server port and power photo, owner to capture.** Show the ROCK power input, Ethernet, both ends of the disk data path, the disk power path, and the router and switch. [A3 attachments](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/blob/ca7a06ebc3bdedf8eb1715e63d5bdc49309db7a8/project-camera/reports/2026-11-06-assignment3-individual/README.md) · [December Server handoff](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/pull/13)

## 4. Software environment

The ROCK 4C+ runs **Debian 12 (Bookworm), ARM64**. The course example assumes Ubuntu. Use a board-compatible Debian image and Debian packages on the host. The MongoDB image tag contains `focal`, which describes its container userspace. [Server configuration and recovery handoff](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/pull/13) · [Docker Engine on Debian](https://docs.docker.com/engine/install/debian/)

| Runtime | Recorded configuration | Persistence |
| --- | --- | --- |
| Host | Debian system microSD, Docker Engine, Python 3.9+, FFmpeg, ffprobe | Host configuration, boot media and approved SSH identity. Camera working segments are temporary in `/dev/shm/`. |
| Node-RED | `sd5531-nodered`, Node-RED 5.0.10 reference, host network, TCP 1880, Docker policy `unless-stopped` | Named volume `sd5531-nodered-data` at `/data`, including flows, settings and corresponding credential configuration. |
| MongoDB | `sd5531-mongo44`, `mongo:4.4.18-focal`, host-loopback TCP 27017, database `sd5531`. Docker restart policy `no`. | `/mnt/sd5531-data/mongodb/db` → `/data/db` and `/mnt/sd5531-data/mongodb/configdb` → `/data/configdb`. The `sd5531-mongo44.service` systemd unit requires the mount and checks its UUID before startup. |
| Camera services | One Python/FFmpeg recorder and one webview per camera. Web ports 8080–8082 on the lab address and optionally the approved Tailscale address. | Per-camera config, ROI and private stream files. MP4 and sidecars under `/mnt/sd5531-data/camera/`. |

### Build order for a spare ROCK or approved rebuild

1. Prepare the Debian boot image on microSD and confirm `aarch64` on boot. Configure the team LAN through the assigned Ethernet address or router reservation. Verify the host clock, name resolution and SSH host identity.
2. Install Docker Engine for Debian ARM64 and the recorder host tools with `sudo apt install python3 ffmpeg`. Restore or prepare the ext4 HDD and mount it at `/mnt/sd5531-data` by verified UUID. Confirm a separate writable filesystem before setting output paths or database volumes.
3. Restore the approved MongoDB data or use a fresh test database on a clean test disk. Use the documented 4.4.18 build and bind mounts above. Bind MongoDB to host loopback. Restore the guarded systemd unit and verify its mount and UUID checks before enabling it. Get the exact image ID, unit and approved data backup from the owner for a faithful rebuild.
4. Restore the Node-RED data volume to the verified image with host networking so the loopback MongoDB endpoint works. Use distinct ports, volumes and a test disk when rehearsing beside production. Install or restore `@flowfuse/node-red-dashboard` (1.37.0 reference) and `node-red-contrib-mongodb4` (3.4.0 reference). Keep the shared Dashboard base at `/dashboard`. Give each team its own workspace, Dashboard page path and receiver.
5. Import the [camera export](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/blob/ca7a06ebc3bdedf8eb1715e63d5bdc49309db7a8/project-camera/flows/camera-recorder.json) into a test editor via **Menu → Import**, select the target Dashboard base and theme, populate the tab's `CAMERAS` JSON bases, and select the local MongoDB client and `sd5531` database. Use the approved team-tab update path on a shared installation. Back up the existing flows first and compare node IDs and content after import. [Flow setup](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/blob/ca7a06ebc3bdedf8eb1715e63d5bdc49309db7a8/project-camera/flows/README.md) · [Deployment guide](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/blob/ca7a06ebc3bdedf8eb1715e63d5bdc49309db7a8/project-camera/deploy/README.md)
6. Verify MongoDB connectivity from Node-RED's namespace, then test one insert and read it back in an isolated fixture or team-approved test collection. Verify the Dashboard, three recorder endpoints and HDD mount separately.

**Attach — A5 `images/screens/nodered-flows-list.png` or `video/V4-server-poster.png`.** Add the Server owner's sanitized container, image, volume and mount inventory. The production image IDs are open in the handoff.

## 5. 3D models

None

## 6. Fabrication and calibration

The Server is assembled from commercial components. Preserve the original production drive and service data during a rebuild.

| Component | Quantity | Source and compatibility |
| --- | --- | --- |
| Radxa ROCK 4C+ | 1 | Team 02 stock or a [Radxa distributor](https://radxa.com/distributors/). Verify the board variant before preparing the image. |
| microSD and USB-C supply | 1 each | Team stock or an electronics supplier. Use reliable boot media and match the board's supply requirements. Radxa recommends its PD30W unit. Confirm the actual installed supply and cable. [Radxa preparation guide](https://docs.radxa.com/en/rock4/rock4c%2B/getting-started/before-start) |
| SATA mechanical HDD and external dock/adapter | 1 each | Reuse the team unit or source a compatible drive and powered dock from the lab's computer supplier. The deployment code refers to a nominal 2 TB disk. The server handoff reports an approximately 1.8 TiB ext4 filesystem. Check drive label, form factor, power and USB interface before replacement. [Server disk handoff](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/pull/13) |
| PoE switch, team router, patch leads | 1 switch, 1 router, host/uplink and camera leads | Team network equipment or lab-approved supplier. Check PoE compatibility, total power and the port map. |
| Mounting and cooling | As needed | Use a ventilated mount and a board-compatible heatsink from the lab or an electronics supplier. Confirm the installed cooling and airflow. |

1. With power off, mount the board and disk securely with open airflow and supported cables. Connect the storage dock, separate ROCK supply and team LAN. Attach the PoE switch and camera drops to the agreed ports.
2. Boot Debian and compare the disk's label, filesystem UUID and mounted source with the Server inventory. Check for a separate writable ext4 filesystem and verify camera directories are writable by the recorder account. Confirm both MongoDB bind mounts point to that disk.
3. Verify host time against the team's reference and check the display time zone. Compare a known event across the camera overlay, ROCK time and MongoDB date fields.
4. Observe idle and three-camera operating temperatures, disk space and load after warm-up. Preflight flags a CPU reading at or above 85 °C. The overnight experiment ended at a thermal shutdown, so inspect cooling before an unattended run. [Preflight source](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/blob/ca7a06ebc3bdedf8eb1715e63d5bdc49309db7a8/project-camera/deploy/preflight.py) · [Overnight experiment](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/blob/ca7a06ebc3bdedf8eb1715e63d5bdc49309db7a8/project-camera/experiments/2026-12-09-school-overnight-empty-enclosure/README.md)
5. Verify persistence on an approved or test board by comparing the recording mount, Node-RED volume and MongoDB rows before and after a maintenance-window reboot. Check fresh samples from each team and restart camera processes if needed. Keep separate evidence for reachability, retained files and new writes.

**Attach — current ROCK, HDD and power photo, owner to capture.** Show the board, ventilated mount, dock and plug paths. Remove addresses or asset stickers as needed.

**Attach — A3 `26_Photo_setup_side_view.jpg` from Confluence.** Caption this as the earlier bench build. **Attach — A5 `video/V4-server-poster.png`** for the existing software view. [A3 attachment manifest](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/blob/ca7a06ebc3bdedf8eb1715e63d5bdc49309db7a8/project-camera/reports/2026-11-06-assignment3-individual/README.md)

## 7. Communication protocols

| Connection | Contract |
| --- | --- |
| Laptop to ROCK | SSH TCP 22 for authorized deployment and maintenance, verified host key. Optional authorized Tailscale access extends reachability to the ROCK. It does not replace the team LAN's camera links. |
| Cameras to recorder processes | The ROCK initiates RTSP/TCP to each camera on 554, using main H.264 for saved video and substream H.264 for detection and preview. It uses ONVIF/SOAP at `http://<CAMERA_IP>:8899/onvif/device_service` for clock management. DVRIP TCP 34567 is a vendor camera management port for camera settings where enabled. Use it from the private bench LAN. [Stream probe](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/blob/ca7a06ebc3bdedf8eb1715e63d5bdc49309db7a8/project-camera/experiments/2026-11-05-home-stream-probe/README.md) · [Vendor network settings](https://www.xiongmaitech.com/en/index.php/service/problem_info/139/34) |
| Browser to Node-RED | HTTP TCP 1880. Dashboard at `/dashboard`, cameras at `/dashboard/camera`. Per-camera JSON requests go through `/camera-api`. Webview media uses direct HTTP on 8080–8082. Serve the console and media over compatible schemes for browser playback. |
| Node-RED to MongoDB | MongoDB wire protocol, host loopback TCP 27017, `directConnection=true`, DB `sd5531`. The dated deployment has Node-RED on host networking, so its loopback reaches the host's MongoDB listener. Other LAN clients send data to their agreed Node-RED flow. |
| Team sensors to Node-RED | Per-team ingress. For example the thermal client sends WebSocket JSON to `ws://<ROCK_IP>:1880/thermal`. A different team can use an agreed new WebSocket listener path or have Node-RED dial an existing device's WebSocket service. mDNS names depend on local device and runtime resolution. [Sensor onboarding](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/pull/13) |

### HTTP/JSON integration

Set the client base to `http://<ROCK_IP>:1880`. GET `/camera-api/cameras` returns an array of `{id,name,configured,base}` entries. The IDs are `camera01`, `camera02` and `camera03`. Their direct webview ports are 8080, 8081 and 8082.

| Method | Node-RED path | Contract |
| --- | --- | --- |
| GET | `/camera-api/system` | `{t,cpu_percent,cores,load,temp_c,temp_throttle_c,temp_critical_c,mem_percent}`. `t` is Unix **milliseconds**, percent is 0–100, load is the 1/5/15-minute array and temperatures are °C. Unavailable metrics are null. On Linux the sampler uses two CPU counter samples and reads procfs and the CPU thermal zone. Returns 503 with `{error}` when all metrics are unavailable. |
| GET | `/camera-api/<camera>/status` | `{board_time,recorder}`. Time fields are Unix **seconds**. A null or stale recorder snapshot can accompany HTTP 200. Check age from `recorder.t` (0 to less than 5 s) and process flags before using it. |
| GET | `/camera-api/<camera>/events`, `/camera-api/<camera>/scenes` | Arrays of event metadata or scene markers. Events include current `on_board`; scenes contain `t` (Unix seconds) and `global_share` (0–1). |
| GET | `/camera-api/<camera>/summary` | `{recorder:{running,fresh,since,pid},disk:{path,free_bytes,total_bytes,clips},database:{events_synced,live_written}}`. Acknowledgement counters can reset with flow context and do not establish recorder freshness. |
| POST | `/camera-api/<camera>/roi` | JSON `{"points":[[0.1,0.2],[0.8,0.2],[0.8,0.9]]}` for a normalized polygon of 3–12 vertices (top left origin). Null clears it. Returns saved points. |
| POST | `/camera-api/<camera>/recorder` | JSON `{"action":"start"}` or `{"action":"stop"}`. Returns `{running,changed,message}`. Stop may take up to 30 s while the recorder attempts to finalize an open clip. |

The four camera GET operations and two POST operations forward to the same names under `/api/` on the selected direct recorder. Board metrics and camera discovery are local to Node-RED. Controls use JSON with a maximum body size of 4096 bytes at the recorder. The shared proxy sends JSON with `Cache-Control: no-store`. Unknown camera/route yields 404, missing base 503, and unavailable or invalid upstream JSON 502. Invalid control body gives 400 and recorder process failure 409. Timeouts are 4 seconds ordinarily and 35 seconds for recorder control. Read summary if the outcome of a control call is uncertain. Keep unauthenticated controls on the approved team network.

Read live images at `http://<ROCK_IP>:<WEBVIEW_PORT>/live.mjpg` (multipart MJPEG), single pictures at `/snapshot.jpg` (JPEG) and MP4 at `/clips/<filename>.mp4` (single-range HTTP playback). The recorder's direct summary lacks the database object.

### Cross-team writes

Send JSON over the team's agreed connection. For a new sensor, agree on the device ID, message sequence, optional boot ID, field types and units, route, collection and time semantics. A Node-RED JSON/Function branch validates the message and adds `received_at: new Date()` before writing to the assigned team collection. Configure a `mongodb4` node for database `sd5531`, collection mode and `insertOne`, passing `msg.payload = [document]`. Check the returned `acknowledged` and `insertedId` with a read-back. If an independently designed flow needs retry deduplication, agree on its upsert key and index with the owner first.

For example, the thermal module uses `thermal_frames` for sensor frames, and Hiding's own tab uses collections such as `hiding_sensor_data` and `hiding_events`. Each owns its API and data contract. For a new team, keep the Node-RED tab and page paths separate and reuse the established local MongoDB client or its verified connection settings. [Cross-team guide, PR #13](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/pull/13) · [Hiding example, PR #18](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/pull/18) · [Camera flow](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/blob/ca7a06ebc3bdedf8eb1715e63d5bdc49309db7a8/project-camera/flows/camera-recorder.json)

**Attach — A5 `images/screens/hiding-history.png`.** Caption as a separate team's history view backed by the shared database.

## 8. MongoDB data specifications

MongoDB 4.4.18 serves database `sd5531` to Node-RED from the ROCK. Its data and configuration volumes are on the HDD. Video files remain in the camera output directories. Node-RED's write acknowledgement counters are in flow context. A restarted flow can reset the counters while prior database rows persist. [D016](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/blob/ca7a06ebc3bdedf8eb1715e63d5bdc49309db7a8/docs/DECISIONS.md) · [Disk and MongoDB handoff](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/pull/13) · [Camera flow](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/blob/ca7a06ebc3bdedf8eb1715e63d5bdc49309db7a8/project-camera/flows/camera-recorder.json)

### Server telemetry · `camera_system`

The camera tab samples the Node-RED host every 60 seconds and inserts a row through `mongodb4 insertOne` whenever at least one metric is available and the flow is outside database backoff. The sampler can run without a browser open. GET `/camera-api/system` samples on demand and does not insert a history row. A write error pauses camera-event, live and system writes for about 30 seconds. Unsampled or unsaved host readings leave gaps. This collection has no upsert key or camera ID.

| Field | BSON type | Unit and meaning |
| --- | --- | --- |
| `_id` | ObjectId | MongoDB-generated identity. |
| `received_at` | Date | Node-RED sample time in UTC. |
| `cpu_percent` | Number or null | Aggregate non-idle CPU share, percent, from two samples about 0.5 s apart. |
| `cores` | Integer-valued Number or null | Number of reported logical CPU counters. |
| `load` | Array of three Numbers or null | 1-, 5- and 15-minute load averages in that order. |
| `temp_c` | Number or null | CPU thermal zone reading in °C. Falls back to thermal zone 0 when a named CPU zone is absent. |
| `temp_throttle_c` | Number or null | Highest reported passive trip below the critical trip, or highest passive trip when no critical trip is available, in °C. |
| `temp_critical_c` | Number or null | Lowest reported critical trip, in °C. |
| `mem_percent` | Number or null | `(MemTotal - MemAvailable) / MemTotal × 100` on Linux. |

Synthetic Mongo shell document omitting `_id`:

```javascript
{
  received_at: ISODate("2026-12-09T12:20:00Z"),
  cpu_percent: 31.4, cores: 6, load: [0.82, 0.76, 0.65],
  temp_c: 67.4, temp_throttle_c: 100, temp_critical_c: 105, mem_percent: 28.2
}
```

### Other shared collections

| Collection | Owner and data shape | Write schedule and key |
| --- | --- | --- |
| `camera_events` | IP cam. Event and camera IDs, motion and clip time windows in Unix seconds, BSON Dates `first_motion_at` and `synced_at`, duration, MP4 basename, hash, availability and optional play URL. [IP cam schema and example](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/blob/fd4c19fac637fb9a9b336e564b6987a9db399e0d/project-camera/reports/2026-12-15-assignment6-technical-docs/ip-cam/08-mongodb-data.md) | Polls every 15 seconds and upserts changed events by scalar `event_id`. |
| `camera_live` | IP cam. ID, board and receive BSON Dates, state flags, normalized target position and change ratios. [IP cam schema and example](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/blob/fd4c19fac637fb9a9b336e564b6987a9db399e0d/project-camera/reports/2026-12-15-assignment6-technical-docs/ip-cam/08-mongodb-data.md) | Append on successful eligible per-camera status poll. The flow has a 1 s timer and a 1.5 s per-camera request gate. |
| `thermal_frames` | Thermal module, documented in PR #13. Device/frame IDs, sensor pixels and receive time. The history branch converts a valid capture epoch to a BSON Date. [Thermal handoff](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/pull/13) | The documented history writer inserts validated frames. Cadence depends on the thermal publisher and flow, and belongs to the thermal module's contract. |
| `hiding_sensor_data`, `hiding_events`, `hiding_weights`, `hiding_settings` | Hiding module. Sensor payload plus receive Date; typed event plus Date; weight in grams with Date and source; current range configuration at `_id:"healthy_ranges"` with update Date. [Hiding schema and flow](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/pull/18) | Sensor-arrival or user/device-event driven. Weights use `at` as upsert key. Per-module writer owns event updates. |
| `leds_button` and other team collections | Respective team flow. Use the agreed contract for fields, units and time semantics. [Sensor onboarding](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/pull/13) | Collection-specific cadence and key. |

The Server owns storage and access to the shared database. Each contributing team owns its data schema and index needs. The camera flow defines no custom indexes. MongoDB adds its normal `_id` indexes. Consider `{received_at:-1}` for server telemetry after checking production query patterns and existing indexes. The Hiding flow explicitly requests ascending indexes on `hiding_sensor_data.received_at`, `hiding_events.at` and unique `hiding_weights.at`. Ask the respective owners to verify deployed indexes and retention. A new team should keep its own namespace and verify its index and upsert design with representative messages.

**Attach — A5 `video/V3-mongodb-poster.png`.** Add a sanitized capture of a `camera_system` document and the actual index inventory from the owner.

## 9. Unit and integration tests

### Local or spare-board checks

From the repository root, with Python, FFmpeg and ffprobe installed:

```sh
python3 -m unittest discover -s project-camera/deploy -p 'test_*.py'
python3 -m unittest discover -s project-camera/src/network -p 'test_*.py'
python3 -m unittest project-camera/src/recorder/test_recorder.py project-camera/src/recorder/test_tracker.py
python3 -m unittest discover -s project-camera/src/recorder -p 'test_webview.py'
```

The deployment suites exercise configuration merging and per-camera placement, console/export consistency and simulated preflight success or failures. Recorder suites cover event timing, synthetic decoding/assembly, tracking and API behavior. The network suite covers the isolated wired-profile checker. [Deploy tests](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/blob/ca7a06ebc3bdedf8eb1715e63d5bdc49309db7a8/project-camera/deploy/test_gecko_rock.py) · [Preflight tests](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/blob/ca7a06ebc3bdedf8eb1715e63d5bdc49309db7a8/project-camera/deploy/test_preflight.py) · [Recorder test directory](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/blob/ca7a06ebc3bdedf8eb1715e63d5bdc49309db7a8/project-camera/src/recorder/README.md) · [Network tests](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/blob/ca7a06ebc3bdedf8eb1715e63d5bdc49309db7a8/project-camera/src/network/test_check_network.py)

For wiring and database integration, mount an isolated test disk and start the test Node-RED and MongoDB services. Verify these checks in order.

1. `findmnt --mountpoint /mnt/sd5531-data` shows the expected source, filesystem and writable mount. Docker inspection shows the intended Node-RED and MongoDB volumes, and the guarded database service requires the verified mount.
2. Node-RED loads the Dashboard and can reach MongoDB from its own runtime. Ingest one mock sensor frame into an assigned test collection. Check acknowledgement, then retrieve the exact document by ObjectId. If testing a camera event, query the expected `event_id` instead.
3. Run synthetic/mocked camera status and clip responses through the camera tab. Verify correct camera IDs, event idempotency across repeated polls, link removal when the clip leaves, and fresh live and host rows. Simulate a database failure and recovery only on the fixture. [Flow verification](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/blob/ca7a06ebc3bdedf8eb1715e63d5bdc49309db7a8/project-camera/flows/README.md)
4. Rehearse backup restore on separate volumes and with Node-RED in safe mode. Compare collection counts and representative documents and verify Node-RED starts against the restored volume. The 8 December handoff documents an isolated restore and safe-mode startup. Production acquisition after a cold boot is a separate acceptance step. [Server recovery evidence](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/pull/13)

### Demo preflight and end-to-end proof

The owner runs `python3 project-camera/deploy/preflight.py` from the lab LAN. This stock script uses the project ROCK target recorded in the source. Use an owner-configured local copy for another test host. It checks reachability, console HTTP status, CPU below 85 °C, all three recorder states younger than 5 seconds, running detector/segmenter flags, gecko mode, at least 500 MiB free and advancing acknowledged live writes. Exit 0 covers all applicable checks. Inspect N/A rows separately, and verify mount identity separately because disk free space alone does not identify the mounted filesystem. [Preflight source](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/blob/ca7a06ebc3bdedf8eb1715e63d5bdc49309db7a8/project-camera/deploy/preflight.py) · [PR #22 verification](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/pull/22)

For an owner-approved hand-trigger test, start from fresh recorder status, let the buffer fill and note the test start time. Simulate gecko motion with a hand inside the ROI, then hold it still through the configured close window. Confirm the MP4 and matching sidecar on the mounted HDD and a working browser clip. After an event poll, query the exact event and recent samples in the approved Mongo shell session on the ROCK. Replace the event ID with the actual filename stem.

```javascript
use sd5531
db.camera_events.findOne({event_id: "<EVENT_ID>", camera_id: "camera01"})
db.camera_live.find({camera_id: "camera01"}).sort({received_at: -1}).limit(3)
db.camera_system.find({}).sort({received_at: -1}).limit(1)
```

For overnight acceptance, record the verified mount, free space, per-camera progress, CPU temperatures, start/stop times and lighting transitions. Compare the saved MP4 count with scene markers and fresh database rows over the same interval. The 9 December empty-enclosure test recorded zero false clips across three cameras over 6 h 46 min. The CPU reached 105 °C and shut the board down. The test preceded per-minute database telemetry and therefore cannot establish the temperature trajectory. Confirm cooling and reboot recovery before claiming unattended Server operation. [Overnight experiment](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/blob/ca7a06ebc3bdedf8eb1715e63d5bdc49309db7a8/project-camera/experiments/2026-12-09-school-overnight-empty-enclosure/README.md)

The PR #22 read-only hardware run obtained console and advancing-write results but failed the recorder freshness checks. Capture the actual successful run and post-reboot status separately. A full acceptance run should verify fresh sensor records and playable new camera clips after restart, along with retained files, mount identity and both application services.

**Attach — A5 `video/V4-server.mp4` and `video/V3-mongodb.mp4`, or sanitized stills using their poster files.** Add the successful preflight, mount identity with the UUID redacted, and one matching event/clip verification from the owner.
