# Assignment 5 · Team Opening + Camera Part — Speaker Script (English)

- **Course & Team**: PolyU SD5531 Lab Studies in Systems Design · Team 02
- **Scope**: The team opening (3 slides) and the camera part (cover + 13 slides), Figma "Assignment5" slides 1–17. Opening about 35 s, camera part about 9 minutes. Haolin and Eric follow with the thermal sensor and the shared server, then Yichen with the hardware integration.
- **Version**: 11 Dec, written to be followed by ear: short sentences, one point per slide, technical words explained the first time. Claude drafted it; Gemini checked it for listening clarity. The same text is in each slide's speaker notes in Figma. The 9 Dec version is kept as `speaker-script.v1-2026-12-09.md`.
- **How to read**: `[brackets]` are cues, not read aloud. `→` is the bridge to the next slide. 中文要点 is for you only. About 125 words a minute; slow down on numbers.

## The logic in one line

Goal (what we want) → exploration (what we tested and learned) → the module (how it works inside) → integration (how it works with others) → demos (proof it works) → issues (what went wrong and what is still open).

## Timing

| Part | Slides | Time |
| --- | --- | --- |
| Team opening | Cover, Overview, Contents | ~0:35 (team time) |
| Camera cover | Camera System Overview | 0:00–0:10 |
| **1a** Scope | 01 | 0:10–0:45 |
| **1b** Exploration | 02–03 | 0:45–2:00 |
| **1c** Module | 04–06 | 2:00–4:00 |
| **1d** Integration | 07–08 | 4:00–5:15 |
| **1e** Demos | 09–10 | 5:15–7:00 |
| **1f** Issues | 11–13 | 7:00–9:00 |

---

## Team Opening

### Cover · Team 02 *(~5 s)*
- 中文要点：封面。打招呼，报组名和四位讲者。
- **What to say**:
  Hello everyone, we are Team 02. Kecheng, Haolin, Eric and Yichen will present today.
- **Transition**: → First, what our team does.

### Overview · The Enclosure's Data Backbone *(~20 s)*
- 中文要点：总起。一句话说清我们组做什么：把饲养箱里发生的事记录下来，存在一台共享服务器上，之后谁都能回看。
- **What to say**:
  Our job is the enclosure's data backbone. We record what happens in the gecko enclosure and keep it on one shared server, so anyone can look back later. Cameras and a heat sensor collect the data. A small computer called the ROCK stores it and serves it to every team. And our hardware work mounts and protects all these devices inside the enclosure.
- **Transition**: → Here is how we'll present it.

### Contents *(~10 s)*
- 中文要点：目录。三部分：摄像头、热成像和共享服务器、硬件集成。
- **What to say**:
  We have three parts. I'll start with the camera system. Then Haolin and Eric will present the thermal sensor and the shared server. Finally, Yichen will show the hardware integration.
- **Transition**: → So, part one: the cameras.

---

## Part 1 · Camera System

### Cover · Camera System Overview *(0:00–0:10)*
- 中文要点：摄像头部分的封面，说明按作业 1a–1f 六项来讲。
- **What to say**:
  The question behind the cameras is simple: what does the gecko do when nobody is watching? I'll follow the six assignment items, from scope to open issues.
- **Transition**: → First, the goal.

### 1a · Slide 01 · Camera Scope & Intended Outcomes *(0:10–0:45)*
- 中文要点：目标和边界。守宫一动就自动录，还保留动之前 4 秒；视频存硬盘、事件进数据库、网页能看直播和回放。不做个体识别、不做行为或健康判断。
- **What to say**:
  When the gecko moves, three cameras record it automatically. Each clip also keeps the four seconds before the movement, so we see how it started. The video is saved on the ROCK's hard disk. Motion events and camera status go into MongoDB, our shared database. And a web page, built with Node-RED — the tool that connects all our devices — shows the live view and plays clips back. What we don't do: we don't tell geckos apart, and we don't judge behaviour or health.
- **Transition**: → How did we get here? By testing first.

### 1b · Slide 02 · Hardware, Storage, Network & Platform Choices *(0:45–1:10)*
- 中文要点：平台怎么选的。每项都是试过再定：电脑和存储、网络、软件。
- **What to say**:
  We tested before we chose. For the computer and storage, we compared a ROCK 5C, an SSD and cloud storage, and picked a ROCK 4C+ with a hard disk. Early tests saved video to the memory card; now it goes to the hard disk. For the network, we tried hotspots and the ROCK's own Wi-Fi, and settled on a wired network switch. The software is Node-RED and MongoDB on the ROCK.
