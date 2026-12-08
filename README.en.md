# SD5531 · Lab Studies in Systems Design

**Leopard gecko observation and recording · PolyU · Project 2 / Video Recording Module**  
[中文](README.md) · Version **v1.5.0** · Updated **8 December 2026, Hong Kong**

This repository preserves the course project, laboratory exercises, design process, discussions, deliverables and supporting evidence. The project aims to provide video and thermal-array records that students, teachers and carers can replay and compare. Proposed analysis remains subject to validation.

**8 Dec 2026** · [Server recovery tests](docs/handoffs/2026-12-08-server-reliability-report.md) · [Rollback and reboot checks](docs/commands/rock-maintenance.md)

## Where to start

| Audience / purpose | Entry point |
| --- | --- |
| Operate the shared ROCK | [Daily commands](docs/commands/README.md) · [Debug commands](docs/commands/debug.md) · [Incident triage](docs/commands/troubleshooting.md) · [Sensor onboarding](docs/guides/SENSOR_ONBOARDING.md) · [Current status](docs/STATUS.md) |
| Integrate thermal frames | [Firmware, WebSocket fields and live flow](project-thermal/README.md) · [December deployment and team handoff](project-thermal/AGENTS.md) |
| Shared home/school wired setup | [Shared guide](docs/guides/SHARED_WIRED_NETWORK_GUIDE.md) and [read-only checker](project-camera/src/network/README.md) |
| Resume the next work stage | [Field status](docs/STATUS.md) |
| New visitor | [Document index](docs/INDEX.md) and [current status](docs/STATUS.md) |
| Project collaborator | [Scope](docs/SCOPE.md), [architecture](docs/ARCHITECTURE.md), [decisions](docs/DECISIONS.md) |
| Deliverables and presentation | [Camera project](project-camera/README.md) |
| Coursework and code | [Laboratory exercises](activities/README.md) |
| Progress on a piece of work | [Workstreams](docs/workstreams/README.md) |
| Evidence review | [Evidence index](docs/EVIDENCE.md) |
| Site and network conditions | [Environments](project-camera/environments/README.md) |
| Reproduce the home hardware and software experiment | [Step-by-step guide in Chinese](docs/guides/HOME_HARDWARE_AND_EXPERIMENT_GUIDE.md) |
| School wired networking, SSH recovery and ROCK access point | [School profile](project-camera/environments/school/README.md) and [configuration guide](docs/guides/SCHOOL_NETWORK_AND_PREVIEW_GUIDE.md) |
| Research connections | [Knowledge network](knowledge/NETWORK.md) and [JSON graph](knowledge/GRAPH.json) |
| Agent handover | [AGENTS.md](AGENTS.md) and [PROJECT_STATE.json](PROJECT_STATE.json) |

## Current baseline

- On December 7 the operator regained access to the ROCK after replacing the power supply. The one-minute sysstat timer and host clock were checked. The cause and end-to-end recovery remain open. [Evening handoff](docs/handoffs/2026-12-07-rock-debug.md)
- The shared ROCK 4C+ uses the team router. Node-RED runs on port 1880. Local MongoDB 4.4.18 and video recordings use the external disk. The isolated switch and Mac transfer guides cover earlier camera experiments.
- Single-device live thermal display and writes were observed. The [V4 sketch and history components](project-thermal/README.md) await field tests, including the reported blank history display and multi-device sampling.
- The December 4 deployment recorded a gecko-triggered clip and synchronized event records. See [status](docs/STATUS.md) for the camera PRs. Reboot recovery, disk loss and endurance remain open.
- Video, thermal arrays, localization/identity exploration, behaviour timelines and cross-team alignment remain the complete scope. Classroom and course-submission evidence remain separate.

## Structure and reproducibility

`docs/` contains current guidance and historical discussions; `docs/workstreams/` tracks active and completed work, and `docs/guides/` explains how the repository is organized as project memory. `project-camera/` contains design deliverables and meeting references; camera code conventions go in `project-camera/src/`, dated test records in `project-camera/experiments/`, and site-specific evidence boundaries in `project-camera/environments/`. `activities/` holds coursework. `references/` and `archive/` preserve source materials and earlier versions. `knowledge/` provides a source-backed graph; `provenance/` maps source files to repository paths and SHA-256 checksums.

Original videos and raw capture frames use Git LFS. Install Git LFS before cloning, or run `git lfs pull` after cloning to retrieve their contents. See the [migration report](docs/SYNC_REPORT.md) for exact coverage and missing items. Historic documents may contain obsolete local links; current navigation is maintained separately.

For updates, follow [CONTRIBUTING.md](CONTRIBUTING.md) and the [versioning policy](docs/VERSIONING.md). Third-party course materials retain their original ownership and licensing; this archive does not grant a new license to them.
