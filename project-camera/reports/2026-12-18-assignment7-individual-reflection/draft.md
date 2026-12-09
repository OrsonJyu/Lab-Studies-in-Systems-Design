---
id: report-2026-12-18-assignment7-draft
type: report
date: 2026-12-09
status: complete draft with the owner's answers; Confluence links pending
aliases: [Assignment 7, individual reflection, 个人反思初稿]
related: [report-2026-12-18-assignment7-facts]
---

# Assignment 7 · Individual reflection — ZHU Kecheng, Team 02 (draft)

Facts behind each sentence are in [facts.md](facts.md); the owner's own statements are in its section 7. `[LINK: …]` marks a Confluence link to fill in. Word count, placeholder list and questions are at the end and are not part of the reflection.

---

## Contribution

My part of Team 02 was the IP camera module and running it on the shared ROCK 4C+ server that the other teams also use. I see myself as one of the main contributors to the team's direction: early on I worked on refining the project brief, and I chose to take the most complex part, the camera algorithm and application.

**Independently**, I built the camera recorder with AI coding agents and tested it in small steps. On 30 October I saved the first 60-second clip on the ROCK; by 9 December three cameras were recording on their own. Our latency test showed that starting to record after a trigger loses at least 0.4 s, so the recorder keeps a rolling buffer and every clip starts four seconds before the gecko moves. The trigger went through three versions: plain frame difference, which recorded shadows and hands; a tracker that records only when the gecko itself moves; and background learning that recovers 3–4 s after lights-on or dawn. In an unattended night of 6 h 46 min with an empty enclosure, the three cameras saved no false clips, where the old rule would have fired 132 times. [LINK: A3 individual page pageId=318019639] [LINK: A6 IP camera page]

I wrote the one-command deployment that installs the recorders on the ROCK, keeps clips on the hard disk, and writes events, live status and board temperature into MongoDB, with a Node-RED console for live view, start/stop and playback. [LINK: A6 server and deployment page]

I also set up my own GitHub repository under a common project standard. Each of the 21 camera tests has its own dated record with method, result, limits and file checksums, so every number we presented can be traced. [LINK: A6 development process page]

**Interdependently**, the camera depends on the server and the server is shared. Haolin Yang installed the server stack (Docker, Node-RED and MongoDB on the ROCK) and ran its backups, monitoring and restore tests; as Haolin's server report puts it, I own camera recording and its restart checks. Haolin and Eric James Liu worked on the thermal camera, and Yichen Zhang handled wiring, cable routing and hardware accessories as well as communication between teams. [LINK: team thermal report pageId=318020838] Assignment 5 asked every team to put its flows on one Node-RED and work with Team02, so our board became the meeting point. My part of the server was debugging Node-RED and the database and helping each team connect and get its data in. On 9 December I added a heater master switch and a history page to the Hiding team's tab, changing only their tab and checking afterwards that no other team's nodes had changed. [LINK: Hiding integration page]

## Collaborative experience

Inside the team, I set up the rules for managing our GitHub repository. Across teams, I helped set up shared design guidelines and communication guidelines, and I wrote deployment scripts that back up all flows first and touch only one team's tab. Most cross-team work stayed at the interface level: agreeing on routes, database collections and pages, while each team kept its own firmware and UI.

A good example was the lighting team, Team 07. On the evening of 9 December, rolling horizontal bands on camera01 in the dark were being recorded as a moving gecko. The bands appeared only at mid brightness, which pointed to the PWM dimming of Team 07's LED strip. We caught the problem in time, discussed it together and agreed a solution: Team 07 raised their PWM frequency from 1 kHz to 19 kHz, and we improved the camera algorithm with a smoothing step that removes about 97% of the bands before detection, so flicker no longer affects it. The problem was solved.

A difficult experience was reacting to change. The course schedule and the constantly changing tasks added difficulty, and I managed the brief and my time less well than I should have, so we reacted more slowly to problems and changes. Problems also came from the shared board: from 6 to 9 December some classmates could not reach Node-RED, the ROCK hung three times on 7–8 December, and on 9 December it shut down at 105 °C in the morning and hung again in the evening. With every team's data on one board, one fault stopped everyone. Haolin Yang documented the outages and set up monitoring and backups; I added per-minute temperature logging to MongoDB. In the end almost all of the problems were solved, and we finished the project together through everyone's effort.

Next time I would manage the brief and my time more carefully, so that the team can respond sooner.

My previous team project was an electric vendor van, a physical product. This project was mostly software and systems work shared with other teams, so working across teams was part of the job.

## Lessons learned

I studied Industrial Design, so this project took me from product design into embedded hardware, video processing, servers and databases.

My biggest growth was learning to keep a global view and a sense of leadership while still finishing the details of my own work. Debugging the database and Node-RED, and helping every team upload its data successfully, are examples. I did not have that big-picture awareness before.

I also did a lot of "vibe coding" with AI agents, and I think this is a very important skill right now. Setting up my own GitHub repository made that workflow smoother and let me turn many of my ideas into deployed code.

---

## Word count

Counted on the three sections above (from "## Contribution" to the end of "Lessons learned"), headings included. Final count on 9 Dec after the owner's third batch of answers.

- With the six `[LINK: …]` markers removed: **890 words** (Contribution 423, Collaborative experience 355, Lessons learned 112).
- With the markers as written: **920 words**.

When the markers become linked page titles, keep the total under 1000. If it goes over, cut from the Contribution test details first (the trigger versions and the overnight numbers are also on the A6 IP camera page).

## Placeholders

Only link placeholders remain (www.designandmake.org pages only):

1. `[LINK: A3 individual page pageId=318019639]` — exists.
2. `[LINK: A6 IP camera page]` — being drafted; Confluence page expected around 14 Dec.
3. `[LINK: A6 server and deployment page]` — being drafted; Confluence page expected around 14 Dec.
4. `[LINK: A6 development process page]` — not known whether A6 has a separate page; otherwise drop it or point it at the A6 IP camera page.
5. `[LINK: team thermal report pageId=318020838]` — exists (19 Nov); or replace with the A6 server page.
6. `[LINK: Hiding integration page]` — not known whether a Confluence page exists; could be a section of the A6 server page.

## Questions for the owner

All answered (three batches on 9 Dec): contribution, growth, AI agents and what to change (batch 1); repository rules, shared guidelines and the Team 07 example (batch 2); server set-up, teammates, and previous studies and projects (batch 3). The difficult experience uses your batch 1 answer on the brief, time and changing tasks. The two lessons in the first draft that came from how the repository was run were removed, because you did not state them; they are in the Git history if you want them back.

Optional: after the 11 Dec presentation and the 12 Dec demo, add anything from them (feedback, a demo problem) only if it fits within the word limit.
