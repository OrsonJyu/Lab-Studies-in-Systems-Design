# SD5531｜在共享 ROCK 4C+ 上接入传感器，为本组新建展示 Tab

适用对象：第一次使用 Node-RED、MongoDB 或 Dashboard 的小组成员。部署依据更新至 2026 年 12 月 4 日。

**每组在共享 ROCK 4C+ 的 Dashboard 2.0 中新建自己的展示 Tab。** 在 Dashboard 2.0 中，一个展示 Tab 对应一个 Page（`ui-page`）。例如，环境组新建“环境监测”Tab，把本组温度控件放在这个页面里。Team02 的热成像页面与各组的展示 Tab 在导航中并列。各组只需提交自己的 flow。`flows-John.json` 在本指南中仅作服务器多设备压力测试参考，正式接入无需导入该文件。

## 1. 哪些必须对齐，哪些可以自己定？

以下是接入 Team02 共享系统的约定。课程要求各组负责自己的 UI。下文的共享实例与独立 Page 是 Team02 的接入方案，其他组的独立 UI 可保留原有技术选型。页面样式见[前端设计规范](FRONTEND_DESIGN_GUIDE.md)。各组负责本组固件、flow 和页面，Team02 负责在 ROCK 上合并与部署。

| 事项 | 各组必须对齐 | 各组可以自己定 |
|---|---|---|
| 现场通信 | 设备接入项目专用局域网。与 Team02 对好 WebSocket 由哪端发起、连哪台设备、哪个端口和路径；两端设置必须对应。 | **A 或 B 由各组自行选择。** 已跑通的组沿用原接法；从零开始且没有偏好的组，建议用 A（ESP32 主动连 ROCK）。 |
| 读数与编号 | 能识别每块板；按老师此前提出的要求，在发送端给每条采样或事件加递增编号，方便对照漏收或重复。向 Team02 说明数据字段、含义、单位或状态值。 | 保留本组字段名，例如设备编号可叫 `did`，采样编号可叫 `seq` 或 `frame_id`。建议另加 `boot_id` 区分重启。采样周期按传感器用途商定。 |
| Node-RED | 最终 flow 在 ROCK 上运行。只合并本组工作区，保留其他组的节点、配置和现有页面。 | 可先在笔记本开发，节点命名和处理逻辑由本组决定。 |
| 存储 | 写库时使用 ROCK 上已有的 MongoDB 4.4、数据库 `sd5531` 和与 Team02 约定的本组专用集合。 | 集合名称可以协商，各组按数据类型设计文档字段。 |
| 展示 | 接入 Team02 的共享导航时，**使用 FlowFuse Dashboard 2.0，并为本组新建独立展示 Tab，将本组控件放入该 Tab 下的 Group**。 | 页面标题、控件、布局和显示单位由本组决定。已有 1.0 页面的组可保留通信与处理逻辑，另外搭建 2.0 页面。 |

**分阶段验收。** 先做通信时，让 ROCK 的 Debug 收到一次真实输入即可验证接收。接好数据库后，用插入 ID 在本组集合查回这条读数。页面上线时，再从共享导航打开本组新建的 Tab，改变一次输入，核对显示和入库的读数。下文的温度、字段名和每 2 秒发送一次都是可替换的示例。

### 联调前，把本组参数填好

| 请填好或向 Team02 领取 | 下文贯穿使用的示例 |
|---|---|
| 项目路由器的 Wi-Fi 名称及密码、当天可用的 ROCK 主机名或地址 | 私下领取。下文的 `<ROCK地址>` 要整段替换，去掉尖括号 |
| 组名、每块板唯一的设备编号 | 环境组，`env-01` |
| 哪一端发起 WebSocket 连接、目的端口及路径 | A 接法，ESP32 连接 ROCK 的 `1880` 端口、`/team-env` 路径 |
| 如果用 B 接法，板子的 mDNS 名称或现场确认的 IP、端口和路径 | 示例 `env-01.local`、`80`、`/ws` |
| 数据字段、单位、发送频率 | 温度，数值型，摄氏度，每 2 秒一次 |
| Node-RED 工作区、Dashboard 页面及路径、MongoDB 集合 | `环境组`、`环境监测` / `/team-env`、`sd5531.team_env_readings` |

