# Assignment 5 · Camera Part — Video Captions (English)

- **Format**: Each final demo video is 30–45 s, 1080p H.264, English captions.
- **Rule**: 3–5 caption lines per video, 8 words max per line, each tied to the specific action on screen.
- **Scope**: V1, V2, V3, V4, and V6 (V5 thermal camera is handled by teammates).

---

## V1 · Camera Console (New Layout)
*Source: screen recording of `/dashboard/camera` (start/stop recording, three live views, timeline playback).*

1. **On screen**: Console opens showing three live camera views in the new layout.
   - **Caption**: `Three live camera views in one console.`
2. **On screen**: Live video streams play directly inside the browser console.
   - **Caption**: `Live MJPEG streams straight from the recorder.`
3. **On screen**: User toggles start/stop recording and the status indicator colour changes.
   - **Caption**: `One button toggles recording; colour shows state.`
4. **On screen**: User selects a saved clip on the timeline to start playback.
   - **Caption**: `Timeline plays back saved motion event clips.`
5. **On screen**: Console chrome stays visible with no passwords or stream URLs shown.
   - **Caption**: `No passwords or stream URLs are exposed.`

---

## V2 · Motion Trigger With Pre-Roll
*Source: ROCK event clip (e.g. `camera01-20261209-202929-28e833-night-hand-19khz.mp4`) and console timeline.*

1. **On screen**: Playback opens on the still enclosure several seconds before motion enters.
   - **Caption**: `Clip includes 4 s before motion begins.`
2. **On screen**: A hand enters the low-light enclosure, simulating a moving gecko.
   - **Caption**: `Hand simulates the gecko in low light.`
3. **On screen**: Motion triggers recording cleanly with no rolling horizontal flicker bands.
   - **Caption**: `Motion triggers cleanly with no LED flicker.`
4. **On screen**: Room light switches during the clip without creating a false recording.
   - **Caption**: `Light switch marks timeline, not false video.`
5. **On screen**: After 5 seconds still, the clip ends and a timeline marker appears.
   - **Caption**: `Event ends 5 s still; marker appears.`

---

## V3 · Data Reaching MongoDB
*Source: screen recording of MongoDB collections `camera_events`, `camera_live`, and `camera_system`.*

1. **On screen**: `camera_live` refreshes with a new status document from the recorder.
   - **Caption**: `camera_live updates camera status every 1 s.`
2. **On screen**: A new clip's JSON record appears inside `camera_events`.
   - **Caption**: `camera_events syncs new clips every 15 s.`
3. **On screen**: Sync repeats while existing `event_id` records stay unique with no duplicates.
   - **Caption**: `Upsert by event_id prevents duplicate event records.`
4. **On screen**: `camera_system` shows new ROCK CPU temperature entries logged each minute.
   - **Caption**: `camera_system logs ROCK CPU temperature every minute.`

---

## V4 · Server Health & Shared Node-RED
*Source: screen recording of server CPU/temperature panel and Node-RED editor showing all teams' flows.*

1. **On screen**: Console displays real-time ROCK CPU load and temperature readings.
   - **Caption**: `Console displays live ROCK CPU and temperature.`
2. **On screen**: Temperature history shows minute-by-minute readings added after the 105 °C shutdown.
   - **Caption**: `Temperature logs every minute after 105 °C.`
3. **On screen**: Node-RED workspace shows tabs for all teams running on one instance.
   - **Caption**: `All teams' flows share one Node-RED server.`
4. **On screen**: Camera proxy endpoints appear while standalone recorders keep running separately.
   - **Caption**: `Recorders keep running if Node-RED stops.`

---

## V6 · Hiding Team Integration (View Only)
*Source: view-only screen recording of `/dashboard/habitat` and shared MongoDB (no device controls clicked).*

1. **On screen**: Browser opens the Hiding dashboard served from the same Node-RED instance.
   - **Caption**: `Hiding page runs on the shared Node-RED.`
2. **On screen**: View displays the heater switch state without pressing or changing it.
   - **Caption**: `Heater switch status is shown (view only).`
3. **On screen**: Heater history chart/table displays under the same team UI design rules.
   - **Caption**: `Heater history follows the shared UI guide.`
4. **On screen**: MongoDB view shows Hiding history stored alongside camera collections.
   - **Caption**: `Hiding history shares the same MongoDB database.`
