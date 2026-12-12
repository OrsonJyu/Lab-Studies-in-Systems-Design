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
```

成片默认写到文件库的 `outcomes/final-demo-video/gecko-demo-v1.mp4`（仓库根目录的 `library/` 链接）。要换位置：`npm run render -- <路径>`；v1.1 到 v3.3 就是这样写到同一文件夹的，比如 `gecko-demo-v3.3.mp4`。

## 改什么去哪里

| 想改 | 文件 |
| --- | --- |
| 字幕和卡片上的字；进度条上的七个栏目；每章的议程（讲哪几部分、哪些是测试） | `copy/copy.json` |
| 每段多长；哪一段属于议程里的哪一部分；哪条字幕要卡在哪一段开头 | `src/timing.ts`（全片的时长只在这一处）。字幕默认按所属部分的时长自动排开，不用逐条写时间 |
| 图里用到的数字 | `src/facts.ts`，每个数都要能在文件库的 `FACTS.md` 里找到 |
| 图里的标签（系统图节点、管线图等） | `src/labels.ts` |
| 用哪条素材的哪几秒 | `src/media.ts` |
| 音乐和音效：用哪个文件、多大声、从音乐的第几秒开始、剪掉哪几段、冷开场切在哪几拍 | `src/audio.ts`（声音的设置只在这一处；来源和许可见 [AUDIO-CREDITS.md](AUDIO-CREDITS.md)） |
| 颜色、字体、缓动 | `src/theme.ts` |
| 某个场景的画面 | `src/scenes/` 下同名文件 |

## 约定

- 画面里的数字只来自 `FACTS.md`，标了 PENDING 的不上片。
- 真守宫用的是 12 月 12 日白天在饲养箱里的素材（手机实拍 `ev-gecko-enclosure-20261212.mp4` 和录像事件 `gecko-real/gecko-enclosure-event-20261212.mp4`），每次出现都标 “Real gecko · enclosure · 12 Dec”。这条事件被录像程序标成不完整（`partial`）：弹窗或录像出现时标 “Marked incomplete: recorder stopped 13:07:30”，任何地方都不能说它是完整的。其余还是替身：手测标 “Hand standing in for the gecko”，玩具守宫标 “Toy gecko, desk test”。
- 不出现密码、令牌、RTSP 地址和 Wi-Fi 密钥。路由器上贴着写有网络名和密钥的便签，拍到它的三条原始片段只用打了码的代理（文件名以 `-masked` 结尾）。`npm run check` 拦住没打码的。
- 别的小组的页面和数据不上片（比如 Hiding）。系统图上只留一个灰色的 “Other teams' flows”；Node-RED 只露出开头几个标签页，左侧列表和后面带组名、人名的标签页不露。`npm run check` 拦住源码和文案里提到 Hiding 的地方。
- 文件库 `Video clips raw/` 里的每条原始片段都至少用一次。`npm run check` 拦住漏用的。
- 不出现中文界面，只有三种情况例外：12 月 12 日录的两页热成像页面（`ev-thermal-live-page.mp4`、`ev-thermal-history-4x.mp4`）整页上片，负责人 12 月 12 日同意，只限这两条；手测镜头里笔记本屏幕上的两个中文小标签做了跟随的柔化；11 月 5 日和 12 月 4 日手机拍的早期版本画面是测试证据，缩小放在带日期（比如 “5 Nov, early build”）的框里，小到界面上的字看不清。背景里带中文的东西（比如墙上的告示）靠放大裁掉。
- 照片和 A5 讲稿导出的图放在 `public/media/images/`，文件名不改（讲稿的图以页码开头），用到哪张写进 `src/media.ts` 的 `IMAGES`。讲稿里这些图不能用：第 1、4、45 页的 AI 渲染图；第 12、14、16、22、27、28 页（有别的小组的数据）；第 21 页（露出 Wi-Fi 名）；第 44 页没打码的视频；`42-rock-cooling-2/3`（中文标签）。`npm run check` 按文件名拦住。带中文标签的截图只裁出要看的那一块（`Photo` 的 `crop`），比如历史回放只留热力图。
- 每项测试都按同一个顺序讲：测什么 → 证据画面 → 结果卡片。证据还没有的，证据位放一张 “SHOT NEEDED” 占位卡（`Needed`），结果卡片照留；不拿不相干的旧素材顶替。现在片里一张占位卡都没有；要故意留一张，得把它的编号写进文件库的补拍清单 `outcomes/final-demo-video/RESHOOT.md`，否则 `npm run check` 报错。
- 画面和字幕说的是同一天：一项测试里有两天的证据时，先放前一天的字幕和它的画面（没有画面就只放结果卡片），再放后一天的。
- 右上角的进度条从概览一直到 Still open，当前栏目是黄绿色，下面一行小字是当前这一部分（比如 “Test 3 / 6 · LED flicker”）。每章在转场之后先放一张议程卡。
- 素材（`public/media/`）、`node_modules/` 和 `tmp/` 不进 git。素材缺失时对应镜头会显示占位卡，工程照样能渲染。
- 章节之间只用一种转场（系统图推进到下一个模块）；章节内只用 0.4 s 叠化或硬切。
- 片尾落在音乐自己的收尾上（`src/audio.ts` 的 `endAt`），画面和声音一起用 2 秒淡出。改了时长，`npm run check` 会说差几帧。
- 音乐不能从字幕底下掉下去：现在这首曲子中间两处会淡到没声再重新起，这两段在 `src/audio.ts` 的 `cuts` 里剪掉了，前后在小节线上用两小节叠接。`npm run check` 会读音乐文件，哪里比平常低 12 dB 以上并且超过 1 秒就报错（开头的铺垫和结尾自然收掉的 4 秒除外）。换曲子时清空 `cuts`；新曲子比片子短时会按整段循环，在小节线上用 2 秒叠接。
