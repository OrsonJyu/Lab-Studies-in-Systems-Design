# ROCK 4C+ Debug 指令速查

[日常启停与重启](README.md) · [完整排查及报告模板](troubleshooting.md)

先查对应症状。下面只读，先保留报错和时间，再决定是否重启。日志仅供本地查看，分享前去除密码、完整连接串和个人信息。

<a id="remote"></a>
## 在校外连不上 ROCK

在已授权的电脑上查看 Tailscale 设备列表，确认选中 ROCK。下面的命令适用于装有 Tailscale CLI 的 Mac/Linux。没有 CLI 时在客户端确认在线状态，再用终端执行最后一行。

```bash
printf 'ROCK Tailscale IP: '; read -r TS_ROCK
tailscale ping "$TS_ROCK"
ssh -o ConnectTimeout=6 "radxa@$TS_ROCK"
```

端口 22 立即关闭时先核对目标设备。Tailscale ping 成功后仍需验证 SSH 登录。若现场可以登录，在 ROCK 检查 `systemctl is-active ssh tailscaled`、`systemctl is-enabled tailscaled` 和 `tailscale status`。不要把设备清单、账号或地址贴进仓库。远程和现场访问分开记录。

## 电脑连不上 ROCK

在 Mac 或 Linux 执行，按提示输入当前 IP。Windows 用[现场排查第 1 节](troubleshooting.md)。

```bash
printf 'ROCK IPv4: '; read -r ROCK
ping -c 3 "$ROCK"
nc -vz -w 4 "$ROCK" 22
nc -vz -w 4 "$ROCK" 1880
curl --noproxy '*' -I --max-time 5 "http://$ROCK:1880/"
```

22 通、1880 不通时先 SSH 登录查 Node-RED。两者都不通时核对路由器租约、同一局域网、网线和供电。ping 超时不能单独证明掉线。

**以下都在 ROCK 上执行。** 先用 `hostname -s` 核对 rock-4c-plus。

<a id="sar"></a>
## 已恢复连接，想查上次失联前发生了什么

先记下最后一次正常时间和第一次异常时间。以下只读检查在 ROCK 执行。先对照时区和启动记录，重启过多次时按日期选对启动编号。

```bash
date -Is
timedatectl status
systemctl cat sysstat-collect.timer
systemctl list-timers --all 'sysstat*'
sudo ls -lht /var/log/sysstat/ | head
sudo journalctl --list-boots --no-pager | tail -6
sudo journalctl -b -1 -n 60 --no-pager -o short-iso
sudo journalctl -k -b -1 --no-pager | grep -Ei 'out of memory|oom-kill|killed process|I/O error|EXT4-fs error|USB disconnect|lockup|thermal|under.?voltage|link is down' | tail -30
```

检查定时器的实际触发间隔，再查采样文件。下面按香港时间读取当天最近 15 分钟，默认文件为 sa加两位日期。跨午夜分别查两天。查询过往事件时改用目录中对应的二进制 sa 文件并修改起止时间，先核对 sar 标题中的日期。不要使用 sar 开头的文本汇总文件。

```bash
(
  export LC_ALL=C TZ=Asia/Hong_Kong
  file="/var/log/sysstat/sa$(date +%d)"
  start=$(date -d '15 minutes ago' +%T)
  end=$(date +%T)
  if [[ "$start" > "$end" ]]; then start=00:00:00; fi
  sudo sar -u -r -q -b -n DEV,EDEV -f "$file" -s "$start" -e "$end"
)
```

| 看到什么 | 下一步 |
|---|---|
| 只有定时器，没有新增样本 | 查 `sudo journalctl -u sysstat-collect.service -n 25 --no-pager`，核对文件名、权限和采集起点 |
| CPU 空闲率持续下降、运行队列升高 | 对照同一时段的容器日志和 Deploy 记录。sar 不提供具体 flow 的历史 CPU 占用 |
| 可用内存骤降 | 对照内核 OOM 记录和容器退出状态 |
| I/O 等待、读写量明显上升 | 同时查 USB、ext4 和磁盘错误，单凭吞吐量不能判定掉盘 |
| end0 错误或丢包增加 | 查看 `ip -s link show end0`，再核对网线与路由器 |
| 样本和日志同时中断 | 核对下一次启动时间、现场供电和人工操作。采样间隙本身不能证明断电 |

