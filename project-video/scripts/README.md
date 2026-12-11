# Team 02 演示视频素材

`prepare_media.py` 读取素材库和主 checkout，生成剪辑代理、每秒一帧的接触表和占位音乐。需要 Python 3.10+、Pillow 10.1+ 和 PATH 中的 FFmpeg / FFprobe。

```sh
python3 project-video/scripts/prepare_media.py
npm --prefix project-video/scripts ci
PLAYWRIGHT_BROWSERS_PATH=0 project-video/scripts/node_modules/.bin/playwright install chromium --only-shell
node project-video/scripts/capture_screens.mjs "$NODE_RED_ORIGIN"
```

`NODE_RED_ORIGIN` 为现场 Node-RED 的 HTTP 源地址。第二个参数可用录屏文件的名称（去掉 `.mp4`）重录单条。单条重录会在终端列出新的时长和入点，完整重录会重新生成录屏 README。

## 代理与入点

以下文件位于 `project-video/public/media/`。入点和出点是代理内的秒数。源路径、画幅和单句内容见本地 `index.json`。五张原样复制的静帧在 `images/`，逐秒接触表在 `sheets/`。

| 代理 | 时长（秒） | 稳定剪辑区间（秒） |
| --- | ---: | --- |
| `raw-camera-wiring.mp4` | 22.633 | 0.3–3.8，8.5–11.5，20.4–22.3 |
| `raw-undershelf-wiring.mp4` | 6.000 | 0.2–2.7 |
| `raw-router-conduit.mp4` | 30.533 | 11.6–13.5 |
| `raw-thermal-hand.mp4` | 11.233 | 5.8–9.4 |
| `raw-rock-router-hdd.mp4` | 22.267 | 0.4–12.2，21.4–22.1 |
| `raw-ip-camera-mount.mp4` | 21.267 | 0.3–5.4 |
| `night-hand-19khz.mp4` | 26.133 | 0–14.4，17.8–23.3，25.2–26.1 |
| `a5-mongodb.mp4` | 75.800 | 22.5–31.7，36–44，49–51，59–64 |
| `a5-server.mp4` | 80.833 | 73.3–80.7 |
| `a5-hiding.mp4` | 75.067 | 3–28，30.5–40，41.4–46，48.5–53，66.2–75 |
| `a3-ring-buffer-timeline.mp4` | 20.900 | 0–20.9 |
| `a3-hand-vs-toy-gecko.mp4` | 26.000 | 0–26 |
| `a3-toy-gecko-box.mp4` | 30.000 | 0–30 |
| `a3-toy-gecko-raw.mp4` | 20.933 | 0–20.9 |

- 机架下走线保留原片前 6 秒。剪辑避开路由器网络贴纸，尤其是 `raw-router-conduit.mp4` 的 0–10 秒、`raw-rock-router-hdd.mp4` 的 14–19 秒及 `raw-ip-camera-mount.mp4` 的 17–21 秒。V1 中文旧控制台没有生成代理。
- A3 的 21、22、23 号片按 16:9 居中裁切，22、23 号底边的原字幕有截断。上片用英文标明 toy gecko、desk test。
- 夜间手测 JSON 在代理旁。约 15–17 秒和 24 秒有照明切换，选稳定区间可避开黑白闪帧。
- MongoDB 录屏用画中画放大结果区，避开顶部连接信息。A5 服务器代理的推荐段是本组摄像头流程，剪辑时聚焦中间画布。
- `music-placeholder.wav` 为 5:30 的 100 BPM 占位音乐，48 kHz、24-bit 双声道，实测 −16.12 LUFS、−5.23 dBTP。
- **12 月 4 日真守宫片段未找到。** 三路事件接口各返回最近 500 条，最早可见事件是 12 月 10 日。没有下载或标注任何真守宫片段。

现场录屏的时长、时间点和可用性见 [录屏清单](../public/media/screens/README.md)。
