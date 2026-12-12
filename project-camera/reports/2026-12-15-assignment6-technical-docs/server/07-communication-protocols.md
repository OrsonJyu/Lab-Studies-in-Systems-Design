# Server · Communication protocols

| Connection | Contract |
| --- | --- |
| Laptop to ROCK | SSH TCP 22 for authorized deployment and maintenance, verified host key. Optional authorized Tailscale access extends reachability to the ROCK. It does not replace the team LAN's camera links. |
| Cameras to recorder processes | The ROCK initiates RTSP/TCP to each camera on 554, using main H.264 for saved video and substream H.264 for detection and preview. It uses ONVIF/SOAP at `http://<CAMERA_IP>:8899/onvif/device_service` for clock management. DVRIP TCP 34567 is a vendor camera management port for camera settings where enabled. Use it from the private bench LAN. [Stream probe](../../../experiments/2026-11-05-home-stream-probe/README.md) · [Vendor network settings](https://www.xiongmaitech.com/en/index.php/service/problem_info/139/34) |
| Browser to Node-RED | HTTP TCP 1880. Dashboard at `/dashboard`, cameras at `/dashboard/camera`. Per-camera JSON requests go through `/camera-api`. Webview media uses direct HTTP on 8080–8082. Serve the console and media over compatible schemes for browser playback. |
| Node-RED to MongoDB | MongoDB wire protocol, host loopback TCP 27017, `directConnection=true`, DB `sd5531`. The dated deployment has Node-RED on host networking, so its loopback reaches the host's MongoDB listener. Other LAN clients send data to their agreed Node-RED flow. |
| Team sensors to Node-RED | Per-team ingress. For example the thermal client sends WebSocket JSON to `ws://<ROCK_IP>:1880/thermal`. A different team can use an agreed new WebSocket listener path or have Node-RED dial an existing device's WebSocket service. mDNS names depend on local device and runtime resolution. [Sensor onboarding](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/pull/13) |

## HTTP/JSON integration

Set the client base to `http://<ROCK_IP>:1880`. GET `/camera-api/cameras` returns an array of `{id,name,configured,base}` entries. The IDs are `camera01`, `camera02` and `camera03`. Their direct webview ports are 8080, 8081 and 8082.

| Method | Node-RED path | Contract |
| --- | --- | --- |
| GET | `/camera-api/system` | `{t,cpu_percent,cores,load,temp_c,temp_throttle_c,temp_critical_c,mem_percent}`. `t` is Unix **milliseconds**, percent is 0–100, load is the 1/5/15-minute array and temperatures are °C. Unavailable metrics are null. On Linux the sampler uses two CPU counter samples and reads procfs and the CPU thermal zone. Returns 503 with `{error}` when all metrics are unavailable. |
| GET | `/camera-api/<camera>/status` | `{board_time,recorder}`. Time fields are Unix **seconds**. A null or stale recorder snapshot can accompany HTTP 200. Check age from `recorder.t` (0 to less than 5 s) and process flags before using it. |
| GET | `/camera-api/<camera>/events`, `/camera-api/<camera>/scenes` | Arrays of event metadata or scene markers. Events include current `on_board`; scenes contain `t` (Unix seconds) and `global_share` (0–1). |
| GET | `/camera-api/<camera>/summary` | `{recorder:{running,fresh,since,pid},disk:{path,free_bytes,total_bytes,clips},database:{events_synced,live_written}}`. Acknowledgement counters can reset with flow context and do not establish recorder freshness. |
| POST | `/camera-api/<camera>/roi` | JSON `{"points":[[0.1,0.2],[0.8,0.2],[0.8,0.9]]}` for a normalized polygon of 3–12 vertices (top left origin). Null clears it. Returns saved points. |
| POST | `/camera-api/<camera>/recorder` | JSON `{"action":"start"}` or `{"action":"stop"}`. Returns `{running,changed,message}`. Stop may take up to 30 s while the recorder attempts to finalize an open clip. |

The four camera GET operations and two POST operations forward to the same names under `/api/` on the selected direct recorder. Board metrics and camera discovery are local to Node-RED. Controls use JSON with a maximum body size of 4096 bytes at the recorder. The shared proxy sends JSON with `Cache-Control: no-store`. Unknown camera/route yields 404, missing base 503, and unavailable or invalid upstream JSON 502. Invalid control body gives 400 and recorder process failure 409. Timeouts are 4 seconds ordinarily and 35 seconds for recorder control. Read summary if the outcome of a control call is uncertain. Keep unauthenticated controls on the approved team network.

Read live images at `http://<ROCK_IP>:<WEBVIEW_PORT>/live.mjpg` (multipart MJPEG), single pictures at `/snapshot.jpg` (JPEG) and MP4 at `/clips/<filename>.mp4` (single-range HTTP playback). The recorder's direct summary lacks the database object.

## Cross-team writes

Send JSON over the team's agreed connection. For a new sensor, agree on the device ID, message sequence, optional boot ID, field types and units, route, collection and time semantics. A Node-RED JSON/Function branch validates the message and adds `received_at: new Date()` before writing to the assigned team collection. Configure a `mongodb4` node for database `sd5531`, collection mode and `insertOne`, passing `msg.payload = [document]`. Check the returned `acknowledged` and `insertedId` with a read-back. If an independently designed flow needs retry deduplication, agree on its upsert key and index with the owner first.

For example, the thermal module uses `thermal_frames` for sensor frames, and Hiding's own tab uses collections such as `hiding_sensor_data` and `hiding_events`. Each owns its API and data contract. For a new team, keep the Node-RED tab and page paths separate and reuse the established local MongoDB client or its verified connection settings. [Cross-team guide, PR #13](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/pull/13) · [Hiding example, PR #18](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/pull/18) · [Camera flow](../../../flows/camera-recorder.json)

**Attach — A5 `images/screens/hiding-history.png`.** Caption as a separate team's history view backed by the shared database.
