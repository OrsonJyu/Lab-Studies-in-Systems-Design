# 滚动缓存事件录制 / Rolling-buffer recorder

版本：`recorder/0.3`（帧差运动检测 + 手动触发 + 局域网网页）。运行在 ROCK 4C+：Debian 12、Python 3.11（只用标准库）、FFmpeg 5.1。工作流见 [ws-preroll-recording](../../../docs/workstreams/active/ws-preroll-recording.md)。

## 做什么

1. FFmpeg 不重新编码，把摄像头主码流切成约 2 秒一段的 MPEG-TS，写进内存盘 `/dev/shm`，不磨损系统卡。
2. 收到“有运动”的信号就开启事件；**连续 `still_s` 秒没有新的运动信号就结束**；结束前又有运动则续接同一事件。
3. 事件结束后，取“第一次运动前 `pre_roll_s` 秒”到“结束”之间的分段，直接拼成 MP4，连同一份 JSON 记录存到 `output_dir`。
4. 超出 `ring_seconds` 且没有事件需要的分段自动删除。

运动信号有两个来源，进入同一套事件逻辑：

- **运动检测**（`motion.enabled: true`）：第二个 FFmpeg 进程读取子码流，每秒取 10 帧缩小为 160×90 灰度，灰度在竖直方向按 1:2:1 平滑三行（消除 LED 灯带 PWM 造成的滚动横纹，见[横纹回放](../../experiments/2026-12-09-flicker-bands/README.md)），再与上一帧比较，灰度变化超过 `pixel_threshold` 的像素记为"变了"，每帧输出给 Python 判断。规则依次是：
  1. **检测区域**：只看网页上画出的区域（多边形，一般点饲养箱的 4 个角）；没画就看整幅画面。`mask` 中的区域（摄像头日期和名称）始终不算。
  2. **环境变化**：整幅画面有 `global_fraction`（30%）以上的像素同时变化，视为开关灯、自动曝光或红外切换，不算运动，只在时间轴上记一条"环境变化"；之后 `scene_cooldown_s` 秒内等画面稳定，也不算。
  3. **大小**（`size_filter`，可关闭）：区域内的变化按相连的像素分块；最大一块小于 `min_blob_px` 是噪点，大于区域面积的 `max_blob_fraction` 视为手或人探进来，都不算。
  4. **持续**：符合条件的帧要持续 `persist_s` 秒（允许中间断 `max_gap_frames` 帧）才算运动；事件开始时间取这段的第一帧，触发前保留不受影响。

  每 `stats_every_s` 秒在日志中记录各种判断的帧数，便于调参数。

  **默认由守宫的移动触发录制**（`motion.trigger: gecko`）：上面的规则只用来判断画面变化并写进日志；真正开启、延长事件的是跟踪程序判定"锁定的守宫在移动"。手在检测区域里晃动而守宫没动时不录；手推动了守宫则会录。守宫第一次移动（被锁定）时也会录。代价是跟踪出错时会漏录，可随时改回 `change`。

  **背景学习**在启动和环境变化后进行。默认每 2 帧取一次样（`learn_every`），从第 15 个样本（`learn_frames`）起检查各像素是否都有至少 8 个未变化的样本（`learn_min_still`）。各像素用未变化样本的较低中位数作为背景值。第 25 个样本（`learn_max_samples`）时结束，样本不足的像素用其全部样本的较低中位数。在 10 fps 下，静止场景约 3 秒完成，有局部运动或闪烁时最多约 5 秒。整段时间停在原处的守宫仍可能进入背景，重建后会按原有外观模板确认已锁定的目标。
- **在网页上设置检测区域**：点 "Set detection area"，画面换成一张静止截图，依次点出饲养箱的角（3–12 个点），点 "Save"。区域写入 `motion.roi_file`，录制程序约 1 秒内改用新区域，不用重启。之后实时画面上一直叠着半透明的区域框，摄像头被碰歪时能看出来；检测到运动时，运动的那一块用红框标出。也可以在配置的 `motion.roi` 里直接写点的坐标（按画面比例），作为后备。
- **手动信号**（`trigger` 命令），用于测试或人工标记。

