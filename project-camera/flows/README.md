---
id: camera-node-red-flow
type: guide
updated_on: 2026-12-10
status: deployed
aliases: [camera flow, Node-RED 摄像头流程, camera_events, 实时画面 dashboard]
related: [D016, guide-node-red-mongodb-integration]
---

# 摄像头 Node-RED 流程

[`camera-recorder.json`](camera-recorder.json) 是一个可以直接导入的工作区标签“SD5531 · Camera recorder”。它沿用 [D016](../../docs/DECISIONS.md) 的共享 ROCK 4C+ 部署方式，通过各摄像头的 `webview.py` 读取数据和控制录制。

| 部分 | 做什么 |
| --- | --- |
| 控制台 | Dashboard 2.0 页面 `/dashboard/camera`，按 [前端设计规范](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/blob/main/docs/guides/FRONTEND_DESIGN_GUIDE.md)（Apple 风格）：左边是 camera01–03 的实时画面卡片（检测区域、运动红框、守宫绿框和轨迹、画检测区域），单独滚动，只有标签页可见且画面在屏幕上的摄像头才连接实时画面，其余不占连接，画面按栏高缩放，整幅 16:9 不被截断，左栏宽度等于画面宽度；右边一栏占其余宽度（至少 320 px，窗口太窄时画面缩小），右上是控制台（顶部是 ROCK 板卡状态：CPU 温度和阈值、CPU 使用率、负载、内存；然后选摄像头，Start / Stop / Status 三个按钮，对应 `gecko_rock.py` 的 start / stop / status）；右下是各相机状态（Camera status），单独滚动；底部录像时间轴常驻，每个摄像头一条泳道，点开回放，可查看全部片段。界面文字为英文。界面源码在 [`camera-console.vue`](camera-console.vue)，放在 Camera console 节点里 |
| 转发接口 | `GET /camera-api/cameras` 返回摄像头列表。`GET /camera-api/system` 返回 Node-RED 所在主机的 CPU 使用率、核心数、系统负载、CPU 温度、温控阈值和内存使用率。各摄像头通过 `/camera-api/<id>/` 读取 `status`、`events`、`scenes` 和 `summary`，或 POST `roi` 和 `recorder`。`summary` 合并录制进程、硬盘和该摄像头的数据库写入计数。画面、截图和片段直接从该摄像头的 `base` 加载 |
| 状态 | 对每个已设地址的摄像头，每 1 秒读 `/api/status`。离线的摄像头每 30 秒重试，其他摄像头照常轮询 |
| 实时数据 | 每台在线摄像头每秒写一条到 `sd5531.camera_live`，含 `camera_id`、录制状态、守宫位置、画面变化量和程序状态 |
| 主机记录 | 每 60 秒把 `/camera-api/system` 的同一份读数写一条到 `sd5531.camera_system`（`received_at`、CPU 使用率、负载、CPU 温度和阈值、内存），不管有没有人打开控制台。用来事后查过热或卡死前的温度和负载变化；数据库写失败时和其他集合一起暂停约 30 秒 |
| 入库 | 每 15 秒读在线摄像头的 `/api/events`，把新出现或有变化的记录按 `event_id` 更新到 `sd5531.camera_events`，同时写入 `camera_id`、`synced_at` 和 `first_motion_at`（Date）。`clip_url` 只在片段还在 ROCK 上时保留。MongoDB 确认写入后才记为已同步，数据库写失败时暂停约 30 秒再试 |

转发错误以 JSON 返回。未知摄像头或接口返回 404，摄像头没设地址返回 503，连接失败或超时返回 502。普通请求超时为 4 秒，录制控制为 35 秒。停止录制最多等 30 秒，让录制进程以 `partial` 保存未结束的事件。停止失败返回 409，实时画面继续由网页服务提供。

视频不进数据库；MP4 照样在硬盘上，记录里有文件名和 `on_board`。

## 导入到 ROCK

推荐直接运行 [`project-camera/deploy/gecko_rock.py`](../deploy/README.md)，它会安装或更新这个标签，并为现场配置里登记的每台摄像头填写 `base`。同一台 ROCK 上可以用不同端口提供多路录制网页，例如 `camera01` 用 8080，`camera02` 用 8081。手动导入时按以下步骤操作。

