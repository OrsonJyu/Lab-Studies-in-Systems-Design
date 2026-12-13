# Team 02 演示视频素材

`prepare_media.py` 读取素材库和主 checkout，生成剪辑代理、每秒一帧的接触表和占位音乐。需要 Python 3.10+、Pillow 10.1+ 和 PATH 中的 FFmpeg / FFprobe。

```sh
python3 project-video/scripts/prepare_media.py
npm --prefix project-video/scripts ci
PLAYWRIGHT_BROWSERS_PATH=0 project-video/scripts/node_modules/.bin/playwright install chromium --only-shell
node project-video/scripts/capture_screens.mjs "$NODE_RED_ORIGIN"
node project-video/scripts/capture_unittests.mjs
python3 project-video/scripts/prepare_media.py --only ev-unittests
```

`NODE_RED_ORIGIN` 为现场 Node-RED 的 HTTP 源地址。第二个参数可用录屏文件的名称（去掉 `.mp4`）重录单条。单条重录会在终端列出新的时长和入点，完整重录会重新生成录屏 README。

## 代理与入点

以下文件位于 `project-video/public/media/`。入点和出点是代理内的秒数。源路径、画幅和单句内容见本地 `index.json`。五张原样复制的静帧在 `images/`，逐秒接触表在 `sheets/`。

| 代理 | 时长（秒） | 稳定剪辑区间（秒） |
| --- | ---: | --- |
| `raw-camera-wiring.mp4` | 22.633 | 0.3–3.8，8.5–11.5，20.4–22.3 |
| `raw-undershelf-wiring.mp4` | 6.000 | 0.2–2.7 |
| `raw-router-conduit-masked.mp4` | 30.533 | 0.25–1.75，3.8–8.25，11.6–13.5，17–17.9 |
| `raw-thermal-hand.mp4` | 11.233 | 5.8–9.4 |
| `raw-rock-router-hdd-masked.mp4` | 22.267 | 0.4–12.2，15.25–17.45，21.4–22.1 |
| `raw-ip-camera-mount-masked.mp4` | 21.267 | 0.3–5.4，19.15–21.0 |
| `night-hand-19khz.mp4` | 26.133 | 0–14.4，17.8–23.3，25.2–26.1 |
| `a5-mongodb.mp4` | 75.800 | 22.5–31.7，36–44，49–51，59–64 |
| `a5-server.mp4` | 80.833 | 73.3–80.7 |
| `a5-hiding.mp4` | 75.067 | do not use (other team) |
| `a3-ring-buffer-timeline.mp4` | 20.900 | 0–20.9 |
| `a3-hand-vs-toy-gecko.mp4` | 26.000 | 0–26 |
| `a3-toy-gecko-box.mp4` | 30.000 | 0–30 |
| `a3-toy-gecko-raw.mp4` | 20.933 | 0–20.9 |

- 机架下走线保留原片前 6 秒。三个路由器相关代理保留完整时长，便条已在画面中遮盖。遮盖跟随构图变化，快速摇移时扩大了覆盖区域。原来未遮盖的本地代理和逐秒表由新版本替换。
- 遮盖复核图位于 `public/media/sheets/mask-check-raw-router-conduit-masked.jpg`、`mask-check-raw-rock-router-hdd-masked.jpg`、`mask-check-raw-ip-camera-mount-masked.jpg`。每 0.25 秒抽一帧，按代理原始像素裁出遮盖区域及其周边。
- A3 的 21、22、23 号片按 16:9 居中裁切，22、23 号底边的原字幕有截断。上片用英文标明 toy gecko、desk test。
- 夜间手测 JSON 在代理旁。约 15–17 秒和 24 秒有照明切换，选稳定区间可避开黑白闪帧。
- MongoDB 录屏用画中画放大结果区，避开顶部连接信息。A5 服务器代理的推荐段是本组摄像头流程，剪辑时聚焦中间画布。
- `music-placeholder.wav` 为 5:30 的 100 BPM 占位音乐，48 kHz、24-bit 双声道，实测 −16.12 LUFS、−5.23 dBTP。
- **12 月 4 日真守宫片段未找到。** 三路事件接口各返回最近 500 条，最早可见事件是 12 月 10 日。没有下载或标注任何真守宫片段。

## v2 测试证据

