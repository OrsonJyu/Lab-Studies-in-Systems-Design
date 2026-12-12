---
id: report-2026-12-18-assignment7-facts
type: report
date: 2026-12-09
aliases: [Assignment 7, individual reflection, fact sheet, 个人反思, 事实清单]
related: [report-2026-11-06-assignment3-individual, ws-preroll-recording, ws-hiding-history, D016]
---

# Assignment 7 individual reflection — fact sheet (ZHU Kecheng, Team 02)

Compiled 2026-12-09 (Hong Kong) from the repository at `ca7a06e` (branch `code/console-v2`), other branches on `origin`, and the Assignment 5 brief. It backs [draft.md](draft.md). Every line names its source. It records only what the sources show: no feelings, opinions or previous experience (those are the owner's, see the questions in the draft).

**Source key.** Short SHA = commit; `PR #n` = GitHub pull request; `exp/…` = `project-camera/experiments/…/README.md`; `D0xx` = `docs/DECISIONS.md`; `pageId=` = Confluence page on www.designandmake.org; **A5 BRIEF** = `outcomes/assignment5-presentation-assets/BRIEF.md` in the owner's file library; **A5 NOTES** = `README.md` in the same folder; **A5 SCRIPT** = `script/speaker-script.md` there; **TASK** = the coordinator's Assignment 7 task brief (9 Dec). `thermal:` = branch `origin/code/thermal-handoff-2026-12-03`; `hiding:` = branch `origin/code/hiding-history`.

## 1. The assignment

| Fact | Source |
| --- | --- |
| Individual reflection on the final project, three headings: Contribution, Collaborative experience, Lessons learned; at most 1000 words. | TASK |
| Due end of 18 Dec 2026; worth 15%. | TASK |
| Only links to www.designandmake.org pages (team space or individual space) count; GitHub, Figma and video sites do not count for team-made artifacts. | TASK |

## 2. The owner's own work

### 2.1 Camera module, in order

| Date | Fact | Source |
| --- | --- | --- |
| 23 Oct | Hardware set to ROCK 4C+ with a SATA hard disk, replacing the earlier ROCK 5C / SSD / cloud proposals. | D002 |
| 30 Oct | Home: first real camera clip on the ROCK (about 60 s, fully decoded) on the system microSD; Mac live preview confirmed. | `exp/2026-10-30-home-camera-recording`, `exp/2026-10-30-home-live-preview`, PR #1, D011, D012 |
| 30 Oct | School: campus 802.1X refused sharing; laptop hotspot, iPhone hotspot and the ROCK's own access point tried; settled on a wired preview; a 60 s board clip saved later that day. | `exp/2026-10-30-school-network-preview`, `exp/2026-10-30-school-camera-recording`, PR #2, D013 |
| 5 Nov | One wired network setup for home and school (independent switch, Mac Wi-Fi for Internet only), after an SD-card recovery. | D014, `exp/2026-11-05-home-wired-recovery`, PR #3 |
| 5 Nov | Stream probe: main 2560×1440 and sub 800×448 at 20 fps, keyframe every 2 s; camera announces ONVIF motion events but has no recording/playback service; sub-stream decoding about 3.6% of 6 cores. | `exp/2026-11-05-home-stream-probe`, PR #4 |
| 5 Nov | Latency: capture to ROCK about 0.23 s (median); in 4 readable cold-start trials (simulating "start recording only after the trigger"), the first decodable frame came 0.36–0.41 s after start (about 0.4 s), before any detection delay, so a rolling buffer is needed. | `exp/2026-11-05-home-latency`, PR #4 |
| 5 Nov | Recorder 0.1–0.3 (Python standard library + FFmpeg): rolling 2 s segments, manual trigger, frame-difference motion detection, LAN web page with timeline. Manual trigger kept 5.0–5.6 s before the trigger; hand test kept 3.7–4.65 s before the hand appeared, detection latency 0.45–0.65 s. | PR #5, `exp/2026-11-05-home-recorder-manual-trigger`, `exp/2026-11-05-home-motion-hand-test` |
| 5 Nov | Camera clock set from the ROCK over ONVIF (was about 28 days slow; 0.3 s after). The camera loses manual time on power loss. | PR #7, `exp/2026-11-05-home-camera-clock-set`, `exp/2026-11-05-school-recorder-first-run` |
| 5 Nov | First school run: about 2.5 h, 86 complete events, mostly environment false triggers. | PR #8, `exp/2026-11-05-school-recorder-first-run` |
| 5 Nov | Detection zone and environment-change rule (≥30% of the frame changing at once is not recorded); gecko tracker; trigger changed to "record only when the tracked gecko moves". Three rounds on site: rounds 1 and 2 each recorded 2–3 false hand clips (pixel shimmer, then shadows); round 3 recorded 3 clips, all lizard movement, and nothing for 8 s of hand in the zone. Colour tracking boxed the whole lizard in 5 of 6 moments. | PR #10, PR #11, `exp/2026-11-05-school-gecko-trigger`, `exp/2026-11-05-school-gecko-tracker-colour` |
| 9 Dec | Tracker learns the background while things move: background built in about 3 s; rebuilt in about 3 s after a simulated night switch. | `d97a204`, `exp/2026-12-09-tracker-background-learning` |
| 9 Dec | Overnight, empty enclosure, three cameras, 02:47–09:33 (6 h 46 min): 0 clips saved; background rebuilt in 3–4 s after dawn and lights-on; the old change rule would have fired 132 times. No gecko was in the enclosure, so night detection of a gecko is untested. | `d79e17d`, `exp/2026-12-09-school-overnight-empty-enclosure` |
| 9 Dec | LED-strip flicker fix in detection (vertical 1:2:1 smoothing): two band-only clips no longer trigger, the hand clip still triggers, 8 earlier gecko/toy clips still trigger; about 3% of the bands remain. Tested only in offline replay on a Mac with main-stream clips, not yet on the ROCK or the sub stream; works for this band spacing (about 2.25 rows) and weakens if the bands get wider. 80 unit tests pass. | PR #20, `exp/2026-12-09-flicker-bands` |
| 12 Dec | Real gecko, daylight: CAM01 event `20261212-130652-8f679b`, first motion 13:06:52 HKT, 4.151 s kept before the motion; a normal recording. Daylight only: a real gecko at night is still untested. | A6 page "IP Camera Module - Team02", section 9 "Recorded hardware evidence"; coordinator task `task_1d7fbd7782a3` (owner-approved, 12 Dec) |
| 30 Oct–9 Dec | 21 camera experiment records, each in its own dated folder with method, result and limits. 20 of them list SHA-256 checksums for their evidence files (in the README or `manifest.json`); the overnight empty-enclosure record has none, because its logs stayed on the ROCK. | `project-camera/experiments/README.md`, each folder |

### 2.2 Deployment on the shared ROCK, Node-RED and MongoDB

| Date | Fact | Source |
| --- | --- | --- |
| 21 Nov | Node-RED / MongoDB integration proposal written (plan only at that time). | `103bfe5`, `docs/guides/NODE_RED_MONGODB_INTEGRATION_GUIDE.md` |
| 4 Dec | Final deployment announced in class: Node-RED (port 1880) and MongoDB 4.4.18 (database `sd5531`) both on the ROCK 4C+, mDNS discovery. | D016 |
| 4 Dec | Camera Node-RED flow live on the ROCK; 192 event records written to `sd5531.camera_events`. | PR #14, `db27b99` |
| 4 Dec | One-command deploy `gecko_rock.py`: recorder on the ROCK, clips on the 2 TB hard disk (refuses to run if the disk is not mounted), clocks set, only the camera's Node-RED nodes updated after a backup of all flows. First field run 19:37: 217/217 events synced, `camera_live` written every second, a 12 s gecko clip recorded at 19:40. | PR #15, `cc7add3`, `0d1a80d`, `326fca6` |
| 4 Dec | Node-RED Dashboard camera console, then console v2 (three-camera layout, start/stop). CHANGELOG credits the console UI to Fable 5.2 and the `/camera-api` proxy to Codex, directed by the owner. | PR #16, PR #17, `1739a49`, `8bce644`, `CHANGELOG.md` |
| 4 Dec | Team front-end design guide for all Dashboard pages on the shared ROCK (eight principles; colour only for state; confirmation only for irreversible actions). | `cd52d3a` (on `main`), `docs/guides/FRONTEND_DESIGN_GUIDE.md` |
| 7 Dec | camera02 runs its own recorder on the same ROCK (port 8081); two cameras together: load about 1.1, CPU 66 °C. | `40d6ec3`, `project-camera/deploy/README.md` |
| 8 Dec | Recorder pages reachable over Tailscale; CPU/load/temperature strip in the console. | `ad0cf53`, `bf49b49` |
| 9 Dec | Board temperature and load written to `sd5531.camera_system` every minute, after the thermal shutdown. | `b30de54` |
| 9 Dec | Console layout fixes; read-only demo preflight for the A5 live demo. | PR #19, PR #21, PR #22 |
| 9 Dec | Three cameras (camera01–03) recording on the shared ROCK. | `exp/2026-12-09-school-overnight-empty-enclosure` |
| — | Who installed Docker, Node-RED and MongoDB on the ROCK is not recorded in the repository. A5 BRIEF lists "server framework (ROCK 4C+ + hard disk, Docker with Node-RED and MongoDB)" as the teammates' presentation part, and teammate docs record the MongoDB container cutover to the external disk on 3 Dec (see 3.1). **The owner confirmed (batch 3) that teammates installed the stack; the owner debugged it and helped each team connect and get its data in** (see 7). | A5 BRIEF, thermal: `project-thermal/AGENTS.md`, owner batch 3 |

### 2.3 Repository and project standards

| Date | Fact | Source |
| --- | --- | --- |
| 26 Oct | Private repository created as the project archive; v1.0.0 baseline. | `0ca6131`, `46e64f3`, D008 |
| 29 Oct | Git + Markdown memory guide and branch rules adopted; originals editable only with explicit approval. | D009, D010 |
| 19 Nov | project-standards 1.3.0 adopted (hardware, software modules); file library sorted and indexed. | `4ee1f42`, `7c7164c` |
| to 9 Dec | 22 pull requests: 21 opened from the owner's account, 1 by teammate account `1nsight64` (PR #13). | `gh pr list --state all` |
| to 9 Dec | Commit authors: owner (MracosZHU / Kecheng Zhu) about 113, Orca checkpoints 60, teammate Myt3ra 6. Many owner commits carry a `Co-Authored-By: Claude` line; CHANGELOG and commit bodies credit Codex and Fable 5.2 for parts of the console and Hiding code. | `git log --all` |

### 2.4 Coursework deliverables

| Date | Fact | Source |
| --- | --- | --- |
| 5 Nov | A3 individual page "Video Recording Module: PoE IP Camera + ROCK 4C+ Event Recorder — ZHU Kecheng" in the Team 02 Confluence space (pageId=318019639), with EasyEDA schematic, code, test images and videos; link added to the team page "Submission: Assignment 3 - SD5531_2026_S1_Team02". | `docs/STATUS.md`, `project-camera/reports/2026-11-06-assignment3-individual/README.md` |
| 6 Nov | A3 final presentation: Figma "Final PPT" re-paced (agenda, section dividers, page numbers, progress bar); IP camera speaker script in English and Chinese. | `project-camera/reports/2026-11-06-assignment3-presentation/README.md`, `7f71484`, `132342c` |
| 9 Dec (plan) | A5: owner presents the camera part (about 9 min, 14 slides, items 1a–1f); teammates present server framework, thermal camera and wiring (about 6 min). Slides and videos due Fri 11 Dec 14:30; live demo Sat 12 Dec. Not yet delivered on 9 Dec. | A5 BRIEF, A5 SCRIPT |

## 3. Work with teammates

### 3.1 YANG Haolin (GitHub `Myt3ra` / `1nsight64`)

| Date | Fact | Source |
| --- | --- | --- |
| 19 Nov | Team report ("our 19 November report" in YANG Haolin's 8 Dec report) showing the ROCK receiving, displaying and storing thermal data without a MacBook (pageId=318020838). Its author is not recorded in the repository. | thermal: `docs/handoffs/2026-12-08-server-reliability-report.md` |
| 3 Dec | Thermal module: MLX90642 32×24 sensor, ESP32-C3 sends frames over WebSocket to Node-RED on the ROCK; MongoDB 4.4.18 container moved onto the 2 TB external disk, 1,654 earlier test documents archived. | PR #13, `d22e16e`, thermal: `project-thermal/README.md`, `project-thermal/AGENTS.md` |
| 7 Dec | Sensor onboarding guide for other teams: each team owns its firmware, flow and page; Team02 merges and deploys on the ROCK; each team gets its own Dashboard 2.0 page. | thermal: `docs/guides/SENSOR_ONBOARDING.md` (`cbe8e92`, author Myt3ra) |
| 7 Dec | ROCK outage handoff: operation returned after a power supply change; sysstat per-minute sampling and time sync checked; root cause not found. | thermal: `docs/handoffs/2026-12-07-rock-debug.md`, `c281f4b` |
| 8 Dec | Server reliability report: 04:00 backup, isolated restore of 112,022 MongoDB documents, Node-RED restore in safe mode, Tailscale interruption 12:36–12:41 analysed. Contributor line: YANG Haolin. The report draws on "the team's 7–8 December terminal records" and describes the set-up as "we" or "the operator", so it does not show who personally set up the backups and monitoring. | thermal: `docs/handoffs/2026-12-08-server-reliability-report.md`, `c4d8b69` |
| 8 Dec | Same report states the split: "Kecheng owns camera recording, retention and automatic startup checks. The server team will coordinate the storage check." | same |

### 3.2 Other teammates

| Fact | Source |
| --- | --- |
| A3 presentation order: IP Camera → Thermal Sensor → Thermal Data Communication → Placement → System & Next Steps. | `project-camera/reports/2026-11-06-assignment3-presentation/README.md` |
| Team members and roles, as stated by the owner: Haolin Yang (the YANG Haolin of 3.1) — server stack (ROCK, Docker, Node-RED, MongoDB) and, with Eric James Liu, the thermal camera; Yichen Zhang — wiring, cable routing and hardware accessories, plus communication between teams; Eric James Liu — thermal camera, with Haolin Yang. Not otherwise recorded in the repository. | owner batch 3 (see 7) |

## 4. Work with other teams

| Date | Fact | Source |
| --- | --- | --- |
| Sept (undated draft) | Cross-team plan draft: what to exchange with P1 facilities, P3 hiding, P4 basking, P5 water, P6 & 7 environment, P9 feeding; four steps (align needs, confirm layout, joint trial, integrate). Author not recorded. | `project-camera/references/Gecko_各组合作计划.pdf`, `provenance/source-manifest.json` |
| Sept | Tutorial discussion: Node-RED as the hub; agree views and cabling with the enclosure group. AI minutes, not confirmed by the instructor. | `project-camera/references/Tutorial/MEETING_MINUTES_CN(1).md` |
| A5 | Assignment 5 requirement 4: all teams' flows on one Node-RED; teams told to "work with Team02 on this". | TASK, A5 BRIEF |
| 6–7 Dec | Classmates reported they could not reach Node-RED. | thermal: `docs/HISTORY.md` |
| 9 Dec | Not used in the draft (owner, 12 Dec). Hiding team: heater master switch (off / maintain range / heat to a target) and history page (calibration, climate, heating, weigh-ins, CSV export) added to their Node-RED tab; deployed changing only the Hiding tab, with a read-back check that other teams' nodes were unchanged; no ESP32 firmware changed. Heater pad found switching about once a second near its threshold; passed on to the Hiding group. Bounds 20–35 °C confirmed by the owner. PR still open. | PR #18, hiding: `docs/workstreams/active/ws-hiding-history.md`, `project-hiding/README.md` |
| 9 Dec | LED-strip flicker: rolling bands on camera01 in low light were recorded as gecko motion (19:15:45 and 19:29:08). Bands only at mid brightness → Team 07's visled board, 12-bit PWM at 1 kHz. Camera anti-flicker removed the bands but over-exposed the night picture (rejected). Team 07 raised the PWM to 19 kHz with the same duty cycle; the 20:29:29 night clip, recorded after the change, shows no bands. | A5 NOTES, PR #20, `exp/2026-12-09-flicker-bands` |

## 5. Problems along the way

| Date | Problem | Source |
| --- | --- | --- |
| 30 Oct | Campus network (802.1X) refused sharing; several hotspot set-ups tried before going wired. | D013 |
| 5 Nov | Home SD card: wired network did not auto-start, pending ext4 recovery; fixed. | `exp/2026-11-05-home-wired-recovery` |
| 5 Nov | Board stopped twice at school under light load (about 12:15 and 18:30), back after re-plugging power; power suspected, not proven. | `docs/STATUS.md`, `exp/2026-11-05-school-recorder-first-run` |
| Nov→Dec | Network moved from the independent switch (November tests) to the team router (December deployment). | thermal: `docs/STATUS.md` |
| 6–8 Dec | Node-RED unreachable for classmates (6–7 Dec); ROCK hung three times (7–8 Dec); 7 Dec evening operation back after a power supply change, done by people on site. | A5 BRIEF, thermal: `docs/handoffs/2026-12-07-rock-debug.md` |
| 9 Dec 09:33 | CPU reached 105 °C, hardware thermal shutdown, ending the overnight run. | `d79e17d` |
| 9 Dec ~18:40 | ROCK hung again; recorders had to be restarted by hand. | A5 BRIEF |
| 9 Dec | Open issues: recorders do not auto-start after reboot; hang root cause unknown; cooling needs a heatsink; tracking box lingers after the gecko leaves; night template should use grey; night recording of a real gecko untested. | A5 BRIEF, A5 SCRIPT |
| before 12 Dec (date not recorded) | The ROCK and its 2 TB USB 3.0 disk were mounted together on one board right next to the team router. The router's 2.4 GHz `gecko` Wi-Fi kept coming and going while the wired connections kept working. Moving the disk to the rack's lower shelf, with the router and the ROCK on the shelf above, fixed it. Who found it is not recorded, so the draft says "we". | Owner's account, 12 Dec, via coordinator task `task_1d7fbd7782a3` (owner-approved, 12 Dec) |

## 6. Confluence pages known so far

| Page | Source |
| --- | --- |
| A3 individual page, ZHU Kecheng — pageId=318019639 | `project-camera/reports/2026-11-06-assignment3-individual/README.md` |
| Team 02 thermal report, 19 Nov — pageId=318020838 | thermal: `docs/handoffs/2026-12-08-server-reliability-report.md` |
| "Submission: Assignment 3 - SD5531_2026_S1_Team02" (no pageId recorded) | `docs/STATUS.md` |
| A6 "IP Camera Module - Team02" — https://www.designandmake.org/display/SD55312026S1/IP+Camera+Module+-+Team02 (section 1 is the development process; section 9 is the recorded hardware evidence) | coordinator, 12 Dec |
| A6 Thermal Camera Module page (Eric James Liu) | not published on 12 Dec |
| A6 server and deployment page | not published on 12 Dec |

## 7. Owner's own statements

Source: owner's answers, written in Chinese and translated by the coordinator (Orca messages `msg_0f32ad5636aa` batch 1, `msg_d5a30eb600d6` batch 2, `msg_56a2412a10b1` batch 3, and batch 4 dictated by voice and sent with task `task_b467f59df48b`, 9 Dec; the coordinator corrected a few mis-transcribed words). These are the owner's views, not repository facts.

| Topic | Statement |
| --- | --- |
| Growth | Learned to keep a global view and a sense of leadership while finishing the details of their own work; examples: debugging the database and Node-RED, and helping every team upload its data successfully. Did not have that big-picture awareness before. |
| Contribution | Sees themself as one of the main contributors to the team's direction, including refining the project brief early on and choosing the most complex part, the camera algorithm and application. |
| AI agents | Did a lot of "vibe coding" with AI agents and thinks it is a very important skill now. Setting up their own GitHub repository made the workflow smoother and turned many ideas into deployed code. Wants this mentioned honestly. |
| Weaknesses | Managed the brief and their time less well than they should have, so the team reacted more slowly to problems and changes. The course schedule and constantly changing tasks added difficulty. In the end almost all problems were solved and the project was finished together through everyone's effort. |
| Collaboration (batch 2, `msg_d5a30eb600d6`) | Inside the team: set up the GitHub repository management rules. Across teams: helped set up shared design guidelines and communication guidelines. Team 07: "we" caught the flicker in time, discussed it together and agreed a solution (Team 07 raised PWM from 1 kHz to 19 kHz; "we" improved the camera algorithm so flicker no longer affects detection); the problem was solved. The coordinator asked that the batch 1 weaknesses serve as the difficult experience. |
| Server (batch 3) | Teammates installed Docker, Node-RED and MongoDB on the ROCK; Haolin Yang was responsible for the server. The owner's part was debugging them and helping each team connect and get its data in. Do not claim the owner installed any of it. |
| Teammates (batch 3) | Haolin Yang: server stack (ROCK, Docker, Node-RED, MongoDB) and the thermal camera with Eric James Liu. Yichen Zhang: wiring, cable routing and hardware accessories, plus communication between teams. Eric James Liu: thermal camera, with Haolin Yang. |
| Background (batch 3) | Studied Industrial Design. A previous team project was an electric vendor van. No further details given; the draft does not add any. |
| Server operations (batch 4) | Haolin did the backups. Later the owner joined Haolin in managing the server remotely, and on their own initiative did monitoring and recovery tests. Owner-stated; the repository's 8 Dec report (3.1) names Haolin as contributor and does not say who did each step. |
| Teamwork inside Team 02 (batch 4) | Not very deep: basically each member took their own tasks and worked on them, and they helped each other along the way. |
| Results of the rules and guidelines (batch 4) | The project ran more efficiently; the team's UI became more consistent overall; finding debug logs and testing methods became faster. |
| Compared with the van project (batch 4) | Collaboration this time was clearly more efficient. The owner took on more of the leadership role, assigned tasks, and took the hardest part, the IP camera, themself. Relying on their own ability, the project moved fast and efficiently, better than the van project. Before, their own ability was weaker and their sense of leading a team lower. This time their understanding of the brief and of the final result was very clear. |
| Next time (batch 4) | Improve time management and project management habits. They often managed the parts they could finish themself very well, but did not communicate in time about whether teammates and the team could finish a given piece or demo. When the teacher pointed out changes to deliverables or goals, the team did not respond in time. |
| Industrial Design (batch 4) | Industrial Design gave them a fairly engineering-minded way of thinking about how the camera should capture the gecko. With vibe coding, the coding itself was not very hard; the real challenges were the approach and how to think when testing and debugging, which they see as coming from their Industrial Design background. |
| Future value (batch 4) | The gain is mostly about how people and AI work together now: in an engineering project the owner's role is more the decision-maker controlling the direction, and much hands-on work (coding, UI) can be handed to AI. What matters is managing the project, setting up a good, consistent GitHub repository, and writing rules so AI carries out their ideas well. A very useful experience and gain. |
| Edits approved 12 Dec | Remove all Hiding content from the reflection; delete "Because I could rely on my own skills for it, the work moved fast." from the van paragraph; add the 12 Dec real-gecko recording and a Wi-Fi layout lesson (coordinator task `task_1d7fbd7782a3`). |

## 8. Still not in any source

Nothing the draft needs. Details of the electric vendor van project were not given and are not used.
