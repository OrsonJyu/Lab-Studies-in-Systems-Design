# Server · Software environment

The ROCK 4C+ runs **Debian 12 (Bookworm), ARM64**. The course example assumes Ubuntu. Use a board-compatible Debian image and Debian packages on the host. The MongoDB image tag contains `focal`, which describes its container userspace. [Server configuration and recovery handoff](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/pull/13) · [Docker Engine on Debian](https://docs.docker.com/engine/install/debian/)

| Runtime | Recorded configuration | Persistence |
| --- | --- | --- |
| Host | Debian system microSD, Docker Engine, Python 3.9+, FFmpeg, ffprobe | Host configuration, boot media and approved SSH identity. Camera working segments are temporary in `/dev/shm/`. |
| Node-RED | `sd5531-nodered`, Node-RED 5.0.10 reference, host network, TCP 1880, Docker policy `unless-stopped` | Named volume `sd5531-nodered-data` at `/data`, including flows, settings and corresponding credential configuration. |
| MongoDB | `sd5531-mongo44`, `mongo:4.4.18-focal`, host-loopback TCP 27017, database `sd5531`. Docker restart policy `no`. | `/mnt/sd5531-data/mongodb/db` → `/data/db` and `/mnt/sd5531-data/mongodb/configdb` → `/data/configdb`. The `sd5531-mongo44.service` systemd unit requires the mount and checks its UUID before startup. |
| Camera services | One Python/FFmpeg recorder and one webview per camera. Web ports 8080–8082 on the lab address and optionally the approved Tailscale address. | Per-camera config, ROI and private stream files. MP4 and sidecars under `/mnt/sd5531-data/camera/`. |

## Build order for a spare ROCK or approved rebuild

1. Prepare the Debian boot image on microSD and confirm `aarch64` on boot. Configure the team LAN through the assigned Ethernet address or router reservation. Verify the host clock, name resolution and SSH host identity.
2. Install Docker Engine for Debian ARM64 and the recorder host tools with `sudo apt install python3 ffmpeg`. Restore or prepare the ext4 HDD and mount it at `/mnt/sd5531-data` by verified UUID. Confirm a separate writable filesystem before setting output paths or database volumes.
3. Restore the approved MongoDB data or use a fresh test database on a clean test disk. Use the documented 4.4.18 build and bind mounts above. Bind MongoDB to host loopback. Restore the guarded systemd unit and verify its mount and UUID checks before enabling it. Get the exact image ID, unit and approved data backup from the owner for a faithful rebuild.
4. Restore the Node-RED data volume to the verified image with host networking so the loopback MongoDB endpoint works. Use distinct ports, volumes and a test disk when rehearsing beside production. Install or restore `@flowfuse/node-red-dashboard` (1.37.0 reference) and `node-red-contrib-mongodb4` (3.4.0 reference). Keep the shared Dashboard base at `/dashboard`. Give each team its own workspace, Dashboard page path and receiver.
5. Import the [camera export](../../../flows/camera-recorder.json) into a test editor via **Menu → Import**, select the target Dashboard base and theme, populate the tab's `CAMERAS` JSON bases, and select the local MongoDB client and `sd5531` database. Use the approved team-tab update path on a shared installation. Back up the existing flows first and compare node IDs and content after import. [Flow setup](../../../flows/README.md) · [Deployment guide](../../../deploy/README.md)
6. Verify MongoDB connectivity from Node-RED's namespace, then test one insert and read it back in an isolated fixture or team-approved test collection. Verify the Dashboard, three recorder endpoints and HDD mount separately.

**Attach — A5 `images/screens/nodered-flows-list.png` or `video/V4-server-poster.png`.** Add the Server owner's sanitized container, image, volume and mount inventory. The production image IDs are open in the handoff.