帧差法只看画面变化，不识别物体：物体停住后事件照常按 `still_s` 结束，再动时开新事件（定位并锁定静止的守宫是下一步）。大小和持续参数是按替代场景（玩具）设的初始值，未在守宫场景验证，见[手挥动实验](../../experiments/2026-11-05-home-motion-hand-test/README.md)。

为什么要缓存而不是检测到再开始录：见 [延迟实验](../../experiments/2026-11-05-home-latency/README.md)，触发后才连接摄像头，第一帧比触发晚约 0.4 秒，FFmpeg 约 2 秒后才开始输出。

## 网页

界面文字为英文（2026-12-10 起）。

[webview.py](webview.py) 在局域网提供一个页面（Python 标准库，无外部前端依赖）：

- **实时画面**：子码流转为 MJPEG，约每秒 10 帧；有人观看时才启动转码，无人观看 10 秒后停止。浏览器标签页切到后台时自动断开。
- **当前状态**：是否正在录制、本次开始时刻、最近一次运动、画面变化量（与阈值对比）、缓存长度；板卡时间与浏览器所在电脑相差超过 2 秒时提示先校时。
- **时间轴**：每个已保存的片段是一个标记，上方标出检测到运动的时刻（时:分:秒）；浅色部分为触发前保留的画面，红色闪烁的是正在录制的事件。可切换 10 min / 1 hour / 6 hours / 24 hours。点击标记播放该片段并显示详细时间。
- **片段列表**：按时间倒序，点击行同样可以播放；支持拖动进度条（HTTP Range）和下载。

录制程序每 0.5 秒把状态写入 `ring_dir/state.json`，网页读取它；两个程序互相独立，网页停掉不影响录制。

```sh
python3 webview.py --config ~/sd5531/recorder/config.json
```

**录制控制和检测区域接口无需登录。** `web.bind` 默认只监听 `127.0.0.1`。在实验网使用时绑定到 ROCK 的团队专用网络地址；也可以写成地址列表，同时在 Tailscale 地址上开放。不要用 `0.0.0.0`，ROCK 的 Wi-Fi 一旦连上别的网络，接口就会暴露在那里。列表中暂时不存在的地址（例如开机时 Tailscale 还没拿到地址）先跳过，后台每 10 秒重试一次，地址出现后自动开始监听，不用重启服务；启动时至少要有一个地址能监听。实时画面会占用摄像头的第三路 RTSP 连接。

| 键 | 默认 | 含义 |
| --- | --- | --- |
| `web.bind` | `127.0.0.1` | 监听地址，一个地址或地址列表 |
| `web.port` | 8080 | 端口 |
| `web.live_fps` / `web.live_width` | 10 / 800 | 实时画面帧率与宽度 |
| `web.idle_stop_s` | 10 | 无人观看多少秒后停止转码 |

## 日常启动和停止

ROCK 上 `~/sd5531/recorder/` 放着 [start.sh](start.sh) 和 [stop.sh](stop.sh)：

```sh
~/sd5531/recorder/start.sh   # 启动录制和网页；已经在运行就不重复启动
~/sd5531/recorder/stop.sh    # 停止录制，正在录的事件以 partial 保存，网页继续服务
~/sd5531/recorder/start.sh config-camera02.json
~/sd5531/recorder/stop.sh config-camera02.json
```

省略参数时用脚本所在目录的 `config.json`。传入配置文件名或绝对路径时，按该配置识别录制和网页进程。两路部署后各自使用以下位置：

| 项目 | `camera01` | `camera02` |
| --- | --- | --- |
| 配置文件（`~/sd5531/recorder/` 下） | `config.json` | `config-camera02.json` |
| 录制和事件日志目录 | `/mnt/sd5531-data/camera/recordings` | `/mnt/sd5531-data/camera/camera02/recordings` |
| 滚动缓存与 `state.json` | `/dev/shm/sd5531-ring/` | `/dev/shm/sd5531-ring-camera02/` |
| 检测区域 | `~/sd5531/roi.json` | `~/sd5531/roi-camera02.json` |
| 私有码流（`~/sd5531/private/` 下） | `camera_source.json`、`camera_substream.json` | `camera02_source.json`、`camera02_substream.json` |
| 网页端口 | 8080 | 8081 |
| 进程日志 | `/tmp/recorder.out`、`/tmp/webview.out` | `/tmp/recorder-config-camera02.out`、`/tmp/webview-config-camera02.out` |

