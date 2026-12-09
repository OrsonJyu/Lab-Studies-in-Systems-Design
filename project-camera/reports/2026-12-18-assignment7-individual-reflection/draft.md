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

My part of Team 02 was the IP camera module and running it on the shared ROCK 4C+ server that the other teams also use.

**Independently**, I built the camera recorder and tested it in small steps. On 30 October I saved the first 60-second clip on the ROCK; by 9 December three cameras were recording on their own. Our latency test showed that starting to record after a trigger loses at least 0.4 s, so the recorder keeps a rolling buffer and every clip starts four seconds before the gecko moves. The trigger went through three versions: plain frame difference, which recorded shadows and hands; a tracker that records only when the gecko itself moves; and background learning that recovers 3–4 s after lights-on or dawn. In an unattended night of 6 h 46 min with an empty enclosure, the three cameras saved no false clips, where the old rule would have fired 132 times. [LINK: A3 individual page pageId=318019639] [LINK: A6 IP camera page]

I wrote the one-command deployment that installs the recorders on the ROCK, keeps clips on the hard disk, and writes events, live status and board temperature into MongoDB, with a Node-RED console for live view, start/stop and playback. [OWNER: confirm which parts of the shared server (Docker, Node-RED, MongoDB) you installed yourself.] [LINK: A6 server and deployment page]

I also set up our repository under a common project standard. Each of the 21 camera tests has its own dated record with method, result, limits and file checksums, so every number we presented can be traced. [LINK: A6 development process page]

**Interdependently**, the camera depends on the server and the server is shared. YANG Haolin worked on the thermal camera module and ran the server's backups, monitoring and restore tests; as YANG Haolin's server report puts it, I own camera recording and its restart checks. [LINK: team thermal report pageId=318020838] [OWNER: name the wiring and vivarium teammates and their parts.] Assignment 5 asked every team to put its flows on one Node-RED and work with Team02, so our board became the meeting point. On 9 December I added a heater master switch and a history page to the Hiding team's tab, changing only their tab and checking afterwards that no other team's nodes had changed. [LINK: Hiding integration page]

## Collaborative experience

[OWNER: one or two sentences on what working with your teammates was like.]

A good example came on the evening of 9 December. In the dark, rolling horizontal bands on camera01 were being recorded as a moving gecko. The bands appeared only at mid brightness, which pointed to Team 07's LED strip, dimmed by 1 kHz PWM. I added a smoothing step that removes about 97% of the bands before detection, and Team 07 raised their PWM to 19 kHz with the same duty cycle, so the light looks the same and the picture no longer flickers. Each team fixed its own side the same evening. [OWNER: how you reached Team 07 and how they responded.]

A harder period was 6–9 December. Some classmates could not reach Node-RED, the ROCK hung three times on 7–8 December and again on 9 December, and that morning the CPU reached 105 °C and shut down. With every team's data on one board, one fault stopped everyone. YANG Haolin documented the outages and set up monitoring and backups; I added per-minute temperature logging to MongoDB. [OWNER: the bad experience between people, not only machines, and how you handled it.]

To make collaboration easier I wrote a front-end design guide for every team's Dashboard page, and deployment scripts that back up all flows first and touch only one team's tab. [OWNER: results — who used the guide or scripts, and any feedback.] [OWNER: what you would do next time in a similar situation.]

Most of the cross-team work was at the interface level: agreeing on routes, database collections and pages, while each team kept its own firmware and UI. [OWNER: confirm this, and say where collaboration went deeper.]

[OWNER: how this compares with your previous team projects, and why it was different.] [OWNER: what you will do better next time.]

## Lessons learned

[OWNER: how this project relates to your previous studies and projects.]

The main lesson was to keep what I had tested apart from what I assumed. A link light or one clean reboot did not prove the board would recover, and one quiet night without a gecko does not prove that night recording works. Writing each test down with its limits kept our list of open issues honest: recorders still do not restart by themselves after a reboot, the cause of the hangs is unknown, and the board needs a heatsink.

