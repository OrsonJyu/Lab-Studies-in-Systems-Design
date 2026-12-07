# Thermal handoff for maintainers

Read the [wire contract and source inventory](README.md) first. The thermal module and camera recorder share project goals but have separate deployment evidence. The [camera integration proposal](../docs/guides/NODE_RED_MONGODB_INTEGRATION_GUIDE.md) describes work on the camera side.

## December 7 handoff

Start with [current status](../docs/STATUS.md) and the [December 7 evening handoff](../docs/handoffs/2026-12-07-rock-debug.md). Host access returned after a power supply change. Host NTP and RTC were checked. Verify Node-RED, camera, thermal writes and ESP32 timestamps independently. The root cause remains open.

The December 3 operator query returned 61 frames with 768 values per frame. A December 4 report described a blank history view. The [development snippets](flows/history/README.md) document intended behavior and offline tests. The full deployed flow and UI acceptance remain outstanding. Keep V2 and V4 pin assignments distinct.

The instructor expects team-owned interfaces. Team02 uses Dashboard 2.0 and offers a separate Page per participating group on the shared instance. Team 7 can reuse the thermal UI. Teams 3 and 4 need their own solutions. See [onboarding](../docs/guides/SENSOR_ONBOARDING.md). The December 4 camera deployment is recorded in [STATUS](../docs/STATUS.md) and PRs 14–15.

## Deployment evidence on 3 December 2026

| Component | Evidence and status |
| --- | --- |
| Receiver | A user-posted readout from the ROCK Node-RED container showed a WebSocket listener at `/thermal` and a Thermal Receiver bound to it. Its node IDs differ from the November beta. The project reports single-device live display and database writes on the dedicated router. |
| Host and storage | ROCK 4C+, Debian 12, Docker. The operator's migration output showed the new `sd5531-mongo44` container running with `mongo:4.4.18-focal`. The database and configuration directories use `/mnt/sd5531-data/mongodb/db` and `/mnt/sd5531-data/mongodb/configdb` on the 2 TB external disk. A host-local database ping on port 27017 returned 1. Node-RED flow storage was reported to remain on the system disk. |
| Cutover | The team archived 1,654 earlier thermal test documents and kept the old container as `sd5531-mongo44-legacy`. The full logical backup copies had matching SHA-256 checksums. A restore dry run recognized the archive. The new `sd5531.thermal_frames` collection started with zero records; later project notes report incoming writes. A full restore drill remains open. |
| Dashboard history | The December 3 handoff reports historical playback development and calls for acceptance of the time filter, player and query cap. The available beta contains the live page only. A complete deployed history-flow export, its exact filter semantics and a recorded acceptance run are still needed. |
| Startup and reliability | The handoff names `sd5531-mongo44.service` for mount-dependent startup. A successful cold boot, absent-disk behavior, sustained write rate and multi-device performance remain to be verified. Camera recordings on the external disk have separate acceptance criteria. |

**Source trail.** The sketch and beta were inspected directly. Deployment evidence comes from the December 3 project conversations “WebSocket架构建议” (operator terminal output) and “检查MongoDB服务” (receiver readout and session report), checked against the team's December 3 integration guide. The repository contains no database dump, credential export or field readings. This handoff involved no new on-board run.

## Cross-team integration

1. Agree privately with the central team on a device ID, sensor type, units, send interval, timestamp meaning, destination database and WebSocket route. The thermal route accepts the contract in the README. A separate environment route such as `/environment` still needs a central listener and agreement on its payload. Use an assigned collection in the shared sd5531 database.
2. A group with its own Node-RED can start on its own machine. Create a WebSocket In node listening on `/team-test` and wire it through JSON to Debug. Connect Inject → JSON → WebSocket Out as a client of `ws://localhost:1880/team-test`. Set Inject to a synthetic JSON object and configure the sending JSON node to serialize it to a string. Select payload-only mode. Verify the parsed device ID and value in Debug.
3. Once the central listener is ready, change the client destination to the assigned endpoint on the team router. Direct ESP32 clients can use the same agreed contract. Validate the first test message at both ends and in the assigned database. Keep database access on the ROCK. The thermal sketch's configured host is the working fallback; mDNS still needs testing from the ESP32 on this LAN.
4. For a two-device thermal trial, give each sender a different ID. Compare received and stored counts **per device** over the same interval. Check for shared-throttle starvation and verify that the display identifies the device shown. Confirm reception again after disconnecting and reconnecting a sender.

## Next field checks

- Export only the current ROCK thermal and history nodes, remove connection details, and compare them with the beta before updating this module. Record the Dashboard route, installed dependencies and sampling policy.
- Query a small known interval by `received_at`. Record the UI timezone, interval boundaries, ordering, result limit and empty-range behavior. Compare first and last frame IDs with playback, then confirm that returning to live view shows a new frame.
- After a planned reboot, verify the external mount with `findmnt --mountpoint /mnt/sd5531-data`, the service with `systemctl is-active sd5531-mongo44.service`, and container mounts with Docker inspect. Confirm that new writes and an earlier test marker survive restart. Test the missing-disk safeguard separately during an agreed maintenance window.