表里的环境组名称、路径和集合只用于演示。请用分给你们组的值替换全文示例。已有热成像接收路径 `/thermal`、集合 `thermal_frames` 和已使用的按钮集合 `leds_button` 留给原流程。WebSocket 路径和 Dashboard 页面路径各自独立，即使示例使用了相同的名称，也要分别配置。

## 2. 连上项目路由器，选对 WebSocket 方向

1. 让 ROCK 通过网线连接项目专用路由器，让电脑和 ESP32 连接这台路由器的局域网。ESP32-C3 使用 2.4 GHz Wi-Fi。在 Arduino IDE 的 **Serial Monitor** 看板子是否取得局域网 IP，记下本次地址。外网通断不影响同一局域网内的数据传输。
2. 在电脑浏览器打开 `http://<ROCK地址>:1880/dashboard`。请 Team02 提供当前入口，并在需要时提供访问方式。确认能打开共享入口后，再打开编辑器 `http://<ROCK地址>:1880/` 核对位置。编辑器里有节点和连线，Dashboard 里是给观众看的页面。成员没有共享编辑权限时，直接在自己的测试编辑器进行第 3、4 步。
3. 选择适合本组固件的接法，并把连接方向和实际端点随 flow 一起交给 Team02。**谁拨出连接，谁就是客户端。** 无论哪端发起连接，建立连接后，传感器读数都是由 ESP32 发给 ROCK。B 接法只表示 ROCK 主动建立连接；是否需要逐次请求读数，取决于固件。

| 你们手里有什么 | ESP32 设置 | ROCK 上的 Node-RED 设置 |
|---|---|---|
| **A · 从零开始，或已有主动发送程序。** Team02 的热成像用这一方向。 | WebSocket 客户端，连接 `ws://<ROCK地址>:1880/team-env` | `websocket in` → **Listen on**，Path 填 `/team-env` |
| **B · 由 ROCK 主动连板子。** 适合由 ESP32 提供 WebSocket 服务的组。 | WebSocket 服务端，公布本板主机名，通常监听 `80` 和 `/ws`，以固件为准 | `websocket in` → **Connect to**，URL 填 `ws://env-01.local:80/ws`。每块板对应自己的连接 |

**选择依据。** A 接法下，同组多块板可以连本组的同一个监听路径，用设备编号区分读数；ROCK 无需逐块查找板子的地址。B 接法下，给每块板提供 ROCK 能访问的端点，并在 Node-RED 中配置相应的客户端。各组使用独立的 flow 后，两种接法可以在同一台 ROCK 上并行。只要解析后的字段符合本组约定，后面的 Dashboard 展示和 MongoDB 写入步骤相同。

**断线期间的数据要保留吗？** 下文的基础示例只传实时消息。 先按本组用途决定。只需显示当前状态的设备，重连后验证下一条真实读数即可；需要完整事件记录的设备，例如按钮，应在 ESP32 上缓存带序号的事件。重连后可由 ROCK 请求缺失记录，也可由板子重发尚未确认的记录。如要支持补传，可用“设备编号 + 启动编号 + 采样序号”标识一条事件，在本组集合对该标识做唯一性约束或幂等写入，入库成功或确认已有同一条记录后再通知板子。可在板子持续供电时断开网络、按一次再松开，重连后查库核对这两条事件各出现一次。序号能帮助发现缺口；断线期间能补回多少条，取决于板端实际保留了多少条。

**mDNS 是局域网里的名字查询。** A 需要 ESP32 能找到 ROCK；请使用板子实测可解析的 ROCK 主机名，或当天确认的 ROCK 地址。A 不要求 ROCK 能按名字找到每一块板。B 则需要 ROCK 上的 Node-RED 能找到 ESP32。如果 B 接法使用 mDNS，固件要在加入 Wi-Fi 后注册唯一主机名，例如 Arduino ESP32 的 `MDNS.begin("env-01")`，再由现有固件启动 WebSocket 服务。若还要让服务出现在浏览列表中，可以在端口与实际一致时调用 `MDNS.addService("ws", "tcp", 80)`。仅注册名字不会启动 WebSocket。

