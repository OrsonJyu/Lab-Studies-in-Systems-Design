# 成果与证据索引 / Evidence index

核对日期：2026-11-05。2026-10-26 的导入只验证档案关系；已有 home 摄像头实测与后续 school 网络/预览。课堂编译/实机结果继续按历史证据记录，没有在这次重新验收。

| 材料 | 位置 | 可以支持 / 限制 |
| --- | --- | --- |
| 空箱过夜误录 | [现场实测](../project-camera/experiments/2026-12-09-school-overnight-empty-enclosure/README.md) | 三台摄像头无人值守 6 小时 46 分钟零误录，天亮和开灯后背景 3–4 秒重建；无守宫，过热关机提前结束 |
| LED 灯带横纹 | [本地回放](../project-camera/experiments/2026-12-09-flicker-bands/README.md) | camera01 三段横纹片段及 8 段守宫或玩具录像，新旧检测滤镜的环境变化帧和触发段；主码流回放，ROCK 子码流待验证 |
| 逐像素背景学习 | [本地回放](../project-camera/experiments/2026-12-09-tracker-background-learning/README.md) | 活体白天、模拟夜切及玩具对照的背景耗时、框与触发；发现残留框及误锁，ROCK 和真实夜切待验证 |
| school 守宫移动触发 | [实验与重放](../project-camera/experiments/2026-11-05-school-gecko-trigger/README.md) | 现场 6 段的内容判断、新旧规则对比、修改后重放；修改后未在现场再测 |
| school 守宫跟踪复测 | [实验与重放](../project-camera/experiments/2026-11-05-school-gecko-tracker-colour/README.md) | 实机状态时间线；录像重放的逐帧框与对照图；修复后未在 ROCK 实机运行 |
| school 守宫跟踪演示 | [实验与日志摘要](../project-camera/experiments/2026-11-05-school-gecko-tracker-demo/README.md) | 跟踪状态时间线、框与实物对比、颜色取样；第 4–6 步未评估 |
| school 灵敏度调整 | [实验与日志摘要](../project-camera/experiments/2026-11-05-school-motion-sensitivity/README.md) | 修改前后的判断统计与用户观察；触发来源未逐段核对 |
| school 检测区域演示 | [实验与日志摘要](../project-camera/experiments/2026-11-05-school-roi-rules-demo/README.md) | 替代场景下区域、环境变化、大小、持续规则的实际表现；场景时间按录像推断，片段含人未入库 |
| school 首次运行录制 | [实验与摘要](../project-camera/experiments/2026-11-05-school-recorder-first-run/README.md) | 网络检查、86 个事件完整性、实时帧率、摄像头断电后时间读数；板卡失联原因未查明，事件触发原因未逐个核对 |
| home 摄像头校时 | [实验与读回](../project-camera/experiments/2026-11-05-home-camera-clock-set/README.md) | 用户同意后修改摄像头时间设置；ONVIF 读回与画面时间核对；不含长期漂移或断电测试 |
| home 运动检测手挥动 | [实验与事件记录](../project-camera/experiments/2026-11-05-home-motion-hand-test/README.md) | recorder 0.2 帧差检测自动触发；四个事件、一个静止场景、用手模拟；不证明能检测守宫 |
| home 手动触发录制 | [实验与事件记录](../project-camera/experiments/2026-11-05-home-recorder-manual-trigger/README.md) | recorder 0.1 在真实摄像头上的预录、结束和续接规则；三个短事件，按时钟读数核对；不含运动检测、断流、长期或 SATA |
| home 延迟测量 | [实验与读数](../project-camera/experiments/2026-11-05-home-latency/README.md) | 拍摄→ROCK 约 0.23 秒（中位）；冷启动第一帧晚约 0.4 秒；单次、看图读数 ±0.05 秒，不含预览显示或检测延迟 |
| home 板卡校时 | [实验与 JSON](../project-camera/experiments/2026-11-05-home-board-clock-set/README.md) | ROCK 系统时钟对齐 Mac 约 ±15 毫秒；不含摄像头时间、包时间戳或重启后保持 |
| home 码流与接口探测 | [实验与 JSON](../project-camera/experiments/2026-11-05-home-stream-probe/README.md) | 只读：码流参数、实测关键帧间隔、ONVIF 服务与事件主题、解码 CPU、三处时钟；没有事件订阅、延迟测量或录像 |
| home 恢复与共用有线 | [实验](../project-camera/experiments/2026-11-05-home-wired-recovery/README.md)、[检查报告](../project-camera/experiments/2026-11-05-home-wired-recovery/health-check.json) | 去私有值的恢复摘要、一次装卡启动及一次正常重启、只读检查和短解码；没有学校新基线现场或长期证明 |
| school 后续真实短录 | [实验与 JSON](../project-camera/experiments/2026-10-30-school-camera-recording/README.md) | 较早预览之后的板卡 60 秒保存/完整解码与复制核对；原片本地保留，本次不上传 |
| home 系统卡合成视频 | [实验](../project-camera/experiments/2026-10-30-home-system-card/README.md) | 基础保存与解码通过；不验证摄像头 |
| home 真实摄像头录像 | [实验与原片](../project-camera/experiments/2026-10-30-home-camera-recording/README.md) | 一次约 60 秒保存/解码、现场手部画面；OSD 与 DTS 问题保留，不证明预录制/长期稳定 |
| home Mac 实时预览 | [用户确认记录](../project-camera/experiments/2026-10-30-home-live-preview/README.md) | 用户确认 FFplay 动态画面；无延迟或跨环境性能结论 |
| home 实物参数 | [去访问参数观察与照片校验值](../project-camera/environments/home/hardware-observations.json) | 实物标签/型号观察；原始照片仍在本地，不独立证明协议标准认证 |
| school 网络与 IINA 预览 | [实验](../project-camera/experiments/2026-10-30-school-network-preview/README.md)、[结构化结果](../project-camera/experiments/2026-10-30-school-network-preview/result.json) | 整理用户截图、检查和确认：AP SSH、iPhone/IINA 与最终有线预览；较早阶段板卡管理待恢复；后来管理恢复及短录另起记录 |
| school 接线与复现配置 | [环境档案](../project-camera/environments/school/README.md)、[指南](guides/SCHOOL_NETWORK_AND_PREVIEW_GUIDE.md) | 旧探索字段与步骤，当前采用[共用指南](guides/SHARED_WIRED_NETWORK_GUIDE.md)；原图/工具日志/真实参数不上传，摘要文件哈希不替代原始测试证据 |
| 摄像头项目展示 | [PDF](../project-camera/references/SD5531_Gecko_Presentation_Group2.pdf)、[PPTX](../project-camera/references/SD5531_Gecko_Presentation_final.pptx) | 展示 scope 和探索方案；不证明部署、算法准确率或采购 |
| 跨组合作计划 | [合作计划 PDF](../project-camera/references/Gecko_各组合作计划.pdf) | 对接内容与机位讨论稿；责任需双方确认 |
| 会议资料 | [Tutorial 入口](../project-camera/references/Tutorial/README.md) | 机器转录与 AI 解读；原始音视频和质量报告尚未找到 |
| Figma | [设计档案](../project-camera/design/README.md) | 当前在线节点文字和26 份顶层架构图可视快照；仍包含旧方案，不等于最新硬件状态 |
| 编程任务 | [Tasks 1–8 总入口](../activities/2026-10-16-programming/README.md) | 八题源码、ZIP、英文测试步骤 |
| 编译结果 | [VALIDATION](../activities/2026-10-16-programming/VALIDATION.md)、[日志目录](../activities/2026-10-16-programming/03_Validation/) | 历史编译/链接通过；不等于电气或实际时序正确 |
| 实机记录 | [HARDWARE_PROGRESS](../activities/2026-10-16-programming/HARDWARE_PROGRESS.md) | 历史串口实机观察；拍屏与物理动作证据分开 |
| 早期模拟测试 | [运行环境](../archive/early-programming-2026-10-16/03_Validation/Build_Environment.md)、[测试代码](../archive/early-programming-2026-10-16/03_Validation/host_tests/) | 调度/串口/GPIO 适配模拟；不测试电路或二进制库 |
| 电路与焊接影像 | [BaseCircuits](../activities/BaseCircuits/)、[Soldering](../activities/Soldering/) | 原始课堂影像；未据此判定完成评分要求 |
| 原始采集帧 | [raw-screen-frames](../archive/raw-screen-frames/) | 拍屏视频生成的原始帧/采集信息；以 Git LFS 保存 PNG |

