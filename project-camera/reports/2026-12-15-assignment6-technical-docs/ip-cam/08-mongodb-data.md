# IP cam · MongoDB data specifications

The camera flow writes to `sd5531`. MongoDB stores metadata about the clips and sampled state. The MP4s, JSON sidecars, recorder log and scene-change log are files on the ROCK's recording disk. The server flow reads the recorder HTTP API and uses BSON Dates for database time queries. [Camera flow](../../../flows/camera-recorder.json) · [Event assembly](../../../src/recorder/recorder.py)

## `camera_events`

One document per recorder event. Node-RED polls online cameras every 15 seconds and writes new or changed records from the recent sidecar window. The exact update filter is `{event_id: e.event_id}` with `upsert:true`. Use the existing event ID across retries. The per-camera acknowledgement cache advances after a successful database response, so unchanged acknowledged records skip further writes. An event disappearing from the 500-sidecar API window does not delete its MongoDB record.

| Field | BSON type and meaning |
| --- | --- |
| `_id`, `event_id`, `camera_id` | MongoDB ObjectId, string ID of form `YYYYMMDD-HHMMSS-xxxxxx`, and string camera ID. The ID uses ROCK local clock text with a random suffix. Use a Date field for time queries. |
| `source`, `clock` | Strings. Source is a comma-joined sorted list of contributing modes, such as `gecko`, `motion` and `manual`. Clock states that event times use ROCK wall-clock receive time. |
| `first_motion`, `last_motion`, `event_end` | Numbers in Unix seconds. The last is the requested end after the still period, limit, or shutdown. |
| `motions`, `gaps`, `requested_window`, `clip_window` | Motion intervals and media gaps are arrays of pairs of Unix seconds. The requested and actual clip windows are two-element arrays in Unix seconds. `clip_window` is present when segments were selected. |
| `close_reason`, `partial`, `status`, `failure` | String enum `still`, `max_event_s` or `shutdown`; boolean; string enum `ok`, `partial` or `failed`; error string on failure. |
| `pre_roll_s`, `still_s`, `actual_pre_roll_s`, `capture_latency_s_estimate`, `duration_s` | Numbers in seconds. Actual pre-roll measures from the first selected segment to the detected motion, so it can differ from visible pre-motion time. `duration_s` is probed media duration (may be null). Actual pre-roll is present when segments were selected. |
| `segments`, `runs` | Array of selected MPEG-TS segment basenames; array of integer segmenter run numbers. |
| `file`, `bytes`, `sha256`, `on_board`, `clip_url` | MP4 basename, byte count and hex SHA-256 appear when a file was written. `on_board` is a boolean based on current file presence. The flow sets `clip_url` when the clip is present and unsets it after removal is observed. |
| `first_motion_at`, `synced_at` | BSON Dates. `first_motion_at` is derived when the recorder's `first_motion` is numeric. `synced_at` is the latest successful synchronization's write time. |

Synthetic Mongo shell example omitting the generated `_id`:

```javascript
{
  event_id: "20261209-202000-a1b2c3", camera_id: "camera01", source: "gecko",
  clock: "ROCK wall-clock receive time, Unix seconds",
  motions: [[1796818800, 1796818802]], first_motion: 1796818800,
  last_motion: 1796818802, event_end: 1796818807, close_reason: "still",
  pre_roll_s: 4, still_s: 5, requested_window: [1796818796, 1796818807],
  clip_window: [1796818795, 1796818809], actual_pre_roll_s: 5,
  capture_latency_s_estimate: 0.23, segments: ["seg-000001.ts"], runs: [1], gaps: [],
  partial: false, status: "ok", file: "20261209-202000-a1b2c3.mp4", bytes: 1890000,
  sha256: "0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef",
  duration_s: 14, on_board: true,
  clip_url: "http://<ROCK_IP>:8080/clips/20261209-202000-a1b2c3.mp4",
  first_motion_at: ISODate("2026-12-09T12:20:00Z"),
  synced_at: ISODate("2026-12-09T12:20:15Z")
}
```

## `camera_live`

Append-only status samples. The Inject node ticks every second. Its per-camera 1.5-second request gate, timeouts and write backoff mean the cadence is best effort (typically one poll every two timer ticks on an idle flow). The flow suppresses polls for an offline camera for about 30 seconds. Stale recorder state can still yield a row with null or false recorder values. Database errors pause writes to the camera collections for about 30 seconds. Missed live samples are not backfilled. There is no upsert key.

| Field | BSON type and unit |
| --- | --- |
| `_id`, `camera_id` | ObjectId and string camera ID. |
| `received_at`, `board_time` | BSON Dates for receipt in Node-RED and the recorder HTTP server's response clock. |
| `recording`, `trigger` | String open event ID or null; `gecko`, `motion` or null. |
| `tracker` | Null or object with `state` string and `x`, `y` numbers in normalized image coordinates or null. |
| `detector` | Null or object with `label` string and `area_share`, `global_share` numbers in 0–1. |
| `segmenter_alive`, `detector_alive`, `pending_events` | Two booleans and a numeric count of queued events. |

```javascript
{
  camera_id: "camera01", received_at: ISODate("2026-12-09T12:20:02Z"),
  board_time: ISODate("2026-12-09T12:20:02Z"),
  recording: "20261209-202000-a1b2c3", trigger: "gecko",
  tracker: {state: "moving", x: 0.54, y: 0.62},
  detector: {label: "motion", area_share: 0.02, global_share: 0.01},
  segmenter_alive: true, detector_alive: true, pending_events: 0
}
```

## `camera_system` and indexes

`camera_system` is the shared ROCK host telemetry, one insert per minute while data and MongoDB are available, independent of browser activity. Its fields are defined in the Server page.

The reviewed camera flow defines no custom indexes or TTL policy. Verify production index inventory with `getIndexes()`. For owner review, consider a unique `{event_id:1}` only after checking for existing duplicate or missing values, `{camera_id:1,first_motion_at:-1}` for event queries and `{camera_id:1,received_at:-1}` for live status. Each collection has MongoDB's normal `_id` index. Production retention and non-default indexes require confirmation.

**Attach — A5 `video/V3-mongodb-poster.png` or a sanitized frame from `video/V3-mongodb.mp4`.** Show a camera event and live samples with timestamps and omit LAN addresses.
