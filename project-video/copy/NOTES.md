# Copy Notes (W3 · v2)

## 1. Tests that still have no video evidence

Every test below has a matching `<part>-evidence` placeholder in `copy.json`:

| Chapter / Test | Placeholder `id` | Status in v2 | What is missing |
| --- | --- | --- | --- |
| **01 Hardware · Wi-Fi interference** (`wifi-test`) | `wifi-test-evidence` | Lab note only (10 Dec); shown with compare card + rack clips | No video or screen capture of 2.4 GHz Wi-Fi dropping beside the USB 3.0 disk vs working 1–2 m away. |
| **02 IP Cameras · T4 LED flicker (before state)** (`flicker`) | `flicker-evidence` | After state uses night hand clip; `ai_flicker_bands.png` labeled `"Illustration"` | No verified before-fix clip showing 1 kHz PWM rolling bands unless fetched read-only from the console clip list. |
| **02 IP Cameras · T5 Day and night (9 Dec overnight)** (`day-night`) | `day-night-evidence` | Shown with compare + metric cards only | No read-only console screen capture of the 9 Dec overnight timeline showing 0 clips (`PLAN-v2.md` missing list). |
| **03 Thermal · History query (3 Dec)** (`history-query`) | `history-query-evidence` | Fact from `project-thermal/README.md` (`61 frames × 768`); shown with metric card | No browser screen recording of the 3 Dec thermal history query page. |
| **04 Server · Backup & isolated restore (8 Dec)** (`backup-restore`) | `backup-restore-evidence` | Verified in `2026-12-08-server-reliability-report.md`; shown with metric cards | No terminal recording or screenshot of the 04:00 backup (`46 s`, SHA-256) or isolated restore (`15/15`, `112,022` docs, Node-RED `5.0.10` safe mode). |
| **04 Server · Overheating shutdown (9 Dec 09:33)** (`overheating`) | `overheating-evidence` | Documented in `A5/BRIEF.md`; post-fix temp shown on console board strip once captured | No live footage or log capture of the `105 °C` shutdown event itself. |
| **05 End-to-end · Continuous hand trigger** (`clip`) | `clip-evidence` | Event `20261209-202929-28e833` backed by separate night clip + A5 V3 `mongosh` | No single continuous tripod + English console screen capture from hand trigger through timeline marker to pre-roll playback. |

*(Tests that DO have real video or run evidence per `PLAN-v2.md`: IP Cameras T1 Latency [`IMG_1901.MOV` + crops], T2 Pre-roll [`IMG_1902.MOV`, `IMG_1903.MOV`, night hand clip], T3 False triggers [`20261105-*.mp4` montage, `IMG_1907.MOV` with classmate face blurred, `IMG_1908.MOV`, A3 clips 22/24], T6 Unit tests [real terminal run recording], Thermal hand test [`e91d88` physical clip; browser UI still needs `hand-test-ui`], and Server live write rate [A5 V3 `mongosh`].)*

## 2. Copy that depends on other unfilmed / pending shots

- **`cold-open` (`wide-establishing`, landscape, 8 s)**: Opening hook and stand-in note work over the 3 existing fast cuts (night hand, thermal hand, ROCK fan LEDs) and can anchor on the slow 30° enclosure + rack wide shot once filmed.
- **`how-to-use` (`console-walkthrough`, 22 s; `thermal-heatmap`, 6 s)**: Captions and steps `01`–`05` cover the English `/dashboard/camera` console and cropped thermal heatmap only (A5 V1 Chinese console and Hiding page are both excluded).
- **`hardware` (`rack-mounts`, `rack-rock-disk`, `rack-router-cables`, 6 s each)**: All 6 raw clips cover v2 initially (with the router Wi-Fi sticky note masked in every frame); reshot landscape close-ups will replace or upgrade those frames.
- **`camera` (`records-console`, 8 s)**: Needed if detection zone, `All clips` sheet, and board strip are shown inside `How it records`.
- **`thermal` (`pipeline-mount`, 5 s; `hand-test-ui`, 5 s)**: Physical hand test clip `e91d88` exists; sensor mount close-up and browser live heatmap screen capture are still needed.
- **`end-to-end` (`clip-evidence`, 15 s)**: Captions and cards currently trace the verified 9 Dec event `20261209-202929-28e833` (`4.962 s` pre-roll, lane `01`, `4980b030…bf74a`). If replaced by a fresh continuous take, update the event ID, pre-roll, lane, and SHA-256 prefix in `end-to-end` (and `camera` `pre-roll` if aligned to the same clip).