1. 打开共享 ROCK 的 Node-RED 编辑器，**☰ → Import**，选 `camera-recorder.json`，导入为新标签。不要覆盖其他组的标签。
2. 双击标签名打开属性，在 **Environment variables** 里编辑 JSON 类型的 `CAMERAS`。把已接通摄像头的 `base` 填成对应 `webview.py` 的地址，例如 `http://<共享ROCK>:8081`。未接入的相机保留空地址。
3. **Deploy**。打开 `http://<共享ROCK>:1880/dashboard/camera`。

依赖：
- 页面挂在 ROCK 现有的 Dashboard（`ui-base` id `e3736a6d6bf994a8`，主题 `59c360dc8dbec0ac`）下，和热成像页面并列。导入到别的 Node-RED 时，要在 Camera 页面属性里重新选 UI 和主题。
- 插件：`@flowfuse/node-red-dashboard`、`node-red-contrib-mongodb4`，ROCK 上都已装好。
- 自带一个 MongoDB 客户端“SD5531 Camera · ROCK”，地址按 D016 填 `mongodb://127.0.0.1:27017/?directConnection=true`。

## 摄像头接上之前要满足的

- 共享 ROCK 上的 Node-RED 和看页面的浏览器都要能访问各摄像头的 `base`。摄像头 ROCK 在隔离交换机上，`webview.py` 默认只监听 `127.0.0.1`，现场部署要绑定到团队专用网络上的地址。控制台用打开页面时的主机名加各摄像头的端口去取画面、截图和片段：在实验室用实验室地址，远程用 ROCK 的 Tailscale 地址（部署脚本会让录制网页同时在两个地址上开放）。
- **录制控制和检测区域接口无需登录，只在团队专用网络上开放。**
- dashboard 若走 HTTPS，浏览器会拦掉 http 的画面。

## 验证

2026-12-04 在 Mac 上用与 ROCK 相同的版本（Node-RED 5.0.10、Dashboard 1.37.0、mongodb4 3.4.0）、一个模拟 `/api/status` `/api/events` 的小服务和内存 MongoDB 测过：导入无报错，`/dashboard/camera` 返回 200；两条事件各写一条，`on_board` 变化后只更新那一条，没变化的不重写；接口断开时只每 30 秒记一次错误，恢复后继续同步。没有接真摄像头，也没有在 ROCK 上部署；页面画面本身没有在浏览器里看过。

控制台（2026-12-04）：在本机真实的 Dashboard 1.37.0 里用无界面 Chrome 渲染，无报错；画检测区域并保存，录制程序收到的坐标一致；手机宽度单栏无横向滚动；离开页面后实时画面连接关闭。之后部署到 ROCK，真实页面显示 245 段片段和实时画面。改 `camera-console.vue` 后要把内容放回 Camera console 节点的 `format`，再运行部署脚本。

多摄像头后端（2026-12-04）：在本机用相同版本的 Node-RED、两个模拟网页服务和内存 MongoDB 测过。摄像头列表、状态、事件、环境变化、汇总、检测区域和录制开关均通过接口检查。配置了两个模拟摄像头时，两个集合都写入了各自的 `camera_id`。预先写入的一条旧事件在同步后保留原 MongoDB `_id`，没有重复记录。实机部署待验证。

共享 ROCK 双路配置（2026-12-07）：本机用独立的 Node-RED 用户目录和两个模拟网页服务，确认部署脚本生成了两个不同的 `base`，两路的 `status` 和 `summary` 接口均返回 200。2026-12-07 在共享 ROCK 上实机部署两路，`/camera-api/cameras` 显示 camera01、camera02 都已配置。

主机指标（2026-12-08）：共享 ROCK 实测返回 200，耗时 0.57 秒，报告 6 核和与主机一致的 71.7 °C。修正后的 `temp_throttle_c` 取低于临界温度的最高 `passive` 阈值，缺少临界温度时取最高 `passive` 阈值。Linux 样本按 ROCK 的 60 / 100 °C `passive` 和 105 °C `critical` 阈值验证，返回 100 / 105 °C。缺少温度文件时温度字段为 `null` 且返回 200，采集命令失败返回 503。

控制台布局（2026-12-09）：板卡状态移进控制台卡片，右栏改为 320–380 px，实时画面宽度按栏高限制，整幅画面不被截断。本机 Node-RED 5.0.10 + Dashboard 1.37.0 运行改后的 flow，摄像头接口和画面读 ROCK 现有的只读接口，在 1280×800、1512×982、1920×1080 下用无界面 Chrome 检查：整幅画面可见，无横向溢出，控制台不出现内部滚动；390 宽度仍是单栏、无横向滚动（单栏时板卡状态随控制台排在实时画面之后）。未部署到 ROCK。

