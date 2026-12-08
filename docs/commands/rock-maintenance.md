# ROCK 维护窗口手册｜容器重建、回退和整机验收

**2026-12-08 · 待执行。** 现场无人，保持现状。以下为后续窗口的检查表，命令只用于现场只读取证。不得远程试重启、模拟死机或拔盘。日常故障先查[分层排查](troubleshooting.md)，本次证据见[给 Clifford 的报告](../handoffs/2026-12-08-server-reliability-report.md)。

## 1　先核对留档和当前实机

12 月 7–8 日的 inspect 摘要、容器列表、systemd 单元和[外盘记录](troubleshooting.md#mongo-check)提供了以下基线。现场逐项复核，不能直接拼成创建命令。

| 对象 | 当时观察 | 必须保留 |
| --- | --- | --- |
| sd5531-nodered | 容器短 ID `5c03e13535f7`，标签 `nodered/node-red:latest`，host 网络，重启策略 `unless-stopped` | 原命名卷 `sd5531-nodered-data` → `/data`，核实卷身份、权限、配置和凭据来源 |
| sd5531-mongo44 | 容器短 ID `101da3ebeaca`，标签 `mongo:4.4.18-focal`，27017 仅绑定本机回环，Docker 重启策略 `no` | 外盘 `/mnt/sd5531-data/mongodb/db` → `/data/db` 和 `/mnt/sd5531-data/mongodb/configdb` → `/data/configdb`，均为可写绑定 |
| sd5531-mongo44.service | `RequiresMountsFor=/mnt/sd5531-data`，启动前 findmnt 校验挂载点和指定 UUID，`Restart=on-failure` | 只由现有 systemd 单元启停，保留原依赖、UUID 和名称。禁止 Docker 自启数据库 |
| 两个生产容器 | `json-file` 的 Config 为空。日志当时约 12 MiB 和 2.1 MiB | 目标 `max-size=20m`、`max-file=5`。仅重启容器或主机不会更新旧容器的创建参数 |

**两个完整镜像 ID 都待取证。** 恢复测试列表中的 `8763ea7536a7` 只是 Node-RED 测试镜像的短标识。上表两个容器 ID、标签、镜像仓库摘要均不能代替生产容器的完整 `.Image`。04:00 备份校验清单列有 `config/nodered-inspect.json` 和 `config/mongodb-inspect.json`，原文未随记录提供。

仅在获准窗口内由管理员在本机核对。以下命令不打印环境变量。单元、完整 inspect、日志和备份只在受控位置查看，不贴入仓库或群聊。

```bash
for c in sd5531-nodered sd5531-mongo44; do
  sudo docker inspect --type container -f '{{.Name}} {{.Id}} {{.Image}} {{.HostConfig.NetworkMode}} {{json .HostConfig.RestartPolicy}} {{json .HostConfig.LogConfig}}' "$c" || break
  id=$(sudo docker inspect --type container -f '{{.Image}}' "$c") || break
  sudo docker image inspect -f '{{.Id}} {{.Os}}/{{.Architecture}}' "$id" || break
  sudo docker inspect -f '{{range .Mounts}}{{println .Type .Name .Source .Destination .RW}}{{end}}' "$c" || break
done
sudo docker volume inspect -f '{{.Name}} {{.Driver}} {{.Mountpoint}}' sd5531-nodered-data
systemctl cat sd5531-mongo44.service
findmnt -rn --mountpoint /mnt/sd5531-data -o SOURCE,UUID,FSTYPE,OPTIONS
```

- [ ] 两组完整 `sha256` 分别与本机 image inspect 的 Id 相等。与备份有差异时查清变更，记录当前基线。缺一项就停，禁止拉取标签补齐。
- [ ] 私下保存两份当前完整 inspect、镜像信息、容器可写层差异、有效 unit 和 Docker 配置及其上一个可用版本。核对原部署来源、入口与参数、用户、工作目录、环境与密钥来源、全部卷和绑定及读写模式、网络与端口、别名、健康检查、停止信号和宽限期、设备、权限、资源限制、标签及其他非默认选项。可写层有未持久化的必要文件、匿名卷身份不明或配置无法复现时停止。
- [ ] 按[外盘四项检查](troubleshooting.md#mongo-check)确认挂载、UUID、原库、I/O，核对 fstab 和单元一致。原卷存在且内容正确，legacy 已停且不会随 Docker 启动。**不启动、不重命名、不删除 sd5531-mongo44-legacy，不清理卷或镜像。**

## 2　窗口 A｜一次只改一个服务

1. 确认现场负责人、可用本地控制台、允许中断时长和最晚回退时间。协调各组停止部署和写入，由 Kecheng 确认录像安排。避开备份，记录健康、数据最新时间与计数、访问路径和监控状态。确认有新鲜、校验通过且可恢复的离机副本，覆盖数据、配置和密钥。缺少回退条件则延期。
2. 检查现有 Docker 版本、有效启动参数与配置冲突。已保存的 daemon.json 仅通过 JSON 解析。优先在候选容器显式指定已审核的日志参数。若要使全局默认生效，单独安排 Docker 维护，先评估所有容器自动启动和数据库依赖，按写入端在先、数据库在后的顺序停服。无法确认守卫有效或无法恢复旧配置时不得重启 Docker。重载后先核对原服务，失败即恢复已知可用配置，停止后续变更。
3. **Node-RED 先行。** 数据库保持健康，正常停止原 Node-RED，确认已停，保留原容器并改为唯一回退名。按已复核的配置、完整本地镜像 ID 和原卷创建同名候选，先不启动。比较规范化 inspect，仅允许日志选项及可解释的自动生成字段变化。确认原容器不会自动复活，再启动候选。核对健康、HTTP、已有 flow、凭据加载、WebSocket 与受控数据回读。发现空白编辑器立即停止，禁止 Deploy。通过后才考虑下一项。
4. **MongoDB 单独处理。** 再次暂停全部写入，停 Node-RED。只通过现有 systemd 单元停止数据库，确认干净退出、无其他写入进程。保留已停原容器并改回退名。以原名创建未启动候选，锁定原镜像、两条绑定、回环发布和 Docker 重启策略 no。复核其余参数与原值相同，重新查 UUID 和原库。**仅通过原 systemd 单元启动**，验证单元 active、数据库 ping、原集合和最新记录，再恢复 Node-RED 与受控写入。不得让两个实例共用同一数据目录运行。
5. 每步核对两个容器的状态、重启次数和各自 LogConfig，观察至少两个应用检查周期。只在自然达到限额后记录轮转文件与保留数量，未观察到就标待验。保留旧容器至单独批准清理。原容器自动启动风险未排除前禁止进入窗口 B。

## 3　失败即回退

- 出现挂载异常、空数据、镜像或配置差异、重启循环、写入中断或触及截止时间，停止下一步。保留失败证据，暂停客户端与写入。按原管理方式停候选，确认已退出，隔离其名称及自动启动风险。无法确保单实例时保持停服。
- 将已停的原容器恢复原名，核对原策略、原卷、镜像和端口。数据库先过外盘检查，再经原 systemd 单元恢复。数据库 ping、旧数据和时间线通过后恢复 Node-RED，复测 HTTP、正常写入和心跳。只回退 Node-RED 时不动健康数据库。
- 容器回退不会撤销共享卷上的写入。若怀疑损坏、错误挂载或迁移，禁止反复启动、覆盖生产卷或直接回灌。先保全现场，在独立存储隔离恢复和比对，经负责人确认数据取舍后另行切换。

## 4　窗口 B｜整机正常重启验收

独立安排一次有人值守的正常重启。先确认窗口 A 已收尾或明确延期，Docker 下次启动将读取的配置可用。确认回退容器不会抢占卷或端口。记录旧 boot ID、时间、基线和预期自启状态，暂停外部写入，避免将计划自启的 Node-RED 留在手动停止状态。由现场负责人执行一次正常重启，先记录自动恢复结果，再考虑人工处理。

| 验收项 | 通过条件 |
| --- | --- |
| 主机与网络 | boot ID 已变，无循环启动或新 I/O 错误。局域网 SSH、默认路由、DNS、Tailscale 和远程 SSH 分别通过。核对 HKT、NTP 和 RTC 偏差 |
| 存储与顺序 | 本次启动日志显示正确 UUID 的外盘先就绪，原 unit 检查通过后 MongoDB 才启动。原绑定、WiredTiger、回环端口和原数据均在，legacy 仍停 |
| 共享应用 | MongoDB ping 成功，Node-RED 原卷、健康、HTTP、Dashboard、WebSocket 均正常。用获准的传感器事件核对新时间戳、入库、历史回读和停机缺口。无设备则标待验 |
| 监控 | PID 1 持有 watchdog，运行超时 60 秒。sysstat 有连续新样本，网络、应用、备份定时器正常。连续两轮五项计数无异常，核对外部心跳和邮件，恢复邮件单列 |
| 延后复核 | 下次 04:00 任务成功、两份新备份校验通过。轮转实证另记。Kecheng 独立确认相机自启、录像位置、回放和缺口 |

失联时现场用控制台查启动日志，禁止反复断电。手工补启动只能记录为人工恢复。每项记录 HKT 起止时间、负责人、通过／失败／待验、脱敏证据、人工干预和下一步。正常重启通过也不能证明断电恢复或硬件看门狗能从死机复位。
