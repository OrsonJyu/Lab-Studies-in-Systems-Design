# IP cam · Circuit diagram and PCB layout

No custom PCB or breadboard circuit was built. The cable-level Assignment 3 schematic was drawn in **EasyEDA Standard Edition 6.5.61**. Keep that sheet as the 5 November prototype record. [A3 schematic and attachments](../../2026-11-06-assignment3-individual/README.md)

| Circuit or connection | A3 schematic | December module |
| --- | --- | --- |
| Camera connections | One camera (U1) on a separate 48 V inline injector (U2), with the injector's LAN port connected to the switch (U3) | Three camera Ethernet drops. The current design uses a PoE switch for data and camera power, replacing the old injector and ordinary non-PoE switch path. Verify the final switch model, occupied ports and whether any injector is still in the rack. |
| LAN and client | Isolated switch shared by the camera, ROCK and wired Mac dock. Mac Wi-Fi provided Internet separately. | PoE switch uplinks to the team router. The ROCK and team clients reach one another on the team LAN. Confirm the actual ROCK Ethernet termination and uplink port from the current rack. |
| ROCK power | MacBook USB-C 5 V supplied the ROCK (U4), Mac charger supplied the Mac | Standalone ROCK supply. The team recorded a supply replacement on 7 December. Verify the installed adapter rating. |
| Recording medium | Early ROCK storage, then verified clip copies to the Mac | SATA HDD attached to the ROCK through external storage hardware. The Server owns the connection, power and mount. |

**December block diagram**

```text
Camera 01 ─┐
Camera 02 ─┼─ Ethernet data + PoE ─ PoE switch ─ Ethernet uplink ─ Team router
Camera 03 ─┘                                                        │
                                                    Team LAN ─ ROCK Ethernet
                                                                  │
                                                             SATA HDD via dock
```

![EasyEDA schematic of the 5 November one-camera prototype](../../2026-11-06-assignment3-individual/attachments/02_EasyEDA_Schematic.png)

*EasyEDA schematic, 5 November one-camera prototype.*

![EasyEDA editor view of the 5 November one-camera prototype](../../2026-11-06-assignment3-individual/attachments/01_EasyEDA_Schematic_Editor_Screenshot.jpg)

*EasyEDA editor view, 5 November one-camera prototype.*

EasyEDA source: [04_EasyEDA_Schematic_Source.zip](../../2026-11-06-assignment3-individual/attachments/04_EasyEDA_Schematic_Source.zip) (open with File → Open → EasyEDA Source).

![Hardware wiring and power of the 5 November one-camera prototype](../../2026-11-06-assignment3-individual/attachments/03_Hardware_Wiring_and_Power.png)

*Hardware wiring and power, 5 November one-camera prototype.*

![Team rack with the router, Ethernet runs, power adapters, PoE injectors and the ROCK 4C+](assets/rack-wiring-20261212-masked.jpg)

*Team rack on 12 December: the router with its Ethernet runs, power adapters and PoE injectors on the lower shelf, and the ROCK 4C+ on the shelf above. A handwritten note on the router is covered.*
