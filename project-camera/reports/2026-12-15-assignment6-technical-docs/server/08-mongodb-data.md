# Server · MongoDB data specifications

MongoDB 4.4.18 serves database `sd5531` to Node-RED from the ROCK. Its data and configuration volumes are on the HDD. Video files remain in the camera output directories. Node-RED's write acknowledgement counters are in flow context. A restarted flow can reset the counters while prior database rows persist. [D016](../../../../docs/DECISIONS.md) · [Disk and MongoDB handoff](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/pull/13) · [Camera flow](../../../flows/camera-recorder.json)

## Server telemetry · `camera_system`

The camera tab samples the Node-RED host every 60 seconds and inserts a row through `mongodb4 insertOne` whenever at least one metric is available and the flow is outside database backoff. The sampler can run without a browser open. GET `/camera-api/system` samples on demand and does not insert a history row. A write error pauses camera-event, live and system writes for about 30 seconds. Unsampled or unsaved host readings leave gaps. This collection has no upsert key or camera ID.

| Field | BSON type | Unit and meaning |
| --- | --- | --- |
| `_id` | ObjectId | MongoDB-generated identity. |
| `received_at` | Date | Node-RED sample time in UTC. |
| `cpu_percent` | Number or null | Aggregate non-idle CPU share, percent, from two samples about 0.5 s apart. |
| `cores` | Integer-valued Number or null | Number of reported logical CPU counters. |
| `load` | Array of three Numbers or null | 1-, 5- and 15-minute load averages in that order. |
| `temp_c` | Number or null | CPU thermal zone reading in °C. Falls back to thermal zone 0 when a named CPU zone is absent. |
| `temp_throttle_c` | Number or null | Highest reported passive trip below the critical trip, or highest passive trip when no critical trip is available, in °C. |
| `temp_critical_c` | Number or null | Lowest reported critical trip, in °C. |
| `mem_percent` | Number or null | `(MemTotal - MemAvailable) / MemTotal × 100` on Linux. |

Synthetic Mongo shell document omitting `_id`:

```javascript
{
  received_at: ISODate("2026-12-09T12:20:00Z"),
  cpu_percent: 31.4, cores: 6, load: [0.82, 0.76, 0.65],
  temp_c: 67.4, temp_throttle_c: 100, temp_critical_c: 105, mem_percent: 28.2
}
```

## Other shared collections

| Collection | Owner and data shape | Write schedule and key |
| --- | --- | --- |
| `camera_events` | IP cam. Event and camera IDs, motion and clip time windows in Unix seconds, BSON Dates `first_motion_at` and `synced_at`, duration, MP4 basename, hash, availability and optional play URL. [IP cam schema and example](../ip-cam/08-mongodb-data.md) | Polls every 15 seconds and upserts changed events by scalar `event_id`. |
| `camera_live` | IP cam. ID, board and receive BSON Dates, state flags, normalized target position and change ratios. [IP cam schema and example](../ip-cam/08-mongodb-data.md) | Append on successful eligible per-camera status poll. The flow has a 1 s timer and a 1.5 s per-camera request gate. |
| `thermal_frames` | Thermal module, documented in PR #13. Device/frame IDs, sensor pixels and receive time. The history branch converts a valid capture epoch to a BSON Date. [Thermal handoff](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/pull/13) | The documented history writer inserts validated frames. Cadence depends on the thermal publisher and flow, and belongs to the thermal module's contract. |
| `hiding_sensor_data`, `hiding_events`, `hiding_weights`, `hiding_settings` | Hiding module. Sensor payload plus receive Date; typed event plus Date; weight in grams with Date and source; current range configuration at `_id:"healthy_ranges"` with update Date. [Hiding schema and flow](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/pull/18) | Sensor-arrival or user/device-event driven. Weights use `at` as upsert key. Per-module writer owns event updates. |
| `leds_button` and other team collections | Respective team flow. Use the agreed contract for fields, units and time semantics. [Sensor onboarding](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/pull/13) | Collection-specific cadence and key. |

The Server owns storage and access to the shared database. Each contributing team owns its data schema and index needs. The camera flow defines no custom indexes. MongoDB adds its normal `_id` indexes. Consider `{received_at:-1}` for server telemetry after checking production query patterns and existing indexes. The Hiding flow explicitly requests ascending indexes on `hiding_sensor_data.received_at`, `hiding_events.at` and unique `hiding_weights.at`. Ask the respective owners to verify deployed indexes and retention. A new team should keep its own namespace and verify its index and upsert design with representative messages.

**Attach — A5 `video/V3-mongodb-poster.png`.** Add a sanitized capture of a `camera_system` document and the actual index inventory from the owner.
