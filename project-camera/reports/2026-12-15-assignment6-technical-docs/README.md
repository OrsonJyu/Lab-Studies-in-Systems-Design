# Assignment 6 · IP cam and Server technical documents

PolyU SD5531 Lab Studies in Systems Design · Team 02

Final Report and Technical Documents · due by the end of 15 December 2026 (Hong Kong time)

| Requirement | IP cam page | Server page |
| --- | --- | --- |
| a · Development process | `ip-cam/01-development-process.md` (separate contribution) | `server/01-development-process.md` (separate contribution) |
| b.i · Source code | [IP cam](ip-cam/02-source-code.md) | [Server](server/02-source-code.md) |
| b.ii · Circuit diagram and PCB layout | [IP cam](ip-cam/03-circuit-and-pcb.md) | [Server](server/03-circuit-and-pcb.md) |
| b.iii · Software environment | [IP cam](ip-cam/04-environment.md) | [Server](server/04-environment.md) |
| b.iv · Rhino and STEP | [IP cam](ip-cam/05-3d-models.md) | [Server](server/05-3d-models.md) |
| b.v · Fabrication and calibration | [IP cam](ip-cam/06-fabrication-and-calibration.md) | [Server](server/06-fabrication-and-calibration.md) |
| b.vi · Communication protocols | [IP cam](ip-cam/07-communication-protocols.md) | [Server](server/07-communication-protocols.md) |
| b.vii · MongoDB data specifications | [IP cam](ip-cam/08-mongodb-data.md) | [Server](server/08-mongodb-data.md) |
| b.viii · Unit and integration tests | [IP cam](ip-cam/09-tests.md) | [Server](server/09-tests.md) |

Combine the sections in order on each module's Confluence page. Convert relative repository links to GitHub permalinks when transferring the text. Attachment labels beginning **Attach** identify media to upload with the section. A3 refers to the [Assignment 3 individual page and attachment manifest](../2026-11-06-assignment3-individual/README.md). A5 paths are relative to `outcomes/assignment5-presentation-assets/` in the project file library. Check images and videos for visible addresses, camera identifiers, credentials and bystanders before attaching.

The source reference for both pages is [`code/console-v2` at `ca7a06e`](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/tree/ca7a06ebc3bdedf8eb1715e63d5bdc49309db7a8). The shared Server configuration comes from the dated [server handoff in PR #13](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/pull/13). Hiding integration is documented independently in [PR #18](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/pull/18). Deployment and experiment claims name their corresponding records.

## Open items for the owner

- Take a current wide photo showing all three camera positions and cable routes. Take a Server close-up showing the ROCK, HDD dock or adapter, router, PoE switch and their power and data cables. Confirm device models, power ratings, dock-to-ROCK link, ports and purchase or lab-supply references. A3 physical photos document the earlier single-camera setup.
- Capture sanitized camera settings pages showing the encoding profiles, day/night mode and the DVRIP/media port. Confirm settings separately for each device where they differ.
- Confirm live MongoDB indexes and retention with the Server owner. Collect a sanitized container and volume inventory plus the exact ARM64 image identifiers and mount-guard backup for rebuilds. Capture a successful preflight and event/database proof after the owner verifies the demo configuration.
- Confirm cooling, recovery after a full reboot and night tracking with a real gecko. The overnight observation ended at a thermal shutdown and covered an empty enclosure. The exact live revision of the flicker-filter change still needs confirmation.
- After the owner merges camera PRs into `main` following the 12 December demo, package the source from that merge commit and replace both source-attachment placeholders. The preflight contains a site-specific target, so use a placeholder in the publication copy and record that redaction. The module owners handle final publication to Confluence.
