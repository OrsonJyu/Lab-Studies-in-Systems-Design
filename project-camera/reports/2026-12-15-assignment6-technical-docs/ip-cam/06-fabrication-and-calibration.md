# IP cam · Fabrication and calibration

Assemble the three camera positions, PoE connections and recorder inputs. Confirm the field of view with the enclosure and cable-routing owners.

| Component | Quantity | Source and compatibility |
| --- | --- | --- |
| PoE IP camera | 3 | Ask the course lab or Team 02 procurement owner for the supplied unit and replacement reference. The inspected A3 label lists 4 MP, 2.8 mm, PoE 48 V / 4 W and ONVIF. The probed unit reported the GK7205V200 family in its ONVIF model string. Confirm each camera's model, PoE compatibility and RTSP profiles before buying an equivalent. [Course IP cam module](https://www.designandmake.org/display/DFL/Demonstration+Module+-+IP+Cam+with+POE) · [Hardware observations](../../../environments/home/hardware-observations.json) · [Stream probe](../../../experiments/2026-11-05-home-stream-probe/README.md) |
| PoE switch and team router | 1 each | Reuse the team's equipment or obtain a gigabit switch with three compatible powered ports and an uplink from the lab's network supplier. Check per-port and total power budgets against the camera labels. |
| Ethernet and mounting hardware | 3 camera drops plus uplink and host leads | Cat5e or better patch leads from the lab or a network supplier. Select brackets, fasteners and strain relief for the enclosure and camera casing with the vivarium team. |
| Recording host and disk | 1 Server | Team 02 ROCK 4C+, Debian boot media and the mounted SATA HDD described on the Server page. |

1. Give each camera a stable ID. Label both ends of each cable and map the physical view to its console card. Mount the cameras to cover the enclosure, including entrances and low areas. Leave clearance for cleaning and keep cables away from moving panels.
2. Connect each camera to a verified compatible PoE port. Connect the switch uplink to the team router and the ROCK to the team LAN. Check link, then configure each camera's address, main and substream profiles and time in the approved bench setup.
3. Confirm all streams decode on the ROCK. Use H.264 on both profiles. Confirm each main and substream comes from the intended camera and measure keyframe spacing against the 2-second segment target. Compare the camera overlay with the ROCK clock and record the offset and time zone.
4. At a steady light level, use a fresh snapshot to draw a per-camera ROI around the usable floor. Exclude strong reflections and moving areas outside the enclosure. Confirm the polygon is visible in live status and admits target entry and exit.
5. Allow the background to settle. Run an empty stationary baseline and a hand-as-gecko trial in each ROI. Confirm an event in the expected lane, visible pre-motion footage and closure after the still interval. Repeat across day/night transitions. Check `/api/scenes` for lighting markers and review any false clip against its footage and log.

Photos of the original camera and bench setup (30 October and 5 November) are on the [Assignment 3 individual page](https://www.designandmake.org/pages/viewpage.action?pageId=318019639).

![A real leopard gecko inside the enclosure in daylight](assets/gecko-in-enclosure-20261212.jpg)

*The enclosure with a real leopard gecko during the 12 December daylight test.*

![Console timeline with the 20:29:29 clip open and its event details](assets/camera-console-playback-202929.png)

*Calibration example: the 20:29:29 clip in the console timeline, with 5.0 s kept before the trigger.*
