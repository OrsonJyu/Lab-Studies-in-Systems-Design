---
id: guide-gecko-rock-deploy
type: guide
updated_on: 2026-12-04
status: deployed
aliases: [gecko_rock.py, 一键部署, 守宫录像部署到 ROCK, 机械硬盘录像, camera_live]
related: [D016, guide-demo-one-command, camera-node-red-flow, ws-preroll-recording]
---

# 守宫录像：一键部署到共享 ROCK

`gecko_rock.py` 在一台连着团队路由器的电脑上运行，把守宫录像部署到那块 ROCK 4C+（上面也跑着 Node-RED 和 MongoDB，见 [D016](../../docs/DECISIONS.md)）。只用 Python 标准库，**不改任何网络配置**。

```bash
python3 project-camera/deploy/gecko_rock.py          # 部署并开始录制（可以重复运行）
python3 project-camera/deploy/gecko_rock.py status   # 看状态、硬盘、数据库写入
python3 project-camera/deploy/gecko_rock.py stop     # 停止录制，保留实时画面，当前片段保存为 partial
```

## 做完后的功能

和 2026-11-05 学校验收、[一键 demo（PR #12）](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/pull/12) 一样的录制方式：

- 画面先进 ROCK 内存里的滚动缓存；**锁定的守宫移动 0.5 秒以上才录**（手、人、开关灯不录），每段保留触发前约 4 秒，守宫静止 5 秒后结束；每段都有运动开始、结束的时间标签和 SHA-256。
- 录像存到**机械硬盘** `/mnt/sd5531-data/camera/recordings`。硬盘没挂载时脚本直接停下，不会录到 microSD 上。早先存在 microSD `~/sd5531/events` 的片段会复制过去，原文件保留。
- 录制网页 `http://<ROCK>:8080/`：实时画面、画检测区域、守宫绿框和轨迹、时间轴回放。
- Node-RED 页面 `http://<ROCK>:1880/dashboard/camera`：选择摄像头、看实时画面和录制状态、启动或停止录制。脚本配置 `camera01`，`camera02` 和 `camera03` 预留。
- MongoDB（库 `sd5531`）：
  - `camera_events`：每段录像一条，按 `event_id` 更新，带 `camera_id`、`first_motion_at` 和 `synced_at`。片段在 ROCK 上时有 `clip_url` 可直接播放。
  - `camera_live`：每台在线摄像头每秒一条，含 `camera_id`、录制状态、守宫位置（0–1 的相对坐标）、画面变化量和程序状态。

`status` 通过网页服务读取录制进程、状态更新时间和硬盘用量，再从 Node-RED 读取 `camera01` 的入库计数。`stop` 只停止录制进程。网页、实时画面和 Dashboard 上的启动按钮在停止录制后仍可用。

## `start` 依次做什么

| 步骤 | 内容 | 需要你操作 |
| --- | --- | --- |
| 网络 | 只检查 ROCK 的 SSH、Node-RED，摄像头的 RTSP、ONVIF 端口能不能连上 | — |
| 登录 | 建立保持 4 小时的 SSH 连接 | 输入 ROCK 登录密码（已有连接就跳过） |
| 硬盘 | 确认硬盘已挂载、录像目录可写、剩余空间 | 第一次要用 sudo 把录像目录交给登录用户：输入 ROCK 密码 |
| 时间 | ROCK 与本机差超过 1 秒就校准；摄像头画面时间按 ROCK 校准 | ROCK 时间要校准时输入一次密码（同一次运行只问一次） |
| 程序 | 按 SHA-256 部署 `project-camera/src/recorder`，有变化就在 ROCK 上跑自检 | — |
| 配置 | `config.json` 改为存硬盘、绑定 ROCK 当前地址；改前备份为 `config.json.bak-<时间>`。已有的触发方式、阈值等保留 | — |
| 运行 | 有变化就重启录制和网页，确认缓存、检测、实时画面 | — |
| Node-RED | 只安装或更新本组标签（节点 id 以 `c5531ca` 开头），其他组的标签不动；部署前把全部 flow 备份到 `.local/backups/` | — |
| 数据库 | 读 flow 记录的写入确认，核对事件条数和实时数据 | — |

最后打开录制网页和 Node-RED 页面。

## 现场配置

地址和登录用户放在被忽略的 `.local/rock-deploy.json`（0600）。没有这个文件时脚本会逐项询问：ROCK 地址、登录用户名、已信任的主机密钥别名、摄像头地址。摄像头密码只存在 ROCK 的 `~/sd5531/private/`（0600），脚本从不打印。

## 验证

2026-12-04 在 Mac 上用与 ROCK 相同版本的 Node-RED（5.0.10、Dashboard 1.37.0、mongodb4 3.4.0）、模拟录制接口和内存 MongoDB 测过：

- Node-RED 更新：第一次安装，第二次识别为“已是最新”；事件 2/2 写入，实时数据每秒一条；
- 事件函数：片段在板上时写 `clip_url`，离开后删除；没变化不重写；未确认的写入下次重试；
- MongoDB 停止时每约 33 秒才重试一次，不刷屏；恢复后自动续写；
- `merged_config` 单元测试：`python3 -m unittest project-camera/deploy/test_gecko_rock.py`。

2026-12-04 19:37（香港）在真 ROCK 上完整运行了一次 `start`：

- 录像目录交给登录用户，`config.json` 改为存硬盘、绑定 ROCK 当前地址（原文件已备份），触发方式为守宫移动；
- 摄像头画面时间按 ROCK 校准，之后差 0.4 秒；
- Node-RED 标签更新，部署前的全部 flow 已备份到本机；
- 早期片段复制到硬盘后，录制接口列出 217 条事件，`camera_events` 同步 217 条；`camera_live` 持续写入；
- 部署后 19:40:04 守宫移动触发一段新录像：存在硬盘上，12 秒，触发前保留约 6 秒，静止后结束，状态 ok。

**还没验证**：长时间运行、ROCK 重启后自动恢复（目前重启后要再运行一次 `start`）、运行中硬盘掉线。
