---
id: report-2026-12-18-assignment7-draft
type: report
date: 2026-12-09
status: revised after the Gemini review; five owner answers and the Confluence links pending
aliases: [Assignment 7, individual reflection, 个人反思初稿]
related: [report-2026-12-18-assignment7-facts]
---

# Assignment 7 · Individual reflection — ZHU Kecheng, Team 02 (draft)

Facts behind each sentence are in [facts.md](facts.md); the owner's own statements are in its section 7. `[OWNER: …]` marks something only you can write; `[LINK: …]` marks a Confluence link to fill in. Before pasting into Confluence, remove this title, this note and everything after the Lessons learned section. Word count, placeholder list and questions are at the end and are not part of the reflection.

---

## Contribution

My part of Team 02 was the IP camera module and running it on the shared ROCK 4C+ server that the other teams also use. I see myself as one of the main contributors to the team's direction: early on I worked on refining the project brief, and I stepped up for what I saw as the most complex part, the camera algorithm and application.

On my own, I built the camera recorder with AI coding agents and tested it step by step until three cameras were recording on their own by 9 December. Starting to record only after a trigger lost about 0.4 seconds, so the recorder keeps a rolling buffer and saves roughly four seconds from before the movement. The trigger moved from frame difference to tracking the gecko itself. In an empty-enclosure test running nearly seven hours overnight, the three cameras saved no false clips. [LINK: A3 individual page pageId=318019639] [LINK: A6 IP camera page]

I also built a one-command script that deploys the recorders on the ROCK, stores clips on the hard disk and logs camera data to MongoDB, along with a Node-RED console for live view and playback. [LINK: A6 server and deployment page] I set up my own GitHub repository under a common project standard and kept 21 dated test records with methods, results and limits, most with checksums for their evidence files, so the figures in our reports can be traced. [LINK: A6 development process page]

My work depended closely on the shared server. Haolin Yang looked after the server stack (Docker, Node-RED and MongoDB) and wrote the outage and backup-restore reports, while I owned camera recording, retention and startup checks. Haolin and Eric James Liu worked on the thermal camera, and Yichen Zhang handled wiring, cable routing and hardware accessories as well as communication between teams. [LINK: team thermal report pageId=318020838] Assignment 5 asked every team to put its flows on our Node-RED, so my part of the server was debugging Node-RED and MongoDB and helping each team connect and get its data in. For the Hiding team I built a heater master switch and a history page inside their tab, changing nothing else on the shared Node-RED. [LINK: Hiding integration page]

## Collaborative experience

[OWNER: what working with Haolin, Yichen and Eric inside Team 02 was like in practice, with one example and how deep the teamwork went.]

Inside the team, I set up the rules for managing our GitHub repository. Across teams, I helped set up shared design guidelines and communication guidelines, and I built deployment scripts that back up all flows first and touch only one team's tab. [OWNER: what changed as a result of these rules, guidelines and scripts, and where adoption stayed partial.]

With most other teams we worked at the interface level, agreeing on routes, database collections and pages while each team kept its own firmware and UI. With the Hiding team it went deeper: without touching their ESP32 firmware, I built the heater switch and history view inside their tab.

The best example of cross-team work was with Team 07, the lighting team. On 9 December, rolling bands on camera01 in the dark were being recorded as a moving gecko. They appeared only at mid brightness, which pointed to the PWM dimming of Team 07's LED strip. We caught the problem in time, discussed it together and agreed a solution: Team 07 raised their PWM frequency from 1 kHz to 19 kHz, which removed the bands from the live picture, and we added a smoothing filter, tested on recorded clips, so the bands no longer trigger recording.

The harder part was keeping up with change. Shifting task requirements and a tight schedule added pressure, and I did not manage the brief or my time well enough, so we reacted more slowly to problems and changes. In the end almost all of these problems were solved, and we finished the project together through everyone's effort. The shared board also failed: classmates could not reach Node-RED on 6–7 December, the ROCK hung three times on 7–8 December, and it shut down at 105 °C on 9 December. Haolin documented the outages and recovery checks, and I added per-minute temperature logging so overheating shows up early; the cause of the hangs and better cooling still need follow-up.

