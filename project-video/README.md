# Team 02 演示视频（Remotion）

SD5531 Team 02 “Gecko Observation System” 的演示片，4 分半到 5 分钟，1920×1080、30 fps。没有旁白，靠英文字幕和画面里的卡片讲清系统怎么用、每个模块做什么、怎么测的。全片用代码生成，改一个字或一个数就能重新渲染。

Remotion 对个人和小团队免费，课程小组在此范围内。

## 怎么用

```sh
cd project-video
npm ci
python3 scripts/prepare_media.py   # 生成代理素材，见 scripts/README.md
npm run studio                     # 在浏览器里预览和拖时间轴
npm run check                      # 类型检查，并核对下面“约定”里能自动查的每一条
npm run stills                     # 每个场景出一张静帧到 tmp/stills/（加 -- --beats 则每个段落一张）
npm run render                     # 渲染成片，响度定到 −16 LUFS
node pacing.mjs <成片.mp4> [报告.txt] # 量成片的节奏：每 15 秒画面变了几次、最短的镜头
```

成片默认写到文件库的 `outcomes/final-demo-video/gecko-demo-v1.mp4`（仓库根目录的 `library/` 链接）。要换位置：`npm run render -- <路径>`；v1.1 到 v5.1 都是这样写到同一文件夹的；2026-12-13 起那里只留定稿 `gecko-demo-v5.1.mp4`，旧版已删除。

## 改什么去哪里

| 想改 | 文件 |
| --- | --- |
| 字幕和卡片上的字；进度条上的七个栏目；每章的议程（讲哪几部分、哪些是测试） | `copy/copy.json` |
| 每个镜头多长；哪个镜头属于议程里的哪一部分；哪条字幕要卡在哪个镜头开头 | `src/timing.ts`（全片的时长只在这一处；表里一行就是一个镜头）。字幕默认按所属部分的时长自动排开，不用逐条写时间 |
| 图里用到的数字 | `src/facts.ts`，每个数都要能在文件库的 `FACTS.md` 里找到 |
| 图里的标签（系统图节点、管线图等） | `src/labels.ts` |
| 用哪条素材的哪几秒；哪些素材不用、为什么 | `src/media.ts`（不用的写进 `DROPPED`） |
| 音乐和音效：用哪个文件、多大声、从音乐的第几秒开始、剪掉哪几段、冷开场切在哪几拍 | `src/audio.ts`（声音的设置只在这一处；来源和许可见 [AUDIO-CREDITS.md](AUDIO-CREDITS.md)） |
| 颜色、字体、缓动 | `src/theme.ts` |
| 某个场景的画面 | `src/scenes/` 下同名文件 |

## 约定