- **Transition**: → Then we tested the cameras themselves.

### 1b · Slide 03 · Stream Probe, Latency & Trigger Exploration *(1:10–2:00)*
- 中文要点：最关键的发现：等看到动了再开始录，开头至少丢 0.4 秒，所以像行车记录仪一样一直在内存里留最近 60 秒。下半页是检测算法改了三版。
- **What to say**:
  Each camera sends two video streams: a sharp main stream and a small, low-resolution sub stream. Watching the small one uses under 4 percent of the computing power. The key finding was timing. If we only start recording after we notice the movement, at least the first 0.4 seconds are gone. So the recorder works like a dashcam: it keeps the last 60 seconds in memory, so every clip starts four seconds before the movement. [Point down] Our motion detector improved in three steps. First, any change counted, so shadows caused false clips. Next, we tracked the whole gecko by its colour. Finally, the detector learned the empty background, so it recovers fast when the light changes.
- **Transition**: → That gave us the module you see next.

### 1c · Slide 04 · Module Card: Requirements, Components & Protocols *(2:00–2:35)*
- 中文要点：模块一览：左边是要做到什么，右边是做到多好，下面是组成和通信方式。
- **What to say**:
  Here is the module on one card. On the left, what it must do: use three cameras, record only when the gecko moves, show live view and playback, and save events in the database. On the right, how well: notice movement within about half a second, keep at least four seconds before it, use little computing power, and run without a laptop. At the bottom, each camera runs its own recorder program.
- **Transition**: → Inside each recorder, the two streams have different jobs.

### 1c · Slide 05 · Two Streams, One Event Pipeline *(2:35–3:20)*
- 中文要点：两路视频分工。小的用来看（检测和直播），大的只用来存（切 2 秒小段、内存留 1 分钟）。判定在动，就从动前 4 秒拼到静止 5 秒，存成一个视频加一个数据文件。右边是各类数据去哪。
- **What to say**:
  The small stream is for watching. It feeds the live view, and the detector checks it ten times a second. The sharp stream is only for saving: it is cut into two-second pieces, and the last minute stays in memory. When the detector spots movement, the recorder takes the pieces from four seconds earlier and keeps going until the gecko stays still for five seconds. Then it saves one video and a small data file. [Point right] So: clips on the disk, live view straight to the browser, status and events in the database.
- **Transition**: → But how does it decide the gecko is moving?

### 1c · Slide 06 · Five-Step Motion Pipeline *(3:20–4:00)*
- 中文要点：检测五步：学背景、和背景比、过滤（区域外、大小不对、整幅画面一起变就是灯光）、框住跟踪、整个框动了才录。照片是玩具守宫的测试。
- **What to say**:
  In five steps. One: it learns what the empty enclosure looks like, in about three seconds. Two: it compares every new frame with that picture. Three: it ignores anything outside the area we watch, anything of the wrong size, and sudden changes across a third of the picture — that's the lights, not a gecko. Four: it draws a box around the gecko and follows it. Five: it records only when the whole box moves. These photos are a tabletop test with a toy gecko.
- **Transition**: → Next: how the cameras work with the other modules.

### 1d · Slide 07 · Decoupled Recorder, Proxy & MongoDB Sync *(4:00–4:40)*
- 中文要点：解耦。录像程序自己跑，Node-RED 只负责读、写库、画页面；Node-RED 停了录像照样继续。三台相机走一个地址；每个事件只存一次，失败 30 秒后重试。
- **What to say**:
  The key idea: the recorders don't depend on anything else. Node-RED only reads from them, saves to the database and draws the web page. So if Node-RED stops, recording carries on. All three cameras connect through one Node-RED address, so the web page needs only one link. Each event is saved exactly once. If saving fails, the system tries again after 30 seconds.
- **Transition**: → And this Node-RED is shared by the whole class.

### 1d · Slide 08 · Shared Node-RED Across All Teams *(4:40–5:15)*
- 中文要点：全班共用一个 Node-RED 和一个数据库，以 Hiding 组的加热器为例。最后一句讲界面设计原则。
- **What to say**:
  Every team's programs run on this one Node-RED server, and they all share one database. For example, the Hiding team's heater switch and its history are stored right next to our camera events. For the page design, we follow our team's design guide: colour only shows status, we only ask "are you sure?" when an action can't be undone, and no passwords are shown.
