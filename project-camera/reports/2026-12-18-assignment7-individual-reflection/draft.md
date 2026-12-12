---
id: report-2026-12-18-assignment7-draft
type: report
date: 2026-12-09
status: revised with the owner's 12 Dec changes; two Confluence links pending
aliases: [Assignment 7, individual reflection, 个人反思初稿]
related: [report-2026-12-18-assignment7-facts]
---

# Assignment 7 · Individual reflection — ZHU Kecheng, Team 02 (draft)

Facts behind each sentence are in [facts.md](facts.md); the owner's own statements are in its section 7. `[LINK: …]` marks a Confluence link to fill in. Before pasting into Confluence, remove this title, this note and everything after the Lessons learned section. Word count, placeholder list and questions are at the end and are not part of the reflection.

---

## Contribution

My part of Team 02 was the IP camera module and running it on the shared ROCK 4C+ server. I see myself as one of the main contributors to the team's direction: early on I worked on refining the project brief, and I stepped up for what I saw as the most complex part, the camera algorithm and application.

On my own, I built the camera recorder with AI coding agents and tested it step by step until three cameras were recording on their own. Starting to record only after a trigger lost about 0.4 seconds, so the recorder keeps a rolling buffer. The trigger moved from frame difference to tracking the gecko itself. On 12 December a real gecko in the enclosure triggered a normal recording, with about four seconds kept from before it moved. In an empty-enclosure test running nearly seven hours overnight, the three cameras saved no false clips. [LINK: A3 individual page pageId=318019639] [IP Camera Module - Team02](https://www.designandmake.org/display/SD55312026S1/IP+Camera+Module+-+Team02)

I also built a one-command script that deploys the recorders on the ROCK, stores clips on the hard disk and logs camera data to MongoDB, with a Node-RED console. [LINK: A6 server and deployment page] I set up my own GitHub repository under a common project standard and kept 21 dated test records with methods, results and limits, so the figures in our reports can be traced. [IP Camera Module - Team02](https://www.designandmake.org/display/SD55312026S1/IP+Camera+Module+-+Team02)

Haolin Yang looked after the server stack (Docker, Node-RED and MongoDB), did the backups and wrote the outage and backup-restore reports, while I owned camera recording, retention and startup checks. Later I joined Haolin in managing the server remotely, and on my own initiative I worked on monitoring and recovery tests. Haolin and Eric James Liu worked on the thermal camera, and Yichen Zhang handled wiring, cable routing and hardware accessories as well as communication between teams. [LINK: A6 Thermal Camera Module page] Assignment 5 asked every team to put its flows on our Node-RED, so I also debugged Node-RED and MongoDB and helped each team connect and get its data in.

## Collaborative experience

Inside Team 02 the collaboration was not very deep: each of us took our own part and got on with it, and we helped each other along the way. I set up the rules for managing our GitHub repository, and across teams I helped set up shared design guidelines and communication guidelines. As a result the project ran more efficiently, the team's UI became more consistent, and we could find debug logs and testing methods faster.

With other teams we worked at the interface level, agreeing on routes, collections and pages.

The best example of cross-team work was with Team 07, the lighting team. On 9 December, flicker bands from the PWM dimming of Team 07's LED strip were being recorded on camera01 as a moving gecko. We caught the problem in time, discussed it together and agreed a solution: Team 07 raised their PWM frequency from 1 kHz to 19 kHz, which removed the bands from the live picture, and we added a smoothing filter, tested on recorded clips, so the bands no longer trigger recording.

The harder part was keeping up with change. Shifting task requirements and a tight schedule added pressure. I managed the parts I could finish myself well, but I did not talk in time with my teammates about whether the team could finish a given piece or demo, and when the teacher changed deliverables or goals, we did not respond in time. In the end almost all of these problems were solved, and we finished the project together through everyone's effort. The shared board also hung three times on 7–8 December and shut down at 105 °C on 9 December; Haolin documented the outages, and I added per-minute temperature logging, though the cause of the hangs is still unknown.

Compared with my previous team project, an electric vendor van, this collaboration was clearly more efficient. I took on more of the leadership role, assigned tasks and took on the IP camera myself. In the van project my skills were weaker and I had less sense of leading a team; this time my understanding of the brief and of the final result was very clear. Next time I want better time and project management habits, so that I check with teammates early and respond to changes sooner.

## Lessons learned

I studied Industrial Design, which gave me a fairly engineering-minded way of thinking about how the camera should capture the gecko. With vibe coding, writing the code was not very hard. The real challenges were the approach, and how to think when testing and debugging, and I see that way of thinking as coming from my Industrial Design background.

My biggest growth was learning to keep a big-picture view of the whole system, and to lead in it, while still finishing the details of my own work, for example by debugging Node-RED and MongoDB and helping every team upload its data. I did not have that big-picture awareness before.

We also learned that physical layout matters. The ROCK and its USB 3.0 disk were mounted together right next to the team router, and the router's 2.4 GHz Wi-Fi kept dropping while the wired connections kept working. Moving the disk to a lower shelf fixed it: a layout choice had broken something that looked fine in software.

What I gained is mostly about how people and AI work together now. In an engineering project like this, my role was more the decision-maker who controls the project's direction, and much of the hands-on work, such as coding and building the UI, can be handed to AI. What matters is how you manage the project, how you set up a good, consistent GitHub repository, and how you write rules so that AI carries out your ideas well. I think this is a very important skill right now, and a very useful experience and gain for me.

---

## Word count

Counted on the three sections above (from "## Contribution" to the end of "Lessons learned"), headings included, with link text and the remaining `[LINK: …]` markers counted as written. Revised on 12 Dec.

| Section | Words |
| --- | --- |
| Contribution | 347 |
| Collaborative experience | 384 |
| Lessons learned | 265 |
| Total | 996 |

The count treats the hyphen in "IP Camera Module - Team02" as a word, so the real total is slightly lower. When the last placeholders become page titles, keep the total at or under 1000; if it goes over, cut from the Contribution test details first.

## Placeholders

No `[OWNER: …]` placeholders remain. Filled on 12 Dec: the A6 IP camera page and the development process (its section 1) both link to [IP Camera Module - Team02](https://www.designandmake.org/display/SD55312026S1/IP+Camera+Module+-+Team02). Remaining link placeholders (www.designandmake.org pages only):

1. `[LINK: A3 individual page pageId=318019639]` — the page exists; replace the marker with its title and link.
2. `[LINK: A6 server and deployment page]` — not yet published.
3. `[LINK: A6 Thermal Camera Module page]` — Eric's A6 thermal page, not yet published.

The Hiding link was removed together with the Hiding content (owner, 12 Dec).

## Questions for the owner

All placeholders are answered. Before submitting:

- Hardware status. The draft says the cause of the ROCK hangs is still unknown (no record of a cause on 12 Dec). Update that clause if it is found before 18 Dec.

History: first draft and three answer batches (9 Dec); Gemini review fixes (Haolin's role, responsibility split, outage dates, interface-level claim, latency/pre-roll/checksum/smoothing wording, plain prose, shorter Contribution); fourth answer batch (teamwork depth, results of the rules and guidelines, comparison with the electric vendor van project, Industrial Design, future value, and the owner's monitoring and recovery-test work); owner's 12 Dec changes (real-gecko recording on 12 Dec, IP camera page links, thermal page placeholder renamed, Hiding content removed, one sentence cut from the van paragraph, Wi-Fi layout lesson added).
