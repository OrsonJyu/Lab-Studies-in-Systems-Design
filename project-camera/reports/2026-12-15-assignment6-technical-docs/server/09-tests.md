# Server · Unit and integration tests

## Local or spare-board checks

From the repository root, with Python, FFmpeg and ffprobe installed:

```sh
python3 -m unittest discover -s project-camera/deploy -p 'test_*.py'
python3 -m unittest discover -s project-camera/src/network -p 'test_*.py'
python3 -m unittest project-camera/src/recorder/test_recorder.py project-camera/src/recorder/test_tracker.py
python3 -m unittest discover -s project-camera/src/recorder -p 'test_webview.py'
```

The deployment suites exercise configuration merging and per-camera placement, console/export consistency and simulated preflight success or failures. Recorder suites cover event timing, synthetic decoding/assembly, tracking and API behavior. The network suite covers the isolated wired-profile checker. [Deploy tests](../../../deploy/test_gecko_rock.py) · [Preflight tests](../../../deploy/test_preflight.py) · [Recorder test directory](../../../src/recorder/README.md) · [Network tests](../../../src/network/test_check_network.py)

For wiring and database integration, mount an isolated test disk and start the test Node-RED and MongoDB services. Verify these checks in order.

1. `findmnt --mountpoint /mnt/sd5531-data` shows the expected source, filesystem and writable mount. Docker inspection shows the intended Node-RED and MongoDB volumes, and the guarded database service requires the verified mount.
2. Node-RED loads the Dashboard and can reach MongoDB from its own runtime. Ingest one mock sensor frame into an assigned test collection. Check acknowledgement, then retrieve the exact document by ObjectId. If testing a camera event, query the expected `event_id` instead.
3. Run synthetic/mocked camera status and clip responses through the camera tab. Verify correct camera IDs, event idempotency across repeated polls, link removal when the clip leaves, and fresh live and host rows. Simulate a database failure and recovery only on the fixture. [Flow verification](../../../flows/README.md)
4. Rehearse backup restore on separate volumes and with Node-RED in safe mode. Compare collection counts and representative documents and verify Node-RED starts against the restored volume. The 8 December handoff documents an isolated restore and safe-mode startup. Production acquisition after a cold boot is a separate acceptance step. [Server recovery evidence](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/pull/13)

## Demo preflight and end-to-end proof

The owner runs `python3 project-camera/deploy/preflight.py` from the lab LAN. This stock script uses the project ROCK target recorded in the source. Use an owner-configured local copy for another test host. It checks reachability, console HTTP status, CPU below 85 °C, all three recorder states younger than 5 seconds, running detector/segmenter flags, gecko mode, at least 500 MiB free and advancing acknowledged live writes. Exit 0 covers all applicable checks. Inspect N/A rows separately, and verify mount identity separately because disk free space alone does not identify the mounted filesystem. [Preflight source](../../../deploy/preflight.py) · [PR #22 verification](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/pull/22)

For an owner-approved hand-trigger test, start from fresh recorder status, let the buffer fill and note the test start time. Simulate gecko motion with a hand inside the ROI, then hold it still through the configured close window. Confirm the MP4 and matching sidecar on the mounted HDD and a working browser clip. After an event poll, query the exact event and recent samples in the approved Mongo shell session on the ROCK. Replace the event ID with the actual filename stem.

```javascript
use sd5531
db.camera_events.findOne({event_id: "<EVENT_ID>", camera_id: "camera01"})
db.camera_live.find({camera_id: "camera01"}).sort({received_at: -1}).limit(3)
db.camera_system.find({}).sort({received_at: -1}).limit(1)
```

For overnight acceptance, record the verified mount, free space, per-camera progress, CPU temperatures, start/stop times and lighting transitions. Compare the saved MP4 count with scene markers and fresh database rows over the same interval. The 9 December empty-enclosure test recorded zero false clips across three cameras over 6 h 46 min. The CPU reached 105 °C and shut the board down. The test preceded per-minute database telemetry and therefore cannot establish the temperature trajectory. Confirm cooling and reboot recovery before claiming unattended Server operation. [Overnight experiment](../../../experiments/2026-12-09-school-overnight-empty-enclosure/README.md)

The PR #22 read-only hardware run obtained console and advancing-write results but failed the recorder freshness checks. Capture the actual successful run and post-reboot status separately. A full acceptance run should verify fresh sensor records and playable new camera clips after restart, along with retained files, mount identity and both application services.

**Attach — A5 `video/V4-server.mp4` and `video/V3-mongodb.mp4`, or sanitized stills using their poster files.** Add the successful preflight, mount identity with the UUID redacted, and one matching event/clip verification from the owner.
