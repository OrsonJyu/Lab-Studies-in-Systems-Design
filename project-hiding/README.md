---
id: hiding-node-red-flow
type: guide
updated_on: 2026-12-09
status: in-progress
aliases: [hiding flow, Habitat, 躲避屋, 加热垫总开关, history data, 历史数据]
related: [D016, camera-node-red-flow]
---

# Hiding 组 Node-RED 流程

Hiding 组 Node-RED 的 “Hiding” 标签（Dashboard 页面 `/dashboard/habitat`）。ESP32 通过 WebSocket 每秒推一条 `SensorData`（称重、SHT40 温湿度、加热垫温度和开关状态），页面上可以称重、校准、设置加热垫温度。本目录保存这个标签的源码和新增功能，用部署脚本只替换共享 Node-RED 上的 Hiding 标签，其他组的标签不动。新增：

1. **加热总开关**：关 / 维持在某个温度范围 / 加热到某个温度后自动关。
2. **历史数据页** `/dashboard/habitat-history`：校准记录、温湿度、加热记录、称重记录四张表，可按时间筛选并导出 CSV。

| 文件 | 内容 |
| --- | --- |
| [`flows/hiding.json`](flows/hiding.json) | 标签的全部节点和只属于本标签的配置节点（WebSocket 客户端、Dashboard 页面、分组、主题）。共享的 MongoDB 客户端 `6b3fe996d1ae085f` 只被引用，不在文件里 |
| [`flows/habitat.vue`](flows/habitat.vue) | Habitat 页面（`h4_gecko_ui_template`）的界面源码 |
| `flows/history.vue` | 历史数据页的界面源码 |
| `deploy/` | 只替换 Hiding 标签的部署脚本和测试；部署前先把两个 `.vue` 写进 `hiding.json` |
| `tests/` | 函数节点测试（不连 ROCK 和 ESP32） |

ESP32 的真实地址不进仓库：`hiding.json` 里写 `ws://ESP32_ADDRESS/ws`，部署时从被忽略的 `.local/hiding-deploy.json`（`{"esp32_ws": "ws://…/ws"}`）填入。不需要改 ESP32 固件：只用现有的 `SetHeaterRange`、`GetConfig`、`ZeroScale`、`CalibrateScale` 命令和回复格式。

2026-12-09 的基线导出自共享 ROCK 上 flows rev `6d05ff43…`。

## 加热总开关

加热垫由 ESP32 自己控温：`SetHeaterRange {min_c, max_c}` 后，垫子温度低于 `min_c` 开始加热，到 `max_c` 停。总开关只是换着法子发这条命令，所以 Node-RED 重启或断线时 ESP32 仍按最后一次设定工作。

| 模式 | 发给 ESP32 | 说明 |
| --- | --- | --- |
| `off` 关 | `min_c 5, max_c 5.5` | 室温不会低于 5 °C，相当于不加热 |
| `maintain` 维持 | `min_c low_c, max_c high_c` | 例：29–30 °C，适合容易入睡的那只守宫 |
| `until` 加热到 | `min_c target_c, max_c target_c + 0.5` | 垫子温度第一次达到 `target_c` 时，Node-RED 自动切到 `off`。万一 Node-RED 没来得及关，ESP32 也会在 `target_c + 0.5` 停 |

安全范围（用户 2026-12-09 确认）：`low_c`、`target_c` ≥ 20 °C，`high_c`、`target_c` ≤ 35 °C，`high_c − low_c` ≥ 0.5 °C。ESP32 命令校验节点仍限制在 5–38 °C。

## 接口约定

所有接口在 Node-RED 的 HTTP 根路径下（与页面同源，前端用相对路径 `/hiding-api/…`）。时间一律 ISO 8601 UTC 字符串；数据库里存 `Date`。出错返回 `{"error": "…"}` 和 4xx/5xx 状态码。

### `GET /hiding-api/heater`

```json
{
  "mode": "off | maintain | until",
  "low_c": 29, "high_c": 30, "target_c": null,
  "since": "2026-12-09T08:00:00.000Z",
  "status": "idle | sending | confirmed | rejected | no_reply | reached",
  "message": "",
  "device": {"heater_configured": true, "heater_min_c": 29, "heater_max_c": 30}
}
```

- `low_c`/`high_c` 只在 `maintain` 有值，`target_c` 只在 `until` 有值，其余为 `null`；例外：`status` 为 `reached` 时 `target_c` 保留刚达到的目标温度。
- `status`：命令已发未回为 `sending`；设备回 `s: true` 为 `confirmed`，回失败为 `rejected`（`message` 带设备原因）；10 秒没有回复为 `no_reply`；`until` 达到目标后自动关闭为 `reached`（此时 `mode` 已是 `off`）。
- `device` 是最近一次设备回报的配置（`ConfigChanged` 或命令回复里的 `config`），没收到过为 `null`。
- 同一份对象也随 Habitat 页面的实时状态推送，在 `state.heater`。

### `POST /hiding-api/heater`

请求体：`{"mode": "off"}`、`{"mode": "maintain", "low_c": 29, "high_c": 30}` 或 `{"mode": "until", "target_c": 30}`。

