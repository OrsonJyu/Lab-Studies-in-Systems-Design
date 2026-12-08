# 当前状态 / Current status

**2026-12-08 · [服务器可靠性](handoffs/2026-12-08-server-reliability-report.md)**　04:00 自动备份及两项隔离恢复通过。故障邮件已收到，恢复心跳已发送，恢复邮件待确认。日志轮转、重启后自动写入和 Kecheng 负责的录像恢复待验。现场无人，暂停[中断性维护](commands/rock-maintenance.md)。

**2026-12-07 晚 · ROCK 已恢复操作，业务待复测。** 现场人员更换电源后可继续操作主机，随后核对了每分钟 sysstat 调度和香港时间同步。失联根因、停写范围及 Node-RED、录像和热成像的连续性仍待确认。详见[时间线与复测清单](handoffs/2026-12-07-rock-debug.md)和[历史资源查询](commands/debug.md#sar)。

当前联调用团队路由器。11 月摄像头实验使用独立交换机。[D014](DECISIONS.md)明确 home/school 共用有线配置；场地标签仍分别记录结果。完整接续见[上下文](handoffs/2026-11-05-shared-wired-baseline.md)。

| 项目 | 当前状态 | 依据 |
| --- | --- | --- |
| 热成像 | 12 月 3 日单设备实时显示与外盘写入有记录，一次查询得到 61 帧，每帧 768 个值。12 月 4 日反馈历史页无图。V4 和播放器为开发快照，尚待现场核对 | [交接](../project-thermal/AGENTS.md) · [历史页](../project-thermal/flows/history/README.md) |
| 跨组联调 | 每组负责自己的 UI。接入 Team02 共享 Dashboard 2.0 的组各建 Page。两块板并发与长时间稳定性待测 | [接入指南](guides/SENSOR_ONBOARDING.md) |
| 课程与完整范围 | SD5531；豹纹守宫视频、热阵列、存储/访问、定位/识别探索和跨组对齐 | [SCOPE](SCOPE.md) |
| 11 月录像测试环境 | ROCK 4C+ / Debian 12 / aarch64；测试用系统 microSD；录像核对后移到 Mac 的 `recordings/`，ROCK 只暂存（D015）；12 月外盘部署见下 | D002 / D012 / D015 |
| 11 月共用网络 | 三个数据端接独立交换机；Mac Wi-Fi 仅外网；同一私有 JSON、同一 lab-wired，自动连接/优先级 100、有线无默认路由 | [统一指南](guides/SHARED_WIRED_NETWORK_GUIDE.md) |
| 旧配置整理 | 保留有线 UUID/地址；school-camera 改名 lab-wired；三份旧无线 profile 保留为手动，没有关闭全局射频 | [恢复实验](../project-camera/experiments/2026-11-05-home-wired-recovery/README.md) |
| home 开机恢复 | SD 检查发现有线不自启和待恢复日志；完成备份、恢复、单行修改；装卡启动及统一后正常重启均自动恢复 SSH | [结构化结果](../project-camera/experiments/2026-11-05-home-wired-recovery/result.json) |
| home 当前链路 | 主机密钥、静态地址/路由、端口和远端状态检查通过；重启后三秒解码 60 帧，无错误，未保存新录像 | [health](../project-camera/experiments/2026-11-05-home-wired-recovery/health-check.json) · [video](../project-camera/experiments/2026-11-05-home-wired-recovery/video-check.json) |
| 历史 home 媒体 | 合成基础保存、真实约 60 秒录像与完整解码，FFplay 动态画面由用户确认 | [实验索引](../project-camera/experiments/README.md) |
| school 后续短录 | 10-30 较早网络/预览后恢复板卡管理，17:40 起完成 60.001 秒、1200 帧、完整解码及复制哈希核对；JSON 已补录，原片本地保留 | [school 录像](../project-camera/experiments/2026-10-30-school-camera-recording/README.md) |
| school 新基线 | 2026-11-05 学校现场只读检查 9 项通过，录制程序连续运行约 2.5 小时保存 86 个完整事件；板卡当天两次在轻负载下突然停止（约 12:15、18:30），都在重插电后恢复，日志末尾有未写入的全零数据，疑似供电问题、未证实（[记录](../project-camera/experiments/2026-11-05-school-recorder-first-run/README.md)）；旧热点/802.1X 观察不作为全部校园隔离证明 | [school](../project-camera/environments/school/README.md) |
| 码流与接口 | 主/子码流 2560×1440 / 800×448、20 fps，关键帧间隔实测 2 秒；ONVIF 公告运动事件（PullPoint），没有录像/回放服务；子码流解码约占 6 核 3.6% | [只读探测](../project-camera/experiments/2026-11-05-home-stream-probe/README.md) |
| 时间与录制服务 | ROCK 已通过 stdtime.gov.hk 同步，使用香港时区，RTC 按 UTC 写入并读回。断电保持、相机与 ESP32 时间对齐和录像自启仍待验证 | [当晚记录](handoffs/2026-12-07-rock-debug.md) · [相机校时历史](../project-camera/experiments/2026-11-05-home-camera-clock-set/README.md) |
| 延迟 | 拍摄到 ROCK 约 0.23 秒（中位）；触发后才录会丢开头约 0.4 秒以上，需滚动缓存；预览显示与检测延迟未测 | [延迟实验](../project-camera/experiments/2026-11-05-home-latency/README.md) |
| 事件录制 | recorder 0.2：内存盘 2 秒分段缓存 + 子码流帧差运动检测（也可手动触发）；home 手挥动四个事件均自动录制，手出现前保留 3.7–4.65 秒，检测延迟约 0.5–0.65 秒；守宫场景阈值、断流恢复、长期运行未做 | [手挥动](../project-camera/experiments/2026-11-05-home-motion-hand-test/README.md) · [手动](../project-camera/experiments/2026-11-05-home-recorder-manual-trigger/README.md) · [代码](../project-camera/src/recorder/README.md) |
| 网页 | recorder 0.3 的局域网页面：实时画面、录制状态、带时间戳标记的时间轴和片段回放；无登录，只绑定隔离实验网；2026-11-05 用户在自己浏览器中确认可用（同期 6 个运动事件均保存成功，无断流或进程退出记录） | [说明](../project-camera/src/recorder/README.md) |
| 11 月实验计划 | 手部模拟运动触发、静止 n 秒结束、前段完整性和延迟；网站为后续可选，n/预录长度未定 | [接续上下文](handoffs/2026-11-05-shared-wired-baseline.md) |
| Node-RED / MongoDB 部署（12 月 4 日） | 都在唯一一块 ROCK 4C+（现接团队路由器），Node-RED :1880（Docker），MongoDB 4.4.18 / 数据库 `sd5531`。用一键部署脚本启用守宫录像：守宫移动触发，录像存机械硬盘 `/mnt/sd5531-data/camera/recordings`（早期片段已复制），`camera_events` 217/217 条同步，`camera_live` 每秒一条；部署后 19:40 录到一段 12 秒守宫移动片段；摄像头时间已校准。长期运行、重启后自启、运行中硬盘掉线未验证 | D016 · [PR #14](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/pull/14) · [PR #15](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/pull/15) |
| 尚未验收 | 预录时长稳定性、外盘掉线保护、长期/异常断电恢复、所有 Wi-Fi 兼容、热阵列/行为性能和跨组接口 | [ROADMAP](ROADMAP.md) |

确认了网络不自启的缺陷，同时也恢复了文件系统日志；未用单变量实验确定唯一根因。一次冷启动和一次正常重启不等于异常断电或持续服务恢复。共用配置不取消场地复测，也不等于已自动识别/切换任意 Wi-Fi。

## 已保存的成果

- 27 页展示 PDF、原始 PPTX、1 页跨组合作计划。
- 两份会议机器转录、AI 中文纪要与项目讲解；这些材料不是已由老师确认的纪要。
- Figma 2026-10-26 文字/节点快照及26 份有内容的顶层架构图 PNG；原设计仍含旧硬件及云端方案。
- In-Class Activity 6 的 8 题独立源码、ZIP、历史编译记录、串口图片与视频。
- 电路、焊接原始影像；未据文件存在推断课程提交或评分结果。
- 早期编程实现、模拟测试代码、板卡诊断程序和采集原始帧。

## 编程实验：需要保留的差异

原 README / HARDWARE_PROGRESS 记录八题编译通过和串口实机结果，但当时 Task 8 的手机动作画面缺失。本次在 Documents 工作目录另找到 **IMG_1320.MOV**；抽样画面可见板卡、手部和屏幕。现应记录为“已有补拍文件，完整短/长按覆盖待逐段复核”，不能继续说文件不存在，也不能仅凭抽样宣称验收完成。

Task 7 另有两份 `Real_Light.MOV`；Tasks 4/5 另有 `SerialMonitor2.mov`。原始说明保持不变，新增证据见 [EVIDENCE](EVIDENCE.md)。Task 1 仍未找到包含首次 `1500ms` 输出的新增截图，先保留待补/待复核状态。

课程平台提交：**未知**。2026-11-05 已在团队 Confluence 空间建立 Assignment 3 个人页面（[报告与附件](../project-camera/reports/2026-11-06-assignment3-individual/README.md)）；2026-11-05 已在团队作业提交页 “Submission: Assignment 3 - SD5531_2026_S1_Team02” 加入个人页面链接；2026-11-06 整理了 Figma “Final PPT” 的讲述节奏并写了 IP camera 部分演讲稿（[演讲稿与删减建议](../project-camera/reports/2026-11-06-assignment3-presentation/README.md)）。历史助手仅准备文件，用户曾明确自行上传；没有收集到提交回执，不把旧“未上传”报告直接当作今天的事实。

## 下一步

参见 [ROADMAP](ROADMAP.md)。仓库导入完成度与项目实现完成度分开；具体文件覆盖及缺失源文件见 [SYNC_REPORT](SYNC_REPORT.md)。
