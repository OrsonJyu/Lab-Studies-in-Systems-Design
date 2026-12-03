# Export the deployed thermal flow from the ROCK 4C+

**现场速查**　电脑连上项目路由器，打开 ROCK 的 Node-RED 编辑器。找到热成像接收、实时热图、写库和历史查询所在的工作区标签。打开右上角菜单，选 **Export → current flow → formatted → Download**。一个标签混有其他组节点时，只导出选中的热成像节点。导出本身无需点 **Deploy**。先把原件留在本机私有目录，检查并清理连接信息后，再把副本放入 Git。

## 1. Find the flow running on the board

Open `http://<rock-host>:1880/` from a computer on the project LAN. Use the address shared privately by the team. The browser Dashboard shows the heatmap; the editor shows the nodes and wires. Open a fresh editor session. If it offers to restore unsaved changes, confirm the deployed version with the operator before exporting.

Start at the WebSocket listener for `/thermal`. Follow the receiver through JSON parsing to the live heatmap and MongoDB writer. Locate the history controls, date-range query and playback widgets if present. Check any Link nodes for destinations on other tabs. Record which parts you actually found.

## 2. Download the relevant nodes

| Workspace layout | Export choice |
| --- | --- |
| One tab dedicated to thermal | Open it and choose **☰ → Export → current flow**. This includes the tab definition. |
| Several thermal tabs | Export each dedicated tab with **current flow**. Give the files distinct names such as `thermal-live-YYYY-MM-DD.json` and `thermal-history-YYYY-MM-DD.json`. Record which files belong together. |
| A tab shared with other groups | Select the connected thermal nodes on the canvas and choose **Export → selected nodes**. Check the listener, Dashboard configuration, database client and any subflow dependencies during test import. |

Choose **formatted**, then **Download**. Keep the raw download outside the repository and make a separate copy for sharing. Leave the ROCK running throughout. [Node-RED editor import and export guide](https://nodered.org/docs/user-guide/editor/workspace/import-export)

## 3. Prepare a shareable copy

- Inspect MongoDB client settings, WebSocket/HTTP clients, tab environment variables, Function code, templates, comments and Inject payloads. Clear database URIs, private hosts, credentials and tokens. Remove captured sensor readings or replace test inputs with clearly labeled synthetic values.
- Preserve node IDs, wires, references, the public path `/thermal` and query logic. These let teammates reconstruct the flow after entering their own test settings. Keep credential files, database backups and the container's full data directory private.
- Save only reviewed copies under `project-thermal/flows/` using the actual export date. Keep [the November beta](thermal-beta.json) available for comparison.

## 4. Check the copy before opening a PR

Import the reviewed files into a separate, empty Node-RED test instance. Use **☰ → Import** and select the files. Before deploying there, resolve unknown node types, check the Dashboard page/group, Link targets and MongoDB configuration, and point all clients at test services. When importing several files, reuse shared configuration nodes and check for duplicate listeners.

Record the ROCK's Node-RED and palette package versions and the export date beside the files. State what passed: an import check, a synthetic frame shown live, a corresponding test database write, or a bounded historical query and playback. Each is a separate result. If a history tab or a dependency is missing, name it in the PR. Keep the shared ROCK deployment available while reviewing the copy.
