# IP cam · Source code

Three PoE IP cameras supply video to separate recorder instances on the team's ROCK 4C+. The camera module runs on Python and FFmpeg with a Node-RED console. ESP32-C3 source is inapplicable to this module.

| File | Responsibility |
| --- | --- |
| [`recorder.py`](../../../src/recorder/recorder.py) | Receives the main RTSP stream, keeps a keyframe-aligned rolling buffer in RAM and assembles event MP4s and JSON sidecars. Decodes a low-resolution detection feed through FFmpeg. Applies luminance smoothing, an area mask and scene-change rules, then passes the frames to the tracker. |
| [`tracker.py`](../../../src/recorder/tracker.py) | Learns a per-pixel background, picks and follows foreground candidates and reports tracking state and displacement. The gecko trigger requires sustained movement of a tracked target. |
| [`webview.py`](../../../src/recorder/webview.py) and [`webview.html`](../../../src/recorder/webview.html) | Run the per-camera HTTP service, on-demand MJPEG preview, playback, standalone browser UI and recorder controls. |
| [`cam_time.py`](../../../src/recorder/cam_time.py), [`config.example.json`](../../../src/recorder/config.example.json), [`start.sh`](../../../src/recorder/start.sh) and [`stop.sh`](../../../src/recorder/stop.sh) | ONVIF clock handling, example settings and per-instance process startup and stop. |
| [`camera-recorder.json`](../../../flows/camera-recorder.json) and [`camera-console.vue`](../../../flows/camera-console.vue) | Importable Node-RED tab and the Vue source embedded in its Camera console node. The flow polls recorders, writes MongoDB, runs the JSON proxy and supplies a console with live views, ROI editing, recorder controls, timelines and playback. |
| [`gecko_rock.py`](../../../deploy/gecko_rock.py), [`update_console.py`](../../../deploy/update_console.py) and [`preflight.py`](../../../deploy/preflight.py) | Deployment and instance management, optional console-only replacement and read-only demo checks. |

At the reviewed commit, deployed defaults target 4 seconds of pre-roll and 5 seconds of stillness before event closure. The main stream uses nominal 2-second segments and a 60-second RAM window. Pending events retain the segments they need. Complete segments can extend the saved window past the requested boundaries. Actual pre-roll and media duration are recorded separately. [Code snapshot `ca7a06e`](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/tree/ca7a06ebc3bdedf8eb1715e63d5bdc49309db7a8/project-camera)

**Attach after the post-demo merge into `main` — `IP-cam-source.zip`** (proposed filename). Package the recorder and tests, deploy tools, flow export and Vue source from that exact commit. Record the commit SHA and exclude local configuration, keys, stream credentials, logs and deployed flow backups.

**Attach — A5 `images/screens/camera-console.png`.** Use a sanitized crop of the shared Dashboard with the camera cards, console and event timeline visible.