- 校验不通过：400。
- 最近 15 秒没有收到 `SensorData`（设备离线）：503，不发命令。
- 成功：200，返回与 `GET` 相同的对象（`status: "sending"`）。

### 历史数据 `GET /hiding-api/history/<表>`

参数 `from`、`to`（ISO 时间，默认最近 24 小时；跨度最多 31 天，超出返回 400）。返回 `{"from", "to", "rows": [...]}`（`climate` 另带实际使用的 `bucket` 秒数），`rows` 按时间从新到旧，最多 5000 行。

| `<表>` | 每行字段 | 来源 |
| --- | --- | --- |
| `climate` 温湿度 | `t`（时间段开始）、`air_c`、`humidity_pct`、`pad_c`、`weight_g`（各为平均值，保留 2 位）、`pad_on_pct`（该段加热垫开着的比例 0–100）、`n`（样本数） | `hiding_sensor_data` 按 `bucket` 秒聚合；`bucket` 参数默认 60，可选 60 / 600 / 3600；行数会超 5000 时自动加大 |
| `heating` 加热记录 | `t`、`kind`、其余字段见下 | `hiding_events` 中 `kind` 为 `heater_mode`、`heater_reply`、`heater_reached`、`heating_session` |
| `calibration` 校准记录 | `t`、`c`（`ZeroScale` / `CalibrateScale`）、`reference_g`、`weight_before_g`、`ok`、`message`、`weight_after_g` | `hiding_events` 中 `kind: "calibration"` |
| `weights` 称重记录 | `t`、`weight_g`、`id` | `hiding_weights` |

### `POST /hiding-api/weights`

请求体 `{"weight_g": 52.3}` 记一条当前时间的称重；或 `{"rows": [{"t": 1765260000000, "w": 52.3}, …]}` 导入浏览器里以前存的记录（`t` 为毫秒时间戳，按 `t` 去重，已存在的跳过）。返回 `{"saved": n}`。`weight_g` 必须是有限数，范围 −1000 到 10000。

### `DELETE /hiding-api/weights/<id>`

删除一条称重记录。`<id>` 是 `GET /hiding-api/history/weights` 每行的 `id`（24 位十六进制）。格式不对返回 400，找不到返回 404，成功返回 `{"deleted": 1}`。不可恢复，页面上删除前要确认。

### 健康范围 `GET` / `PUT /hiding-api/settings`

用户在 Habitat 页面设定的健康范围，所有浏览器共用：

```json
{
  "air_c": {"min": 24, "max": 29},
  "humidity_pct": {"min": 30, "max": 40},
  "weight_g": {"min": null, "max": null},
  "updated_at": null
}
```

- 还没人保存过时返回上面的默认值：空气温度和湿度取豹纹守宫常见饲养建议（项目对象见 [STATUS](../docs/STATUS.md)），体重不设默认，要用户自己填。这些默认值只是建议，不是兽医结论。
- `PUT` 请求体是同样结构的三项（不带 `updated_at`），整体替换。每项 `min`、`max` 要么都是有限数且 `min < max`，要么都是 `null`（不设）。范围：`air_c` 0–50，`humidity_pct` 0–100，`weight_g` 0–10000。不通过返回 400；成功返回保存后的对象（含 `updated_at`）。
- 页面据此给读数和称重记录打标签：低于 `min` 为偏低（体重为 Underweight），高于 `max` 为偏高（体重为 Overweight），否则为正常。标签在显示时按当前范围计算，不写进记录。

## 数据库集合（数据库 `sd5531`）

| 集合 | 文档 |
| --- | --- |
| `hiding_sensor_data`（已有） | 每条 `SensorData` 原样加 `received_at` |
| `hiding_events`（新） | `{at: Date, kind, …}`，见下 |
| `hiding_weights`（新） | `{at: Date, weight_g, source: "ui" \| "import"}` |
| `hiding_settings`（新） | 一条 `_id: "healthy_ranges"`，字段同上，加 `updated_at: Date` |

`hiding_events` 的 `kind`：

- `heater_mode`：`mode`、`low_c`、`high_c`、`target_c`、`min_c`、`max_c`（实际发给设备的范围）、`sn`。Node-RED 启动时读最近一条恢复总开关状态，不重发命令。
- `heater_reply`：`sn`、`ok`、`message`、`config`。
- `heater_reached`：`target_c`、`pad_c`。
- `heating_session`：一次加热，从加热垫第一次打开算起，到它连续关闭 30 秒为止（`end` 取这段关闭的开始）；字段 `start`、`end`、`duration_s`、`switches`（其间打开的次数，正常为 1）、`start_pad_c`、`end_pad_c`、`air_c`。`t` 取 `end`。
- `calibration`：发命令时写入 `c`、`sn`、`reference_g`（`CalibrateScale` 的参考重量）、`weight_before_g`（发命令前最后一次读数）；设备回复后补 `ok`、`message`；回复成功后的下一条读数补 `weight_after_g`。

三个集合都按时间字段建升序索引（`received_at` / `at`），由流程启动时创建，已存在则跳过。
