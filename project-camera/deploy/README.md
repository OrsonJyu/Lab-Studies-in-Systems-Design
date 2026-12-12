---
id: guide-gecko-rock-deploy
type: guide
updated_on: 2026-12-10
status: deployed
aliases: [gecko_rock.py, 一键部署, 守宫录像部署到 ROCK, 机械硬盘录像, camera_live]
related: [D016, D017, guide-demo-one-command, camera-node-red-flow, ws-preroll-recording]
---

# 守宫录像：一键部署到共享 ROCK

`gecko_rock.py` 在一台连着团队路由器的电脑上运行，把守宫录像部署到那块 ROCK 4C+（上面也跑着 Node-RED 和 MongoDB，见 [D016](../../docs/DECISIONS.md)）。只用 Python 标准库，**不改任何网络配置**。

```bash
python3 project-camera/deploy/gecko_rock.py          # 部署并开始录制（可以重复运行）
python3 project-camera/deploy/gecko_rock.py status   # 看状态、硬盘、数据库写入
python3 project-camera/deploy/gecko_rock.py stop     # 停止录制，保留实时画面，当前片段保存为 partial
python3 project-camera/deploy/gecko_rock.py start --camera camera02   # 只启动第二台录制程序和网页
```

## 做完后的功能

和 2026-11-05 学校验收、[一键 demo（PR #12）](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/pull/12) 一样的录制方式：

- 画面先进 ROCK 内存里的滚动缓存；**锁定的守宫移动 0.5 秒以上才录**（手、人、开关灯不录），每段保留触发前约 4 秒，守宫静止 5 秒后结束；每段都有运动开始、结束的时间标签和 SHA-256。
- 录像存到**机械硬盘**。`camera01` 用 `/mnt/sd5531-data/camera/recordings`，`camera02` 用 `/mnt/sd5531-data/camera/camera02/recordings`。硬盘没挂载时脚本直接停下，不会录到 microSD 上。早先存在 microSD `~/sd5531/events` 的片段只复制到 `camera01` 的目录，原文件保留。
- 录制网页按摄像头分端口，默认示例为同一 ROCK 的 `:8080` 和 `:8081`。每台有自己的实时画面、检测区域、守宫轨迹和时间轴。录制网页监听 ROCK 的实验室地址；ROCK 有 Tailscale 时也监听它的 Tailscale 地址，所以远程打开 `http://<Tailscale 地址>:1880/dashboard/camera` 也能看实时画面和回放。不监听其他网络（例如 Wi-Fi）。
- Node-RED 页面 `http://<ROCK>:1880/dashboard/camera`：选择摄像头、看实时画面和录制状态、启动或停止录制。脚本为现场配置里登记的每台摄像头填写网页地址。
- MongoDB（库 `sd5531`）：
  - `camera_events`：每段录像一条，按 `event_id` 更新，带 `camera_id`、`first_motion_at` 和 `synced_at`。片段在 ROCK 上时有 `clip_url` 可直接播放。
  - `camera_live`：每台在线摄像头每秒一条，含 `camera_id`、录制状态、守宫位置（0–1 的相对坐标）、画面变化量和程序状态。
  - `camera_system`：ROCK 每分钟一条，含 CPU 温度、使用率、负载和内存，用来事后查过热或卡死前的变化。

`start`、`status` 和 `stop` 默认处理现场配置里的全部摄像头。加 `--camera camera02` 可只操作这一路。`status` 按相机显示进程、状态更新时间、硬盘用量和入库计数。`stop` 停止选中相机的录制并取消它的开机自启，网页和实时画面继续运行。

## 开机自启与退出恢复

- `start` 为已登记的摄像头安装并启用 `sd5531-recorder@<配置名>.service` 和 `sd5531-webview@<配置名>.service`，由 ROCK 登录用户的 systemd 管理。首次接管旧进程时会短暂重启网页和录制；之后同版本重复执行不重启，版本或配置变化才由 systemd 重启。
- 首次启用需要用户的 `Linger=yes`，这样不登录也会启动。脚本会先尝试不输入密码地开启；若板卡策略拒绝，请管理员执行 `sudo loginctl enable-linger <登录用户名>` 后再部署。不需要修改任何系统级 watchdog 或服务。
- 录制服务等到 `/mnt/sd5531-data` 已挂载、配置的录像目录在该盘内且可写、摄像头 RTSP 端口可达才启动。条件未满足或进程退出，10 秒后再试，不写到系统盘。网页独立等待主监听地址到位；停止录制或等待硬盘时仍可看实时画面。
- 明确暂停用 `gecko_rock.py stop`、`stop.sh <配置名>` 或网页的停止按钮；这会停止并禁用选中的录制服务（重启后仍停），再按启动可恢复。不要用 `kill` 来暂停，进程退出会由 systemd 自动恢复。
- 在 ROCK 上看单路日志：`journalctl --user -u sd5531-recorder@config-camera02.json.service -u sd5531-webview@config-camera02.json.service`。

共享 ROCK 上已配置好摄像头时，使用已有 SSH 控制连接，只部署录制程序和用户服务：

```bash
python3 project-camera/deploy/gecko_rock.py start --recorder-only
python3 project-camera/deploy/gecko_rock.py stop --recorder-only --camera camera02
```

该模式不重新登录，不修改配置、时间、历史片段、Node-RED 或 MongoDB。

## `start` 依次做什么

| 步骤 | 内容 | 需要你操作 |
| --- | --- | --- |
| 网络 | 只检查 ROCK 的 SSH、Node-RED，摄像头的 RTSP、ONVIF 端口能不能连上 | — |
| 登录 | 建立保持 4 小时的 SSH 连接 | 输入 ROCK 登录密码（已有连接就跳过） |
| 硬盘 | 确认硬盘已挂载、各相机的录像目录可写、剩余空间 | 新建录像目录需要 sudo，输入 ROCK 登录密码 |
| 时间 | ROCK 与本机差超过 1 秒就校准；摄像头画面时间按 ROCK 校准 | ROCK 时间要校准时输入一次密码（同一次运行只问一次） |
| 程序 | 按 SHA-256 部署 `project-camera/src/recorder`，有变化就在 ROCK 上跑自检 | — |
| 配置 | 按相机写入独立配置，改前备份为 `<配置名>.bak-<时间>`。已有触发方式、阈值等保留。第二台缺码流文件时，在 ROCK 上从第一台复制并替换主机地址 | 第一次接入前确保第一台的主、子码流文件都在 ROCK 上 |
| 运行 | 启用用户服务；程序或配置有变化时，由 systemd 重启本次选中的录制和网页，确认缓存、检测、实时画面。各实例用自己的 `<配置名>.applied` 记录加载的版本 | 如果现场禁止免密码启用 lingering，先请管理员启用 |
| Node-RED | 只安装或更新本组标签（节点 id 以 `c5531ca` 开头），其他组的标签不动；部署前把全部 flow 备份到 `.local/backups/` | — |
| 数据库 | 读 flow 记录的写入确认，核对事件条数和实时数据 | — |

最后只打开 Node-RED 页面 `/dashboard/camera`；各摄像头的录制网页地址只打印出来，不自动打开。

## 只更新控制台页面

只改了 [`camera-console.vue`](../flows/camera-console.vue)（并同步进 `camera-recorder.json`）时，不用跑 `start`：

```sh
python3 project-camera/deploy/update_console.py http://<ROCK>:1880           # 只看会改什么
python3 project-camera/deploy/update_console.py http://<ROCK>:1880 --apply   # 备份全部 flow 后更新
```

它只替换 Camera console 节点（`c5531ca000000014`）的界面源码，其他节点保持服务器上的原样：其他组的标签、页面顺序、各摄像头地址都不动；录制程序不重启。部署前全部 flow 备份到 `.local/backups/`，部署后回读核对。

## 现场配置

地址和登录用户放在被忽略的 `.local/rock-deploy.json`（0600）。没有这个文件时脚本会逐项询问：ROCK 地址、登录用户名、已信任的主机密钥别名、摄像头地址。摄像头密码只存在 ROCK 的 `~/sd5531/private/`（0600），脚本从不打印。

省略 `cameras` 时，仍从 `camera_ip` 读取 `camera01`，网页端口为 8080。接入第二台时，在原文件里加下面的 `cameras` 字段，用现场地址替换示例地址：

```json
{
  "cameras": [
    {"id": "camera01", "ip": "192.0.2.10", "port": 8080, "config": "config.json"},
    {"id": "camera02", "ip": "192.0.2.11", "port": 8081, "config": "config-camera02.json"}
  ]
}
```

`ip` 是摄像头地址，`port` 是同一台 ROCK 上各录制网页的端口。`rtsp_port`（默认 554）和 `onvif_port`（默认 8899）仍用原来的全局设置。第二台使用第一台的 RTSP 登录信息和码流路径，已有的第二台私有码流文件会保留。两台都登记后，首次运行一次 `start` 可检查全部实例，或用 `start --camera camera02` 只重启第二路。两种方式都会更新 Node-RED 中已登记相机的地址。

第二路的文件位置见[录制程序说明](../src/recorder/README.md#日常启动和停止)。

## 验证

2026-12-10 在共享 ROCK 上用 `--recorder-only` 接管三路，免 sudo 将 `Linger` 从 `no` 启用为 `yes`：

- 向 camera02 的录制主进程发送 `SIGTERM`（不是服务停止命令），systemd 重新启动进程，18 秒内恢复新鲜心跳、切片和检测。
- 对 camera02 执行部署脚本的 `stop` 后，每 10 秒检查一次；60 秒内录制始终不活跃、开机项已禁用，网页仍响应。再执行 `start` 后三路都恢复健康。
- 最终从 Node-RED 的三路状态接口读取，心跳比板卡时间晚约 0.07 / 0.44 / 0.07 秒，切片、检测均正常。录制和主/子码流的九个配置文件 SHA-256 前后一致。
- 不改代码或配置再运行一次 `start --recorder-only`，三个录制和三个网页进程的 PID 均未改变，六项服务都保持启用和运行。
- 未重启 ROCK；开机后不登录是否自动恢复，留待约定维护窗口验证。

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

2026-12-07 19:36（香港）在真 ROCK 上同时运行两路：`camera02` 用 8081，画面时间原先慢约 25 天，校准后正常，没设检测区域时用整幅画面；`camera01` 重新启动后 199 条事件已同步。两路录制时 ROCK 负载约 1.1，CPU 66°C。

**还没验证**：两路长时间运行、ROCK 重启后自动恢复（目前重启后要再运行一次 `start`）、运行中硬盘掉线。
