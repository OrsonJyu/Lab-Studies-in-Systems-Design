# IP cam · Communication protocols

## Camera and browser connections

| Interface | Endpoint or transport | Contract |
| --- | --- | --- |
| RTSP | Camera TCP 554, RTP interleaved over RTSP/TCP | A separate stream for each profile. The installer uses channel 0, stream 0 (main) or stream 1 (substream), and stores each full URI privately on the ROCK. The 5 November unit reported H.264 main at 2560×1440 and substream at 800×448, both 20 fps, with a 2-second keyframe interval. The recorder copies the main stream and processes the substream at 10 fps by default. [Stream probe](../../../experiments/2026-11-05-home-stream-probe/README.md) |
| ONVIF | SOAP over HTTP at `http://<CAMERA_IP>:8899/onvif/device_service` | Use `GetSystemDateAndTime` for a clock check, `SetSystemDateAndTime` for the approved clock calibration and media profile queries for stream discovery. The tested unit advertised PullPoint motion events. The recorder determines motion from decoded images. Media playback comes from the ROCK. [Clock experiment](../../../experiments/2026-11-05-home-camera-clock-set/README.md) · [ONVIF specifications](https://www.onvif.org/profiles/specifications/) |
| DVRIP | Camera TCP 34567 | Vendor management channel, also shown as TCP or Media Port on compatible tooling. For bench setup use the vendor's device manager on the team LAN, select the camera by the privately assigned address and review network/encoding settings. Confirm the IP assignment, media port and two H.264 profiles before saving approved changes. DVRIP is outside the recorder runtime and the per-camera HTTP API. All three installed units returned their settings over DVRIP in the capture below. [Vendor network settings](https://www.xiongmaitech.com/en/index.php/service/problem_info/139/34) |
| MJPEG | Webview `GET /live.mjpg` | HTTP `multipart/x-mixed-replace; boundary=frame` with JPEG frames. Uses the substream, defaults to 10 fps at 800 pixels wide and starts on demand. HTTP 200 opens the stream. Use frame arrival to confirm that live video is advancing. |
| Snapshot | Webview `GET /snapshot.jpg` | Fresh `image/jpeg`, or 503 when a frame cannot be obtained. Used when editing the ROI. |
| Playback | Webview `GET /clips/<filename>.mp4` | `video/mp4`. A valid single `Range: bytes=…` yields 206. A request without a usable range gets the full file. Missing clip gives 404. Use the `file` from the event when `on_board` is true. |

![Main and substream encoding, day/night settings, and network ports for all three lab cameras](assets/camera-settings.png)

*Settings of the three cameras, read over DVRIP without changing anything (12 December, 10:34 HKT). [Configuration values](assets/camera-settings.json) · [DVRIP field reference](https://pkg.go.dev/greendrake.nz/go/dvrip).*

## Recorder HTTP/JSON

Direct base `http://<ROCK_IP>:<WEBVIEW_PORT>`, where camera01, camera02 and camera03 use 8080, 8081 and 8082. All listed JSON operations return 200 on success and JSON responses have `Cache-Control: no-store`. Use `Content-Type: application/json` and a body of at most 4096 bytes for POST.

| Method and direct route | Response or request body |
| --- | --- |
| GET `/api/status` | `{board_time, recorder}`. `board_time` is ROCK Unix seconds. `recorder` is the latest state or null. See state fields below. |
| GET `/api/events` | Array of up to 500 recent sidecars, newest filename first, with `on_board` added based on current MP4 presence. See the MongoDB section for the event fields. |
| GET `/api/scenes` | Recent scene-change records `[{t, global_share}, …]` in log order, up to 500 lines examined. `t` is Unix seconds and `global_share` a fraction of eligible pixels that changed. |
| GET `/api/summary` | `{recorder:{running,fresh,since,pid},disk:{path,free_bytes,total_bytes,clips}}`. `since` is Unix seconds or null, `pid` integer or null and `clips` a count of MP4 files. Disk byte counts become zero when the output path cannot be inspected. |
| POST `/api/roi` | `{"points":[[0.1,0.2],[0.8,0.2],[0.8,0.9],[0.1,0.9]]}` sets a polygon and returns the saved points. Use 3–12 `[x,y]` pairs, normalized to [0,1] from top-left over the full image. Vertices need to enclose a nonzero area and are rounded to four decimal places. `{"points":null}` clears the polygon. A missing `points` field also requests a clear, so always send it explicitly. Invalid input returns 400 with `{error}`. |
| POST `/api/recorder` | `{"action":"start"}` or `{"action":"stop"}`; returns `{running,changed,message}`. Repeating an action on the same state returns `changed:false`. Invalid input returns 400. A process failure or stop timeout returns 409. Stop waits up to 30 seconds and attempts to save any open event as partial while the webview stays available. |

Recorder state fields:

| Fields | Meaning |
| --- | --- |
| `t`, `pre_roll_s`, `still_s`, `ring_seconds` | ROCK Unix time of snapshot, requested pre-roll, still window and current buffered duration, all in seconds. The recorder writes state about twice per second. Consider state fresh at `0 <= board_time - recorder.t < 5`; use summary separately for actual process state. |
| `segmenter_alive`, `detector_enabled`, `detector_alive`, `trigger` | Booleans and trigger mode `gecko`, `motion` or null. |
| `roi`, `global_fraction` | Normalized ROI vertices or null, and the global change threshold as a fraction. |
| `detector` | Null before results, otherwise `at` (Unix seconds), `label` (`still`, `pending`, `motion`, `scene`, `settling`, `small` or `large`), `global_share`, `area_share` (fractions), `box` (normalized `[x0,y0,x1,y1]` or null) and `largest_px` (analysis pixels). |
| `tracker` | Null or state `learning`, `searching`, `moving`, `still` or `lost`. Position and box are normalized. Tracking timestamps are Unix seconds. A learning snapshot can have `progress` and no position. `trail` is an ordered array of normalized `[x,y]` pairs. |
| `open_event`, `pending_events` | Null or `{event_id,first_motion,last_motion,sources}` for the active event, and a count of events waiting for assembly. Motion times are Unix seconds. |

## Shared Node-RED proxy

Base `http://<ROCK_IP>:1880`. GET `/camera-api/cameras` returns `[{id,name,configured,base}, …]`. Discover the configured instances, then query GET `/camera-api/<camera>/status`, `events`, `scenes` or `summary`. POST the same bodies as above to `/camera-api/<camera>/roi` or `recorder`. Summary adds `database:{events_synced,live_written}`, run-time acknowledgement counters. Media goes directly to the webview. When accessing the Dashboard through the authorized Tailscale interface, the console uses the page hostname and the camera's webview port for media.

The proxy preserves a valid upstream JSON status, including recorder 400 and 409. It returns JSON 404 for unknown cameras or routes, 503 for an unconfigured camera and 502 for timeout, connection failure or malformed upstream JSON. Timeout is 4 seconds for ordinary requests and 35 seconds for recorder control. Treat 502 after a control command as an unknown result and recheck the summary before repeating it. The controls are unauthenticated and intended for the authorized team network.

```sh
curl -fsS 'http://<ROCK_IP>:1880/camera-api/cameras'
curl -fsS 'http://<ROCK_IP>:1880/camera-api/camera01/summary'
curl -fsS 'http://<ROCK_IP>:1880/camera-api/camera01/events'
```

[Webview source](../../../src/recorder/webview.py) · [Recorder state and detector](../../../src/recorder/recorder.py) · [Node-RED proxy](../../../flows/camera-recorder.json)