检测区域文件在该相机的网页上画好并保存后生成。手动对第二台校时可运行 `python3 cam_time.py 8899 set ~/sd5531/private/camera02_source.json`，省略最后一个参数则沿用第一台的私有文件。

用户在 Mac 上用的是 `SD5531-Demo/` 里的双击脚本（[code/demo-installer](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/tree/code/demo-installer/project-camera/demo) 分支 `demo.py` 的本机副本，读取本机私有网络配置，放在文件库 `library/localdata/Video_SD5531/`，不在仓库里，见 [LIBRARY](../../../docs/LIBRARY.md)）。早先 `live-preview/` 下的脚本已停用并删除。

- **开始录制**：连接 ROCK（需要时输入密码）→ 检查板卡时间，相差超过 1 秒就先运行校时 → 检查摄像头时间（画面左上角），相差超过 1 秒就用 [cam_time.py](cam_time.py) `set` 按 ROCK 时间设置并读回核对 → 运行 `start.sh` → 打开网页 → 窗口开着期间每 10 秒把新片段**移到** Mac 的 `Video_SD5531/recordings/`。关闭窗口后 ROCK 继续录制，新片段暂存在 ROCK 上，等下次打开窗口或停止录制时再移走。
- **停止录制**：运行 `stop.sh`，等待录制进程退出，再移走最后的片段。实时画面仍可访问，也可以在 Node-RED 控制台重新启动录制。

摄像头没有断电保持时间的能力（[学校记录](../../experiments/2026-11-05-school-recorder-first-run/README.md)），所以每次开始录制都检查。

转存通过 SSH 进行（ROCK 上没有 rsync）：每段视频先复制到 Mac，按其 JSON 记录里的 SHA-256 核对一致后，才删除 ROCK 上的 MP4；核对不符时 ROCK 上的原片保留，下次重试。几 KB 的 JSON 记录留在 ROCK 上，网页时间轴仍显示该事件，并注明视频已存到 Mac（`/api/events` 的 `on_board` 为 `false`）。Mac 上的文件不会被删除。视频在 ROCK 上最多停留到下一次转存（窗口开着时约 10 秒）。
`recordings/` 在 Git 仓库之外：片段里可能有房间和人物，不提交到 GitHub。

## 运行

```sh
cp config.example.json ~/sd5531/recorder/config.json   # 按需修改
python3 recorder.py run --config ~/sd5531/recorder/config.json
```

另一个终端发出手动运动信号：

```sh
python3 recorder.py trigger --config ~/sd5531/recorder/config.json            # 一次
python3 recorder.py trigger --config ~/sd5531/recorder/config.json --hold 8   # 运动持续 8 秒
```

`Ctrl-C` 停止；未结束的事件会以 `partial` 状态保存。流地址从板卡私有的 `source_config` 读取，不写进配置或日志。

## 参数