## 3. Facts omitted (`DO NOT SHOW` or `PENDING` in `FACTS.md`)

1. **Hiding page and Hiding data (`DO NOT SHOW`, owner 11 Dec)**: Removed completely from `overview`, `how-to-use`, and `server`. Only the shared Node-RED (`19` flow tabs for all teams) and one `"Other teams' flows"` grey node in `overview` remain.
2. **Router Wi-Fi sticky note (privacy rule in `PLAN-v2.md`)**: Never transcribed anywhere; must remain masked in all frames of `a287fe`, `eab7da`, and `fc95ed`.
3. **Other hardware tests (`PENDING` in `FACTS.md` §01)**: Mount stability and cable strain tests (pending from Yichen) omitted.
4. **Thermal live frame rate and latency (`PENDING` in `FACTS.md` §03)**: Pending from Haolin & Eric; omitted.
5. **Post-cooling CPU temperature (`~50 °C`, `PENDING` in `FACTS.md` §04)**: Speaker notes only, unverified (pending from Haolin); omitted.
6. **Full surnames & real gecko footage**: First names used verbatim per `FACTS.md`; all hand and toy-gecko clips remain labeled as stand-ins (`"Hand standing in for the gecko"`, `"Toy gecko, desk test"`, `"Toy gecko, on site"`), and early 5 Nov builds are labeled `"5 Nov, early build"`.

## 4. Binding v2 schema summary (aligned with coordinator handoff)

- Top-level `"progress"`: 7 labels (`How to use` .. `Still open`).
- Scene `"progressIndex"`: `0..6` for `how-to-use`..`open-issues`; `null` for `cold-open`, `title`, `overview`, `ending`.
- Scene `"agenda"`: `{ id, label, kind }` on `overview` (`kind: "section"`), `hardware`, `camera`, `thermal`, `server`, `end-to-end` (`kind: "function" | "test"`); `[]` elsewhere. Every label is 3 words or fewer.
- Every caption, card, and placeholder carries a scene-unique `id` and `part` (`agenda` `id` in chapters; `null` in scenes with `agenda: []` and in `overview`, whose system map spans all 7 sections).
- Missing-evidence tests each carry a `<part>-evidence` placeholder with `part` set to that test's `id`.

## W1 edits after landing (12 Dec)

- `camera` unit tests: caption and card now say 84 tests, re-run on 12 Dec on the current code, because that is what `ev-unittests.mp4` shows (FACTS.md, System verification).
- `how-to-use` `board-strip`: "below" changed to "top right", where the strip is on the console.
- `hardware` Wi-Fi test and `camera` day and night: rewritten to the owner's 12 Dec corrections (FACTS.md). "1–2 m" and the overnight numbers are gone; both SHOT NEEDED entries are removed because photos and the night clip now fill the slots.
- `rack-1/2`, `pre-roll-1/2`: minSeconds 5.5 → 5.0, to make room for the third Wi-Fi caption. The film length is fixed by the music.

## W1 edits for v3 (12 Dec)

- `hardware`: Wi-Fi captions and compare card set to the owner's final wording; agenda label is now "Wi-Fi link". The print-fit test is not covered (owner's decision), so Hardware has one test.
- `thermal`: new test `read-time` (two captions, one metric card) before the hand test; `history-query-3` for the 10 Dec playback at 4×. Numbers from FACTS.md, slides 20 and 30.
- `server`: compare card `overheating-cooling` (≈80–100 °C → ≈45–55 °C, FACTS.md slide 42). Item 5 of section 3 above no longer holds: the post-cooling temperature is sourced.
- Placeholders `history-query-evidence` and `overheating-evidence` removed: both slots now show real evidence.
- Removed to pay for the new captions (the film length is fixed by the music): `overview.shared-nodered`, `camera.records-3`, `end-to-end.clip-1` (its point is now the `clip-stand-in` tag on the clip).

## W1 edits for v3.2 (12 Dec)

- `cold-open`: the first shot is the live gecko (12 Nov desk test), so `stand-in-badge` lost its note "No real gecko yet". The badge now sits on the thermal hand shot only.
- `camera`: new caption `pre-roll-3` (real gecko, exact wording from the owner). `pre-roll-1` removed to pay for it; the 5 Nov label and result stay on screen as cards.
- `server`: new caption `backup-restore-3` (12 Dec timer output). `backup-restore-1` removed to pay for it; the cards carry "8 Dec 04:00 backup" and "Isolated restore".
- Placeholders `flicker-evidence` and `backup-restore-evidence` removed: the film shows no SHOT NEEDED card now.
- `open-issues`: third line is "No real gecko in the enclosure yet" / "Only a 12 Nov desk test".
- The other placeholders in this file are a wish list only; none is shown in the film.

