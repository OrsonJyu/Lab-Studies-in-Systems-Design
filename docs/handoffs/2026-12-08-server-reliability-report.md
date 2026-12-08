# Server Monitoring, Backup and Recovery on ROCK 4C+ — Supplementary Technical Progress Report

**Project**　Project 2 – Video Recording Module  
**Team**　Team02  
**Date**　8 December 2026 (Hong Kong time)  
**Contributor**　YANG Haolin  
**Prepared for**　Clifford

## 1. Overview

In our [19 November report](https://www.designandmake.org/pages/viewpage.action?pageId=318020838), we showed that the ROCK 4C+ could receive, display and store thermal data without a MacBook. After an initial reboot, we saw live thermal images again. We still needed to check whether the database resumed writing and whether we could recover the stored data if a service failed.

On 7–8 December we focused on the shared server. We tested the automatic backups in isolated containers and compared remote access failures with independent health records.

**The 04:00 backup passed an isolated restore test for both shared services.** MongoDB recovered 112,022 documents and Node-RED started in safe mode. We still need to verify that the current configuration can resume acquisition and database writes automatically after a reboot. We deferred disruptive work because nobody was beside the ROCK.

This report uses the team's 7–8 December terminal records, attached test logs and notification confirmation. It describes those observations only. No production access or change was made while preparing it.

## 2. Automatic Backup and Recovery Tests

| Evidence | Result | Limit of the test |
| --- | --- | --- |
| Scheduled cross-disk backup | 8 Dec, 04:00:00–04:00:46, **46 seconds**. The MongoDB backup on the system disk occupied **11 MiB** and the Node-RED backup on the external disk **75 MiB**. SHA-256 checks passed. | Both backup sets remain on one host. Off-host recovery and a consistent point in time across active writers remain unverified. |
| MongoDB isolated restore | **15/15** collection checks passed, **112,022** documents in total. Production health counters remained clear in the subsequent sample. | Counts match this backup. They do not establish field-level equality or continuous recording. |
| Node-RED isolated restore | The restored data volume booted with Node-RED 5.0.10. Docker reported **healthy** and the log confirmed that flows were stopped in safe mode. | Live flows, device connections, credentials in use and end-to-end writes were outside the test. |
| External alert | The operator received the test failure email. The application service logged a successful recovery heartbeat at **12:48:35**. | **Recovery email receipt is unconfirmed.** A successful heartbeat proves only the send result at that time. |

The November report recorded a separate MacBook copy of the earlier configuration. We have not verified an off-host copy of the 8 December backup. The scheduled job copies each service's data to the opposite disk. The documented policy keeps up to seven successful generations. The first scheduled run does not test expiry, prolonged storage pressure or loss of both disks. Camera video recovery is outside these two restores.

## 3. Server Configuration and Monitoring

- **Host.** Following the [7 December outage](2026-12-07-rock-debug.md), access returned after a power supply change. The cause and any missing observations remain unresolved. The host was set to multi-user mode with sleep targets masked. PID 1 held the hardware watchdog with a 60-second runtime timeout. A forced hang and post-boot reactivation have not been tested.
- **Network and services.** NetworkManager was configured to keep retrying. A 60-second network check records failures. A 120-second application check covers Node-RED HTTP, MongoDB ping, external mount identity and both disks. The monitors record problems without forcibly restarting shared applications. Node-RED uses Docker's `unless-stopped` policy. MongoDB uses systemd with a mount and UUID check and Docker restart policy `no`.
- **Capacity.** The application check warns below **30 GiB free on the system disk** or at **70% usage and above on the external disk**. All five counters were zero in the observed sample. Threshold crossings have not been tested.
- **Logs.** Both running containers reported `json-file` with empty options. The proposed limits of `20m` per file and `5` files per container were saved and parsed as JSON. Docker acceptance, application to both containers and actual rollover remain pending.

## 4. Remote Access Interruption on 8 December

On 8 December, Tailscale logged repeated DERP peer-route errors from about 12:36:53 to 12:41. Heartbeats succeeded at 12:38:39 and 12:40:40, and SSH reconnected at 12:41:42. The network failure counter was zero. The evidence points to a remote access problem. It does not establish the cause or exclude short gaps in sensor data. We will compare incoming record timestamps with the incident window before drawing conclusions about continuity.

## 5. Next Steps

1. Reconcile current Docker inspection records with the saved configuration and pin both local image IDs. Preserve the original containers and volumes. Keep the legacy database stopped.
2. Apply and verify logging changes one service at a time, with a rollback checkpoint after each. Use the existing guarded systemd service for MongoDB.
3. Test a full reboot separately with local console support. Record boot order, disk identity, application recovery, new sensor records, time alignment, remote access, alerts and the next scheduled backup.

Kecheng owns camera recording, retention and automatic startup checks. The server team will coordinate the storage check and document any gap. Camera recovery remains open until Kecheng confirms it.

[Operations and evidence checks](../commands/README.md) · [Maintenance, rollback and acceptance procedure](../commands/rock-maintenance.md)
