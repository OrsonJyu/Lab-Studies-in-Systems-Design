# SD5531 · Lab Studies in Systems Design

豹纹守宫观察与记录系统，以及课程实验的可追溯档案。  
**PolyU · Project 2 / Video Recording Module · [English](README.en.md)**

版本：**v1.5.0** · 更新日期：**2026-12-08（香港）** · [变更记录](CHANGELOG.md) · [迁移范围](docs/SYNC_REPORT.md)

本项目为学校师生与照护者提供持续的影像和热阵列记录，支持回放、观察比较，以及后续经验证的行为信息整理。仓库同时保存课堂活动、开发过程、讨论和展示成果。**项目规划、代码可编译、实机观察与课程提交是不同状态。**

**8 Dec 2026** · [服务器恢复测试](docs/handoffs/2026-12-08-server-reliability-report.md) · [容器回退与整机验收](docs/commands/rock-maintenance.md)

## 从这里开始

| 你想做什么 | 阅读入口 |
| --- | --- |
| 现场查指令、恢复联调 | **[日常启停与重启](docs/commands/README.md)** · **[Debug 指令](docs/commands/debug.md)** · [Node-RED 失联排查](docs/commands/troubleshooting.md) · [各组传感器接入](docs/guides/SENSOR_ONBOARDING.md) |
| 接入热成像模块 | [固件、WebSocket 字段与 Dashboard](project-thermal/README.md) · [12 月部署与跨组交接](project-thermal/AGENTS.md) |
| 家里/学校用同一配置，避免开机失联 | [共用有线指南](docs/guides/SHARED_WIRED_NETWORK_GUIDE.md) → [只读检查器](project-camera/src/network/README.md) |
| 接续下一阶段工作 | [现场状态](docs/STATUS.md) |
| 第一次来，了解项目与资料位置 | [文档导航](docs/INDEX.md) → [当前状态](docs/STATUS.md) |
| 理解完整目标和最新技术方向 | [项目范围](docs/SCOPE.md) → [系统架构](docs/ARCHITECTURE.md) |
| 看演示稿、架构图与跨组计划 | [摄像头项目成果](project-camera/README.md) |
| 找课堂活动代码与提交材料 | [课程实验目录](activities/README.md) |
| 看某件事做到哪了 | [工作流](docs/workstreams/README.md) |
| 核对测试与原始证据 | [证据索引](docs/EVIDENCE.md) |
| 分清家庭、学校和热点的测试条件 | [测试环境](project-camera/environments/README.md) |
| 复现 home 的接线、录像和实时预览 | [硬件与程序实验指导](docs/guides/HOME_HARDWARE_AND_EXPERIMENT_GUIDE.md) |
| 在学校配置有线网络、恢复 SSH 或练习 ROCK 自建热点 | [school 环境](project-camera/environments/school/README.md) → [配置与预览指南](docs/guides/SCHOOL_NETWORK_AND_PREVIEW_GUIDE.md) |
| 理解决定为什么变化 | [决定记录](docs/DECISIONS.md) → [历史时间线](docs/HISTORY.md) |
| 查看知识之间的关系 | [知识网](knowledge/NETWORK.md) · [机器可读图](knowledge/GRAPH.json) |
| 作为 agent 接手维护 | [AGENTS.md](AGENTS.md) → [PROJECT_STATE.json](PROJECT_STATE.json) → [记忆指南](docs/guides/GIT_MARKDOWN_MEMORY_GUIDE.md) |

## 当前基线

- **12 月 7 日晚**　换电源后 ROCK 恢复操作，已配置每分钟 sysstat 采集并核对 NTP 与 RTC。失联原因和各服务持续运行情况待验证。[当晚记录](docs/handoffs/2026-12-07-rock-debug.md) · [回查资源](docs/commands/debug.md#sar)
- **部署**　团队路由器连接 ROCK 4C+。Node-RED 使用 1880 端口，MongoDB 4.4.18 使用本机 27017。外盘保存数据库和录像，Node-RED 数据卷留在系统盘。11 月的独立交换机与 Mac 转存流程仅供复现实验。
- **热成像**　单设备 WebSocket 实时显示与写库已有记录。[NTP V4 与历史页](project-thermal/README.md)仍待上板验收。先核对引脚，复测历史页无图，再验证多设备采样。
- **录像**　12 月 4 日已记录守宫移动触发录像和事件同步。脚本与 flow 见[部署记录](docs/STATUS.md)。重启自恢复、硬盘掉线保护和长期运行仍需测试。
- **完整范围**：视频及热阵列采集、存储与访问、定位及个体识别探索、行为时间线与空间使用、跨组数据对齐。预录制只是其中一步。
- **已有成果**：展示 PDF / PPTX、合作计划、会议转录与 AI 纪要、Figma 文字及图片快照、8 题 Arduino 代码、编译记录与硬件证据。
- **环境边界**：配置共用、证据按地点分开；新 lab-wired 在学校现场仍待复测。通用 hotspot 和所有 Wi-Fi 组合未验收，检测到网段重叠应先协调地址规划。
- **证据边界**　已观察到守宫移动触发的片段，识别准确率与行为解释仍需独立验收。

## 目录

```text
docs/                 当前说明、决定、进度及历史讨论
  workstreams/        进行中 / 已完成的工作
  guides/             仓库记忆与维护指南
project-camera/       摄像头项目：展示、跨组计划、会议与设计快照
  src/                录制系统代码状态与约定
  experiments/        按日期和环境记录实测、媒体与校验
  environments/       home 与 school 已测条件；独立热点迁移边界
activities/           课堂实验：电路、焊接、2026-10-16 编程活动
knowledge/            带来源与关系类型的知识网
references/           课程资料与早期迁移参考（原样保存）
archive/              早期版本、采集原始帧及诊断程序
provenance/           来源、文件路径与 SHA-256 清单
scripts/              资料完整性和链接检查
```

原始视频及屏幕采集帧采用 Git LFS。完整下载需要先安装 Git LFS，再执行 `git lfs pull`；普通网页阅读文档不受影响。上传是否完成以[迁移报告](docs/SYNC_REPORT.md)为准。

课程附件、第三方代码和历史素材保留原有权利归属；本仓库不为这些材料新增开放许可。后续更新遵循[维护约定](CONTRIBUTING.md)与[版本规则](docs/VERSIONING.md)。
