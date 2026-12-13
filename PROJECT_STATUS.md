---
phase: 事件录制原型（Project 2 / Video Recording Module）
updated: 2026-12-13
next: Add the owner’s remaining Assignment 6 photos and a successful Assignment 5 demo preflight record from the lab LAN. Verify recorder boot recovery in an agreed maintenance window. The owner empties the Trash only after checking the 13 Dec library tidy-up.
---

# 项目现状

本文件是规范要求的简短入口，直接改写。详细现状只维护在 [docs/STATUS.md](docs/STATUS.md) 和 [PROJECT_STATE.json](PROJECT_STATE.json)，这里不复制。

## 阶段

ROCK 4C+ 上的 recorder 0.3 已能在隔离有线实验网中按运动保存事件片段并提供局域网页面；预录制参数、SATA、长期运行和跨组接口仍未验收。

## 最近改动

- 2026-12-13：按负责人认可的方案整理文件库：敏感素材移入 `localdata/`，中间文件移入 `localfiles/`，旧版演示成片放进废纸篓，只留 v5.1；A5、演示片和 A6 的可公开产出同步进仓库 [outcomes/](outcomes/)，`project-video/` 脚本改用新位置。清单见 [docs/LIBRARY.md](docs/LIBRARY.md)。
- 2026-12-12：在 [Assignment 6 IP cam 页面](project-camera/reports/2026-12-15-assignment6-technical-docs/ip-cam/IP-CAM-PAGE.md) 补入三台相机的只读 DVRIP 设置对照表与 MongoDB 事件查询结果。
- 2026-12-10：三路录制由 systemd 用户服务接管；现场验证见[部署指南](project-camera/deploy/README.md#验证)。
- 2026-12-09: Added a read-only [camera demo preflight](project-camera/deploy/preflight.py) with stubbed-response tests for the console, three recorders, MongoDB write acknowledgements, disk space and CPU temperature.
- 2026-11-19：接入 [project-standards](https://github.com/OrsonJyu/project-standards) 1.3.0（模块 hardware、software），文件库连接到 `library/` 并按 5.1 节整理：敏感资料和录制 Demo 进 `localdata/`，系统镜像进 `localfiles/`，Assignment 3 展示素材进仓库 [outcomes/](outcomes/)；已在 GitHub 上的副本、旧仓库副本和停用的 `live-preview/` 脚本已删除。清单见 [docs/LIBRARY.md](docs/LIBRARY.md)。

## 当前决定

见 [docs/DECISIONS.md](docs/DECISIONS.md)，当前硬件基线为 D002 / D012 / D014 / D015。

## 验证

`python3 scripts/check_standard.py` 通过；导入原件 `project-camera/references/Tutorial/` 的旧链接已列入 `exclude`。

## 限制

- 文件库在本地磁盘，没有云盘备份；`localdata/` 只有一份。
- 硬件结论的边界见 [docs/STATUS.md](docs/STATUS.md)。

## 下一步

- 见 [docs/STATUS.md](docs/STATUS.md) 的"下一项实验"和 [docs/ROADMAP.md](docs/ROADMAP.md)。