| 代理 | 时长（秒） | 剪辑线索 |
| --- | ---: | --- |
| `ev-latency-clock.mp4` | 30.400 | 竖屏。摄像头对准笔记本时钟。 |
| `ev-handtest-1.mp4` | 64.367 | 早期 Web 界面，在约 4–12 秒看手进入。左侧开发终端已遮盖。 |
| `ev-handtest-2.mp4` | 76.500 | 早期 Web 界面，可从约 7.5 秒看手进入。左侧终端和弹窗已遮盖。 |
| `ev-toygecko-onsite.mp4` | 81.367 | 现场玩具守宫测试，约 20–24 秒有明显位移。 |
| `ev-hand-onsite.mp4` | 44.233 | 现场手测，屏幕内人脸已追踪模糊。每 0.25 秒复核见 `sheets/face-check-ev-hand-onsite.jpg`。 |
| `ev-firstrun-grid.mp4` | 8.000 | 24 条独立的 11 月 5 日学校首轮真实录像同时播放，6×4 无新增标签。 |
| `ev-unittests.mp4` | 7.467 | 当前分支快照实跑 84 项通过。片段剪去等待过程，保留实际命令和结尾。 |

可以传入 `--only` 和一个或多个文件名（去掉 `.mp4`）单独重建某几条代理。单测录屏先用 `capture_unittests.mjs` 生成，再用 `--only ev-unittests` 把现有录屏加入索引和接触表。

## v3 新素材

```sh
python3 project-video/scripts/prepare_media.py --only owner-photos ev-filtering-20261204 night-hand-19khz
```

- `ev-filtering-20261204.mp4` 长 49.833 秒。稳定区间为 0.2–3.6、6.7–7.55、9.35–13.3、15.0–18.8、19.3–23.5、24.1–26.0、30.8–33.5 秒。20–23 秒最清楚地显示手、检测框与轨迹，可裁到左侧摄像头区。
- 路由器在 7–13 秒每 0.25 秒复核一帧，仅见机身品牌和指示标记，未见可读便条或数据标签。复核图为 `sheets/router-check-ev-filtering-20261204.jpg`。
- `images/photo-router-disk-apart.jpg` 展示拉开路由器与硬盘的距离。`images/photo-rock-disk-board.jpg` 展示木板上的 ROCK 4C+ 和 2 TB 硬盘。
- `images/photo-rack-router-masked.jpg` 的便条已用不透明色块覆盖，四周各留 15% 余量。接触图从已遮盖的代理裁出，见 `sheets/mask-check-photo-rack-router.jpg`。
- `images/photo-console-20261204.png` 是 12 月 4 日晚的旧中文控制台，仅作小图使用。
- 夜间手测的亮度突变发生在 30 fps 代理的第 704 帧，约 23.467 秒。第 747 帧（24.900 秒）恢复可辨识的正常曝光。`index.json` 按从 0 开始计数，区间为 `[704, 747)`。

## ROCK 录像复核与频闪照片

```sh
python3 project-video/scripts/review_rock_recordings.py "$ROCK_SSH"
python3 project-video/scripts/prepare_media.py --only flicker-photo
python3 project-video/scripts/prepare_media.py --only gecko-real
```

`ROCK_SSH` 是已有 SSH 控制连接的 `user@host`。缩略图取事件 JSON 的首次运动时间，每张 320 像素宽。从 ROCK 流式传回本地，然后按日期与摄像头拼成 `sheets/gecko-review-*.jpg`。可用 `--days` 或 `--cameras` 指定检查范围，再加 `--per-camera` 按录制时刻均匀抽样。数字日期沿用录像文件名。

- ROCK 于 12 月 4、7、8、9 日的触发帧整批检查完毕，分别为 2、10、88、47 张。12 月 10–12 日每路各抽 8 张。另看了 12 月 12 日 CAM03 共 64 张触发帧，含这 8 张抽样。上述画面均未确认活体。负责人要求减轻共享主机负载后，取帧已停止。缩略图直接流式传输，ROCK 上没有生成临时文件。
- `images/ev-flicker-before-photo.jpg` 是透视校正后的 1280×720 CAM01 画面，保留可见的水平条纹。裁切检查见 `sheets/crop-check-ev-flicker-before-photo.jpg`。
- 此次唯一一次备份日志命令退出码为 1，未取得可引用的 04:00 执行记录、耗时或 SHA-256 校验结果，保留了备份状态未核实这一结论。

