# SD5531 Assignment 5 camera demo

12 December · morning (Hong Kong time)

## 45 minutes before the demo

1. Power on the shared ROCK 4C+, router or switch, cameras and recording disk with the server teammate. Connect the Mac to the team LAN. Give the board and cameras time to boot, and check that the board has airflow. Keep the room lighting steady.
2. Open the [camera console](http://192.168.1.161:1880/dashboard/camera). In Terminal, run the read-only preflight. While the preflight PR is open, the commands below fetch it without switching the main checkout.

   ```sh
   repo="$HOME/orca/Lab-Studies-in-Systems-Design"
   preflight=$(mktemp)
   git -C "$repo" fetch origin code/a5-preflight &&
     git -C "$repo" show FETCH_HEAD:project-camera/deploy/preflight.py > "$preflight" &&
     python3 "$preflight"
   ```

   Exit code 0 means every applicable check passed. A MongoDB counter can advance even when the recorder status is stale, so check the recorder rows as well. If a check fails, use the recovery steps below and rerun `python3 "$preflight"`. Once the preflight lands in `code/console-v2`, it can also run from the updated checkout with `python3 "$repo/project-camera/deploy/preflight.py"`.

3. Open the MongoDB session with the server teammate. Rehearse the camera01 hand sequence below once, from motion to a matching MongoDB document. Keep the shell ready for the live demo. Open the backup videos from [video/](../video/) on the Mac and check local playback before presenting.

## If a recorder is stopped

1. If the board is cool and the console responds, select the affected camera and click **Start recording** (`启动录制`). If only the recorder needs starting and the console control is unavailable, connect over SSH with the team account and run the matching command on the ROCK. This uses the installed recorder and webview and skips Node-RED deployment.

   ```sh
   findmnt -n --mountpoint /mnt/sd5531-data
   # Continue only if the recording disk mount is listed.
   cd ~/sd5531/recorder
   sh start.sh config.json            # camera01
   sh start.sh config-camera02.json   # camera02
   sh start.sh config-camera03.json   # camera03
   ```

   Run only the lines for the affected cameras. If the disk mount is missing, ask the server teammate to restore it before starting recorders.

2. If the camera flow or recorder code actually needs deployment, coordinate with the server teammate first. From the **main checkout**, verify the branch is `code/console-v2`, then fast-forward it before double-clicking **启动守宫录像 gecko_rock.command** in the outcomes folder. The launcher reads that checkout and also redeploys the camera flow.

   ```sh
   git -C "$repo" branch --show-current
   # Run the next line on code/console-v2.
   git -C "$repo" pull --ff-only origin code/console-v2
   ```

   If the branch or pull needs attention, have the owner resolve it before launching. Allow the recorders and rolling buffers to warm up, then rerun preflight. After a board reboot, check and start the recorders manually as needed.

## Live demonstration

1. Open the camera console and show the three live views. Select **camera01**. If it is stopped, click **Start recording** and allow at least 10 seconds for the buffer and detector to settle. If it is already running, show the armed state and leave it running. In the MongoDB shell, set `var demoStart = new Date()` immediately before the hand movement.
2. Say, “My hand is simulating the gecko. The recorder keeps the video before the motion as well as the motion itself.” Move your hand low across the configured detection area for a few seconds. Then hold it still for at least five seconds and wait for the event to close and save. Keep the frame and lighting steady while demonstrating.
3. Find the new marker in the **camera01** timeline lane and open it. Play from the beginning so the audience sees the scene before the hand moves. Point out **Pre-roll** (`触发前保留`) in the clip details. The configured target is four seconds. The measured value can be slightly longer because the recorder saves whole two-second segments. Note the event ID from the filename stem or match the camera and motion time in MongoDB.
4. Show the matching recent document in `sd5531.camera_events`, then show recent `camera_live` rows. The event sync runs every 15 seconds, so repeat the event query after the next poll if it is initially empty. The clip is on the ROCK's disk. MongoDB contains the event metadata.

### MongoDB proof

Use the server teammate's approved shell on the ROCK. With Docker access, list the container names and open the MongoDB 4.4 shell. Substitute the actual container name from the listing.

```sh
sudo docker ps --format '{{.Names}}  {{.Image}}'
mongo_container='REPLACE_WITH_MONGODB_CONTAINER_NAME'
sudo docker exec -it "$mongo_container" mongo sd5531
```

Set the time cutoff immediately before moving your hand.

```javascript
var demoStart = new Date()
```

Run these queries after the timeline marker is saved.

```javascript
db.camera_events.find(
  {camera_id: "camera01", first_motion_at: {$gte: demoStart}},
  {_id: 0, event_id: 1, first_motion_at: 1, synced_at: 1, actual_pre_roll_s: 1}
).sort({first_motion_at: -1}).limit(1).pretty()
db.camera_live.find(
  {camera_id: "camera01", received_at: {$gte: demoStart}},
  {_id: 0, camera_id: 1, received_at: 1, trigger: 1, segmenter_alive: 1, detector_alive: 1}
).sort({received_at: -1}).limit(3).pretty()
db.camera_system.find(
  {},
  {_id: 0, received_at: 1, temp_c: 1, cpu_percent: 1}
).sort({received_at: -1}).limit(1).pretty()
```

## Fallbacks

| Situation | Action | What to say |
| --- | --- | --- |
| Console or timeline fails, or the hand yields no clip | If time allows, try one clean pass after the scene settles. Then play V1 for the console and V2 for event playback and pre-roll. | “Here is the recorded console run. You can see the clip begin before the hand moves.” |
| MongoDB cannot be shown, or the new row does not appear | Allow one event polling cycle. If the database was briefly unavailable, allow its 30-second retry if time permits. Use V3 for the database proof if the live row stays unavailable. | “This recording shows the event and live-status rows from our earlier verification. Today's live database check is still pending.” |
| ROCK hangs or CPU temperature reaches 85 °C | Switch immediately to the local videos. Alert the server teammate and pause the hardware demo. Check airflow and let the board cool. Ask the server teammate to handle a shared-board restart if needed. After recovery, rerun preflight and start any stopped recorders manually before resuming. | “The shared ROCK is unavailable” or “The ROCK reached our demo temperature limit.” Then say, “I’ll show the same sequence from our recorded run.” |

Backups go in [video/](../video/) in demo order (V1 console, V2 motion and pre-roll, V3 MongoDB, V4 board health if needed). If the V2 export is still being prepared, open the 9 December night hand clip `camera01-20261209-202929-28e833-night-hand-19khz.mp4` (file library `localfiles/assignment5/`). It shows the hand trigger and about five seconds of pre-roll. If a backup is unavailable, describe that step and say which result remains unverified.
