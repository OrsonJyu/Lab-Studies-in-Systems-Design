---
id: guide-node-red-mongodb-integration
type: guide
updated_on: 2026-12-04
status: proposal
aliases: [Node-RED dashboard, MongoDB, 实时画面接入, 录像入库, 数据库接入方案]
related: [D015, D016, ws-preroll-recording]
---

# 摄像头数据接入 Node-RED dashboard 与 MongoDB（方案）

> **状态：部署位置已定（[D016](../DECISIONS.md)），摄像头这一侧的 flow 仍未实现、未测试。** 依据是 recorder 0.3（[`recorder.py`](../../project-camera/src/recorder/recorder.py)、[`webview.py`](../../project-camera/src/recorder/webview.py)）现有的接口。dashboard 给谁看还没有确定（见文末）。

## 0. 最终部署配置（2026-12-04 课堂公布）

| 项目 | 取值 |
| --- | --- |
| 部署主机 | ROCK 4C+（Node-RED 和 MongoDB 都在板上） |
| Node-RED 端口 | 1880 |
| MongoDB 版本 | 4.4.18 |
| MongoDB 地址 | `mongodb://127.0.0.1:27017/?directConnection=true` |
| 数据库 | `sd5531` |
| 设备发现 | mDNS |

Wi-Fi 名称和密码当场公布，不写进仓库，放在各自被忽略的本地配置里。热成像组已按这套配置部署，见 [PR #13 的热成像交接](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/pull/13)（截至本次更新尚未合并）。

部署前要核对的两点：

- **`127.0.0.1` 只在 Node-RED 和 MongoDB 共用网络时有效。** 热成像交接写的是 Node-RED 跑在 Docker 容器里。容器若用默认 bridge 网络，`127.0.0.1` 指向容器自己，连不上 MongoDB。先在 ROCK 上用 `docker inspect <容器> --format '{{.HostConfig.NetworkMode}}'` 确认是 `host`；不是的话，把地址换成 MongoDB 容器名（同一 Docker 网络）或宿主机地址。
- **mDNS 尚未在 ESP32 上验证。** 设备端先填 ROCK 的固定地址，mDNS 测通后再换成 `.local` 主机名。

基本原则：**视频本身不放进 MongoDB，数据库只存描述视频的数据**，比如事件时间、守宫位置、文件在哪、SHA-256。视频照样以 MP4 文件存在硬盘上，Node-RED 通过 HTTP 去取。

```text
摄像头 ──RTSP──> ROCK 4C+ ┬ recorder.py + webview.py :8080
                          │  ├─ /live.mjpg    实时画面 ──────────────> dashboard (img 标签，浏览器直连)
                          │  ├─ /api/status   当前状态（约 0.5 秒更新）──> Node-RED ──> dashboard 文字、指标
                          │  ├─ /api/events   事件记录（JSON）─────────> Node-RED ──> sd5531.camera_events
                          │  └─ /clips/xxx.mp4 片段，可拖动 ───────────> dashboard 的 video 标签
                          └ Node-RED :1880 ──127.0.0.1:27017──> MongoDB 4.4.18（同一块板）
```

## 1. 实时画面显示在 Node-RED dashboard 上

现有接口已经够用，recorder 不需要改。

- **画面**：在 dashboard 里放一个 `ui_template` 节点，写一个 img 标签指向 `http://<ROCK地址>:8080/live.mjpg`。这个地址由看 dashboard 的浏览器去连，所以要写 ROCK 的局域网地址，不能写 `127.0.0.1`；Node-RED 自己读 `/api/status`、`/api/events` 时，若容器是 host 网络，可以用 `127.0.0.1:8080`。浏览器原生支持这种 MJPEG 流，大约每秒 10 帧。Node-RED 本身不能直接播放 RTSP，所以不要让它直接连摄像头。
- **状态**：用 `inject` 节点每 1 秒触发一次，经 `http request` 读 `/api/status`，再接到文字或指标控件。可以显示的有：是否在录（`open_event`）、画面变化量（`detector.area_share`）、守宫状态和坐标（`tracker.state/x/y`）。
- **回放**：用 `/api/events` 生成列表，点一条就在 video 标签里播放 `/clips/<event_id>.mp4`。这个地址支持 Range，可以拖动进度条。
- 旧版 `node-red-dashboard` 和新版 FlowFuse Dashboard 2.0 都有 template 节点，两种都能用。

几点限制：

- 打开 dashboard 的浏览器必须能访问 ROCK。现在 ROCK 只在隔离交换机上，而且 `webview.py` 没有登录，不要为了这个把它接到校园网。
- dashboard 如果走 HTTPS，浏览器会拦掉 http 的画面（mixed content）。
- 每多一个观看来源，就多占摄像头一路 RTSP。所有观看者共用一个转码进程，这点没问题。

## 2. 实时数据能接到 MongoDB 吗？

能，存的是数据，不是视频流。`sd5531` 是各组共用的库（已有 `thermal_frames`、`audio` 等），摄像头的 collection 都加 `camera_` 前缀。建议分三个：

| collection | 来源 | 频率 |
| --- | --- | --- |
| `camera_events` | `/api/events`，每个事件一条，带运动时刻、片段起止、实际预录秒数、状态、SHA-256 | 每个事件一次 |
| `camera_tracks`（普通 collection，按 `t` 建索引） | 守宫的 `t / state / x / y` | 1 Hz |
| `camera_status_changes` | 开始录、停止录、断流、环境变化这类状态变化 | 只在变化时写 |

**最省事的接法**：Node-RED 每 5–10 秒读一次 `/api/events`，按 `event_id` 做 upsert（重复读不会产生重复记录）。MongoDB 节点用 `node-red-contrib-mongodb4`。recorder 保持只用 Python 标准库，不用加 pymongo。以后要实时推送，再考虑让 recorder 发 MQTT，由 Node-RED 订阅后写库。

有两件事要先知道：

- **MongoDB 在 ROCK 上只能用 4.4。** RK3399 是 ARMv8.0，官方 MongoDB 5.0 及以后的 ARM 版本要求 ARMv8.2-A，在这块板上会 "Illegal instruction" 起不来，所以最终配置定为 4.4.18。4.4 已停止维护，time-series collection（5.0 才有）也用不了，`camera_tracks` 只能建成普通 collection，按 `t` 建索引。板子内存小，每秒写入要节制；热成像交接里数据目录已放到外置硬盘。
- **守宫的 1 Hz 轨迹目前没有对外接口。** `recorder.py` 只把它写进板上的轨迹文件（`self.track_file`），`/api/status` 只给当前这一刻的位置。要完整存进 `camera_tracks`，需要给 `webview.py` 加一个小接口，比如 `/api/track?since=`，或者改发 MQTT。这属于代码改动，按仓库规则要走分支加 PR。

## 3. 硬盘上的录像怎么让 Node-RED 和 MongoDB 读到

Node-RED 和 MongoDB 不去解析 MP4 的内容，它们读的是**每个 MP4 旁边的同名 `.json` 记录**，里面已经有时间、时长、SHA-256、状态。按 D015，这些 JSON 一直留在 ROCK 的 `~/sd5531/events/`，正好和 Node-RED 在同一块板上。

1. **补录已有文件**：一次性扫描 `~/sd5531/events/*.json`，用 `mongoimport` 或者一个 Node-RED flow 都行，全部 upsert 进 `camera_events`。Node-RED 在容器里时，要先把这个目录挂载进容器（只读即可）。
2. **之后自动跟上**：Node-RED 的 `watch` 节点监视这个目录，出现新的 json 就读进来写库，同时写上 `video.location`（`rock` 或 `mac`）、`video.path` 和播放 URL。也可以只靠 `/api/events` 轮询，不挂载目录。
3. **播放**：还在 ROCK 上的片段用 `/clips/`。已经移到 Mac 的片段，板上的 Node-RED 读不到；要在 dashboard 回放，得让 Mac 提供 HTTP，或者改为把视频留在 ROCK 的外置硬盘（见待确定）。
4. **位置变化**：按 [D015](../DECISIONS.md)，视频核对哈希后会从 ROCK 移到 Mac，`/api/events` 里 `on_board` 会变成 `false`。Node-RED 看到这个变化时，就更新那条记录的 `video.location`，同一个 `event_id` 始终只有一条记录。

不建议用 GridFS 把 MP4 存进 MongoDB。数据库会迅速变大，备份和查询都会变慢，而且 webview 已经能提供拖动播放。

## 待确定

1. ~~Node-RED 和 MongoDB 装在哪台机器上？~~ 已定：都在 ROCK 4C+（D016）。
2. dashboard 只在实验网内看，还是要给别的组远程访问？如果要远程访问，就得先加登录或者加一层反向代理。
3. ROCK 上 Node-RED 容器的网络模式，决定 `127.0.0.1` 能否连到 MongoDB（见第 0 节）。
4. 摄像头 ROCK 是否就是跑 Node-RED 的那块 ROCK，摄像头所在的隔离交换机和公布的 Wi-Fi 网络怎么连通。
5. ROCK 已接外置硬盘后，D015“录像移到 Mac”是否保留。保留则 dashboard 回放需要 Mac 配合。

第一步已做成可导入的流程：[`project-camera/flows/camera-recorder.json`](../../project-camera/flows/README.md)，包括实时画面、状态和事件同步到 `sd5531.camera_events`，不需要改 recorder；已在本机用模拟接口测过，尚未接真摄像头、未在 ROCK 部署。已有录像补录还没做。之后再在分支上加轨迹接口。
