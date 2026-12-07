# Thermal imaging module

**Handoff · 7 December 2026 (Hong Kong).** The MLX90642 measures a 32 × 24 temperature field. An ESP32-C3 sends the field to Node-RED on the ROCK 4C+ over the team's dedicated router. A browser can show the live heatmap while MongoDB retains selected frames for later comparison.

| Start here | What you can verify |
| --- | --- |
| [ESP32-C3 sketch](firmware/thermal_data_com_WS_V2/thermal_data_com_WS_V2.ino) | December 3 local V2 source, with network settings moved to a private header. The published sketch compiled with placeholder settings. |
| [Node-RED flow](flows/thermal-beta.json) | November 19 beta export with the database URI removed. Includes the live Dashboard and MongoDB writer. |
| [Export the deployed ROCK flow](flows/README.md) | Download the thermal and history tabs, remove private settings and check the copy in a test editor. |
| [Deployment and handoff](AGENTS.md) | December 3 storage cutover, evidence for the later Dashboard, remaining tests and how another group can join. |

## December 4 development snapshot

The [NTP V4 sketch](firmware/thermal_data_com_WS_NTP_V4/thermal_data_com_WS_NTP_V4.ino) compiled for ESP32-C3 with placeholder settings. Copy its example header as described below. **Check the wiring first.** V2 uses SDA 4 / SCL 5. The V4 draft uses SDA 5 / SCL 4. Select the pins that match the actual assembly. No V4 flash or time-sync test has been confirmed.

V4 keeps capture_ms as uptime and adds captured_at_ms (Unix milliseconds) only after the first SNTP reply of the boot. The [storage, history query and Dashboard player](flows/history/README.md) still search by received_at. This keeps older rows accessible. The history page was reported blank on December 4. The snippets have offline tests but are not a complete export of the running ROCK.

For the current access incident start with the [field checklist](../docs/commands/troubleshooting.md). See also the [command reference](../docs/commands/README.md) and [sensor onboarding guide](../docs/guides/SENSOR_ONBOARDING.md).

## One frame on the wire

The ESP32 opens a WebSocket **client** connection to `ws://<rock-host>:1880/thermal`. Each text message contains one JSON object. Node-RED listens on that path and parses the text in `msg.payload`.

| Field | JSON type | Meaning in the V2 sketch |
| --- | --- | --- |
| `schema_version` | number (integer) | Fixed at 1. |
| `device_id` | string | Defaults to `sd5531-thermal-01`. Assign a distinct value in the sketch before testing a second device. |
| `frame_id` | number (integer) | Unsigned 32-bit counter incremented before each send attempt, starting at 1 after boot. A failed send can leave a gap. |
| `capture_ms` | number (integer) | Unsigned 32-bit device uptime sampled after reading the array. Restarts at boot and eventually wraps. |
| `width`, `height` | numbers (integers) | 32 columns, 24 rows. |
| `unit` | string | Fixed at `C` (degrees Celsius). |
| `pixels` | array of numbers | 768 finite temperatures in sensor read order, serialized to two decimal places. |

The receiver adds `received_at` as a BSON Date in the storage branch. Use it for wall-clock history queries. V2 has no UTC timestamp. It targets one read every 250 ms, skips sending while disconnected and has no replay queue. Wi-Fi retries every 10 s in addition to auto-reconnect. WebSocket retries every 5 s with heartbeat enabled. Serial send success measures the local send call; use the receiver and database to confirm arrival and storage.

## Run the firmware and inspect the beta

1. For V2, connect MLX90642 SDA to GPIO 4 and SCL to GPIO 5, with shared ground and the supply specified for your sensor board. The sketch probes I²C address `0x66` at 400 kHz before starting Wi-Fi.
2. Open the sketch folder in Arduino IDE. Copy `thermal_local.example.h` to `thermal_local.h` beside the sketch and fill in the team Wi-Fi and ROCK hostname or reserved address privately. The latter file is ignored by Git. The compile check used ESP32C3 Dev Module, esp32 core 3.3.12, WebSockets 2.7.2 and MLX90642 1.0.3. Monitor at 115200 baud.
3. To reproduce the older receiver, import the beta in a separate Node-RED test instance. Its export declares `@flowfuse/node-red-dashboard` 1.36.0 and `node-red-contrib-mongodb4` 3.4.0. Configure the MongoDB client privately against a test database before deploying. The live page in this export is `/dashboard/page1`.
4. Open the live page, then check the parsed frame in Debug. Compare its device ID and frame number with the stored document. The beta validates the pixel count and finite values, adds `sensor_type`, `test_run` and `received_at`, then passes `[document]` to `insertOne` on `thermal_frames`. Its one-second throttle is shared across devices. A second sender can lose storage slots even if both streams reach Debug.

The beta predates the disk cutover and the reported history UI. Importing it over the shared ROCK configuration could replace newer work.
