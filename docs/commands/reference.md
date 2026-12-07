# SD5531 详细命令与操作说明

[日常指令](README.md) · [Debug 指令](debug.md)

**先选机器，再复制命令。** 第 1 节在自己的电脑执行。登录成功后，第 2～5 节在 ROCK 上执行。第 6～7 节回到电脑。第 8 节会改变现场状态，按需单独执行。

| 现在要做什么 | 直接看 |
|---|---|
| 所有人打不开 Node-RED | [现场排查单](troubleshooting.md)含 Windows、Mac、Linux 命令、只读采集脚本和报告模板 |
| 刚开机，确认能否联调 | [连接](#connect) → [主机](#host) → [硬盘](#disk) → [服务](#services) → [验证新数据](#data) |
| 实时正常，历史没有图 | [历史查询与播放器](../../project-thermal/flows/history/README.md) |
| 接入本组传感器 | [两种 WebSocket 接法、独立页面和查库](../guides/SENSOR_ONBOARDING.md) |
| 查看录像、编译固件、备份、关机 | [相机与固件](#clients) · [备份与 Git](#backup) · [维护](#maintenance) |

<a id="connect"></a>
## 1　电脑 · 找地址与登录

连项目路由器，从租约列表核对 ROCK 当天地址。以下用 Mac/Linux。变量只在当前终端有效。Windows 见[排查单第 1 节](troubleshooting.md)。

```bash
printf 'ROCK IPv4: '; read -r ROCK
ping -c 3 "$ROCK"
nc -vz -w 4 "$ROCK" 22
nc -vz -w 4 "$ROCK" 1880
for page in / /dashboard /dashboard/camera; do
  curl --noproxy '*' -sS --max-time 6 -o /dev/null -w "$page HTTP=%{http_code}\n" "http://$ROCK:1880$page"
done
ssh -o ConnectTimeout=6 "radxa@$ROCK"
```

ping 失败时仍看端口。HTTP 3xx 要跟随跳转查看，401/403 表示需要核对访问权限，200 还要确认页面数据会变。主机密钥改变时先核对设备和指纹。SSH 断开后，终端会回到自己的电脑。

<a id="host"></a>
## 2　ROCK · 身份、资源、时间与 mDNS

```bash
hostname -s; uname -sm; whoami
uptime; free -h; df -h /; df -i /
ip -br addr; ip route
date -u; TZ=Asia/Hong_Kong date -Is
timedatectl status
systemctl is-active systemd-resolved avahi-daemon
resolvectl status end0
```

预期为 rock-4c-plus、Linux aarch64、radxa。UTC 与香港差 8 小时属正常，需把同一时区的时间与手机对表。NTP 服务运行还需核实同步状态。

只有 ROCK 主动连接板子时才需要这样测板子域名。填入实际名称。若仅容器失败，先用确认过的 IPv4 比对，再查容器解析配置。

```bash
printf 'ESP hostname (.local): '; read -r ESP
getent ahostsv4 "$ESP"
sudo docker exec sd5531-nodered node -e 'require("dns").lookup(process.argv[1],{family:4},console.log)' "$ESP"
```

<a id="disk"></a>
## 3　ROCK · 识别硬盘与确认挂载

```bash
lsusb
lsblk -o NAME,SIZE,FSTYPE,UUID,MOUNTPOINTS
findmnt --fstab -o SOURCE,TARGET,FSTYPE | grep -F /mnt/sd5531-data
findmnt --mountpoint /mnt/sd5531-data -o SOURCE,TARGET,FSTYPE,OPTIONS && df -h /mnt/sd5531-data
sudo journalctl -k -b --no-pager | grep -Ei 'disconnect|reset .*USB|I/O error|EXT4-fs error|read-only|oom-kill' | tail -25
```

确认约 1.8 TiB 的 ext4 分区、UUID 与 fstab 匹配、挂载选项含 rw。单独运行 df 可能看到系统盘。**盘缺失、异响、只读、反复重连或 I/O 报错时停下，跳过读库、录像与启动操作。** 不要热拔盘或在空挂载目录新建数据库。

<a id="services"></a>
## 4　ROCK · Docker、Node-RED 与 MongoDB

```bash
systemctl is-active docker sd5531-mongo44.service
systemctl is-enabled docker sd5531-mongo44.service
sudo docker ps -a --format '{{.Names}}  {{.Status}}  {{.Image}}'
sudo docker stats --no-stream sd5531-nodered sd5531-mongo44
sudo docker inspect -f '{{.Name}} {{.HostConfig.NetworkMode}} {{.HostConfig.RestartPolicy.Name}} {{.RestartCount}} {{.State.OOMKilled}}' sd5531-nodered sd5531-mongo44
sudo docker inspect -f '{{range .Mounts}}{{println .Source "->" .Destination .RW}}{{end}}' sd5531-nodered sd5531-mongo44
ss -lnt | grep -E ':(22|1880|8080|27017)[[:space:]]'
curl --max-time 6 -sS -o /dev/null -w 'local HTTP=%{http_code}\n' http://127.0.0.1:1880/
sudo docker logs --timestamps --tail 60 sd5531-nodered 2>&1
sudo journalctl -u sd5531-mongo44.service -b -n 30 --no-pager
```

Node-RED 使用 host 网络，原卷 sd5531-nodered-data 对应 /data。MongoDB 由 systemd 管理，外盘 mongodb/db、mongodb/configdb 分别对应 /data/db、/data/configdb。容器名是 **sd5531-nodered**。日志只在本地看，分享前去除连接串、地址和凭据。

<a id="data"></a>
## 5　ROCK · 只读验收

先通过[排查单第 4 节](troubleshooting.md)的盘、绑定、原库文件和服务检查。以下使用容器内 MongoDB 4.4 的 mongo shell。每次查询限制运行时间。

```bash
sudo timeout 10 docker exec sd5531-mongo44 mongo --quiet sd5531 --eval 'printjson(db.adminCommand({ping:1}))'
sudo timeout 12 docker exec sd5531-mongo44 mongo --quiet sd5531 --eval '
db.thermal_frames.find({}, {device_id:1,frame_id:1,received_at:1,captured_at:1,pixels:1})
.sort({$natural:-1}).limit(3).maxTimeMS(4000).forEach(function(d){
  d.pixel_count=Array.isArray(d.pixels)?d.pixels.length:null; delete d.pixels; printjson(d)
})'
```

隔 10～15 秒重复第二条。比较同一设备的记录 ID、帧号、接收时间和 768 个像素。自然顺序用于抽样。按时间查时，把下例日期、设备换成现场已知数据。时间范围含起点、不含终点。

```bash
sudo timeout 12 docker exec sd5531-mongo44 mongo --quiet sd5531 --eval '
db.thermal_frames.find({device_id:"sd5531-thermal-01",
 received_at:{$gte:ISODate("2026-12-03T08:07:00Z"),$lt:ISODate("2026-12-03T08:09:00Z")}},
 {_id:0,frame_id:1,received_at:1}).sort({received_at:1,frame_id:1}).limit(5).maxTimeMS(4000).forEach(printjson)'
sudo timeout 12 docker exec sd5531-mongo44 mongo --quiet sd5531 --eval '
["camera_live","camera_events"].forEach(function(n){
 print(n); db.getCollection(n).find({},{_id:1}).sort({$natural:-1}).limit(1).maxTimeMS(3000).forEach(printjson)
})'
```

相机 live 记录应随采集变化，events 仅在有事件时增加。另在浏览器看录像和热图。数据库 ping 成功只能证明数据库响应。输入 `exit` 退出 SSH。

<a id="clients"></a>
## 6　电脑 · 相机、串口与固件

相机网页在 `http://<ROCK>:8080/`。先确认硬盘正常。[PR #15 部署脚本](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/tree/0d1a80dfbcad46cd788f36f8787e360198a059c4/project-camera/deploy) 在独立分支。已有该脚本和私有配置时，从其仓库根目录执行下列状态检查。若文件不存在，直接用第 4～5 节。

```bash
python3 project-camera/deploy/gecko_rock.py status
```

在本分支根目录检查 ESP32-C3。Mac 上找不到 arduino-cli 时可用 Arduino IDE 里的程序。先按[固件说明](../../project-thermal/README.md)准备本地头文件。串口监视器用 Ctrl+C 退出。

```bash
CLI=arduino-cli
command -v "$CLI" >/dev/null || CLI="/Applications/Arduino IDE.app/Contents/Resources/app/lib/backend/resources/arduino-cli"
"$CLI" board list
"$CLI" core list
"$CLI" lib list | grep -Ei 'WebSockets|MLX90642'
sketch=project-thermal/firmware/thermal_data_com_WS_V2
"$CLI" compile --fqbn esp32:esp32:esp32c3 "$sketch"
printf 'Serial port: '; read -r PORT
"$CLI" monitor -p "$PORT" --config baudrate=115200
```

<a id="backup"></a>
## 7　电脑 · 本地备份与仓库检查

先看[导出步骤](../../project-thermal/flows/README.md)。数据库逻辑备份需要已通过第 5 节、有读取权限、容器带 mongodump、电脑空间充足，且能接受备份期间额外 I/O。先用 `ssh "radxa@$ROCK" 'sudo -n docker exec sd5531-mongo44 mongodump --version'` 预检。需要交互式 sudo 时请管理员另行备份，禁止给二进制流分配伪终端。

```bash
(
  set -eu
  umask 077
  dest=$(mktemp -d "$HOME/sd5531-backup.XXXXXX")
  echo "$dest"
  ssh -T "radxa@$ROCK" 'sudo -n docker exec sd5531-mongo44 mongodump --db sd5531 --archive --gzip' > "$dest/db.partial"
  test -s "$dest/db.partial"
  mv "$dest/db.partial" "$dest/db.archive.gz"
  shasum -a 256 "$dest/db.archive.gz" > "$dest/db.sha256"
  shasum -a 256 -c "$dest/db.sha256"
)
```

仅含数据库，不含视频、flow 和私有配置。并发写入时无法保证跨集合时间一致。校验和不代替隔离环境恢复演练。不要把备份上传到 GitHub。

```bash
git status -sb
git branch -avv
git fetch origin
git log -5 --oneline
git diff --check
python3 scripts/check_standard.py
node project-thermal/flows/history/test.cjs
```

<a id="maintenance"></a>
## 8　维护操作 · 只选需要的一项

先留证据并协调停机窗口。以下操作会中断联调或改写设备，表格各行独立。启动条件见[排查单第 5 节](troubleshooting.md)。

| 位置和前提 | 单条命令 |
|---|---|
| ROCK，盘与原库绑定核实后启动数据库 | `sudo systemctl start sd5531-mongo44.service` |
| ROCK，确认 /data 原卷与依赖后启动已停的 Node-RED | `sudo docker start sd5531-nodered` |
| ROCK，已采集日志并排除存储故障后重启卡住的 Node-RED | `sudo docker restart -t 30 sd5531-nodered` |
| 电脑，PR #15 配置完备，停止录像 | `python3 project-camera/deploy/gecko_rock.py stop` |
| 电脑，PR #15 完整部署，会校时、更新 flow 和启动录像 | `python3 project-camera/deploy/gecko_rock.py` |
| 电脑，确认板型、引脚、端口、编译结果并关串口后刷写 | `"$CLI" upload -p "$PORT" --fqbn esp32:esp32:esp32c3 "$sketch"` |
| 电脑，确认已结束录像与写入任务，远程重启 ROCK | `ssh -t "radxa@$ROCK" 'test "$(hostname -s)" = rock-4c-plus && test "$(uname -sm)" = "Linux aarch64" && sudo systemctl reboot'` |
| 电脑，相同前提，远程关机 | `ssh -t "radxa@$ROCK" 'test "$(hostname -s)" = rock-4c-plus && test "$(uname -sm)" = "Linux aarch64" && sudo systemctl poweroff'` |

最后两条必须从电脑完整执行。先确认变量 ROCK 为当天地址。SSH 断开不能证明已经安全关机。现场确认停机后再断电。重启后重新核对地址、挂载、服务和新数据。