### 11 月 12 日活体桌面测试

三段均来自本机文件库，镜头为 CAM01，拍于白天。触发时间由事件 JSON 的 ROCK 接收时间换算为香港时间。素材位于 `public/media/gecko-real/`，总览接触表为 `sheets/gecko-real-picks.jpg`，可观看副本位于文件库的 `localfiles/final-demo-video/gecko-real/`。[12 月 9 日复验记录第 28–30 行](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/blob/ab19f9f8e314dc2f35126c91ee59ab2ac881bec0/project-camera/experiments/2026-12-09-tracker-background-learning/README.md#L28-L30)

| 本地代理 | 触发时间（HKT） | 画面 | 可用时间（秒） |
| --- | --- | --- | --- |
| `gecko-20261112-hand-supported.mp4` | 14:21:14.652 | 手托着守宫进画，守宫在掌心低头。 | 0–3.2、3.3–7.0、10.7–13.7 |
| `gecko-20261112-edge-entry.mp4` | 14:22:55.318 | 守宫从右下进画，向左爬后转头。 | 0–3.5、3.7–11.8 |
| `gecko-20261112-table-crawl.mp4` | 14:23:05.581 | 守宫在桌上转向，沿桌面爬到笔记本旁。 | 0–7.0 |

现场录屏的时长、时间点和可用性见 [录屏清单](../public/media/screens/README.md)。

## 12 月 12 日热成像录屏

两条录屏保留原界面。UI in Chinese, accepted by owner 12 Dec。

```sh
node project-video/scripts/capture_screens.mjs "$NODE_RED_ORIGIN" thermal-pages \
  2026-12-11T17:20:00 2026-12-11T17:25:00 88 2
python3 project-video/scripts/prepare_media.py --only thermal-pages
```

| 素材 | 录制时间（HKT） | 画面与帧数 |
| --- | --- | --- |
| `ev-thermal-live-page.mp4` | 2026-12-12 13:03:50–13:04:05 | `/dashboard/page1` 实时热力图，至少观察到 53 个不同帧号。 |
| `ev-thermal-history-4x.mp4` | 2026-12-12 13:04:19 | `/dashboard/page2` 查询 12 月 11 日 17:20:00–17:25:00 HKT，载入 205 帧，4× 回放游标从第 89 帧推进到第 124 帧。 |

12 月 10 日 21:03:38–21:08:38 的原区间复查返回 215 帧。为拍到清楚的手部热区，录制采用上表的 12 月 11 日时间窗。两张 PNG 见本地 `public/media/images/`，逐秒接触表和稳定区间已写入素材索引。两条 MP4 另存于文件库的 `localfiles/final-demo-video/thermal-pages/`。

## 12 月 12 日现场补拍

```sh
python3 project-video/scripts/prepare_media.py --only \
  ev-gecko-enclosure-20261212 ev-rack-pan-20261212 reshoot-picks
```

两条手机代理保留原片时间轴，以 1080p30、H.264、无声输出。每段稳定位的描述见本地素材索引。选帧总览见 `sheets/reshoot-1212-picks.jpg`，两条遮盖复核图见 `sheets/mask-check-ev-*-20261212.jpg`。

| 代理 | 建议剪辑区间（秒） |
| --- | --- |
| `ev-gecko-enclosure-20261212.mp4` | 0.6–3.0、7.7–8.9、13.9–15.1、22.0–25.3 守宫沿箱边、前轨移动。25.4–27.1 有手靠近引导。29.5–37.7 爬上风管旁的平台。43.5–48.0 英文 CAM01 预览和追踪框。62.6–65.7 守宫近景。71.7–76.8 弹窗回放。 |
| `ev-rack-pan-20261212.mp4` | 0.15–2.35 路由器天线和插排。3.65–5.15 控制板和接线。5.2–6.75 硬盘及底层走线。7.55–8.65 箱内风管。15.55–18.25 路由器及插排，便条已盖住。 |

- 守宫片已遮住浏览器顶栏和画面边缘的人脸。1080p 可辨认英文标题、守宫画面和追踪框，弹窗小字建议用原始资料核对。避开约 48–50 秒的停止录制确认框。
- 机架片 11.75–15.45 秒的同学及旁侧屏幕已遮盖并排除出推荐区间。路由器标签的遮盖范围为 0–4.3、9–11.65、14.5–18.5 秒。
- `images/gecko-in-enclosure-20261212-photo.jpg` 是负责人拍摄的箱内守宫照片，玻璃反射可见人影，面部无法辨识。
- 手机原片的 CAM01 弹窗和时间线均指向事件 `20261212-130652-8f679b`。弹窗显示 12 月 12 日 13:06:52 HKT 首次运动、13:06:48–13:07:30 片窗、4.2 秒预录和 42 秒播放器时长，状态为 `Incomplete`。

### CAM01 箱内活体事件

12 月 12 日 13:04–13:09 HKT 的只读查询返回 22 个事件。CAM01 手机弹窗的时间线和画面与原片一致，事件编号为 `20261212-130652-8f679b`。摄像头事件 JSON 与 `sd5531.camera_events` 的字段一致，原 MP4 的 SHA-256 校验通过。

| 字段 | 核对结果 |
| --- | --- |
| 首次运动（ROCK 接收时钟，HKT） | 13:06:52.333 |
| 片窗（同一时钟，HKT） | 13:06:48.183–13:07:30.647 |
| 预录 / MP4 时长 | 4.151 秒 / 42.400 秒 |
| 文件 SHA-256 | `adccc9c207979034c4e42b779bf45acb827c11ad3261d502021bc24c22f4ea76` |
| 录制状态 | `partial`，关闭原因 `shutdown`，对应控制台的 `Incomplete` |

源 MP4、JSON 和本次查询投影位于忽略的 `public/media/gecko-real/`。用 `python3 project-video/scripts/prepare_media.py --only gecko-real-event` 重建 `gecko-real/gecko-enclosure-event-20261212.mp4`、逐秒选帧和 6 秒 MongoDB 查询卡 `ev-mongodb-gecko-event.mp4`。静态卡在 `images/ev-mongodb-gecko-event.png`。

代理 0–1.8 秒可见守宫伏在右轨，随后在系统记下首次运动之前已开始转身。4.15–8.5 秒有手从右缘靠近，16.8–23.2 秒守宫沿白色平台爬行，27–34.3 秒在风管旁抬头转向。剪辑可从 0 秒起保留预录画面。

### 同期控制台录屏

```sh
python3 project-video/scripts/prepare_media.py --only screenrec-1212
```

- `ev-screen-console-20261212-130638.mp4` 为 13:06:38 HKT 的英文 CAM01 录屏，包含现场守宫追踪、录制状态、时间线和 `20261212-130652-8f679b` 回放。
- `ev-screen-console-20261212-130501.mp4` 为较早的手测，守宫在画面右缘。源文件名标记 13:05:01 HKT，容器创建时间为 13:05:02 HKT。
- 两条均保留时间轴与页面比例，以 1820×1080、30 fps、H.264 无声输出。固定裁切去掉 macOS 菜单、Safari 标签栏、地址栏、书签栏和窗口外缘。全帧检查覆盖 4361 帧同期录屏和 3449 帧早段录屏，显著页面变化为停止确认和回放弹窗。保留区域未发现凭证、RTSP 地址、通知、其他应用或中文浏览器界面。早段 CAM01 画面右上角的脸和玻璃倒影已模糊，手势及守宫保留。总览见 `sheets/screenrec-1212.jpg`。

**录屏时间 = 手机时间 + 1.3 秒**，在 30 fps 时间轴上相差 39 帧。测量采用两种镜头都拍到的页面变化，源时间如下。完整配对区间和手机朝向写在 `sync-20261212.json`。

| 同步事件 | 手机（秒） | 录屏（秒） |
| --- | ---: | ---: |
| 停止录制确认出现 | 48.08 | 49.40 |
| 回放弹窗打开 | 68.94 | 70.27 |
| 回放播放器出现首帧 | 70.99 | 72.33 |

优先用手机 29.5–37.7 秒配录屏 30.8–39.0 秒看箱内守宫与实时追踪，或用手机 68.6–76.8 秒配录屏 69.9–78.1 秒看手机转向笔记本后打开并播放回放。较早录屏可用 8.5–20.8 秒的连续手测片段。
