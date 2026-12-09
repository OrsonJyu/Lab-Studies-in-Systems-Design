# Server · Fabrication and calibration

The Server is assembled from commercial components. Preserve the original production drive and service data during a rebuild.

| Component | Quantity | Source and compatibility |
| --- | --- | --- |
| Radxa ROCK 4C+ | 1 | Team 02 stock or a [Radxa distributor](https://radxa.com/distributors/). Verify the board variant before preparing the image. |
| microSD and USB-C supply | 1 each | Team stock or an electronics supplier. Use reliable boot media and match the board's supply requirements. Radxa recommends its PD30W unit. Confirm the actual installed supply and cable. [Radxa preparation guide](https://docs.radxa.com/en/rock4/rock4c%2B/getting-started/before-start) |
| SATA mechanical HDD and external dock/adapter | 1 each | Reuse the team unit or source a compatible drive and powered dock from the lab's computer supplier. The deployment code refers to a nominal 2 TB disk. The server handoff reports an approximately 1.8 TiB ext4 filesystem. Check drive label, form factor, power and USB interface before replacement. [Server disk handoff](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/pull/13) |
| PoE switch, team router, patch leads | 1 switch, 1 router, host/uplink and camera leads | Team network equipment or lab-approved supplier. Check PoE compatibility, total power and the port map. |
| Mounting and cooling | As needed | Use a ventilated mount and a board-compatible heatsink from the lab or an electronics supplier. Confirm the installed cooling and airflow. |

1. With power off, mount the board and disk securely with open airflow and supported cables. Connect the storage dock, separate ROCK supply and team LAN. Attach the PoE switch and camera drops to the agreed ports.
2. Boot Debian and compare the disk's label, filesystem UUID and mounted source with the Server inventory. Check for a separate writable ext4 filesystem and verify camera directories are writable by the recorder account. Confirm both MongoDB bind mounts point to that disk.
3. Verify host time against the team's reference and check the display time zone. Compare a known event across the camera overlay, ROCK time and MongoDB date fields.
4. Observe idle and three-camera operating temperatures, disk space and load after warm-up. Preflight flags a CPU reading at or above 85 °C. The overnight experiment ended at a thermal shutdown, so inspect cooling before an unattended run. [Preflight source](../../../deploy/preflight.py) · [Overnight experiment](../../../experiments/2026-12-09-school-overnight-empty-enclosure/README.md)
5. Verify persistence on an approved or test board by comparing the recording mount, Node-RED volume and MongoDB rows before and after a maintenance-window reboot. Check fresh samples from each team and restart camera processes if needed. Keep separate evidence for reachability, retained files and new writes.

**Attach — current ROCK, HDD and power photo, owner to capture.** Show the board, ventilated mount, dock and plug paths. Remove addresses or asset stickers as needed.

**Attach — A3 `26_Photo_setup_side_view.jpg` from Confluence.** Caption this as the earlier bench build. **Attach — A5 `video/V4-server-poster.png`** for the existing software view. [A3 attachment manifest](../../2026-11-06-assignment3-individual/README.md)
