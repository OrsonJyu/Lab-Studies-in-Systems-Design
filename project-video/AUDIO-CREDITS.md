# 声音来源

片里的音乐和音效都不进 git（`public/media/` 被忽略）。换电脑渲染时按下表把文件放回原位；用哪个文件、多大声，都在 `src/audio.ts`。

## 音乐

| 用在哪 | 文件 | 来源 | 作者 | 许可 |
| --- | --- | --- | --- | --- |
| 全片背景音乐 | `public/media/gecko-lab-telemetry.wav` | Google Flow Music (Lyria)，曲名 “Gecko Lab Telemetry” | 小组自己生成 | Generated with Google Flow Music (Lyria) by the team, 11 Dec 2026; Google claims no ownership of generated content; used in a non-commercial course video. |

原文件在文件库 `outcomes/final-demo-video/music/gecko-lab-telemetry-flowmusic.wav`。它在 303.5 秒自然收尾后又从头响了 6 秒（生成时的毛病），所以片里用的是截到 303.5 秒的副本，做法写在 `src/audio.ts` 开头。

曲子中间还有两处淡到没声再重新起（文件第 111–115 秒和第 205–213 秒，后一处还夹着 0.2 秒的断音）。v2 起这两段被剪掉，前后在小节线上用两小节叠接，位置写在 `src/audio.ts` 的 `cuts`。

## 音效

| 用在哪 | 文件（`public/media/sfx/`） | 网站和页面 | 作者 | 许可 | 为什么选它 |
| --- | --- | --- | --- | --- | --- |
| 五张章节卡出现时 | `mixkit-air-woosh-1489.wav` | Mixkit，“Air woosh”：<https://mixkit.co/free-sound-effects/whoosh/>，文件 <https://assets.mixkit.co/active_storage/sfx/1489/1489.wav> | Mixkit（页面不写个人作者） | [Mixkit Sound Effects Free License](https://mixkit.co/license/#sfxFree) | Mixkit whoosh 分类的第一条；1.5 秒，4 kHz 以上几乎没有能量，够软。Mixkit 不显示评分和下载量。 |
| “怎么用”里高亮框落到新的一块时；端到端里出现 “Motion detected” 时 | `kenney-click_001.ogg` | Kenney，“Interface Sounds” 1.0：<https://kenney.nl/assets/interface-sounds>，包内 `click_001.ogg` | Kenney (www.kenney.nl) | CC0 1.0 | 包里几个 click 中实测高频最少、最短的一个。Kenney 不显示评分。 |
| 端到端一章里 sha256 逐字出现时 | `kenney-tick_001.ogg` | 同上，包内 `tick_001.ogg` | Kenney | CC0 1.0 | 包里几个 tick 中最轻的一个。 |
| MATCH 变绿时，只响一次 | `kenney-confirmation_001.ogg` | 同上，包内 `confirmation_001.ogg` | Kenney | CC0 1.0 | 包里几个 confirmation 中最干净、尾音最短的一个。 |

冷开场只有音乐，没有音效。每个音效的峰值都压在音乐之下（−18 到 −25 dBFS，音乐定在 −16 LUFS），`npm run check` 会拦住调高过头的情况。

## 没用上的网站

- **Pixabay**：最先找的是它，看中 Universfield 的 “Thin Swoosh”（约 32 万次播放、4.3 万次下载，<https://pixabay.com/sound-effects/film-special-effects-thin-swoosh-352756/>）。下载按钮卡在人机验证上，没有绕过，改用下一个网站。
- **Freesound**：下载要登录，按规则跳过。
