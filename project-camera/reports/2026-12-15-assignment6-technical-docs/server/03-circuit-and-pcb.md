# Server · Circuit diagram and PCB layout

No custom Server PCB is documented. The module uses the ROCK 4C+ board, a SATA hard disk, an external drive connection and commercial networking equipment. Assignment 3 modeled the original cable connections in **EasyEDA Standard Edition 6.5.61**.

| Connection | A3 sheet | December Server |
| --- | --- | --- |
| ROCK network | ROCK RJ45 to an isolated, ordinary eight-port switch with no router uplink | ROCK on the team LAN. The team router connects the camera PoE switch and team clients. Confirm final patching at the rack. |
| Camera power | One mains-fed 48 V injector powered one camera | Three cameras receive PoE from the current switch design. The PoE switch and team router have their own supply path. Verify the switch power rating and physical ports. |
| ROCK power | Mac USB-C supplied 5 V to the ROCK | Separate board supply. A December handoff records a replacement and restored access. The adapter identity and electrical rating are open. |
| Disk data and power | No SATA HDD or disk dock on the sheet. Mac received event files. | SATA mechanical HDD through external USB storage hardware. The maintenance handoff refers to a dock and an earlier unstable USB-A adapter. Confirm the current dock model, connector and supply before drawing the final as-built circuit. |
| Laptop | Hardwired through a USB-C Ethernet dock and part of the power and file-retention chain | A team-LAN client for setup, display and authorized administration. The ROCK receives video and stores media locally. |

**December block diagram**

```text
Mains ── ROCK supply ── USB-C ── ROCK 4C+ ── USB storage dock ── SATA HDD
                                      │                         │
                                  Ethernet                Verify dock power
                                      │
Team clients ── Team LAN ── Team router ── PoE switch ── Ethernet + PoE ── 3 cameras
```

**Attach — A3 `02_EasyEDA_Schematic.png` and `03_Hardware_Wiring_and_Power.png`.** Caption them as the original single-camera prototype. The second image is a wiring illustration.

**Attach — current Server port and power photo, owner to capture.** Show the ROCK power input, Ethernet, both ends of the disk data path, the disk power path, and the router and switch. [A3 attachments](../../2026-11-06-assignment3-individual/README.md) · [December Server handoff](https://github.com/OrsonJyu/Lab-Studies-in-Systems-Design/pull/13)