- 画面里的数字只来自 `FACTS.md`，标了 PENDING 的不上片。
- 真守宫用的是 12 月 12 日白天在饲养箱里的素材（手机实拍 `ev-gecko-enclosure-20261212.mp4`、同一时刻的笔记本录屏 `ev-screen-console-20261212-130638.mp4` 和录像事件 `gecko-real/gecko-enclosure-event-20261212.mp4`），每次出现都标 “Real gecko · enclosure · 12 Dec”。这条事件被录像程序标成不完整（`partial`）：弹窗或录像出现时标 “Marked incomplete: recorder stopped 13:07:30”，任何地方都不能说它是完整的。其余还是替身：手测标 “Hand standing in for the gecko”，玩具守宫标 “Toy gecko, desk test”。
- 不出现密码、令牌、RTSP 地址和 Wi-Fi 密钥。路由器上贴着写有网络名和密钥的便签，拍到它的三条原始片段只用打了码的代理（文件名以 `-masked` 结尾）。`npm run check` 拦住没打码的。
- 别的小组的页面和数据不上片（比如 Hiding）。系统图上只留一个灰色的 “Other teams' flows”；Node-RED 只露出开头几个标签页，左侧列表和后面带组名、人名的标签页不露。`npm run check` 拦住源码和文案里提到 Hiding 的地方。
- 素材可以不用，但要写明：`public/media/index.json` 里的每条素材，要么在 `src/media.ts` 里用到，要么列在同一文件的 `DROPPED` 里并写上原因。`npm run check` 拦住两边都没有的，也拦住两边都有的。
- 不出现中文界面，只有两种情况例外：12 月 12 日录的两页热成像页面（`ev-thermal-live-page.mp4`、`ev-thermal-history-4x.mp4`）整页上片，负责人 12 月 12 日同意，只限这两条；手测镜头里笔记本屏幕上的两个中文小标签做了跟随的柔化。延迟测试那条 11 月 5 日的手机画面缩小放在带日期的框里，小到界面上的字看不清。背景里带中文的东西（比如墙上的告示）靠放大裁掉。
- 照片和 A5 讲稿导出的图放在 `public/media/images/`，文件名不改（讲稿的图以页码开头），用到哪张写进 `src/media.ts` 的 `IMAGES`。讲稿里这些图不能用：第 1、4、45 页的 AI 渲染图；第 12、14、16、22、27、28 页（有别的小组的数据）；第 21 页（露出 Wi-Fi 名）；第 44 页没打码的视频；`42-rock-cooling-2/3`（中文标签）。`npm run check` 按文件名拦住。带中文标签的截图只裁出要看的那一块（`Photo` 的 `crop`），比如历史回放只留热力图。
- 每项测试都按同一个顺序讲：测什么 → 证据画面 → 结果卡片。一个画面只有一个主体：一块主画面、一条字幕、最多一个小标签和一张结果卡片；不放画中画，不放小卡片拼成的格子。唯一并排放两块画面的是端到端的左右对照（左手机、右笔记本录屏），两边按 `src/media.ts` 的 `SYNC` 对在同一时刻，上方的时钟是 ROCK 的时间。证据还没有的，证据位放一张 “SHOT NEEDED” 占位卡（`Needed`），结果卡片照留；不拿不相干的旧素材顶替。现在片里一张占位卡都没有；要故意留一张，得把它的编号写进文件库的补拍清单 `outcomes/final-demo-video/RESHOOT.md`，否则 `npm run check` 报错。
- 画面和字幕说的是同一天：一项测试里有两天的证据时，先放前一天的字幕和它的画面（没有画面就只放结果卡片），再放后一天的。
- 右上角的进度条从概览一直到 Still open，当前栏目是黄绿色。每章开头是一张章节卡：章节名和这一章的议程在同一张上，约 4 秒。
- 素材（`public/media/`）、`node_modules/` 和 `tmp/` 不进 git。素材缺失时对应镜头会显示占位卡，工程照样能渲染。
- 转场只有一种：0.4 s 叠化。冷开场的三次硬切对在音乐重拍上，是唯一的例外。屏幕录像一个镜头里最多一次慢推，不来回缩放。
- 步骤和解释尽量放在一个镜头里讲，不靠多切：“怎么用”的六步是同一条控制台录屏的一个镜头，高亮框从一块滑到下一块，左上角的步骤号和字幕跟着换（步骤从第几帧开始写在 `src/timing.ts` 的 `CONSOLE_STEPS`；少了一步，或哪一步没有自己的字幕，`npm run check` 报错）；Wi-Fi 的现象和推测原因、过热的报警和处理、MongoDB 的前后两个数也各是一个镜头。同一条录屏里可以跳过等待和加载的时间（`Spot` 的 `takes`），页面不换；端到端的左右对照跳时间时两边一起跳，时钟跟着走。
- Wi-Fi 掉线的原因没有确认（FACTS.md 只有现象和修法）。文案里只要提到原因，画面上就要带 “Suspected · not yet confirmed” 标签，`npm run check` 拦住没带的。
- 节奏（冷开场除外）：每个镜头不短于 3.5 秒；任意 15 秒里最多切 3 次（数的是切镜头，镜头里高亮框、字幕、卡片的变化不算）。`src/timing.ts` 的 `BEATS` 里一行就是一个镜头，`npm run check` 按它算，超了会说该加长哪几个镜头、加多少帧；场景文件里不许再用 `Series` / `Sequence` 在一个镜头里偷偷换画面，也由 `npm run check` 拦住。
- 实拍素材按原速播放。镜头比素材区间长时，放慢会重复帧、看起来一卡一卡，所以 `Footage` 直接报错不出片，并说明该把区间加长还是把镜头缩到多少帧。屏幕录像（`Spot`、`Crop`）画面几乎不动，可以放慢。
- 片尾落在音乐自己的收尾上（`src/audio.ts` 的 `endAt`），画面和声音一起用 2 秒淡出。改了时长，`npm run check` 会说差几帧。
- 音乐不能从字幕底下掉下去：现在这首曲子中间两处会淡到没声再重新起，这两段在 `src/audio.ts` 的 `cuts` 里剪掉了，前后在小节线上用两小节叠接。`npm run check` 会读音乐文件，哪里比平常低 12 dB 以上并且超过 1 秒就报错（开头的铺垫和结尾自然收掉的 4 秒除外）。换曲子时清空 `cuts`；新曲子比片子短时会按整段循环，在小节线上用 2 秒叠接。

