# Server · Source code

The Server module hosts the shared services and persistent storage for Team 02. Debian runs the Python camera processes on the ROCK 4C+. Docker runs Node-RED and MongoDB. This module has no ESP32-C3 application.

| Source | Role |
| --- | --- |
| [`gecko_rock.py`](../../../deploy/gecko_rock.py) | Operator-side deployment. Checks the mount, syncs source by hash, preserves per-camera tuning, starts selected instances and installs or updates only the camera tab with a Node-RED revision check. |
| [`camera-recorder.json`](../../../flows/camera-recorder.json) | Node-RED flow with MongoDB writers, per-camera proxy and Linux host metrics. The metrics branch serves request-time readings and separately samples host telemetry for history. |
| [`camera-console.vue`](../../../flows/camera-console.vue) and [`update_console.py`](../../../deploy/update_console.py) | Console UI embedded in the flow and tool for updating that one template node. |
| [Recorder package](../../../src/recorder/README.md) | Python/FFmpeg recorder and HTTP web service, run directly on Debian per camera. The Server supplies RAM, the recording mount and network reachability. |
| [`preflight.py`](../../../deploy/preflight.py) and [network checker](../../../src/network/README.md) | Read-only checks at different layers. Preflight checks the December service endpoints. The network checker covers the earlier isolated wired profile. |
| [Server maintenance and sensor onboarding, PR #13](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/pull/13) | Dated host and storage configuration, service dependencies, backup and restore procedure, and how to onboard a team flow. The repository snapshot does not include a sanitized production volume export or complete production service configuration. |
| [Hiding flow and deploy tool, PR #18](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/pull/18) | A separate team tab using the shared Node-RED instance and database. Its code and collection conventions are documented with that module. |

Camera source reviewed at [`ca7a06e`](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/tree/ca7a06ebc3bdedf8eb1715e63d5bdc49309db7a8). PRs [#14](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/pull/14) and [#15](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/pull/15) describe the original flow and HDD deployment. PRs [#16](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/pull/16) and [#17](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/pull/17) trace the console and API revisions. [PR #22](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/pull/22) adds preflight.

**Attach after the post-demo merge into `main` — `Server-source.zip`** (proposed filename). Note the merge SHA and include the Server-relevant deploy and preflight scripts, camera flow and console, and approved sanitized Server configuration if available. Exclude the live shared flow backup, data volumes, credential files, database dumps and footage.

**Attach — A5 `images/screens/nodered-flows-list.png`.** Use a sanitized crop of the shared editor's workspace list to show the separate team tabs.
