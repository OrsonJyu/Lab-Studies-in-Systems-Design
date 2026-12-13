# 文件库清单

本文件是现状文档，直接改写。文件库是仓库外的一个文件夹，在仓库里以 `library/` 出现，不进 Git。规则见 [项目记忆规范](https://github.com/OrsonJyu/project-standards/blob/main/STANDARD.md) 5.1 节。

- 路径用代码格式写，例如 `library/localfiles/footage/`，不要写成链接：被忽略的文件在 GitHub 上打不开，校验也会报断链。
- `localdata/` 只写类别、数量和用途，不写受访者姓名等敏感信息。

## 文件库在哪

本机桌面上的 `Lab Studies in Systems Design` 文件夹，在本地磁盘上，**目前没有云盘或其他备份**（用户 2026-11-19 决定，以后要备份时再说）。`localdata/` 只有这一份，丢了无法从 GitHub 找回。

2026-11-19 按 5.1 节整理：已在仓库里的课件、PDF、Tutorial 文本、课堂活动照片与视频（含 Git LFS 对象，已核对远端存在）从文件库删除；失效的旧 worktree、旧仓库副本、停用的 `live-preview/` 脚本和 8 GB 解压镜像也已删除，代码都能从 GitHub 取回。

2026-12-13 按负责人认可的方案整理：顶层待整理的手机实拍和组员视频移入 `localdata/presentation-raw/2026-12/`；A5 现场录音录像、负责人实拍照片和别组（Hiding）的素材移入 `localdata/`；剪辑用的代理、录屏原件、Figma 导出和旧版接触表移入 `localfiles/`；旧版演示成片 v1–v5（9 个，约 603 MB）和与仓库完全相同的 Assignment 6 副本放进了废纸篓，只留定稿 v5.1。同步进仓库前逐张看过要公开的图片，视频每 2 秒看一帧。负责人看过后，又把两份含 Hiding 页面的 A5 旧草稿 PDF 和一张能看清硬盘序列号的照片撤出仓库，只留在文件库。

## localfiles：大文件

| 路径 | 内容 | 来源 / 怎么重新获得 |
|---|---|---|
| `library/localfiles/rock-4c-plus_bookworm_kde_r2.output_512.img.xz` | ROCK 4C+ Debian 12 bookworm KDE 系统镜像（1.4 GB），要刷卡时 `xz -dk` 解压 | Radxa 官方下载，见 [home 指南](guides/HOME_HARDWARE_AND_EXPERIMENT_GUIDE.md) |
| `library/localfiles/home_硬件连接与程序实验复现指南.md` | home 复现指南 v1.2.1 的导出版（链接改为绝对地址） | 仓库 tag `v1.2.1` 的 `docs/guides/HOME_HARDWARE_AND_EXPERIMENT_GUIDE.md` |
| `library/localfiles/assignment5/camera01-20261209-202929-28e833-night-hand-19khz.mp4` 和同名 `.json` | A5 夜间手测片段（14 MB）和事件记录 | ROCK 硬盘上录像程序保存的 camera01 事件 `20261209-202929-28e833`，从录像目录复制 |
| `library/localfiles/assignment5/slides/` | A5 摄像头部分的两份旧草稿 PDF（28 MB），含别组 Hiding 的页面 | 团队 Figma 演示稿的旧导出，已被 Figma 定稿和 `outcomes/assignment5-presentation-assets/slides/Assignment5.pdf` 取代，不需要重新获得 |
| `library/localfiles/assignment5/video-raw/` | A5 演示录屏原件（`.webm`）和 H.264 剪辑副本，7 个（97 MB） | 2026-12-09 用 Playwright 录的现场页面；剪好的 V1–V4 在 `outcomes/assignment5-presentation-assets/video/`。原件是当天的现场画面，无法按原样重录 |
| `library/localfiles/final-demo-video/reshoot-1212/` | 12 月 12 日补拍的剪辑代理、选帧图和遮盖复核图，9 个（128 MB） | `python3 project-video/scripts/prepare_media.py --only ev-gecko-enclosure-20261212 ev-rack-pan-20261212 reshoot-picks gecko-real-event`，原片在 `localdata/presentation-raw/2026-12/`；输出在 `project-video/public/media/`，再复制过来 |
| `library/localfiles/final-demo-video/gecko-real/` | 11 月 12 日真守宫桌面测试的代理和选帧图，4 个（29 MB） | `prepare_media.py --only gecko-real`，原片是 `localdata/Video_SD5531/recordings/` 里的录像 |
| `library/localfiles/final-demo-video/thermal-pages/` | 热成像实时页和历史回放录屏，2 个（3 MB） | `project-video/scripts/capture_screens.mjs` 录制，再 `prepare_media.py --only thermal-pages`；要能连上现场 Node-RED |
| `library/localfiles/final-demo-video/owner-material-2026-12-12/` | 团队 A5 Figma 演示稿的导出（45 页幻灯片、原图、视频海报帧）和两张改后幻灯片截图，147 个（60 MB） | 从团队的 Figma Slides 文件只读导出，说明见文件夹里的 `figma-a5/INDEX.md` |
| `library/localfiles/final-demo-video/` 下的 `contact-sheet-v1…v5.jpg`、`waveform-*.png`、`pacing-*.txt` | 旧版成片的接触表、音频波形和节奏报告，14 个（31 MB） | 对应的旧版成片已删除；要时从仓库旧提交重新渲染，节奏报告用 `node project-video/pacing.mjs <成片> <报告>` |

## localdata：调研数据和敏感资料

| 路径 | 内容 | 来源 | 备份在哪 |
|---|---|---|---|
| `library/localdata/Video_SD5531/SD5531-Demo/` | 正在使用的录制 Demo：`code/demo-installer` 分支 `demo.py` 的副本 + 4 个双击 `.command`；`recordings`、`.local/wired-lab.json` 是指向同组文件夹的相对软链接 | 分支 `code/demo-installer`（`dfc2147`） | 无 |
| `library/localdata/Video_SD5531/.local/` | 私有网络配置（`wired-lab.json`、摄像头源配置）和 home/school 网络检查记录，8 个 | 本机生成 | 无 |
| `library/localdata/Video_SD5531/recordings/` | 录制程序转存的事件片段与 JSON（2026-11 测试，约 170 个 MP4，可能拍到房间和人物），即 [D015](DECISIONS.md) 的 `Video_SD5531/recordings/` | 录制程序 | 无 |
| `library/localdata/Video_SD5531/recovery/` | 2026-11-05 SD 卡网络修复的备份（含私有 Wi-Fi 配置、rootfs 元数据镜像）和修复脚本 | [恢复实验](../project-camera/experiments/2026-11-05-home-wired-recovery/README.md) | 无 |
| `library/localdata/Video_SD5531/experiments/` | 4 个 2026-10-30 实验原始运行目录中未入库的部分（school 60 秒原片、预览图、含私有参数的脚本和日志） | [实验索引](../project-camera/experiments/README.md) | 无 |
| `library/localdata/presentation-raw/Photos-Videos/` | Assignment 3 实拍装置照片与视频，12 个（3.3 GB），可能拍到同学和校园 | 用户手机 | 无 |
| `library/localdata/presentation-raw/confluence-only/` | 只放在 Confluence 的两段演示视频，其中一段拍到同学 | 剪辑自上一项 | 无 |
| `library/localdata/presentation-raw/2026-12/video-clips-raw/` | 12 月演示片用的手机实拍、录屏和组员片段，17 个（1.3 GB），可能拍到同学、路由器便签和屏幕内容 | 用户手机、本机录屏、组员 | 无 |
| `library/localdata/presentation-raw/2026-12/team-v1/` | 小组早期 V1 视频，1 个（8 MB） | 组员 | 无 |
| `library/localdata/presentation-raw/2026-12/owner-photos/` | 负责人 12 月的机架、硬件和箱内实拍照片及一张控制台截图，7 个，其中一张拍到路由器便签，一张能看清硬盘序列号（另有一份完全相同的副本，原来是 A5 封面的参考图） | 用户手机 | 无 |
| `library/localdata/a5-presentation-recording/` | Assignment 5 现场展示的剪辑录像、转写和剪辑记录，5 个（48 MB），有组员的声音 | 课堂现场录制 | 无 |
| `library/localdata/other-teams/hiding/` | 别的小组（Hiding）的演示录屏、剪辑和截图，6 个（16 MB），不对外发布 | A5 准备时录制 | 无 |

## 只在文件库里的产出

超过 50 MB、没进仓库 `outcomes/` 的产出。

| 路径 | 内容 |
|---|---|
| `library/outcomes/SD5531 Assignment3.pdf` | Assignment 3 小组展示导出 PDF（54 MB） |
| `library/outcomes/assignment5-presentation-assets/slides/Assignment5.pdf` | Assignment 5 小组完整演示稿 PDF（90 MB） |
| `library/outcomes/final-demo-video/gecko-demo-v5.1.mp4` | 演示片定稿 v5.1（62 MB） |
| `library/outcomes/final-demo-video/music/gecko-lab-telemetry-flowmusic.wav` | 演示片背景音乐（58 MB） |
