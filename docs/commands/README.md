# ROCK 4C+ 日常指令速查

**日常操作** · [Debug 指令](debug.md) · [相机、固件与备份](reference.md) · [完整故障排查](troubleshooting.md)

**12 月 8 日维护边界**　无人值守期间只查状态。重启整机或 Docker、重建容器须另约现场窗口，按[回退与验收手册](rock-maintenance.md)逐项确认。MongoDB 保留原 systemd 挂载和 UUID 检查，禁止直接启动数据库容器。录像事项由 Kecheng 确认。

每行是一条独立命令。按需要选一行，尤其不要连续执行启动、停止和重启。

## 1　从电脑登录 ROCK

连接项目路由器。在 Mac、Linux 终端或 Windows PowerShell 执行。

```sh
ssh radxa@rock-4c-plus.local
```

域名无法解析时，从路由器查当天 IP，把 `ssh radxa@实际IP` 中的“实际IP”换成查到的地址。在校外时，先确认电脑和 ROCK 已加入获授权的 Tailscale 网络。在电脑的 Tailscale 设备列表核对 ROCK，使用 `ssh radxa@实际Tailscale地址`。不要套用其他设备的示例 IP。具体步骤见[远程连接排查](debug.md#remote)。

登录后运行 `hostname -s`，应显示 `rock-4c-plus`。以下操作都在 ROCK 终端执行。

## 2　Node-RED

| 我要做什么 | 复制这一条 |
|---|---|
| 启动 Node-RED | `sudo docker start sd5531-nodered` |
| 停止 Node-RED | `sudo docker stop -t 30 sd5531-nodered` |
| 重启 Node-RED | `sudo docker restart -t 30 sd5531-nodered` |
| 查看运行状态 | `sudo docker inspect -f '{{.State.Status}}' sd5531-nodered` |
| 查看最近 50 行日志 | `sudo docker logs --tail 50 sd5531-nodered 2>&1` |
| 持续看日志，Ctrl+C 退出查看 | `sudo docker logs --tail 30 -f sd5531-nodered` |
| 查看全部容器，包括已停止的 | `sudo docker ps -a` |

本项目使用 Docker 容器 **sd5531-nodered**。手动停止后要用 start 恢复。停掉或重启它会中断所有组的 flow、Dashboard 和 WebSocket，操作前先协调。**只想离开终端，输入 `exit` 即可**，服务会继续运行。

## 3　ROCK 开关机

| 我要做什么 | 复制这一条 |
|---|---|
| 看当前主机、系统和用户 | `hostname -s && uname -sm && whoami` |
| 查看 ROCK 的 IP | `ip -br -4 addr` |
| 查看开机时长 | `uptime` |
| 重启 ROCK | `[ "$(hostname -s)" = rock-4c-plus ] && [ "$(uname -sm)" = "Linux aarch64" ] && sudo systemctl reboot` |
| 关闭 ROCK | `[ "$(hostname -s)" = rock-4c-plus ] && [ "$(uname -sm)" = "Linux aarch64" ] && sudo systemctl poweroff` |
| 退出 SSH，保留服务 | `exit` |

关机和重启命令前半段会核对主机，防止在自己的 Mac 上误执行。操作前先结束录像、备份和写入任务。SSH 会断开，关机后等现场确认系统停机再断电。已关机的板子要由现场人员开机。重启后重新 SSH 登录。

## 4　外接盘和 MongoDB

| 我要做什么 | 复制这一条 |
|---|---|
| 查看有没有识别硬盘 | `lsblk -o NAME,SIZE,FSTYPE,UUID,MOUNTPOINTS` |
| 查看硬盘是否挂载 | `findmnt --mountpoint /mnt/sd5531-data` |
| 确认挂载后看剩余容量 | `findmnt -rn --mountpoint /mnt/sd5531-data && df -h /mnt/sd5531-data` |
| 查看数据库状态 | `systemctl status sd5531-mongo44.service --no-pager` |
| 启动 MongoDB | `sudo systemctl start sd5531-mongo44.service` |
| 停止 MongoDB | `sudo systemctl stop sd5531-mongo44.service` |
| 重启 MongoDB | `sudo systemctl restart sd5531-mongo44.service` |

MongoDB 由 systemd 管理。停库前暂停写入。启动或重启前核对[外盘与原库](troubleshooting.md#mongo-check)，挂载缺失、硬盘异响或 I/O 报错时先停下。不要直接启动旧容器。

## 5　监控与校时

| 我要做什么 | 在 ROCK 执行 |
|---|---|
| 查看下次采样 | `systemctl list-timers --all 'sysstat*'` |
| 看今天最近几次 CPU 采样 | `LC_ALL=C sar -u | tail -12` |
| 看今天最近几次内存采样 | `LC_ALL=C sar -r | tail -12` |
| 确认时区和同步状态 | `timedatectl status` |
| 看实际时间源、偏差和延迟 | `timedatectl timesync-status` |
| 读硬件时钟 | `sudo hwclock --show` |
| 确认 Tailscale 设置为开机启动 | `systemctl is-enabled tailscaled` |
| 确认 Tailscale 当前运行 | `systemctl is-active tailscaled` |

查上一次掉线前的资源用量，见 [sysstat 回查](debug.md#sar)。刚设置定时器时先等两个采样周期，再看是否有连续记录。

### 每日巡检与备份

```bash
systemctl list-timers --all sd5531-network-watchdog.timer sd5531-app-watchdog.timer sd5531-backup.timer
systemctl show -p RuntimeWatchdogUSec
sudo ls -l /proc/1/fd/ | grep watchdog
sudo journalctl -u sd5531-backup.service --since yesterday --no-pager -n 35
df -h /
findmnt -rn --mountpoint /mnt/sd5531-data && df -h /mnt/sd5531-data
```

确认网络约 60 秒、应用约 120 秒各有新记录。每天 04:00 HKT 查实际完成时间和两份校验结果。MongoDB 备份在系统盘 `/var/backups/sd5531/mongodb/`，Node-RED 在外盘 `/mnt/sd5531-data/backups/nodered/`。只看 timer 的下一次时间无法判断上次成败。详情见[异常判断](debug.md#health)和[12 月 8 日恢复记录](../handoffs/2026-12-08-server-reliability-report.md)。

## 6　开机后快速检查

以下整段可以一次执行，只读。预期能看到外盘 ext4 挂载、两个 active、两个运行中的容器，以及本机 1880 的 HTTP 响应。

```bash
findmnt --mountpoint /mnt/sd5531-data
systemctl is-active docker sd5531-mongo44.service
sudo docker ps -a --format '{{.Names}}  {{.Status}}'
curl --max-time 5 -sS -o /dev/null -w 'Node-RED HTTP %{http_code}\n' http://127.0.0.1:1880/
```

电脑浏览器打开 `http://实际IP:1880/` 进入编辑器，`http://实际IP:1880/dashboard` 查看 Dashboard，`http://实际IP:8080/` 查看录像页。确认画面与数据更新。异常时查 [Debug 指令](debug.md)。

<a id="data"></a>
[查热成像与相机数据](reference.md#data) · [相机与串口](reference.md#clients) · [备份和 Git](reference.md#backup) · [传感器接入](../guides/SENSOR_ONBOARDING.md)
