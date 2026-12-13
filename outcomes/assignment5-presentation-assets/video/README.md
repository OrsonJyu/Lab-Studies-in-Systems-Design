# Assignment 5 camera demo videos

Each MP4 is 1920 × 1080 at 30 fps, with H.264 video, silent AAC audio, a 1.5 s title card, and burned-in English captions. Each PNG poster is a 1920 × 1080 frame from the finished cut. File sizes use decimal MB.

| Video | Duration | MP4 size | Poster frame | PNG size |
| --- | ---: | ---: | ---: | ---: |
| [V1-console.mp4](V1-console.mp4) | 39.50 s | 4.93 MB (4,929,603 bytes) | [28.50 s](V1-console-poster.png) | 0.98 MB |
| [V2-motion-trigger.mp4](V2-motion-trigger.mp4) | 42.80 s | 21.66 MB (21,656,571 bytes) | [14.50 s](V2-motion-trigger-poster.png) | 1.95 MB |
| [V3-mongodb.mp4](V3-mongodb.mp4) | 36.50 s | 1.54 MB (1,542,542 bytes) | [16.50 s](V3-mongodb-poster.png) | 0.76 MB |
| [V4-server.mp4](V4-server.mp4) | 43.00 s | 3.22 MB (3,222,340 bytes) | [40.00 s](V4-server-poster.png) | 0.85 MB |
| `V6-hiding.mp4` (another team's work, file library `localdata/` only) | 36.50 s | 1.52 MB (1,515,657 bytes) | 25.50 s | 0.32 MB |

The source times below are seconds from the start of each original file. In/out points are listed in playback order after the title card. The screen sources are the MP4 edit copies in the file library's `localfiles/assignment5/video-raw/`; the night clip `camera01-20261209-202929-28e833-night-hand-19khz.mp4` is in `localfiles/assignment5/`. Neither is in the repository.

## V1-console

Title background frame from `V1-console.mp4` at 35.000 s.

| Source | In | Out | Shot |
| --- | ---: | ---: | --- |
| `V1-console.mp4` | 1.800 | 8.000 | Camera 01 |
| `V1-console.mp4` | 11.500 | 16.500 | Camera 02 |
| `V1-console.mp4` | 18.000 | 23.000 | Camera 03 |
| `V1-console.mp4` | 25.000 | 29.800 | Recording controls and stopped status |
| `V1-console.mp4` | 29.800 | 41.800 | Saved event opens from the timeline |
| `V1-console.mp4` | 76.500 | 81.500 | Console after the playback sheet closes |

Camera selection, MJPEG live view, recording controls, and timeline playback. The recorders were stopped during the take. The caption names the two visible buttons and the footage shows their state without operating them.

## V2-motion-trigger

Title background frame from `camera01-20261209-202929-28e833-night-hand-19khz.mp4` at 7.000 s.

| Source | In | Out | Shot |
| --- | ---: | ---: | --- |
| [`20261209-201304-a25e71.mp4`](http://192.168.1.161:8080/clips/20261209-201304-a25e71.mp4) | 0.000 | 7.300 | Earlier hand test and visible pre-roll |
| `camera01-20261209-202929-28e833-night-hand-19khz.mp4` | 0.000 | 26.133 | Complete low-light hand event |
| `V1-console.mp4` | 28.500 | 30.350 | Saved event marker in lane 01 |
| `V1-console.mp4` | 31.600 | 37.600 | Clip playback and stillness metadata |

The 20:13:04 HK shot starts with just over 4 s before the hand enters. The recorder logged motion at source +5.902 s. The complete 20:29:29 HK low-light take starts with the hand already in view. Its event JSON places the trigger at source +4.962 s, marked at 13.77 s in the export. The closing console shots show the saved marker and the event’s 5 s stillness rule. The lighting transition is identified as an environment change. Both camera clips match their recorded SHA-256.

## V3-mongodb

Title background frame from `V3-mongodb.mp4` at 25.000 s.

| Source | In | Out | Shot |
| --- | ---: | ---: | --- |
| `V3-mongodb.mp4` | 46.500 | 52.500 | First status query |
| `V3-mongodb.mp4` | 58.500 | 63.500 | Second status query |
| `V3-mongodb.mp4` | 21.500 | 29.500 | Two saved event records |
| `V4-server.mp4` | 74.300 | 79.300 | Event polling and upsert flow |
| `V3-mongodb.mp4` | 34.000 | 39.000 | First temperature reading |
| `V3-mongodb.mp4` | 68.200 | 74.200 | Second temperature reading |

The read-only shell capture shows `camera_live` advancing from 220,313 to 220,329 documents and `camera_system` showing readings one minute apart. It shows two previously saved `camera_events` rows. The 15 s polling and upsert are shown in the Node-RED flow. The recorders were stopped during the shell capture, so no new clip event was generated.

## V4-server

Title background frame from `V4-server.mp4` at 13.000 s.

| Source | In | Out | Shot |
| --- | ---: | ---: | --- |
| `V4-server.mp4` | 2.000 | 7.000 | Console overview and live metrics |
| `V4-server.mp4` | 7.000 | 13.000 | Close-up of CPU and temperature |
| `V3-mongodb.mp4` | 34.000 | 38.000 | First temperature reading |
| `V3-mongodb.mp4` | 68.200 | 72.200 | Second temperature reading |
| `V4-server.mp4` | 27.500 | 31.500 | Shared flow tabs |
| `V4-server.mp4` | 35.000 | 47.000 | Team flow montage (2×) |
| `V4-server.mp4` | 59.000 | 73.000 | Team flow montage (2×) |
| `V4-server.mp4` | 74.000 | 79.500 | Recorder API route |

The console shows live board metrics. The MongoDB excerpts show readings at 13:06:01 and 13:07:01 UTC. The editor montage shows multiple team flows on the same instance and ends on the recorder API path. Recorder independence is explained as system architecture.

## V6-hiding

Another team's work. Its source and cut are kept only in the file library's `localdata/`.

Title background frame from `V6-hiding.mp4` at 10.000 s.

| Source | In | Out | Shot |
| --- | ---: | ---: | --- |
| `V6-hiding.mp4` | 2.000 | 9.000 | Stored dashboard readings |
| `V6-hiding.mp4` | 9.000 | 16.000 | Heater switch state |
| `V6-hiding.mp4` | 29.900 | 36.400 | Climate history |
| `V6-hiding.mp4` | 40.500 | 47.000 | Heating cycles |
| `V4-server.mp4` | 62.500 | 66.500 | Hiding MongoDB flow |
| `V4-server.mp4` | 74.500 | 78.500 | Camera MongoDB flow |

The dashboard shows the last stored switch state while the device was offline. The History tab shows stored heating cycles. The MongoDB integration is illustrated by the Hiding and camera write nodes in Node-RED.