## 编程题目逐项

以下目录中的 `README.md` 提供题目与测试要求；`Evidence_To_Record` 是原文件夹名，即使已有录像也不重命名。

| 题目 | 源码/证据入口 | 当前可核对情况 |
| --- | --- | --- |
| 1 串口欢迎语 | [Task 1](../activities/2026-10-16-programming/01_Tasks_1-5/Task_01_Serial_Welcome/) | 已有串口 PNG；历史审查建议补首次 1500ms 输出，本次未找到新增截图 |
| 2 定时 FSM | [Task 2](../activities/2026-10-16-programming/01_Tasks_1-5/Task_02_Timed_Message_FSM/) | 历史记录称六条指定消息均有截图，源码及 ZIP 已更新 |
| 3 整数转换 +15 | [Task 3](../activities/2026-10-16-programming/01_Tasks_1-5/Task_03_Serial_Integer_Plus15/) | 五组输入/结果串口截图 |
| 4 重复输出 | [Task 4](../activities/2026-10-16-programming/01_Tasks_1-5/Task_04_Repeat_Hello_World/) | 拍屏 MP4 + 后来新增 `SerialMonitor2.mov`；完整覆盖需按要求复核 |
| 5 可改时长 FSM | [Task 5](../activities/2026-10-16-programming/01_Tasks_1-5/Task_05_Configurable_FSM/) | 拍屏 MP4 + 后来新增 `SerialMonitor2.mov` |
| 6 双 LED | [Task 6](../activities/2026-10-16-programming/02_Tasks_6-8/Task_06_Dual_LED_Blink/) | 三必做用例的串口视频，另有独立双 LED 测试 |
| 7 摩斯播放列表 | [Task 7](../activities/2026-10-16-programming/02_Tasks_6-8/Task_07_Morse_Sequence_Player/) | 两组串口 MP4，并找到后来补拍的两份 Real_Light.MOV；暂停歧义见 D007 |
| 8 短/长按 | [Task 8](../activities/2026-10-16-programming/02_Tasks_6-8/Task_08_Short_Long_Press/) | 串口 PNG/MP4，另找到 IMG_1320.MOV；抽样可见板卡/手/屏幕，完整结果待复核 |

已有原文件中的 `RECORDING_REQUIRED.txt` 是早期占位说明，不优先于后来出现的真实文件。课程提交回执尚未收集，不能从文件齐全推断已提交。

## 新实验记录

问题与假设、日期、设备/软件版本、条件、输入/操作、预期、实际观察、失败/缺失、证据路径、可确认的个人贡献、下一步。摄像头实验还应记录时间对齐、断流、磁盘状态与回放结果。按[实验记录模板](../project-camera/experiments/README.md)存放在 `project-camera/experiments/`；home 和 school 分开记录，SHA-256 清单核对对应文件原字节。观察摘要须明确其整理性质；未上传的原图和未产生的录像不能记成仓库已有媒体。
