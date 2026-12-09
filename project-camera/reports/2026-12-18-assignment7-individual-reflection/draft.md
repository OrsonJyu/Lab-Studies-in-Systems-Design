---
id: report-2026-12-18-assignment7-draft
type: report
date: 2026-12-09
status: first draft for the owner to rewrite
aliases: [Assignment 7, individual reflection, 个人反思初稿]
related: [report-2026-12-18-assignment7-facts]
---

# Assignment 7 · Individual reflection — ZHU Kecheng, Team 02 (first draft)

Facts behind each sentence are in [facts.md](facts.md). `[OWNER: …]` marks something only you can write; `[LINK: …]` marks a Confluence link to fill in. Word count, placeholder list and questions are at the end and are not part of the reflection.

---

## Contribution

My part of Team 02 was the IP camera module and running it on the shared ROCK 4C+ server that the other teams also use. I see myself as one of the main contributors to the team's direction: early on I worked on refining the project brief, and I chose to take the most complex part, the camera algorithm and application.

**Independently**, I built the camera recorder with AI coding agents and tested it in small steps. On 30 October I saved the first 60-second clip on the ROCK; by 9 December three cameras were recording on their own. Our latency test showed that starting to record after a trigger loses at least 0.4 s, so the recorder keeps a rolling buffer and every clip starts four seconds before the gecko moves. The trigger went through three versions: plain frame difference, which recorded shadows and hands; a tracker that records only when the gecko itself moves; and background learning that recovers 3–4 s after lights-on or dawn. In an unattended night of 6 h 46 min with an empty enclosure, the three cameras saved no false clips, where the old rule would have fired 132 times. [LINK: A3 individual page pageId=318019639] [LINK: A6 IP camera page]

I wrote the one-command deployment that installs the recorders on the ROCK, keeps clips on the hard disk, and writes events, live status and board temperature into MongoDB, with a Node-RED console for live view, start/stop and playback. [OWNER: confirm which parts of the shared server (Docker, Node-RED, MongoDB) you installed yourself.] [LINK: A6 server and deployment page]

I also set up my own GitHub repository under a common project standard. Each of the 21 camera tests has its own dated record with method, result, limits and file checksums, so every number we presented can be traced. [LINK: A6 development process page]

**Interdependently**, the camera depends on the server and the server is shared. YANG Haolin worked on the thermal camera module and ran the server's backups, monitoring and restore tests; as YANG Haolin's server report puts it, I own camera recording and its restart checks. [LINK: team thermal report pageId=318020838] [OWNER: name the other teammates and their parts, including wiring and vivarium.] Assignment 5 asked every team to put its flows on one Node-RED and work with Team02, so our board became the meeting point. I debugged the database and Node-RED and helped every team get its data in. On 9 December I added a heater master switch and a history page to the Hiding team's tab, changing only their tab and checking afterwards that no other team's nodes had changed. [LINK: Hiding integration page]

## Collaborative experience

The course schedule and the constantly changing tasks made the work harder. In the end almost all of the problems were solved, and we finished the project together through everyone's effort.

A good example came on the evening of 9 December. In the dark, rolling horizontal bands on camera01 were being recorded as a moving gecko. The bands appeared only at mid brightness, which pointed to Team 07's LED strip, dimmed by 1 kHz PWM. I added a smoothing step that removes about 97% of the bands before detection, and Team 07 raised their PWM to 19 kHz with the same duty cycle, so the light looks the same and the picture no longer flickers. Each team fixed its own side the same evening. [OWNER: how you reached Team 07 and how they responded.]

A harder period was 6–9 December. Some classmates could not reach Node-RED, the ROCK hung three times on 7–8 December and again on 9 December, and that morning the CPU reached 105 °C and shut down. With every team's data on one board, one fault stopped everyone. YANG Haolin documented the outages and set up monitoring and backups; I added per-minute temperature logging to MongoDB. [OWNER: a difficult experience between people, not only machines, and how you handled it.]