## 没用的素材（v4 起，dropped in v4）

负责人 12 月 12 日看完 v3.3 后说画面太杂、切得太快，不好用的素材可以不用。下面这些不上片，原因也写在 `src/media.ts` 的 `DROPPED` 里。每项测试仍有自己的证据。v5 把 60 秒缓存那条（`a3-ring-buffer-timeline.mp4`）放回来了，讲预录是怎么来的。

| 素材 | 原来用在哪 | 为什么不用 |
| --- | --- | --- |
| `raw-camera-wiring.mp4`、`raw-undershelf-wiring.mp4`、`raw-router-conduit-masked.mp4`、`raw-ip-camera-mount-masked.mp4` | 硬件一章的四张竖屏小卡片 | 竖屏，只能缩成小卡片拼格子；路由器那条还带遮盖黑块 |
| `ev-handtest-1.mp4`、`ev-handtest-2.mp4`、`ev-toygecko-onsite.mp4`、`ev-hand-onsite.mp4` | 摄像头的预录和误触发测试 | 11 月 5 日手机对着屏幕拍的，糊，界面是中文的早期版本；其中一条还要挡脸 |
| `ev-filtering-20261204.mp4` | 摄像头“怎么检测” | 12 月 4 日手机对着屏幕拍的，界面是中文的早期版本 |
| `a3-toy-gecko-raw.mp4` | 摄像头“怎么检测” | 和带追踪框的那条是同一个场景 |
| `gecko-real/gecko-20261112-*.mp4`（3 条） | v3.2 的真守宫桌面测试 | 已被 12 月 12 日饲养箱里的素材取代 |
| `images/photo-router-disk-apart.jpg`、`images/photo-rack-router-masked.jpg`、`images/photo-console-20261204.png` | 没上过片 | 不属于 Wi-Fi 测试；带遮盖黑块；旧的中文控制台 |
| `ev-screen-console-20261212-130501.mp4` | 没上过片 | 早一点的手测录屏；和手机实拍对得上的是 13:06:38 那条 |
| 机架摇镜 `ev-rack-pan-20261212.mp4` 的大部分 | 硬件一章 | 只留 5.9 秒处的一帧做静帧：摇镜稳的地方只有 1.5 秒，4.3 秒前和 9 秒后画面里有遮盖黑块 |

v4 同时拿掉、现在仍然没有的画面元素：热成像手测上的画中画热力图；进度条下面那行小字；章节之间的系统图转场；过热一段的控制台 50.0 °C 一行。（控制台的切换摄像头、状态条和 All clips 三步，v5 已经放回“怎么用”。）
