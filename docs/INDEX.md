# 文档导航 / Document index

这是当前说明的入口。原始文件与旧版文件保持原貌，其本地路径或旧状态不应替代此处的维护文档。

| 文档 | 内容 / Purpose |
| --- | --- |
| [12 月 8 日英文技术报告](handoffs/2026-12-08-server-reliability-report.md) · [维护与回退](commands/rock-maintenance.md) | 双盘备份、恢复演练、监控、日志轮转与整机验收 |
| [12 月 7 日晚现场记录](handoffs/2026-12-07-rock-debug.md) | 换电源后恢复操作、sysstat、NTP、RTC 和远程访问复测 |
| [日常指令](commands/README.md) · [Debug 指令](commands/debug.md) · [失联排查](commands/troubleshooting.md) | 连接、挂载、数据库、摄像头、固件、备份与停机 |
| [热成像模块](../project-thermal/README.md) · [历史页](../project-thermal/flows/history/README.md) | V2 与 NTP V4、写库、历史查询与回放测试 |
| [各组传感器接入](guides/SENSOR_ONBOARDING.md) | WebSocket 两种方向、独立页面与查库验收 |
| [共用有线指南](guides/SHARED_WIRED_NETWORK_GUIDE.md) | home/school 同一配置、旧配置去向、开机验收和恢复边界 |
| [接续上下文](handoffs/2026-11-05-shared-wired-baseline.md) | 当前完成项、私有参数入口、下一阶段实验和发布状态 |
| [网络检查器](../project-camera/src/network/README.md) | 加载一份私有 JSON 的只读地址/路由/身份/自动连接检查 |
| [STATUS](STATUS.md) | 当前完成度、硬件基线、证据与未知项 |
| [SCOPE](SCOPE.md) | 完整项目范围、近期目标及范围边界 |
| [ARCHITECTURE](ARCHITECTURE.md) | 设备、消息、视频、控制、存储与界面的角色 |
| [DECISIONS](DECISIONS.md) | 带日期、来源和状态的决定及修订 |
| [EVIDENCE](EVIDENCE.md) | 成果与实验记录位置、证明什么及不能证明什么 |
| [ROADMAP](ROADMAP.md) | 下一步问题、建议验证与依赖 |
| [Workstreams](workstreams/README.md) | 正在进行与已完成的工作，各自的现状与待定项 |
| [测试环境](../project-camera/environments/README.md) | 共用网络策略；home 恢复及 school 后续短录，地点证据不混用 |
| [home 硬件与实验复现指南](guides/HOME_HARDWARE_AND_EXPERIMENT_GUIDE.md) | 接线、参数、ONVIF、录像、解码、Mac 预览及 agent 验收步骤 |
| [Node-RED / MongoDB 接入方案](guides/NODE_RED_MONGODB_INTEGRATION_GUIDE.md) | 建议方案（未实现）：实时画面上 dashboard、事件与轨迹入库、硬盘录像如何被读取 |
| [前端设计规范](guides/FRONTEND_DESIGN_GUIDE.md) | 各组 Dashboard 页面统一的 Apple 风格规范：颜色、字号、组件、交互、无障碍、Node-RED Dashboard 技术约束和提交前检查清单 |
| [school 网络与预览指南](guides/SCHOOL_NETWORK_AND_PREVIEW_GUIDE.md) | 有线拓扑、静态配置恢复、ROCK AP、Mac 直接 IINA 预览及证据边界 |
| [HISTORY](HISTORY.md) | 从早期探索到当前方向的可检索时间线 |
| [SYNC_REPORT](SYNC_REPORT.md) | 归档来源、同步状态、缺失材料与旧链接 |
| [IMPORT_VALIDATION](IMPORT_VALIDATION.md) | 原始字节、Git/LFS 指针、链接及知识网的导入校验 |
| [VERSIONING](VERSIONING.md) | 版本号、提交、标签及历史管理 |
| [记忆指南](guides/GIT_MARKDOWN_MEMORY_GUIDE.md) | 信息放哪、当前状态与历史怎么分、提交与拆分规则 |
| [Knowledge network](../knowledge/NETWORK.md) | 概念、决定、成果、验证之间的关系 |
| [Project deliverables](../project-camera/README.md) | 展示稿、跨组计划、会议资料及 Figma |
| [Laboratory activities](../activities/README.md) | 电路、焊接、编程代码和证据 |
| [Source manifest](../provenance/source-manifest.json) | 每份来源文件的归档路径、体积和校验值 |
| [Agent instructions](../AGENTS.md) | 接手顺序、证据规则、更新流程 |

## 建议阅读路线

- **访客 5 分钟**：首页 → STATUS → 项目成果 → 知识网。
- **协作者**：SCOPE → ARCHITECTURE → DECISIONS → ROADMAP → 进行中的 workstream → 对应环境 → 相关原始材料。
- **核对者**：EVIDENCE → 原始文件 → manifest → 对应历史讨论。
- **Agents**：AGENTS → PROJECT_STATE → STATUS → 进行中的 workstream → DECISIONS；按问题查来源，避免仅凭摘要重建事实。

当前说明以中文为主；英文首页与英文 agent 指令提供跨语言入口。历史对话和原始附件保留原语言，尚非完整双语译本。