My previous team project was an electric vendor van, a physical product. This project was mostly software and systems work shared with other teams, so working across teams was part of the job. Next time I would manage the brief and my time more carefully, so that the team can respond sooner. [OWNER: why collaboration felt different from the van project, and one concrete habit you will adopt next time.]

## Lessons learned

I studied Industrial Design, and this project took me from product design into embedded hardware, video processing, servers and databases. [OWNER: how your Industrial Design studies and the van project connected to this work, for example in defining the brief or the UI design guidelines.]

My biggest growth was learning to keep a big-picture view of the whole system, and to lead in it, while still finishing the details of my own work, for example by debugging Node-RED and MongoDB and helping every team upload its data. I did not have that big-picture awareness before.

I also did a lot of "vibe coding" with AI agents, and I think this is a very important skill right now. Setting up my own GitHub repository made that workflow smoother and let me turn many of my ideas into deployed code. [OWNER: what you gained that will be valuable for your future, and how you will use the big-picture view and the AI-agent and GitHub workflow.]

---

## Word count

Counted on the three sections above (from "## Contribution" to the end of "Lessons learned"), headings included. Revised on 9 Dec after the Gemini review.

| Section | Without markers | With markers as written |
| --- | --- | --- |
| Contribution | 341 | 371 |
| Collaborative experience | 359 | 418 |
| Lessons learned | 115 | 165 |
| **Total** | **815** | **954** |

That leaves about 185 words for the five owner answers and the real page titles that replace the link markers. The review suggests ending near 330–350 / 380–400 / 200–220, so most of the room should go to Lessons learned (about 90 words) and the rest to Collaborative experience (about 60 words).

## Placeholders

**Owner text still open** (asked by the coordinator after the review):

1. Collaborative — what working with Haolin, Yichen and Eric inside Team 02 was like, one example, and how deep the teamwork went.
2. Collaborative — what changed as a result of the GitHub rules, shared guidelines and deployment scripts, and where adoption stayed partial.
3. Collaborative — why collaboration felt different from the electric vendor van project, and one concrete habit for next time.
4. Lessons — how Industrial Design and the van project connected to this work.
5. Lessons — what you gained that will be valuable for your future.

**Links** (www.designandmake.org pages only):

1. `[LINK: A3 individual page pageId=318019639]` — exists.
2. `[LINK: A6 IP camera page]` — being drafted; Confluence page expected around 14 Dec.
3. `[LINK: A6 server and deployment page]` — being drafted; Confluence page expected around 14 Dec.
4. `[LINK: A6 development process page]` — the A6 drafts put the development process inside the IP camera and server pages, so this will probably point at one of those.
5. `[LINK: team thermal report pageId=318020838]` — exists (19 Nov); or replace with the A6 server page.
6. `[LINK: Hiding integration page]` — no Confluence page known; fold into the A6 server page if none is made.

## Questions for the owner

The five open points above. Also:

- **Haolin's role.** The draft says only that Haolin looked after the server stack and wrote the outage and backup-restore reports. If Haolin also set up and ran the backups, monitoring and restore tests, say so and the sentence can say more.
- **Before submitting.** The draft says the cause of the hangs and better cooling still need follow-up (true on 9 Dec). Update that sentence if either is fixed before 18 Dec.
- **Optional.** After the 11 Dec presentation and the 12 Dec demo, add anything from them only if it fits within the word limit.

Changes after the Gemini review (9 Dec): Haolin's role limited to what the sources show; responsibility split stated directly (recording, retention, startup checks); outage dates corrected to 6–7 December and "almost all solved" tied to the changing tasks; interface-level claim reconciled with the Hiding work; latency, pre-roll, checksum and smoothing claims corrected here and in facts.md; "I wrote" changed to "I built"; bold labels removed; Contribution cut from 423 to 341 words.
