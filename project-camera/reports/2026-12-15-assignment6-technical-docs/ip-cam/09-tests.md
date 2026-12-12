# IP cam · Unit and integration tests

## Local tests

From the repository root, with Python, FFmpeg and ffprobe installed, run these in separate Python processes. They use generated video, temporary files, loopback or stubbed inputs.

```sh
python3 -m unittest project-camera/src/recorder/test_recorder.py project-camera/src/recorder/test_tracker.py
python3 -m unittest discover -s project-camera/src/recorder -p 'test_webview.py'
python3 -m unittest discover -s project-camera/deploy -p 'test_*.py'
python3 -m unittest discover -s project-camera/src/network -p 'test_*.py'
```

| Suite | Coverage |
| --- | --- |
| [`test_recorder.py`](../../../src/recorder/test_recorder.py) | Event closure, window and segment selection, motion/area/scene rules and synthetic FFmpeg recording and trigger tests. |
| [`test_tracker.py`](../../../src/recorder/test_tracker.py) | Background learning and target tracking, color appearance, flicker-only and moving-target-with-flicker FFmpeg regressions. |
| [`test_webview.py`](../../../src/recorder/test_webview.py) | Clip filename and range handling, per-config process control and locks, service bindings, event list and loopback recorder HTTP. |
| [`test_gecko_rock.py`](../../../deploy/test_gecko_rock.py), [`test_preflight.py`](../../../deploy/test_preflight.py) | Local configuration merge, camera list, saved paths, Node-RED/console behavior checks and stubbed demo preflight outcomes. |
| [`test_check_network.py`](../../../src/network/test_check_network.py) | Validation guards for the earlier isolated wired checker. |

For Node-RED integration, import the camera tab into an isolated instance with a test database. Supply two mock or test webview bases and leave the third blank. Assert camera discovery and configured summary return 200, unconfigured camera 503, unknown camera/route 404 and disconnected recorder 502. Save a polygon and repeat start/stop only on the fixture. Advance a test camera state and verify that camera's `camera_live` row. Return one new event, then repeat it unchanged and toggle `on_board`. Confirm one document retains the same MongoDB `_id` and loses its `clip_url` when the MP4 is missing. Bring the test database down and back up to exercise the write backoff and resync. [Flow verification record](../../../flows/README.md)

Use the documented [flicker replay](../../../experiments/2026-12-09-flicker-bands/README.md) and [background-learning replay](../../../experiments/2026-12-09-tracker-background-learning/README.md) with their listed archived clips for detector regressions. They replay original footage through the detector; they do not measure live RTSP behavior.

## Preflight and hand-trigger acceptance

On the team LAN, the owner runs `python3 project-camera/deploy/preflight.py` before the demo or a scheduled field test. [Preflight, PR #22](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/pull/22)

- It uses HTTP GET and a TCP port reachability probe with no login. The console must open, CPU must be below 85 °C and each camera needs fresh status (0 to less than 5 s old), active segmenter and detector, `gecko` trigger mode and at least 500 MiB free.
- It samples `camera_live` acknowledgement counters twice, separated by 3 seconds plus request time. A counter must increase where exposed. A missing counter displays N/A. Exit 0 means every applicable check passed; review N/A separately. PR #22's read-only live run failed for stale recorder snapshots despite advancing write counters.
- In an approved hardware session, warm the buffers and put a hand low inside the selected ROI to simulate the animal. Hold still for at least the configured 5 seconds and allow the closing segment to flush. Open the new marker in the correct camera lane. Check visible footage before the hand moves against the configured 4-second target, event end time, `status`, `gaps`, MP4 readability and one matching MongoDB `event_id` after the event poll.
- For a saved sample on a test workstation, use `ffprobe -v error -show_streams -show_format <CLIP.mp4>`, then `ffmpeg -v error -i <CLIP.mp4> -f null -` and compare a local SHA-256 with the sidecar if the clip is unchanged. Quote or substitute the local filename before running.

## Recorded hardware evidence

**Real gecko in the enclosure (12 December, daylight).** CAM01 saved event `20261212-130652-8f679b`: first motion at 13:06:52 HKT, 4.151 s kept before the motion, a 42.4 s MP4 whose SHA-256 matches the record in MongoDB. The event is marked partial because the recorder was stopped while it was still open.

**Video** · [gecko-enclosure-event-20261212.mp4](assets/gecko-enclosure-event-20261212.mp4)

*The CAM01 clip of the real gecko, re-encoded to 1280 px wide for this page; the SHA-256 above is for the original 1080p file.*

![Read-only MongoDB lookup of event 20261212-130652-8f679b with its actual pre-roll and SHA-256 prefix](assets/ev-mongodb-gecko-event.png)

*Read-only lookup of the same event in `camera_events`.*

![MongoDB camera event count and latest event with actual pre-roll and a SHA-256 prefix](assets/mongodb-query.png)

*Read-only MongoDB check on 12 December: 3,904 camera events stored, with the newest one shown.*

| Run | Recorded result |
| --- | --- |
| Early home hand test | Four triggered events kept 3.7–4.65 s before the hand was visible. Detection took 0.45–0.65 s in those trials. [Hand test](../../../experiments/2026-11-05-home-motion-hand-test/README.md) |
| School empty-enclosure overnight | Three cameras observed 6 h 46 min, including IR/dawn and a room light change. Zero clips were saved. The logs recorded 132 shadow-rule detections. The run ended in a 105 °C ROCK shutdown and camera02 had a stream gap. The enclosure was empty. [Overnight test](../../../experiments/2026-12-09-school-overnight-empty-enclosure/README.md) |
| Assignment 5 night hand artifact | The local A5 sidecar for `20261209-202929-28e833` records segment pre-roll and status `ok`. This is a hand simulation under low light. A live gecko night trial and full post-reboot recovery still need validation. |

For an overnight repeat, keep the enclosure empty, record light transitions and camera IDs, collect scene and shadow logs, count saved MP4s per camera and log any missing minutes and reason for the stop. Solve the thermal issue before attempting the next unattended run.

**Attach — A5 `video/V2-motion-trigger.mp4` or `camera01-20261209-202929-28e833-night-hand-19khz.mp4` and its sanitized sidecar.** Use A3 `21_Video_ring_buffer_timeline.mp4` as earlier context. Add a sanitized screenshot of the successful preflight after the owner runs the demo sequence. [A3 attachment manifest](../../2026-11-06-assignment3-individual/README.md)