左栏贴合画面（2026-12-09）：左栏宽度按栏高算出的 16:9 画面宽度加卡片内边距，画面两侧不再留空；右栏取其余宽度、至少 320 px。本机同版本 Node-RED 在 1280×800、1512×982、1920×1080、1836×1060 下检查：画面高度不变、整幅可见，画面与卡片边距 0–1 px，标题行和图例不溢出，控制台不出现内部滚动；900 宽时画面缩到 458 px、右栏 320 px；390 宽仍为单栏。

只连看得见的画面（2026-12-10）：实时画面放进每台摄像头自己的小 `<iframe>`，标签页隐藏、画面滚出屏幕或摄像头断开时移除它，连接随之关闭；回到可见或滚回来时立即重连。原因：Safari 内核里把 `<img>` 的 `src` 去掉并不会结束 MJPEG 请求（等 25 秒仍在），所以原来“隐藏时暂停”在 Safari 里不生效，每次隐藏再显示还会多留一条连接；Chromium 和 Firefox 里原来的做法有效，但三台摄像头不管是否在屏幕上都各占一条连接。录制网页在最后一个观看者断开 10–11 秒后停掉该路的实时 `ffmpeg`（`idle_stop_s`），10 秒内回来则沿用同一个进程。

验证：本机 Node-RED 5.0.10 + Dashboard 1.37.0 运行改后的 flow，三路用仓库里的 `webview.py` 加测试图案，经一个记录连接的本地转发。真实 Chromium 窗口切换标签页：打开时 1 条连接（改前 3 条），切走后约 30 ms 内关闭，13 秒后 `ffmpeg` 为 0，切回后约 0.1 秒重连；滚到 camera02 时 camera01 关闭、camera02 约 10 ms 内连接；离开 Dashboard 页面后连接和轮询都停止。Playwright 的 WebKit（Safari 内核）、Firefox、Chromium 里隐藏（模拟）、滚动、画检测区域（静止截图和已点的点在滚动后保留）、摄像头断开再恢复、画面中断后“继续观看”结果一致，无报错。画面取 ROCK 的实时画面、接口用录下的 ROCK 返回，在 1280×800、1512×982、1920×1080、390×844 下改前改后 56 个元素的位置和尺寸完全相同（含滚到 camera02 的状态）。ROCK 上读到的时间：重连后约 50 ms 先收到上次留下的一帧，`ffmpeg` 冷启动后 0.1–0.3 秒出新画面。没有在 Safari 应用本身里测，没有部署到 ROCK。

英文界面（2026-12-10）：控制台和各录制网页（`webview.html`）上用户能看到的文字全部改为英文，包括按钮、状态胶囊、确认框、空状态和错误、时间轴提示、日期（`10 Dec`）和单位（`s` / `min` / `h`）。接口字段、内部键名和 MongoDB 字段不变；`webview.py` 返回的文字本来就是英文。三个操作按钮显示 Start / Stop / Status，悬停提示完整名称（Start recording 等），这样右栏最窄（320 px）时也不换行。

验证：接口用录下的 ROCK 返回、时钟固定在录制时刻、画面取 ROCK 实时画面，同一套状态分别跑中文版和英文版再比较。控制台在 1280×800、1512×982、1920×1080 下，默认、正在录制、未设检测区域、录制程序未运行、缓存和检测中断、摄像头断开、24 小时范围、录制状态面板、停止确认框、片段列表、片段回放、画检测区域共 9 个状态 × 3 个尺寸：无横向滚动，无文字被截断或超出卡片，整幅画面可见；58–61 个结构元素的位置和尺寸与中文版相同，只有两处不同——时间范围切换宽 36 px（271.5 对 235），停止确认框多一行（高 18.5 px）。1024×768 和 900×800 下各行高度也与中文版相同；390 宽单栏无横向滚动，24 小时范围的刻度标签（`10 Dec 20:00`，比 `12/10 20:00` 宽 8 px）在 390 宽时相邻两个会相接。右边缘的刻度标签被时间轴边缘裁掉这一点两版相同。录制网页在同样三个尺寸、7 个状态下无横向滚动、无截断；与中文版相比按钮矮 3 px（拉丁字母行高比中文低），“当前状态”里参数或守宫一行会多折一行。`test_webview.py` 18 项通过。没有部署到 ROCK。
