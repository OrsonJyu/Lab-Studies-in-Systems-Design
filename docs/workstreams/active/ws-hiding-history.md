---
id: ws-hiding-history
type: workstream
status: active
aliases: [hiding, Habitat, 加热总开关, heater switch, 历史数据, history data, 称重记录, 校准记录]
related: [D016, hiding-node-red-flow]
---

# Hiding 组：加热总开关与历史数据页

更新：2026-12-09。用户要求在共享 ROCK 的 Hiding 标签（`/dashboard/habitat`）上增加两项功能。代码与接口约定在 [`project-hiding/`](../../../project-hiding/README.md)。

## 目标

1. 历史数据页：校准记录、温湿度、加热记录、称重记录四张表，可按时间筛选并导出 CSV。
2. 加热总开关：关、维持在某个温度范围、加热到某个温度后自动关。控制依据是加热垫温度（用户 2026-12-09 选定），页面上同时显示空气温度作参考。

## 现状

- 2026-12-09 从 ROCK 导出 Hiding 标签作为基线（flows rev `6d05ff43…`），写好接口约定。
- 后端（Node-RED 节点、部署脚本、测试）由 Codex 实现，前端（`habitat.vue`）由 claude-fable-5-2 实现，都在分支 `code/hiding-history`。
- 部署到共享 ROCK 的 Node-RED，只改 Hiding 标签，其他组的标签不动（用户 2026-12-09）。不改 ESP32 固件。部署本身不向 ESP32 发命令，加热设定只在有人操作总开关时改变。
- 2026-12-09 已部署（分支 `code/hiding-history`，部署脚本回读核对其他组节点不变）。部署后开关从设备读到当前范围 29–30 °C。
- 实测发现：加热垫在开启温度附近约每秒开关一次，每次开启后探头读数为空；加热记录已把这种来回开关合并为一次并记下开启次数。原因在 ESP32 硬件或固件，已转告 Hiding 组。
- 每次 Node-RED 重启，加热记录里会多一条“从设备同步”的模式记录。
- 2026-12-09 第二轮（用户看过线上页面后要求）：Habitat 一屏放下（真实 Dashboard 在 1280×720、1366×768、1536×730、1920×1080 下无页面滚动），共用的健康范围（空气、湿度默认取豹纹守宫常见建议，体重由用户填）和称重 Overweight / Underweight 标签，已部署。
- 2026-12-09 第三轮：Habitat 与历史页合成一页 “Hiding habitat”（`/dashboard/habitat`，顶部 Dashboard | History 切换，History 用 `#history`），整页按窗口缩放铺满屏幕，各卡片补上 24 小时走势和统计，体重范围在按钮下方弹出设置；旧的 `/dashboard/habitat-history` 页面已删除。
- 称重记录可以在 Habitat 和历史页逐条删除（删除前确认，不可恢复，不留审计记录）；健康体重范围可从 Scale 卡片直接设置。

## 已确认参数

- 加热总开关温度范围 20–35 °C（用户 2026-12-09 确认）。

## 待定

- 2026-12-09 09:34 和 09:42 两次从页面关闭加热，ESP32 都回复成功，说明它接受 5 / 5.5 °C 的关闭范围。还待确认：设定范围在 ESP32 重启后是否保留。
- 以前存在浏览器里的称重记录，页面打开时一次性导入数据库；其他电脑浏览器里的记录要在那台电脑上打开一次页面才会导入。
