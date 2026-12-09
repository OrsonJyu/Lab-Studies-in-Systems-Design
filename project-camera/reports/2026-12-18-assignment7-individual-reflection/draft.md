---
id: report-2026-12-18-assignment7-draft
type: report
date: 2026-12-09
status: revised with the owner's fourth batch of answers; Confluence links pending
aliases: [Assignment 7, individual reflection, 个人反思初稿]
related: [report-2026-12-18-assignment7-facts]
---

# Assignment 7 · Individual reflection — ZHU Kecheng, Team 02 (draft)

Facts behind each sentence are in [facts.md](facts.md); the owner's own statements are in its section 7. `[LINK: …]` marks a Confluence link to fill in. Before pasting into Confluence, remove this title, this note and everything after the Lessons learned section. Word count, placeholder list and questions are at the end and are not part of the reflection.

---

## Contribution

My part of Team 02 was the IP camera module and running it on the shared ROCK 4C+ server. I see myself as one of the main contributors to the team's direction: early on I worked on refining the project brief, and I stepped up for what I saw as the most complex part, the camera algorithm and application.

On my own, I built the camera recorder with AI coding agents and tested it step by step until three cameras were recording on their own by 9 December. Starting to record only after a trigger lost about 0.4 seconds, so the recorder keeps a rolling buffer and saves roughly four seconds from before the movement. The trigger moved from frame difference to tracking the gecko itself. In an empty-enclosure test running nearly seven hours overnight, the three cameras saved no false clips. [LINK: A3 individual page pageId=318019639] [LINK: A6 IP camera page]

I also built a one-command script that deploys the recorders on the ROCK, stores clips on the hard disk and logs camera data to MongoDB, with a Node-RED console for live view and playback. [LINK: A6 server and deployment page] I set up my own GitHub repository under a common project standard and kept 21 dated test records with methods, results and limits, most with checksums for their evidence files, so the figures in our reports can be traced. [LINK: A6 development process page]

Haolin Yang looked after the server stack (Docker, Node-RED and MongoDB), did the backups and wrote the outage and backup-restore reports, while I owned camera recording, retention and startup checks. Later I joined Haolin in managing the server remotely, and on my own initiative I worked on monitoring and recovery tests. Haolin and Eric James Liu worked on the thermal camera, and Yichen Zhang handled wiring, cable routing and hardware accessories as well as communication between teams. [LINK: team thermal report pageId=318020838] Assignment 5 asked every team to put its flows on our Node-RED, so I also debugged Node-RED and MongoDB and helped each team connect and get its data in. For the Hiding team I built a heater master switch and a history page inside their tab, changing nothing else on the shared Node-RED. [LINK: Hiding integration page]

## Collaborative experience

Inside Team 02 the collaboration was not very deep: each of us took our own part and got on with it, and we helped each other along the way. I set up the rules for managing our GitHub repository, and across teams I helped set up shared design guidelines and communication guidelines. As a result the project ran more efficiently, the team's UI became more consistent, and we could find debug logs and testing methods faster.

With most other teams we worked at the interface level, agreeing on routes, collections and pages; with the Hiding team it went deeper, because I built features inside their tab.

The best example of cross-team work was with Team 07, the lighting team. On 9 December, flicker bands from the PWM dimming of Team 07's LED strip were being recorded on camera01 as a moving gecko. We caught the problem in time, discussed it together and agreed a solution: Team 07 raised their PWM frequency from 1 kHz to 19 kHz, which removed the bands from the live picture, and we added a smoothing filter, tested on recorded clips, so the bands no longer trigger recording.

The harder part was keeping up with change. Shifting task requirements and a tight schedule added pressure. I managed the parts I could finish myself well, but I did not talk in time with my teammates about whether the team could finish a given piece or demo, and when the teacher changed deliverables or goals, we did not respond in time. In the end almost all of these problems were solved, and we finished the project together through everyone's effort. The shared board also hung three times on 7–8 December and shut down at 105 °C on 9 December; Haolin documented the outages, and I added per-minute temperature logging, though the cause of the hangs is still unknown.

Compared with my previous team project, an electric vendor van, this collaboration was clearly more efficient. I took on more of the leadership role, assigned tasks and took on the IP camera myself. Because I could rely on my own skills for it, the work moved fast. In the van project my skills were weaker and I had less sense of leading a team; this time my understanding of the brief and of the final result was very clear. Next time I want better time and project management habits, so that I check with teammates early and respond to changes sooner.

## Lessons learned

I studied Industrial Design, which gave me a fairly engineering-minded way of thinking about how the camera should capture the gecko. With vibe coding, writing the code was not very hard. The real challenges were the approach, and how to think when testing and debugging, and I see that way of thinking as coming from my Industrial Design background.

My biggest growth was learning to keep a big-picture view of the whole system, and to lead in it, while still finishing the details of my own work, for example by debugging Node-RED and MongoDB and helping every team upload its data. I did not have that big-picture awareness before.

What I gained is mostly about how people and AI work together now. In an engineering project like this, my role was more the decision-maker who controls the project's direction, and much of the hands-on work, such as coding and building the UI, can be handed to AI. What matters is how you manage the project, how you set up a good, consistent GitHub repository, and how you write rules so that AI carries out your ideas well. I think this is a very important skill right now, and a very useful experience and gain for me.

---

## Word count

Counted on the three sections above (from "## Contribution" to the end of "Lessons learned"), headings included. Revised on 9 Dec with the owner's fourth batch of answers.

| Section | Without markers | With markers as written |
| --- | --- | --- |
| Contribution | 346 | 376 |
| Collaborative experience | 413 | 413 |
| Lessons learned | 208 | 208 |
| **Total** | **967** | **997** |

With about 20 words for the six real page titles, the total comes to about 987, under the 1000-word limit. Keep the link text short (page titles, not full URLs). If a title runs long, cut from the Contribution test details first.

## Placeholders

No `[OWNER: …]` placeholders remain. Six link placeholders (www.designandmake.org pages only):

1. `[LINK: A3 individual page pageId=318019639]` — exists.
2. `[LINK: A6 IP camera page]` — being drafted; Confluence page expected around 14 Dec.
3. `[LINK: A6 server and deployment page]` — being drafted; Confluence page expected around 14 Dec.
4. `[LINK: A6 development process page]` — the A6 drafts put the development process inside the IP camera and server pages, so this will probably point at one of those.
5. `[LINK: team thermal report pageId=318020838]` — exists (19 Nov); or replace with the A6 server page.
6. `[LINK: Hiding integration page]` — no Confluence page known; fold into the A6 server page if none is made.

## Questions for the owner

All placeholders are answered (four batches on 9 Dec). Before submitting:

- **Hardware status.** The draft says the cause of the ROCK hangs is still unknown (true on 9 Dec). Update that clause if it is found before 18 Dec.
- **Optional.** After the 11 Dec presentation and the 12 Dec demo, add anything from them only if it fits within the word limit.

History: first draft and three answer batches (9 Dec); Gemini review fixes (Haolin's role, responsibility split, outage dates, interface-level claim, latency/pre-roll/checksum/smoothing wording, plain prose, shorter Contribution); fourth answer batch (teamwork depth, results of the rules and guidelines, comparison with the electric vendor van project, Industrial Design, future value, and the owner's monitoring and recovery-test work).