- **Transition**: → Now, the demos.

### 1e · Slide 09 · Demo V2: Motion Trigger & Overnight Test *(5:15–6:20)*
- 中文要点：点视频播放 V2（43 秒，无声）。手代替守宫；片段从手动之前约 5 秒开始；开关灯只在时间轴打标记、不录。下面是空箱一整夜 0 误录，旧规则会录 132 段。
- **What to say**:
  [Click the video to play V2 (43 s); talk over it] We don't have a gecko yet, so my hand plays the gecko. Watch the start: the clip begins about five seconds before the hand moves, so nothing is missed. When the light changes, the camera adjusts, but that only puts a mark on the timeline — no clip. [After the video, point to the bottom] We also left the enclosure empty overnight — almost seven hours, on all three cameras — and got zero false clips. Our old detection rule would have made 132.
- **Transition**: → The other videos show the page, the database and the server.

### 1e · Slide 10 · Demo Videos: Console, MongoDB, Server & Hiding *(6:20–7:00)*
- 中文要点：点 V1 播放开头 15–20 秒，其余三个各一句带过，说周六现场演示。
- **What to say**:
  [Click V1 to play its first 15–20 s, then stop] This is the camera page: start and stop recording, three live views, and playback on a timeline. The other three videos are in our submission. First, new records arriving in the database. Second, the server's temperature, with all teams' flows. Third, the Hiding team's data. We'll show all of this live in Saturday's demo.
- **Transition**: → Running the system for real showed two problems.

### 1f · Slide 11 · Post-Launch Debug 1: ROCK Stability *(7:00–7:35)*
- 中文要点：ROCK 多次死机、105 °C 过热关机。散热片和风扇装上后约 50 °C；网页每分钟更新温度；录像现在开机自启、停了一分钟内自己恢复。死机原因还没找到。
- **What to say**:
  First, the ROCK. It froze several times between December 7th and 9th. On the morning of the 9th, it hit 105 degrees Celsius and shut down. A heatsink and fan fixed the heat; it now runs at about 50 degrees. On the software side, the page updates the temperature every minute. The recorders also start automatically, and come back within a minute if they stop. We still don't know why it froze.
- **Transition**: → The second problem came from the lights.

### 1f · Slide 12 · Post-Launch Debug 2: LED Strip Flicker *(7:35–8:30)*
- 中文要点：频闪的故事。现象：弱光下滚动横条被当成守宫。原因：别组灯带调光其实在每秒开关 1000 次，相机逐行读画面，就拍出条纹。相机自带防闪会过曝，不用。两层修复：我们的检测先竖向平滑（去掉约 97%），灯带改成每秒 19000 次（亮度不变）。
- **What to say**:
  One evening, dark bands rolled across the picture in low light, and the detector thought they were a gecko. They only appeared when another team's LED strip was half bright. [Point to the right panel] Here's why. A dimmed LED actually flashes on and off a thousand times a second. Because the camera reads each frame line by line, those flashes appear as dark bands. The camera's anti-flicker setting removed them, but made the night picture far too bright. So we fixed it in two ways. First, our detector smooths the picture to remove almost all the bands. Second, the LED team raised the strip to 19,000 flashes a second, at the same brightness. The bands are gone.
- **Transition**: → To finish, what is still open.

### 1f · Slide 13 · Open Technical Issues *(8:30–9:00)*
- 中文要点：四个没解决的问题，一句总结，交给 Haolin 和 Eric。
- **What to say**:
  Four things are still open. One: we haven't found why the ROCK freezes, or tested a full restart. Two: the tracking box stays a moment after the gecko leaves. Three: colour is unreliable at night, so tracking should use greyscale. Four: we haven't recorded a real gecko at night. For every result in this talk, there is a test record in our repository. To sum up: the cameras record the gecko's movement on their own, keep the moment before it, and share everything through one server.
- **Transition**: → Next, Haolin and Eric will present the thermal sensor and the shared server. [Hand over]

---

## If time runs short

Cut in this order; each saves about 10–20 seconds.

1. Slide 10: skip the V1 clip and just name the videos.
2. Slide 02: say only "We tested before we chose" and the final choices.
3. Slide 03: name the three detector steps without explaining them.
4. Slide 06: skip step two and the photo sentence.
5. Slide 09: play only the first 25 seconds of V2.
