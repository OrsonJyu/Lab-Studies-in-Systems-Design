# Copy Notes (W3)

## 1. Copy that depends on unfilmed / pending shots

- **`cold-open` — wide establishing shot (`SHOT NEEDED`, landscape, 8 s)**: The opening hook (`What does a gecko do / when no one is watching?`) and stand-in note work over the three existing fast cuts (night hand clip, thermal hand clip, ROCK clip), and can anchor on the slow 30° enclosure + rack wide shot once filmed.
- **`how-to-use` — English console walkthrough (`SHOT NEEDED`, landscape, 26 s) & thermal live heatmap page (`SHOT NEEDED`, landscape, 6 s)**: Captions 1–6 and steps `01`–`05` describe the live English `/dashboard/camera` interface and thermal page. The A5 V1 console raw capture is excluded because it shows the old Chinese UI. Caption 7 and step `06` (Hiding page) can use the existing A5 V6 raw capture if clean and English, or swap to a fresh 1080p capture.
- **`hardware` — hardware close-ups (`SHOT NEEDED`, 3 × landscape, 6 s each)**: Callout labels (`ROCK 4C+ with fan`, `2 TB external disk`, `Team router`) and the 2.4 GHz Wi-Fi separation comparison currently rely on existing vertical phone clips and the stable first 7 s of `eab7da`; reshot landscape close-ups of camera mounts, ROCK/fan/disk, and router placement (1–2 m away) + cable routing will replace or upgrade those frames.
- **`camera` — English console feature capture (`SHOT NEEDED`, landscape, 8 s)**: Needed if the detection zone, `All clips` sheet, and board status strip are shown on screen inside the IP Cameras chapter. Dual-stream, RAM pre-roll, night hand clip (`20261209-202929-28e833`), A3 toy-gecko desk tracking (`clip 23`), and LED flicker diagrams all work with existing assets and code-generated visuals.
- **`thermal` — thermal browser UI (`SHOT NEEDED`, landscape, 10 s) & sensor mount close-up (`SHOT NEEDED`, landscape, 5 s)**: Captions 3–5 and the 3 Dec history card (`61 frames`) describe the browser live heatmap and history query UI; existing clip `e91d88` covers only the physical hand test.
- **`verification` — continuous hand-trigger take (`SHOT NEEDED`, landscape, 15 s)**: Captions 1–3 and the `SHA-256 check` card currently trace the verified 9 Dec event `20261209-202929-28e833` (`4.962 s` pre-roll, lane `01`, `4980b030…bf74a`) using existing night clip + A5 V3 raw `mongosh` capture. If the owner shoots a new continuous hand-trigger + `mongosh` take and replaces that event, update the event ID, pre-roll seconds, lane, and SHA-256 prefix in `verification` (and `camera` caption 6 / label if aligned to the same clip).
- **`ending` (optional)**: Currently planned over `cover-camera-codex` per `PLAN.md`; if the landscape wide establishing shot is filmed, it can also be considered for the outro background without changing the copy.

## 2. Facts wanted but missing or marked `PENDING` in `FACTS.md`

Every item below was intentionally omitted from `copy.json` so v1 contains zero unverified claims:

1. **Other hardware tests (`PENDING` in `FACTS.md` §01)**: Mount stability, cable strain, and before/after rack build evidence (pending from Yichen). `hardware` therefore covers only the rack layout and the 2.4 GHz Wi-Fi interference test.
2. **Thermal live frame rate and latency (`PENDING` in `FACTS.md` §03)**: Pending from Haolin & Eric. Omitted from `thermal` captions and metric cards.
3. **Post-cooling CPU temperature (`~50 °C`, `PENDING` in `FACTS.md` §04)**: Cited only in speaker notes, not yet verified (pending from Haolin). `server` reports only the verified 9 Dec `105 °C` shutdown, adding a heatsink and fan, and per-minute temperature logging.
4. **Backup / restore terminal screenshots (`PLAN.md` gap 4)**: Not in `FACTS.md` or verified media yet; `server` presents the verified backup (`46 s`, `11 MiB` DB, `75 MiB` Node-RED) and restore (`15/15`, `112,022` docs) figures as data cards.
5. **Exact date of the "3rd on-site round" (`FACTS.md` §System verification)**: `FACTS.md` gives dates for the first run (`5 Nov`) and overnight run (`9 Dec`), but the 3rd on-site round text does not state a calendar date in the fact row itself. Kept strictly as `3rd on-site round` rather than inferring a date from the source path.
6. **Full surnames / credit formatting (`PLAN.md` gap 6)**: `FACTS.md` lists first names (`Kecheng`, `Haolin`, `Eric`, `Yichen`). Used verbatim; update once the team confirms final credit formatting.
7. **Real gecko footage**: `FACTS.md` confirms there is no real gecko yet and no night recording of a real gecko (`PLAN.md` gap 8 marks the rumored 4 Dec 12 s clip as unverified). All hand and toy-gecko clips remain labeled as stand-ins.

## 3. Card field conventions for W1 (Remotion)

All cards carry `kind`, `label`, and `factRefs`, with kind-specific payload fields:
- `metric`: `label`, `value`, `note`
- `step`: `number`, `label`, `note`
- `label`: `label`, `note`
- `compare`: `label`, `before`, `after`, `note`
- `match`: `label`, `left`, `right`, `status`, `note`
- `credit`: `label`, `value` (and optional `note`)