12 月 7 日晚的采集设置见[现场记录](../handoffs/2026-12-07-rock-debug.md)。每分钟采集无法还原启用前的事故，短于采样周期的尖峰也可能遗漏。

## Node-RED 打不开、运行很慢或反复重启

| 检查项 | 命令 |
|---|---|
| Docker 是否运行 | `systemctl is-active docker` |
| 容器是否存在或已退出 | `sudo docker ps -a --filter name=sd5531-nodered` |
| 退出码、内存耗尽标记、重启次数 | `sudo docker inspect -f 'state={{.State.Status}} exit={{.State.ExitCode}} oom={{.State.OOMKilled}} restarts={{.RestartCount}}' sd5531-nodered` |
| 端口与监听地址 | `sudo ss -lntp 'sport = :1880'` |
| 本机编辑器响应 | `curl --max-time 5 -sS -o /dev/null -w 'HTTP %{http_code}\n' http://127.0.0.1:1880/` |
| 最近半小时日志 | `sudo docker logs --since 30m --timestamps --tail 120 sd5531-nodered 2>&1` |
| 持续观察 CPU、内存，Ctrl+C 退出 | `sudo docker stats sd5531-nodered sd5531-mongo44` |
| 查看系统内存、系统盘和 inode | `free -h && df -h / && df -i /` |
| 检查 /data 卷 | `sudo docker inspect -f '{{range .Mounts}}{{println .Source "->" .Destination}}{{end}}' sd5531-nodered` |

本机有响应、电脑打不开时，查 IP、监听地址和路由器隔离。报 No such container 时核对完整容器名。若出现空白编辑器，先核对原卷，不要部署覆盖。其他组最近 Deploy 过时，按[部署时间线检查](troubleshooting.md#deploy-check)对比日志、资源和首次异常时间。

## 硬盘未识别或 MongoDB 连不上

```bash
lsusb
lsblk -o NAME,SIZE,FSTYPE,UUID,MOUNTPOINTS
findmnt --mountpoint /mnt/sd5531-data
sudo journalctl -k -b --no-pager | grep -Ei 'disconnect|I/O error|EXT4-fs error|reset .*USB|read-only' | tail -25
systemctl status sd5531-mongo44.service --no-pager
sudo journalctl -u sd5531-mongo44.service -b -n 40 --no-pager
```

lsblk 没有外盘分区时查供电、线材与 Dock。有分区但 findmnt 无输出时查挂载。不要在空目录启动数据库。通过[挂载、绑定和原库检查](troubleshooting.md#mongo-check)后再执行数据库 ping。

```bash
sudo timeout 10 docker exec sd5531-mongo44 mongo --quiet --eval 'printjson(db.adminCommand({ping:1}))'
```

## 实时画面不动、历史热图空白

| 先确认 | 命令或下一步 |
|---|---|
| ROCK 时钟是否同步 | `timedatectl status` |
| 香港时间是否正确 | `TZ=Asia/Hong_Kong date -Is` |
| 网络连接与路由 | `ip -br addr && ip route` |
| mDNS 服务状态 | `systemctl is-active systemd-resolved avahi-daemon` |
| ESP32 域名在主机和容器中能否解析 | [分别测试两端](reference.md#host) |
| 热成像是否仍入库 | [间隔 10～15 秒查两次](reference.md#data)，核对同一设备帧号与 768 个像素 |
| 有数据但历史没有图 | [检查设备 ID、时区、查询数组与绘图](../../project-thermal/flows/history/README.md) |
| 摄像头黑屏 | 电脑分别访问 `http://实际IP:8080/` 和 `http://实际IP:1880/dashboard/camera`，再查[录像服务状态](reference.md#clients) |