| 键 | 默认 | 含义 |
| --- | --- | --- |
| `pre_roll_s` | 4 | 第一次运动前至少保留多少秒；实际按分段边界往前取，通常多 0–2 秒 |
| `still_s` | 5 | 静止多少秒算事件结束（需求里的 n） |
| `segment_seconds` | 2 | 分段长度；摄像头关键帧间隔为 2 秒，实际只能在关键帧处切 |
| `ring_seconds` | 60 | 没有事件时保留最近多少秒 |
| `max_event_s` | 300 | 单个事件最长秒数，到时强制结束 |
| `min_free_mb` | 500 | 输出目录剩余空间低于此值就不写视频，只写失败记录 |
| `capture_latency_s` | 0.23 | 拍摄到 ROCK 的实测延迟，只写进记录作为估计 |
| `motion.enabled` | false | 是否启用运动检测 |
| `motion.source_config` | `~/sd5531/private/camera_substream.json` | 子码流地址（板卡私有文件，不进仓库） |
| `motion.pixel_threshold` | 25 | 灰度变化超过多少算一个像素“变了”；越小越灵敏。学校现场设为 15 |
| `motion.trigger` | `gecko` | 什么触发录制：`gecko` = 锁定的守宫在移动（手或人在区域里动、守宫没动，不录；守宫跟丢时也不录）；`change` = 下面的区域规则（画面有变化就录）。用 `gecko` 时，区域规则本会触发的时刻仍写进日志（`shadow_motion`），便于对比 |
| `motion.roi_file` | `~/sd5531/roi.json` | 网页保存的检测区域 |
| `motion.roi` | 无 | 后备检测区域：`[[x, y], …]`，按画面比例；`roi_file` 存在时以它为准 |
| `motion.global_fraction` | 0.30 | 整幅画面变化超过这个比例算环境变化 |
| `motion.scene_cooldown_s` | 2.0 | 环境变化后多少秒内不判断运动 |
| `motion.size_filter` | true | 是否执行第 3 条大小规则；`false` 时区域内有变化就算（环境变化规则照常）。学校现场为提高灵敏度设为 `false` |
| `motion.min_blob_px` | 4 | 最大变化块小于多少像素（160×90 画面上）算噪点 |
| `motion.max_blob_fraction` | 0.35 | 最大变化块超过检测区域的多少比例算"太大" |
| `motion.persist_s` | 0.5 | 运动要持续多少秒才算 |
| `motion.max_gap_frames` | 1 | 持续期间允许中断的帧数 |
| `motion.mask` | 日期、名称区域 | 不参与检测的矩形，`[x, y, w, h]`，按画面比例 |

`pre_roll_s=4`、`still_s=5` 是测试值，不是已确认的项目参数。

## 输出

每个事件一个 `<event_id>.mp4` 和 `<event_id>.json`。JSON 记录运动时刻、请求窗口、实际片段起止、实际预录秒数、使用的分段、是否有断流、文件大小、SHA-256、时长和状态（`ok` / `partial` / `failed`）。运行日志为 `recorder.log.jsonl`。

所有时间都是 **ROCK 收到画面的系统时间**（Unix 秒），画面实际拍摄时间约早 `capture_latency_s`。ROCK 时钟需先[按 Mac 校准](../../experiments/2026-11-05-home-board-clock-set/README.md)，否则文件名和记录时间都会错。

## 测试

```sh
python3 -m unittest -v test_recorder test_webview
```

`test_recorder`：10 个逻辑测试不需要其他软件；4 个需要 FFmpeg（合成画面需 libx264）：检测滤镜能测出变化、遮罩区域被忽略、手动触发全流程、运动检测自动开关事件的全流程，共约 30 秒。`test_webview`：Range 解析、文件名白名单，以及启动服务后检查页面、接口、片段分段读取和实时 MJPEG 帧率，约 5 秒。2026-11-05 已在 home 真实摄像头上实测：[手动信号三种情形](../../experiments/2026-11-05-home-recorder-manual-trigger/README.md)、[运动检测手挥动四个事件](../../experiments/2026-11-05-home-motion-hand-test/README.md)。

## 已知限制

- 分段的结束时间取分段文件的写入时间（最后一个包到达的时刻），开始时间取前一段的结束。早期版本按轮询时刻推算，拼接时会累积误差、截短片段结尾，已修复并加了回归测试，见[实测记录](../../experiments/2026-11-05-home-recorder-manual-trigger/README.md)。
- 断流后 FFmpeg 3 秒后重启，新旧分段分开存放；跨断流的事件会在 JSON `gaps` 中标出，拼接结果可能有跳变。
- 拼接在主循环里同步执行，长事件拼接期间新信号会稍晚处理（信号自带时间，不影响事件边界）。
- 运动检测阈值只针对手挥动标定；光线变化、夜视切换未测。
- 网页不能往回拖看缓存中尚未成为事件的画面，只能看已保存的片段。
- 没有做开机自启。共享 ROCK 重启后，在部署电脑上重新运行 `gecko_rock.py start`，检查硬盘挂载后再启动各路录制。