The second lesson came once other teams depended on our board. Every change then had to be backed up, kept to its own scope and checked afterwards, and the board needed temperature and load logging so that problems show up early.

[OWNER: your biggest growth during the project, in your own words.]

[OWNER: what you gained that will be valuable for your future.]

---

## Word count

Counted on the three sections above (from "## Contribution" to the end of "Lessons learned"), headings included:

- With every `[OWNER: …]` and `[LINK: …]` marker removed: **670 words** (Contribution 331, Collaborative experience 216, Lessons learned 123).
- With the markers as written: **848 words**.

That leaves about 330 words for your own sentences before the 1000-word limit. If your answers run longer, cut from the Contribution test details first.

## Placeholders

**Links** (www.designandmake.org pages only):

1. `[LINK: A3 individual page pageId=318019639]` — exists.
2. `[LINK: A6 IP camera page]` — not created yet.
3. `[LINK: A6 server and deployment page]` — not created yet; name depends on how the A6 pages are split.
4. `[LINK: A6 development process page]` — not created yet; for the repository and test records.
5. `[LINK: team thermal report pageId=318020838]` — exists (19 Nov); or replace with the A6 thermal/server page.
6. `[LINK: Hiding integration page]` — not known whether a Confluence page exists; could be a section of the A6 server page or the Hiding team's own page.

**Owner text:**

1. Contribution — which parts of the shared server you installed yourself.
2. Contribution — wiring and vivarium teammates and their parts.
3. Collaborative — overall experience with teammates.
4. Collaborative — how you reached Team 07 and how they responded.
5. Collaborative — the bad experience between people, and how you handled it.
6. Collaborative — results of the guides and scripts.
7. Collaborative — what you would do next time in a similar situation.
8. Collaborative — depth of collaboration.
9. Collaborative — comparison with previous team projects, and why it differed.
10. Collaborative — what you will do better next time.
11. Lessons — relation to previous studies and projects.
12. Lessons — biggest growth.
13. Lessons — what you gained for the future.

## Questions for the owner

1. **Server set-up.** Who installed Docker, Node-RED and MongoDB on the ROCK? The task says you deployed the shared server, but the repository does not record it, the A5 brief lists the "server framework" as the teammates' part, and YANG Haolin's notes record the MongoDB move to the external disk on 3 Dec. Which sentence is fair to both of you?
2. **Teammates.** What are the names of the other teammates, and who did the thermal camera, wiring and vivarium/placement work? Only YANG Haolin is named in the repository (as the author of the 8 Dec server report; the GitHub account `Myt3ra` / `1nsight64` that committed it is assumed to be the same person).
3. **Overall.** What was working with your teammates like? One or two plain sentences.
4. **Good and bad.** Is Team 07's flicker fix the good example you want? What was a bad or difficult experience with people (not the hardware), and what did you do about it?
5. **Team 07.** How did you contact Team 07 about the LED strip, and how did they respond?
6. **Hiding team.** Did the Hiding team ask for the heater switch and history page, or did you offer? Did they use it, and what did they say?
7. **Improving collaboration.** Did other teams use the integration proposal, the front-end design guide or the sensor onboarding guide? Any result you can point to?
8. **Depth.** Was most cross-team work at the interface level, or did you debug or design anything together with another team?
9. **Previous experience.** Which previous studies or team projects do you want to compare with, and why was this one different?
10. **Growth and gains.** What was your biggest growth, and what will you take into your future study or work?
11. **Next time.** What would you change, both in a similar situation and in general?
12. **Your lessons.** The two lessons in the draft (keep tested and assumed apart; a shared board needs scoped changes and monitoring) come from how the repository was run. Are they yours? Replace them if not.
13. **AI tools.** Many commits were written with AI coding agents (Claude, Codex, Fable) under your direction. Do you want to mention this, for example as a lesson about directing and checking AI work? Does the course have a disclosure rule?
14. **Assignment 5.** After the 11 Dec presentation and the 12 Dec demo, is there anything from them (feedback, a demo problem) worth adding?