To make collaboration easier I wrote a front-end design guide for every team's Dashboard page, and deployment scripts that back up all flows first and touch only one team's tab. Most cross-team work stayed at the interface level: agreeing on routes, database collections and pages, while each team kept its own firmware and UI.

My own weakness was that I managed the brief and my time less well than I should have, so we reacted more slowly to problems and changes during the project. Next time I would manage both more carefully, so that the team can respond sooner.

[OWNER: how this compares with your previous team projects, and why it was different.]

## Lessons learned

[OWNER: how this project relates to your previous studies and projects.]

My biggest growth was learning to keep a global view and a sense of leadership while still finishing the details of my own work. Debugging the database and Node-RED, and helping every team upload its data successfully, are examples. I did not have that big-picture awareness before.

I also did a lot of "vibe coding" with AI agents, and I think this is a very important skill right now. Setting up my own GitHub repository made that workflow smoother and let me turn many of my ideas into deployed code.

---

## Word count

Counted on the three sections above (from "## Contribution" to the end of "Lessons learned"), headings included. Updated 9 Dec after the owner's first batch of answers.

- With every `[OWNER: …]` and `[LINK: …]` marker removed: **769 words** (Contribution 387, Collaborative experience 290, Lessons learned 92).
- With the markers as written: **874 words**.

That leaves about 230 words for the six remaining owner answers before the 1000-word limit. If they run longer, cut from the Contribution test details first (the trigger versions and the overnight numbers are also on the A6 IP camera page).

## Placeholders

**Links** (www.designandmake.org pages only):

1. `[LINK: A3 individual page pageId=318019639]` — exists.
2. `[LINK: A6 IP camera page]` — being drafted; Confluence page expected around 14 Dec.
3. `[LINK: A6 server and deployment page]` — being drafted; Confluence page expected around 14 Dec.
4. `[LINK: A6 development process page]` — not known whether A6 has a separate page; otherwise drop it or point it at the A6 IP camera page.
5. `[LINK: team thermal report pageId=318020838]` — exists (19 Nov); or replace with the A6 server page.
6. `[LINK: Hiding integration page]` — not known whether a Confluence page exists; could be a section of the A6 server page.

**Owner text still open:**

1. Contribution — which parts of the shared server (Docker, Node-RED, MongoDB) you installed yourself.
2. Contribution — the other teammates' names and parts, including wiring and vivarium.
3. Collaborative — how you reached Team 07 and how they responded (good example).
4. Collaborative — a difficult experience between people, and how you handled it.
5. Collaborative — comparison with previous team projects, and why this one was different.
6. Lessons — how this project relates to your previous studies and projects.

## Questions for the owner

Answered on 9 Dec (batch 1): growth, main contribution to the team's direction, AI agents, and what to change. The two lessons in the first draft that came from how the repository was run were removed, because you did not state them; they are in the Git history if you want them back.

Still open:

1. **Server set-up.** Who installed Docker, Node-RED and MongoDB on the ROCK? The draft says only that you debugged the database and Node-RED and helped every team get its data in.
2. **Teammates.** What are the other teammates' names, and who did the thermal camera, wiring and vivarium/placement work? Only YANG Haolin is named in the repository (as the author of the 8 Dec server report; the GitHub account `Myt3ra` / `1nsight64` that committed it is assumed to be the same person).
3. **Good example.** Is Team 07's flicker fix the good example you want? How did you contact Team 07, and how did they respond?
4. **Difficult example.** What was a difficult experience with people (not the hardware), and what did you do about it? Did the Hiding team ask for the heater switch and history page, or did you offer, and how did it go?
5. **Previous experience.** Which previous studies or team projects do you want to compare with, and why was this one different?
6. **Assignment 5.** After the 11 Dec presentation and the 12 Dec demo, is there anything from them (feedback, a demo problem) worth adding?
