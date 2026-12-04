---
id: camera-node-red-flow
type: guide
updated_on: 2026-12-04
status: deployed
aliases: [camera flow, Node-RED 摄像头流程, camera_events, 实时画面 dashboard]
related: [D016, guide-node-red-mongodb-integration]
---

# 摄像头 Node-RED 流程

[`camera-recorder.json`](camera-recorder.json) 是一个可以直接导入的工作区标签“SD5531 · Camera recorder”，按 [D016](../../docs/DECISIONS.md) 部署在共享的 ROCK 4C+ Node-RED 上。它不改 recorder，只读 `webview.py` 已有的接口：

| 部分 | 做什么 |
| --- | --- |
| 控制台 | Dashboard 2.0 页面 `/dashboard/camera`，功能与录制网页相同：实时画面（检测区域、运动红框、守宫绿框和轨迹）、在静止截图上画检测区域、当前状态、时间轴、点开回放、片段列表。界面源码在 [`camera-console.vue`](camera-console.vue)，放在 Camera console 节点里 |
| 转发接口 | 控制台的数据走同源的 `/camera-api/config`、`status`、`events`、`scenes`（GET）和 `roi`（POST），由 Node-RED 转发到 `CAMERA_BASE/api/...`；未知接口 404，没设地址 503，摄像头连不上或 4 秒超时 502。画面、截图、视频直接从 `CAMERA_BASE` 加载 |
| 状态 | 每 1 秒读 `/api/status`；读不到时显示离线，并改为每 30 秒重试一次，免得刷屏共享日志 |
| 实时数据 | 每秒一条写进 `sd5531.camera_live`：是否在录、守宫状态和位置、画面变化量、程序是否正常。数据库写失败时暂停 30 秒再试 |
| 入库 | 每 15 秒读 `/api/events`，只把新出现或有变化的记录 upsert 进 `sd5531.camera_events`（按 `event_id` 一条），另加 `synced_at`、`first_motion_at`（Date），片段在 ROCK 上时加 `clip_url`（离开后删除）。MongoDB 确认写入后才记为已同步，写失败下一轮重试 |

视频不进数据库；MP4 照样在硬盘上，记录里有文件名和 `on_board`。

## 导入到 ROCK

推荐直接运行 [`project-camera/deploy/gecko_rock.py`](../deploy/README.md)，它会安装或更新这个标签并填好 `CAMERA_BASE`。手动导入：

1. 打开共享 ROCK 的 Node-RED 编辑器，**☰ → Import**，选 `camera-recorder.json`，导入为新标签。不要覆盖其他组的标签。
2. 双击标签名打开属性，在 **Environment variables** 里把 `CAMERA_BASE` 填成摄像头 ROCK 上 `webview.py` 的地址，例如 `http://<摄像头ROCK>:8080`。留空时整个流程空转，页面提示“未设置”。
3. **Deploy**。打开 `http://<共享ROCK>:1880/dashboard/camera`。

依赖：
- 页面挂在 ROCK 现有的 Dashboard（`ui-base` id `e3736a6d6bf994a8`，主题 `59c360dc8dbec0ac`）下，和热成像页面并列。导入到别的 Node-RED 时，要在 Camera 页面属性里重新选 UI 和主题。
- 插件：`@flowfuse/node-red-dashboard`、`node-red-contrib-mongodb4`，ROCK 上都已装好。
- 自带一个 MongoDB 客户端“SD5531 Camera · ROCK”，地址按 D016 填 `mongodb://127.0.0.1:27017/?directConnection=true`。

## 摄像头接上之前要满足的

- 共享 ROCK 上的 Node-RED 要能访问 `CAMERA_BASE`，看页面的浏览器也要能访问。摄像头 ROCK 现在在隔离交换机上，`webview.py` 默认也只监听 `127.0.0.1`，两者都要先解决；网络怎么接由团队决定，这个流程不改任何网络配置。
- **`webview.py` 没有登录，还能修改检测区域。只放在团队专用网络上，不要接到校园网。**
- dashboard 若走 HTTPS，浏览器会拦掉 http 的画面。

## 验证

2026-12-04 在 Mac 上用与 ROCK 相同的版本（Node-RED 5.0.10、Dashboard 1.37.0、mongodb4 3.4.0）、一个模拟 `/api/status` `/api/events` 的小服务和内存 MongoDB 测过：导入无报错，`/dashboard/camera` 返回 200；两条事件各写一条，`on_board` 变化后只更新那一条，没变化的不重写；接口断开时只每 30 秒记一次错误，恢复后继续同步。没有接真摄像头，也没有在 ROCK 上部署；页面画面本身没有在浏览器里看过。

控制台（2026-12-04）：在本机真实的 Dashboard 1.37.0 里用无界面 Chrome 渲染，无报错；画检测区域并保存，录制程序收到的坐标一致；手机宽度单栏无横向滚动；离开页面后实时画面连接关闭。之后部署到 ROCK，真实页面显示 245 段片段和实时画面。改 `camera-console.vue` 后要把内容放回 Camera console 节点的 `format`，再运行部署脚本。
