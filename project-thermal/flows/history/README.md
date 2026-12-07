# 历史热图 · 12 月 4 日开发快照

现场曾出现历史页无图。这三个文件来自本地开发版本，尚无完整的现场导出或修复验收记录。先在隔离实例用测试库复现。不要把文件当成可直接 Import 的 flow JSON。

| 放在哪里 | 内容和连线 |
|---|---|
| [Prepare Thermal Storage](prepare-storage.js) · Function | 收到已解析的帧后验证 768 个有限数值。输出接 mongodb4 的 insertOne，集合 thermal_frames。保留 received_at，另将有效 captured_at_ms 转成 captured_at。 |
| [Thermal History Player](history-player.vue) · Dashboard 2.0 的 ui-template | 将完整模板放到历史页的 Group。打开时请求最近一帧，手动查询用香港时间。输出接 History Query。关闭把输入消息直接转发到输出的选项。 |
| [History Query](history-query.js) · Function | 输出 [过滤条件, 选项] 给同一集合的 mongodb4 find，设置为一次返回数组，将结果接回播放器。只读数据库。 |

**无图时先看数据走到哪一步。** 在测试实例分别查看模板发出的 topic、查询条件和 find 返回的数组长度。最新帧查询按设备取一条，区间查询按设备和 received_at 取左闭右开区间，先按接收时间再按帧号升序，最多 500 帧。达到上限后缩短时间段。检查设备名、ROCK 时间与浏览器输入，例如香港 16:07 对应 UTC 08:07。

有记录却不显示时，核对 msg.payload 是否为数组，每帧 width=32、height=24、pixels 长度 768。播放器会过滤尺寸不符的帧。再查浏览器控制台和 canvas。用[查库命令](../../../docs/commands/reference.md#data)核对首尾帧，测试空区间、播放暂停和返回实时页面。记录设备、时区、条数和首尾帧号。

**多设备限制**　写库节点只有一个 lastSaved。每秒最多放行一帧，所有设备共用。计时发生在数据库确认之前。联调时分别记录每台接收数、写入成功数与查回数。

从仓库根目录运行 `node project-thermal/flows/history/test.cjs`。测试使用模拟消息，覆盖时间换算、查询边界、排序、像素校验、两种固件的时间字段和播放器数据处理。浏览器绘图、MongoDB 节点版本和真实接线仍需现场验证。