请 Team02 在 ROCK 上按实际名称执行 `avahi-resolve -n env-01.local`，预期返回板子串口显示的 IP。可用 `avahi-browse -rt _ws._tcp` 检查已公布的服务。12 月 4 日曾出现 ROCK 能发现其他设备、却解析不到目标板的情况。此时用**该板串口刚打印的 IP**替换 B 的 URL 主机名，保留端口和路径再试。这样能单独判断名字解析是否有问题。

## 3. 先在电脑上跑通一条测试读数

已有本组 Node-RED 的同学直接打开自己的编辑器。第一次使用的同学先按下方官方说明在笔记本安装兼容的 Node.js，再在终端运行 `npm install -g node-red`，完成后运行 `node-red`，保留该窗口并访问 `http://localhost:1880/`；也可以由 Team02 操作分配好的 ROCK 工作区。自己的电脑上运行的 flow 要经过第 6 步导入才会在 ROCK 上运行。[Node-RED 本机安装与启动](https://nodered.org/docs/getting-started/local)

1. 点击编辑器顶部工作区旁的 **+**，双击新标签，将它命名为你们组名。左边是节点列表，右边的虫子图标是 **Debug** 面板。拖节点到画布，从一个节点右边的小方块拖到下一个节点左边的小方块即可连线。
2. 拖入 **inject → json → debug**。双击 Inject，将 `msg.payload` 的类型选为 **string**，粘贴下面的一整行。保留手动触发，关闭定时和启动自动发送。在 JSON 节点将属性设为 `msg.payload`，动作选 **Always convert to JavaScript Object**。Debug 输出选 `msg.payload`。每个节点设置后点 **Done**。

   ```json
   {"device_id":"env-01","boot_id":"bench-test-01","seq":1,"type":"temperature","value":24.6,"unit":"C"}
   ```

3. 在自己的编辑器点 **Deploy**，打开 Debug 面板，点 Inject 左侧小按钮一次。应出现一个可以展开的对象，`device_id` 为 `env-01`，`value` 为数字 `24.6`。若显示整串引号包着的文字，先检查 JSON 节点。
4. 在同一工作区拖入 **websocket in**，按第 2 节 A 或 B 配置连接。下拉框选择新增对应的 listener/client，点铅笔，填路径或 URL，再点 **Add → Done**。传输内容选择 **payload only**，把它接到刚才同一个 JSON 节点。在自己的测试编辑器部署。此时 Inject 和板子各有一根线通向同一个解析入口。

**字段怎么填？** `device_id` 固定标识一块板；`boot_id` 每次启动换一个；`seq` 在每次采样时递增。用这三项对照一次采样。例子里的 `bench-test-01` 只用于手动测试。采用这个示例时，请让固件在每次启动时生成自己的启动编号。设备重启可以让序号从头开始。序号跳过提示有采样未观察到，原因还可能包括断线、发送失败或存储限频。

### A 接法：手里还没有发送程序

以下是 ESP32-C3 的**模拟温度发送测试**。在 Arduino IDE 选你们使用的 ESP32 板和 USB 端口，安装库管理器里的 **WebSockets by Markus Sattler**。新建一个测试草图并保留原传感器程序。填写私下拿到的 Wi-Fi 信息、目的主机和已分配的路径。若先连笔记本上的监听器，主机要填笔记本在项目 LAN 上的地址；整合时改为 ROCK。主机字段只填名称或 IP。

```cpp
#include <WiFi.h>
#include <WebSocketsClient.h>
#include <esp_system.h>

const char* wifiName = "YOUR_WIFI_NAME";
const char* wifiPassword = "YOUR_WIFI_PASSWORD";
const char* receiverHost = "YOUR_RECEIVER_HOST";
const char* receiverPath = "/team-env";
WebSocketsClient ws;
char bootId[17];
uint32_t seq = 0;
uint32_t lastSample = 0;

void setup() {
  Serial.begin(115200);
  WiFi.mode(WIFI_STA);
  WiFi.setAutoReconnect(true);
  WiFi.begin(wifiName, wifiPassword);
  while (WiFi.status() != WL_CONNECTED) delay(250);
  Serial.println(WiFi.localIP());
  snprintf(bootId, sizeof(bootId), "%08lx%08lx",
           (unsigned long)esp_random(), (unsigned long)esp_random());
  ws.begin(receiverHost, 1880, receiverPath);
  ws.setReconnectInterval(5000);
}

void loop() {
  ws.loop();
  if (millis() - lastSample < 2000) return;
  lastSample = millis();
  ++seq;
  if (!ws.isConnected()) return;
  float value = 24.6f;  // 联调成功后，换成传感器实际测得的温度
  char packet[192];
  snprintf(packet, sizeof(packet),
           "{\"device_id\":\"env-01\",\"boot_id\":\"%s\",\"seq\":%lu,"
           "\"type\":\"temperature\",\"value\":%.1f,\"unit\":\"C\"}",
           bootId, (unsigned long)seq, value);
  if (ws.sendTXT(packet)) Serial.println(packet);
}
```

上传后打开 115200 波特率串口监视器，在 Node-RED 的 Debug 里找到串口中出现的同一组 `device_id / boot_id / seq`。随后把固定值换成你们已在串口验证过的真实传感器读数；设备编号、量名、单位也一并改成实际值。发布 flow 或草图前清除密码。

### B 接法：在 ESP32 上提供 WebSocket 服务

已有服务端固件的组先确认板子能连上项目网络，并记下固件实际监听的端口和路径。按第 2 节 B 配好 **Connect to** 并部署，等节点显示已连接，再按一次实体按钮或触发一次传感器。以项目里验证过的按钮事件为例，一条**已入库**的记录可能长成 `{"e":"BtnChg","id":0,"state":1,"did":2,"t":1796367146.366}`。压力测试文件中的按钮分支从 `Connect` 消息记下 `did`，在按钮事件入库前补上它。原始 `BtnChg` 可能没有 `did`。在 Debug 检查实际收到的字段；处理多块板时，为每块板分别保留设备信息。若同一工作区接多块板，可在各自的 WebSocket 输入分支添加 **change**，把本组约定的唯一设备编号写入 `msg.device_id`。

**按钮组接第 4、5 节的方法：** 在 JSON 后接 **switch**，属性选 `msg.payload.e`，规则选等于字符串 `BtnChg`，只把这一路连到显示和存储分支。显示分支的 text 读取 `msg.payload.state`；存储分支先加一个 Function，粘贴下面的代码，再接“准备入库”。该示例从本连接的 `msg.device_id` 或已补全的 `msg.payload.did` 取设备编号。

```javascript
const event = msg.payload;
const deviceId = msg.device_id ?? event.did;
if (event.e !== "BtnChg" || deviceId == null || deviceId === "") {
    node.warn("检查按钮事件类型和本连接的设备编号");
    return null;
}
msg.payload = { ...event, device_id: deviceId, received_at: new Date() };
return msg;
```

原 flow 已有写库节点时，只保留一个写入分支。跳过第 4 节专用于温度的校验函数。固件没有序列号时，可以先用一次明确的按下/松开及入库 ID 核对；正式联调前按编号要求在发送端补上递增序号。每块板只保留所需的接收连接。

**想从零测试 B 的组**可以复用上方模拟温度草图。在草图副本中做以下四处改动：

1. 将 `#include <WebSocketsClient.h>` 改为 `#include <WebSocketsServer.h>`，将 `WebSocketsClient ws;` 改为 `WebSocketsServer ws(81);`。
2. 删除 `receiverHost` 和 `receiverPath` 两个常量。在 `setup()` 中，将 `ws.begin(receiverHost, 1880, receiverPath);` 和 `ws.setReconnectInterval(5000);` 两行一起替换为 `ws.begin();`。
3. 在 `loop()` 中将 `if (!ws.isConnected()) return;` 改为 `if (ws.connectedClients() == 0) return;`，将 `ws.sendTXT(packet)` 改为 `ws.broadcastTXT(packet)`。保留 `ws.loop();`。
4. 上传后读取串口里的板子 IP。Node-RED 选择 **Connect to**，URL 填 `ws://<该板当前IP>:81/`。这个最小示例使用 81 端口和根路径；已有其他固件的组按各自实际的端口和路径连接。在 Debug 中看到模拟温度和递增序号后，按第 4 节的温度示例继续。

## 4. 为本组新建展示 Tab（Dashboard 2.0 的 Page）

第 3 节新建的工作区标签用于在编辑器里连线。观众看到的展示 Tab 需要在这一步通过 **Page** 单独创建。

在编辑器 **☰ → Manage palette → Nodes** 检查 `@flowfuse/node-red-dashboard` 和 `node-red-contrib-mongodb4`。个人测试环境缺包可在 **Install** 按完整包名安装；共享 ROCK 由 Team02 核对现有版本。热成像 beta 导出记录的是 Dashboard 包 **1.36.0** 和 MongoDB 节点包 **3.4.0**。其中“Dashboard 2.0”是产品名称。

**连线对照（温度示例）**

```text
手动 Inject ─┐
             ├→ JSON ─┬→ Debug（查看原始对象）
WebSocket in ┘        └→ 检查读数 ─┬→ ui-text（本组页面）
                                  └→ 准备入库 → mongodb4 → Debug（查看 insertedId）
```

1. 在第 3 节 JSON 节点后添加 **function**，命名“检查读数”。保留原 Debug 连线，以便比较原始对象。在 Function 的 **On Message** 中粘贴以下温度示例。其他传感器组按自己约定的字段和类型改写。

   ```javascript
   const p = msg.payload;
   if (!p || p.device_id !== "env-01" || !Number.isSafeInteger(p.seq) || p.seq < 0 ||
       p.type !== "temperature" || p.unit !== "C" || !Number.isFinite(p.value)) {
       node.warn("环境组：收到不符合本组格式的读数");
       return null;
   }
   msg.payload = {device_id: p.device_id, seq: p.seq, type: p.type,
                  value: p.value, unit: p.unit, received_at: new Date()};
   if (typeof p.boot_id === "string" && p.boot_id.length > 0) {
       msg.payload.boot_id = p.boot_id;
   }
   return msg;
   ```

2. 从 FlowFuse Dashboard 的节点分类拖入 **text**（类型 `ui-text`），连接“检查读数 → text”。双击 text，点 Group 旁的新增选项，创建组“传感器读数”；在该组的 Page 字段新建页面“环境监测”，页面 Path 填 `/team-env`。在 Page 的 UI 设置里，选择 ROCK 的共享 Dashboard 配置（`ui-base`），将新建的“环境监测”设为本组 Group 所属的 Page。只有空白的个人测试环境才新建基座，Path 设为 `/dashboard`。从最内层对话框逐层点 **Add / Update → Done**。
3. 在 text 节点把 Label 填为“环境温度（°C）”，Value 类型选 **msg**，字段填 `payload.value`。可再添加一个 text 显示 `payload.seq`，便于多人联调时对号。部署后打开 `http://<运行该flow的主机>:1880/dashboard/team-env`，再点一次 Inject，应看到 **24.6**。切回共享 Dashboard 时，从导航菜单应能进入你们组页面。[FlowFuse Text 节点说明](https://dashboard.flowfuse.com/nodes/widgets/ui-text.html)

## 5. 把同一条读数写入 MongoDB，再查回来

ROCK 上已有 MongoDB **4.4.18**。12 月 4 日的部署记录显示，容器 `sd5531-mongo44` 使用 `mongo:4.4.18-focal`，宿主机只在 `127.0.0.1:27017` 提供数据库端口，数据目录映射到外接硬盘上的 `/mnt/sd5531-data/mongodb/db`。已从 `sd5531.leds_button` 查回与 Node-RED 返回的插入 ID 相同的记录。

1. 从“检查读数”再拉出一条线，接到新 **function**，命名“准备入库”。Function 内容如下。实时显示和写库各自接收完整读数。

   ```javascript
   msg.payload = [msg.payload];
   return msg;
   ```

2. 将“准备入库”连到 **mongodb4**，再接一个 **debug**，命名“写入结果”，输出 `msg.payload`。打开 mongodb4，选择 ROCK 上由 Team02 确认能工作的本地 MongoDB 客户端配置。项目 beta 中该配置名为 `SD5531 ROCK MongoDB`。Database 为 `sd5531`，Mode 选 **collection**，Collection 固定填本组分配的名称（示例 `team_env_readings`），Operation 选 **insertOne**。第一次成功写入时 MongoDB 可自动建立该集合。[mongodb4 节点参数说明](https://flows.nodered.org/node/node-red-contrib-mongodb4)
3. 项目使用的本机 URI 是 `mongodb://127.0.0.1:27017/?directConnection=true`。`127.0.0.1` 指向运行程序自己的网络环境。笔记本使用这个地址会找笔记本自己的数据库，独立 Docker 网络里的容器也有自己的回环地址。**优先复用 ROCK 已验证的配置**；笔记本上没有测试数据库时，先完成 Debug 和页面测试，由 Team02 在导入后接好写库分支。ESP32 的传感器链路使用 WebSocket，写库由 ROCK 上的 flow 完成。
4. 部署后手动发送一条测试消息。在“写入结果”里展开 `acknowledged` 和 `insertedId`，复制这次的 24 位十六进制 ID。请 Team02 在 **ROCK 终端**执行下面第一行；若现场启用认证，由维护者使用已有授权会话。随后在 Mongo shell 输入余下三行，将集合和占位 ID 替换为实际值。

   ```sh
   sudo docker exec -it sd5531-mongo44 mongo --quiet
   ```

   ```text
   use sd5531
   db.getCollection("team_env_readings").findOne({_id: ObjectId("<刚复制的24位ID>")})
   exit
   ```

5. 应返回一份文档。核对设备编号、序号、读数和日期型的 `received_at`；使用 `boot_id` 的组一并核对。它表示 ROCK 收到并处理消息的时间；板子的 `millis()` 表示开机时长。查询返回 `null` 时先核对集合、数据库和本次 ID。仅看到页面数值或节点的绿色状态，还需要完成这次读回。

## 6. 从小组电脑合并到 ROCK

**小组成员**：在自己编辑器选中所属标签，**☰ → Export → current flow → formatted → Download**。如果一个标签混有其他内容，只导出选中的本组节点。检查导出 JSON 里的 URI、函数、模板、Inject 样本和网络设置，移除私密信息。把本组 JSON、所需包及版本、第 1 节填写的参数和一条匿名示例数据交给 Team02。交接时说明断线期间的数据是否需要补回，以及当前固件是否已实现。若已经在分配好的 ROCK 标签内搭建，则直接做现场核对。[Node-RED 导入导出说明](https://nodered.org/docs/user-guide/editor/workspace/import-export)

**Team02 操作员**：

1. 在新打开的编辑器确认当前部署版本、无人正在编辑，并私下保存当前完整配置备份。打开 IP Camera、实时热成像和历史热成像页面，记下各自当前状态，尤其是历史回放能否显示。
2. **☰ → Import → select a file → new flow**，只导入对方的组内 JSON。导入后先检查未知节点、重复端口/监听路径和定时 Inject，打开**本次导入的 Page**，将其 UI（`ui-base`）选为 ROCK 现有的共享配置，保留本组独立的页面名与路径。检查新控件的 Group 属于这个 Page，再给写库节点选择已工作的本地客户端。若导入带来额外的测试基座，只处理本次导入且已无引用的配置。出现同 ID 节点或替换提示时，先取消，核对来源并整理组内副本。
3. 确认改动只在新组内，Deploy 下拉选择 **Modified Flows** 后部署。采用 A 接法的组把 ESP32 的目的主机从笔记本改为 ROCK，采用 B 接法的组关闭笔记本上的测试客户端，交由 ROCK 连接板子。
4. 按下表验收。若新组导致异常，先禁用新增工作区并部署涉及的修改，再复查原页面。避免用旧 beta 或 Clifford 的全量导出覆盖运行中的配置。

| 现场动作 | 通过时应该看到 |
|---|---|
| ① 点一次手动 Inject | 原始 Debug 收到测试对象，页面显示测试值。证明解析与页面可以工作 |
| ② 停止 Inject，真实改变一次输入 | 串口和 ROCK 的 Debug 出现同一设备和同一采样序号；采用启动编号的组一并核对，按钮组再比对按下或松开的状态 |
| ③ 在共享导航中选中本组新建的展示 Tab | 本组读数和单位正确，再次改变输入后读数更新 |
| ④ 查数据库 | 用这次真实读数的 insertedId 在本组集合查回同一条记录，值和序号一致 |
| ⑤ 暂时断开本组板子的 Wi-Fi，再恢复 | 新读数重新出现在 Debug、页面和本组集合；记录中断前后序号。无缓存的固件会跳过离线数据 |
| ⑥ 检查原页面，再加入下一块板 | 原有三页与部署前状态一致；两块板分别触发时，各自的设备 ID 都有新记录 |

验收后关闭高频 Debug，保留按需开启的诊断节点。手动 Inject 的示例始终发送同一个测试编号；查验真实记录时请使用板子本次上报的编号与插入 ID。

多板接入时，把示例校验中的单一设备编号改成本组实际设备白名单，并按设备标识展示。要限频时按设备分别计时；热成像 beta 的一秒写入节流由多个设备共享，直接照搬可能让某台设备一直抢不到写入机会。

## 7. 出问题时，从最早失败的一步查

| 看到的现象 | 下一步 |
|---|---|
| 浏览器打不开编辑器或 Dashboard | 确认电脑连的是项目路由器，核对当天的 ROCK 地址、端口和页面路径。由 Team02 在 ROCK 上检查 `sd5531-nodered` 的运行状态 |
| 用板子当前 IP 能连，用 `.local` 不能连 | 检查主机名是否重复、板子是否连在同一 LAN。B 接法还应从 Node-RED 运行环境验证解析。维护者可执行 `sudo docker exec sd5531-nodered node -e "require('dns').lookup('env-01.local',console.log)"`，将示例名替换为实际值 |
| 显示 `readyState 0 (CONNECTING)` | 打开两端设置核对：A 是板子拨出、ROCK 监听；B 是 ROCK 拨出、板子监听。逐字比较端口、路径和主机，等连接建立后再发。B 若仅收到心跳，实际触发一次传感器事件 |
| Inject 正常，真机无数据 | 在 websocket in 后临时接 Debug 查看原始载荷。核对 ESP32 的目的主机是否仍指向笔记本；若用 B，检查固件是否真的向连接的客户端发送读数 |
| Debug 有读数，页面空白或无变化 | 展开 JSON 看 `value` 是数字还是字符串。检查 Function 警告、text 的 Value 字段、Group 所属 Page、Page 所属基座。用 Inject 重发一次 |
| 页面正常，数据库报 `ECONNREFUSED` 或超时 | 核对客户端是否仍指向笔记本或云端。请维护者运行 `findmnt --mountpoint /mnt/sd5531-data` 和 `systemctl is-active sd5531-mongo44.service`，确认外接盘挂载及服务启动后再重试 |
| 页面正常，库里找不到读数 | 查看“写入结果”的 insertedId，检查 writer 的 `insertOne`、`[文档]` 参数及实际集合。按 ID 查回，再看是否有节流或格式校验提前丢弃读数 |

请求协助时，发给 Team02：**组名、A/B 接法、出错的步骤、测试时间、设备编号、一个序号、相应的 Debug 或错误截图**。这样接手的人能从失败位置继续排查。

## 项目依据与适用边界

- **多设备测试文件 `flows-John.json`**（与此前上传的 `flows-John(2).json` 逐字节一致） 有 20 个 WebSocket 客户端配置，指向编号 01–20 的板子，例如 `ws://example-01.local/ws`。其中 01–04 有对应的 WebSocket 输入与输出节点。文件声明 `node-red-dashboard` 3.6.6（旧 Dashboard 系列），使用 `ui_tab`、`ui_group`，数据库连接配置指向云端示例库。本指南按服务器多设备压力测试参考来解读这份文件。文件记录的是连接配置；20 台板子同时在线时的吞吐量、丢包率和测试结论，需另看实测记录。已有旧版 flow 的队伍可保留接收和解析逻辑，另用 Dashboard 2.0 的 `ui-page / ui-group / ui-text` 搭建展示分支。
- **Team02 项目仓库**的 `project-thermal/firmware/thermal_data_com_WS_V2/`、`project-thermal/flows/thermal-beta.json` 及 12 月 4 日的 V2 草图副本支持 A 接法。热成像实际使用 `ws://<ROCK地址>:1880/thermal`，传输带 `frame_id` 的 32 × 24 像素帧。旧 beta 导出中的页面是 `/dashboard/page1`，仅包含实时页；实际页面入口以现场导航为准。
- **12 月 4 日部署记录**确认了本地数据库端口、外接盘和按钮读数的写入及读回。同日仍有热成像历史页无法显示图像的调试记录。上文提供的是每组都能重新执行的验收步骤；现场的网络地址、凭据、设备分配和新组联调结果由当天参与者确认。
