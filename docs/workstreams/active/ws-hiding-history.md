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
- 后端（Node-RED 节点、部署脚本、测试）由 Codex 实现，前端（`habitat.vue`、`history.vue`）由 claude-fable-5-2 实现，都在分支 `code/hiding-history`。
- 尚未部署到 ROCK。

## 待定参数

- 加热总开关的安全上限 35 °C、下限 20 °C 是本工作流的建议值，等用户或 Hiding 组确认。
- 以前存在浏览器里的称重记录，页面打开时一次性导入数据库；其他电脑浏览器里的记录要在那台电脑上打开一次页面才会导入。