## W1 edits for v3.3 (12 Dec)

- `end-to-end` is rebuilt around the real event `20261212-130652-8f679b`: agenda is now Live tracking, Recorded clip, MongoDB record, SHA-256 match; all four captions and both cards carry the 12 Dec numbers (FACTS.md, enclosure replay). The 9 Dec hand event, its "Hand stand-in" card and the `clip-evidence` placeholder are gone.
- The event is `partial`. No caption or card calls the clip complete; the scene adds the tag "Marked incomplete: recorder stopped 13:07:30".
- `clip-preroll` says "(ROCK clock)": the camera's own overlay clock in the picture runs about 42 minutes behind.
- `camera` `pre-roll-3` and the new `pre-roll-real-label` are about the enclosure event; the 12 Nov desk test is no longer in the film.
- `thermal` `history-query-3`: 205 frames from 11 Dec at 4× (FACTS.md, history capture). The 10 Dec, 215-frame line is gone with its image.
- `open-issues`: third line is "No night recording of the real gecko yet" / "12 Dec daylight only".
- Placeholders removed because the 12 Dec material covers them: `thermal-heatmap`, `hand-test-ui`, `rack-rock-disk`, `rack-router-cables`.

## W1 edits for v4 (12 Dec)

The owner found v3.3 too busy and too fast. Shots are fewer and longer, so some captions went; the film length is still fixed by the music.

- Removed: `overview.docker-storage`, `how-to-use.pick-camera`, `how-to-use.board-strip`, `thermal.history-query-2`, `thermal.hand-test-2`.
- `how-to-use`: three console steps (live views, timeline, clip playback) and the thermal page. Cards `step-live`, `step-board-strip` and `speed-2x` are gone; `step-clip` is new.
- `thermal` `hand-test-1` now reads "Hand test: the browser shows the live heatmap from ROCK." The stand-in tag stays on the picture. The hand clip has only 4.6 s of usable footage and plays at its own speed, so the shot holds one caption.
- `thermal` `history-query-1` carries the 3 Dec result in one line (61 frames, 768 values each).
- `camera` `day-night-1`: "simulated 9 Dec" (one word shorter, so the light-switch clip plays at its own speed).
- `end-to-end`: agenda has three entries (Live tracking, Recorded clip, MongoDB and SHA-256); the record and the hash check share one frame. Card `clip-preroll` is gone; the pre-roll is in the caption.

## W1 edits for v5 (12 Dec)

The owner found v4 had cut too much. The content is back, shown inside longer shots instead of more cuts.

- `overview`: `docker-storage` is back.
- `how-to-use`: six console steps in one shot, each with its caption and step card: `open-console`, `pick-camera` and `board-strip` (both back), `read-timeline`, `open-clip`, and the new `all-clips` ("All clips lists every saved clip from all three cameras."). The step cards are numbered 1 to 7; the thermal page is step 7.
- `hardware`, Wi-Fi: four captions tell it as a story. `wifi-test-1` setup (10 Dec photo), `wifi-test-2` symptom, `wifi-test-3` suspected cause, `wifi-test-4` fix (11 Dec). FACTS.md gives the symptom and the fix and no cause, so the cause is worded as a general fact about USB 3.0 disks and the picture tags it "Suspected · not yet confirmed". Card `wifi-test-compare` is gone; the drawn labels are in `src/labels.ts` (`WIFI`).
- `thermal`: `pipeline-2` carries v3.3's second hand-test sentence ("Frames reach Node-RED on ROCK; the browser shows the live heatmap."). It sits on the data-path diagram, which draws exactly that, because the hand clip has only 4.6 s of usable footage and plays at its own speed. `hand-test-1` is "Live test under MLX90642: hand standing in for the gecko." (one word shorter than v3.3, to fit that shot). `history-query-1` and `history-query-2` are back as two sentences.
- `end-to-end`: agenda is "Phone and console, side by side" and "MongoDB and SHA-256". `live-1` and `clip-2` run over the side-by-side shot; its panel labels, clock label and callouts are in `src/labels.ts` (`SPLIT`).
- Every caption of eight words or more now asks for exactly the time reading takes at 2.5 words a second, no more: that is what paid for the restored sentences.

