# 决定与修订 / Decision log

记录日期：2026-10-26 起，按条追加。这是对既有材料的整理；“提案”不等于已获团队批准。每条都标明事实/解释及来源。

| ID | 历史日期 | 状态 | 内容、影响与来源 |
| --- | --- | --- | --- |
| D001 | 2026-09-15 | 用户确认 | 本课程为 SD5531，后续研究与作业在本项目累积。见原始迁移历史及主讨论。 |
| D002 | 2026-10-23 | 用户确认；取代早期硬件基线 | 使用 **ROCK 4C+ + SATA 机械硬盘**。旧 ROCK 5C / SSD 图不删除，但不能作为当前实际硬件。主讨论 turn `01a1685d-7f14-79b2-bf25-4bf4a3d6286d`。 |
| D003 | 2026-10-23 | 用户确认的近期方向 | 先跑通信息与录制工作流，同时选定并搭建整体软件框架；预录只是完整项目的一部分。主讨论 turn `01a16856-8a3a-7963-9d61-cfe437117625`、`01a16863-195f-73b2-ae2e-c1608017fd88`。 |
| D004 | 2026-10-23 | 技术解释/实现提案 | FFmpeg 负责接收/分段，控制逻辑负责事件、保留窗口、保护与清理。纠正“FFmpeg 缓存直接等于完整事件预录”的理解；尚无部署证明。主讨论 turn `01a1685f-a5af-7c93-bfc4-b691783d41c7`。 |
| D005 | 2026-10-23 | 候选角色划分 | Node-RED 编排、Python 定制处理、MQTT 消息、数据库存元数据、文件系统存视频；具体工具组合与部署位置尚待选择。主讨论最新完整 scope 回顾。 |
| D006 | 日期未独立确认 | 展示稿中的范围边界 | 个体识别、行为判断与表面温度测量需验证；自动异常检测/健康诊断不在当前交付。展示 PDF p.4、6、8。旧 Figma 扩展文字不覆盖这一边界。 |
| D007 | 2026-10-16 起 | 实现中的课件歧义处理 | Task 7 的 `-1` 使用 worked example 的 **2000ms**；保留课件另一页的 200ms 矛盾，等待教师澄清，不伪称已确认。原说明与代码。 |
| D008 | 2026-10-26 | 用户授权的仓库维护要求 | 将可取得的文件、过程、成果和知识网同步到指定仓库；提供访客与 agent 导航、版本及历史。仓库维持现有私有属性；未授权改公开或自动提交课程作业。 |
| D009 | 2026-10-29 | 用户确认 | 仓库按[记忆指南](guides/GIT_MARKDOWN_MEMORY_GUIDE.md)组织：当前状态沿用 STATUS + PROJECT_STATE（不另建 PROJECT_STATUS.md）；新增 `docs/workstreams/`、`project-camera/src/`、`project-camera/experiments/`；`CLAUDE.md` 只指向 AGENTS.md。分支：日常文档直推 main，源码、改变结论的实验和大重组走分支 + PR，取代 CONTRIBUTING 原第 5 条"新成果一律 PR"。本会话用户确认。 |
| D010 | 2026-10-29 | 用户确认；修订 D009 及原"原始文件不修改"规则 | 原始资料可以按新要求修改，但**每项修改都须先得到用户在对话中的明确同意**。修改单独提交；manifest 保留导入时的 `original_sha256`/`original_bytes`，登记新校验值、`modified_with_approval` 状态及修改原因；导入版本仍可从 Git 历史与 v1.0.0 取回。本会话用户确认。 |
| D011 | 2026-10-30 | 用户确认 | 本次家庭测试环境命名为 **`home`**；移动办公时按环境分别记录配置、拓扑、实验和限制。用户说明后续可能在学校或考虑热点，学校网络不一定支持互通。`school` / `hotspot` 仅预留、未测试，不把 home 的地址或成功结果推广到它们。来源：本次用户要求更新仓库的明确消息；见[环境目录](../project-camera/environments/README.md)。 |
| D012 | 2026-10-30 | 用户确认的本次测试选择 | 本阶段先用**系统 microSD 卡**保存测试录像。此项限定测试介质，不取代 D002 的 SATA HDD 项目方向，也不表示 SATA 已接通。来源：本次用户“目前我们先测试系统卡”；实测见[home 录像](../project-camera/experiments/2026-10-30-home-camera-recording/README.md)。 |
| D013 | 2026-10-30 | 用户选择并确认学校预览；补充 D011 的后续实测 | 用户在学校尝试电脑热点、iPhone 与 ROCK AP 后取得额外网线，明确选择“全部通过有线连接”，并在新的 Mac 直接 IINA 入口后回复“成功”。学校当前预览拓扑为摄像头 → 交换机 → Mac；ROCK 另接交换机，学校录像未测试，末次板卡固定 IPv4/SSH 待恢复。school-camera 与 rock-lab-ap 保存为手动启用。该决定仅适用于本次学校环境，不替代 home 实验，也不确认所有热点互通或长期稳定。来源：本次学校搭建对话中的用户操作、截图与明确确认；见 [school](../project-camera/environments/school/README.md)及[实验](../project-camera/experiments/2026-10-30-school-network-preview/README.md)。 |
| D014 | 2026-11-05 | 用户确认；更新 D011/D013 的日常网络策略 | home/school 共用独立交换机有线接法和一份私有配置，Mac Wi-Fi 只随地点提供外网；lab-wired 保留既有 UUID/地址，自动连接、优先级 100、有线无默认路由。旧无线配置手动保留，不为换地点重建网络；环境标签继续限定证据，新学校基线须现场复测。来源：本次用户明确要求“共用一套配置适配不同 wifi”，并确认交换机只接三个实验设备；见[统一指南](guides/SHARED_WIRED_NETWORK_GUIDE.md)与[home 验收](../project-camera/experiments/2026-11-05-home-wired-recovery/README.md)。 |
| D015 | 2026-11-05 | 用户要求（本次对话）；限定 D002 的录像存放位置 | 当前测试阶段，录好的事件视频**存到 Mac 的 `Video_SD5531/recordings/`**，ROCK 只作暂存：Mac 核对 SHA-256 一致后删除 ROCK 上的 MP4，JSON 记录留在 ROCK 供网页时间轴使用。Mac 未连接时片段留在 ROCK 上，下次连接再移走。“开始录制”同时按 ROCK 时间校准摄像头画面时间。SATA 硬盘长期存储（D002）是否仍需要、何时启用，未定。 |
| D016 | 2026-12-04 | 课堂公布的最终部署配置；用户要求按此更新（本次对话）；落实 D005 中 Node-RED / 数据库的部署位置 | Node-RED 和 MongoDB 都部署在 **ROCK 4C+**：Node-RED 端口 1880；MongoDB 4.4.18，地址 `mongodb://127.0.0.1:27017/?directConnection=true`，数据库 `sd5531`；设备发现用 mDNS。取代[接入方案](guides/NODE_RED_MONGODB_INTEGRATION_GUIDE.md)原先“MongoDB 不放 ROCK、先装 Mac”的建议。Wi-Fi 名称和密码不入库。未定：Node-RED 容器网络模式是否让 `127.0.0.1` 连得到 MongoDB、ESP32 上 mDNS、摄像头隔离网与该网络的连通、D015 录像移到 Mac 是否保留。来源：2026-12-04 课堂投影照片（用户提供，未入库）。 |
| D017 | 2026-12-10 | 用户要求共享 ROCK 开机自动录制 | 为现有三路事件录制启用开机运行，进程意外退出后自动恢复；主动停止后不自动恢复，保留预览。不改同组和其他组的 Node-RED 流程、设备配置或系统 watchdog。运行机制与现场验证见[部署指南](../project-camera/deploy/README.md#开机自启与退出恢复)。 |

主讨论全文见 [history/main-videoing.md](history/main-videoing.md)；早期 scope 见[原始迁移历史](../references/project-migration/历史对话.md)。

## 新决定模板

填写：ID、决定日期、记录日期、状态、问题、决定内容、替代了哪项旧决定、原始来源、验证与影响、未定事项。没有可靠日期时写“未确认”，不按文件修改时间倒填决定日期。
