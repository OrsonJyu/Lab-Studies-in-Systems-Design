# Team 02 演示视频（Remotion）

SD5531 Team 02 “Gecko Observation System” 的演示片，约 5 分钟，1920×1080、30 fps。没有旁白，靠英文字幕和画面里的卡片讲清系统怎么用、每个模块做什么、怎么测的。全片用代码生成，改一个字或一个数就能重新渲染。

Remotion 对个人和小团队免费，课程小组在此范围内。

## 怎么用

```sh
cd project-video
npm ci
python3 scripts/prepare_media.py   # 生成代理素材，见 scripts/README.md
npm run studio                     # 在浏览器里预览和拖时间轴
npm run check                      # 类型检查，并核对总时长和每条字幕的停留时间
npm run stills                     # 每个场景出一张静帧到 tmp/stills/（加 -- --beats 则每个段落一张）
npm run render                     # 渲染成片，响度定到 −16 LUFS
```

成片默认写到文件库的 `outcomes/final-demo-video/gecko-demo-v1.mp4`（仓库根目录的 `library/` 链接）。要换位置：`npm run render -- <路径>`；v1.1 就是这样写到同一文件夹的 `gecko-demo-v1.1.mp4`。

## 改什么去哪里

| 想改 | 文件 |
| --- | --- |
| 字幕和卡片上的字 | `copy/copy.json` |
| 每段多长、字幕什么时候出 | `src/timing.ts`（全片的时长只在这一处） |
| 图里用到的数字 | `src/facts.ts`，每个数都要能在文件库的 `FACTS.md` 里找到 |
| 图里的标签（系统图节点、管线图等） | `src/labels.ts` |
| 用哪条素材的哪几秒 | `src/media.ts` |
| 音乐和音效：用哪个文件、多大声、从音乐的第几秒开始、冷开场切在哪几拍 | `src/audio.ts`（声音的设置只在这一处；来源和许可见 [AUDIO-CREDITS.md](AUDIO-CREDITS.md)） |
| 颜色、字体、缓动 | `src/theme.ts` |
| 某个场景的画面 | `src/scenes/` 下同名文件 |

## 约定

- 画面里的数字只来自 `FACTS.md`，标了 PENDING 的不上片。
- 没有真守宫镜头：手测标 “Hand standing in for the gecko”，桌面测试标 “Toy gecko, desk test”。
- 不出现密码、令牌、RTSP 地址和 Wi-Fi 密钥。路由器上贴着写有网络名和密钥的便签，所以所有拍到路由器顶面的片段都不用（`src/media.ts` 开头列了具体区间）。
- 不出现中文界面。热成像页面的控件是中文，目前只裁出热力图本身；手测镜头里笔记本屏幕上的两个中文小标签做了跟随的柔化。
- 还没拍到的镜头不拿旧素材顶替：对应位置放一张 “SHOT NEEDED” 占位卡，时长照留。补拍清单在文件库的 `outcomes/final-demo-video/RESHOOT.md`。
- 素材（`public/media/`）、`node_modules/` 和 `tmp/` 不进 git。素材缺失时对应镜头会显示占位卡，工程照样能渲染。
- 章节之间只用一种转场（系统图推进到下一个模块）；章节内只用 0.4 s 叠化或硬切。
- 片尾落在音乐自己的收尾上（`src/audio.ts` 的 `endAt`），画面和声音一起用 2 秒淡出。改了时长，`npm run check` 会说差几帧。音乐比片子短时会按整段循环，在小节线上用 2 秒叠接。
