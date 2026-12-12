# Assignment 6 · IP cam and Server technical documents

PolyU SD5531 Lab Studies in Systems Design · Team 02

Final Report and Technical Documents · due by the end of 15 December 2026 (Hong Kong time)

- [IP cam complete page](ip-cam/IP-CAM-PAGE.md) for ZHU Kecheng's review.
- [Server complete page and handoff](server/SERVER-PAGE-FOR-HAOLIN.md) for Haolin Yang to revise and publish.

| Requirement | IP cam page | Server page |
| --- | --- | --- |
| a · Development process | [IP cam](ip-cam/01-development-process.md) | [Server](server/01-development-process.md) |
| b.i · Source code | [IP cam](ip-cam/02-source-code.md) | [Server](server/02-source-code.md) |
| b.ii · Circuit diagram and PCB layout | [IP cam](ip-cam/03-circuit-and-pcb.md) | [Server](server/03-circuit-and-pcb.md) |
| b.iii · Software environment | [IP cam](ip-cam/04-environment.md) | [Server](server/04-environment.md) |
| b.iv · Rhino and STEP | [IP cam](ip-cam/05-3d-models.md) | [Server](server/05-3d-models.md) |
| b.v · Fabrication and calibration | [IP cam](ip-cam/06-fabrication-and-calibration.md) | [Server](server/06-fabrication-and-calibration.md) |
| b.vi · Communication protocols | [IP cam](ip-cam/07-communication-protocols.md) | [Server](server/07-communication-protocols.md) |
| b.vii · MongoDB data specifications | [IP cam](ip-cam/08-mongodb-data.md) | [Server](server/08-mongodb-data.md) |
| b.viii · Unit and integration tests | [IP cam](ip-cam/09-tests.md) | [Server](server/09-tests.md) |

Use the complete pages for Confluence review. Their repository evidence links point to GitHub. On the Server page, attachment labels beginning **Attach** identify media to upload with the section. A3 refers to the [Assignment 3 individual page and attachment manifest](../2026-11-06-assignment3-individual/README.md). A5 paths are relative to `outcomes/assignment5-presentation-assets/` in the project file library. Check images and videos for visible addresses, camera identifiers, credentials and bystanders before attaching.

The source reference for both pages is [`code/console-v2` at `ca7a06e`](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/tree/ca7a06ebc3bdedf8eb1715e63d5bdc49309db7a8). The shared Server configuration comes from the dated [server handoff in PR #13](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/pull/13). Hiding integration is documented independently in [PR #18](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/pull/18). Deployment and experiment claims name their corresponding records.

## Open items by module

- **IP cam.** All page media are in place. Confirm the live flicker-filter revision, real-gecko night tracking and a successful preflight run. A real gecko was recorded in daylight on 12 December, with a matching MongoDB record. The overnight observation covered an empty enclosure and ended at a thermal shutdown. No photo yet shows all three camera positions together.
- **Server.** Haolin's page opens with the confirmation list for the as-built hardware and photos, cooling and reboot acceptance, MongoDB indexes and retention, container and image inventory, migration, mount guard, watchdogs and backups.

## IP cam source attachment

**Source attachment** · `IP-cam-source-875a715.zip` · 153,272 bytes

The archive comes from [`875a715ba7a3b008c7e636f35149db47c188a865`](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/commit/875a715ba7a3b008c7e636f35149db47c188a865) on `main`. Its SHA-256 is `4d82f1e15ed3c86faf44d631178a1228f5df33356802005f88336cb97e233a59`. The archive replaces the lab preflight host with `rock.example.invalid` and uses reserved documentation addresses in the deployment tests.

The module owners handle final publication to Confluence.
