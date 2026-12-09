# 仅部署 Hiding 标签

在仓库根目录运行。需要 Python 3.9+。在已被 Git 忽略的 `.local/hiding-deploy.json` 中填写 `esp32_ws`，也就是现有 ESP32 的 WebSocket URL。命令中的 `NODE_RED_URL` 指 Node-RED 编辑器的基址。

```sh
python3 project-hiding/deploy/deploy_hiding.py sync
python3 project-hiding/deploy/deploy_hiding.py deploy --node-red "$NODE_RED_URL" --dry-run
python3 project-hiding/deploy/deploy_hiding.py deploy --node-red "$NODE_RED_URL"
```

`sync` 将 `habitat.vue` 写入 `hiding.json` 的模板节点。部署前会自动同步，再把当时的完整流程备份到 `.local/backups/`。真实 WebSocket URL 只用于发送给 Node-RED 和被忽略的本地文件。试运行输出新增、修改和移除的节点 ID。

部署范围包括 Hiding 标签、`hiding.json` 所列节点和上次部署记录中的 Hiding 节点。脚本移除本次已删去的旧节点，如果还有节点引用它们，就拒绝部署。首次部署以 Git 的 `43023d4` 为基线，可通过 `--baseline-ref` 指定另一份已核实的基线。后续以上次回读验证的 `.local/hiding-deployed.json` 为基线。发现差异时先核对备份，再决定是否用 `--force`。如果 Node-RED 返回 HTTP 409，重新试运行以检查并发改动。

Hiding 启动时建立索引并读取上次加热模式。恢复模式时不会补发加热命令。
