# Prior art: b:art instruments AUDIO CORE and b:ounce carrier

> **Research note. Background only; it does not bind.** It records what a second, independent open design does where ours made the same or a different choice. Nothing here changes a decision. [decisions.md](../decisions.md) is the record of what is decided, and an owner decision is changed only by the owner.

Research date: 2026-11-30. Requested by the owner, who found the repository and asked whether it gives a reason to revisit the codec's hardware-versus-software setup and its clock source.

**Owner decision, 2026-11-30, on reading this note:** *"Let's keep our current decisions."* D2 (hardware mode) and O-2/D20 (the codec as clock master, its oscillator on the pedal) stand unchanged. The software-mode build stays available by fitting parts, as §4 describes.

**Source.** [github.com/bartinstruments/open-source](https://github.com/bartinstruments/open-source) at commit [`7205810`](https://github.com/bartinstruments/open-source/tree/72058108ce9a4815200486147af8cf92d6aa469e) (2026-11-26). It holds two projects:
- `AUDIO CORE/`: an STM32H723 plug-in module, schematic Rev 1.1;
- `BOUNCE MULTIEFFECT/`: the b:ounce carrier board, schematic Rev 1.2.

The other three projects in the repository are Eurorack analog modules and are not covered here.

**Licence: CC-BY-NC-SA** (both READMEs and every title block). That means non-commercial use only, with attribution, and derivatives under the same licence. Nothing from these designs is copied into this repository. This note describes them and cites them.

**Legend.**
- **V** = verified. Read from the committed `.kicad_sch` through a netlist export: KiCad `kicad-cli` 10.0.5, `sch export netlist --format kicadxml`, run on a copy of each sheet. Both exports warned "schematic has annotation errors"; the nets used below are unaffected (each is named, and its pins were read from the export).
- **R** = read from the project's README, not checked against the schematic.
- **U** = unverified, or inferred.

---

## 1. What it is

The b:ounce is an 8HP Eurorack stereo multi-effect with four modes: delay, tape delay, reverb and spectral reverb (R). It is split the way the h7-platform is split:

- **AUDIO CORE (the plug-in module).** It carries everything digital (R; parts V):
  - STM32H723ZGT6 (LQFP-144, 550 MHz);
  - IS42S16160J SDRAM (32 MB);
  - W25Q64 QSPI flash (8 MB);
  - 24LC64 EEPROM;
  - a 16 MHz HSE crystal;
  - a TPS62840 buck from +5 V to +3V3;
  - a TLV75533 LDO with a ferrite for VDDA;
  - a Tag-Connect TC2030 SWD header.
- **The carrier.** It carries the analog chain:
  - a PCM3060 codec;
  - OPA1679 audio stages;
  - TL074/MCP6004 CV scaling;
  - a TPS54202 buck from +12 V to +5 V;
  - a TLV70450 LDO for the codec's +5VA;
  - USB-C with a USBLC6-2SC6.
- **The joint between them.** The module plugs in through an M.2-style 75-pin card edge (XP101/XP301), held by one M.2 screw (V).
- **It has been built.** The carrier README gives a measured draw of +89 mA / −24 mA from ±12 V with the core fitted (R).

**The parts it shares with ours:**
- the codec, PCM3060;
- the USB ESD part, USBLC6-2SC6;
- an x16 FMC SDRAM;
- QSPI NOR flash.

**Its place among our sources.** [proven-reference-designs.md](proven-reference-designs.md) surveyed OSCAR, Daisy, OWL and others before the split (its original is [docs/research/2026-09-30-proven-reference-designs.md](https://github.com/oletizi/pedals/blob/5b926d0aaf002d3ea111786f6ab9cdb72b8a913e/docs/research/2026-09-30-proven-reference-designs.md) in the pedals repository). This is the first open design we have found that also puts the H7 and its memory on a plug-in module and the codec on the carrier.

## 2. Side by side

| | b:art | h7-platform | Ours set by |
| --- | --- | --- | --- |
| Processor | STM32H723ZGT6, LQFP-144 | STM32H743, LQFP-176 | [proven-reference-designs.md](proven-reference-designs.md) §0 |
| Module connector | M.2-style 75-pin card edge and one screw (V) | 40-pin socket and header on the Daisy Seed pinout; 15.17 mm stack | [O-1](../decisions.md#o-1), [RR-4](../decisions.md#rr-4), [R-61](../decisions.md#r-61), [OWNER-STACK-HEIGHT](../decisions.md#owner-stack-height) |
| Codec control | **Software (I²C) mode**: MODE (pin 28) tied straight to GND; pin 1 and pin 2 on PB10/PB11, I2C2, with 5 kΩ pull-ups R333/R334 to +3V3 (V) | **Hardware mode**: MODE through 220 kΩ to DGND; FMT and DEMP set by resistors; the I²C build kept by not-fitted links | [D2](../decisions.md#d2); [schematic-checklist.md](../schematic-checklist.md) CODEC-06 to CODEC-10 |
| Who keeps the audio clock | **The MCU.** SCKI1/SCKI2 on PE2_SAI1_MCLK_A; BCK, LRCK on SAI1 block A (V) | **The codec.** IFMD high, SCKI from a 12.288 MHz oscillator on the pedal; SAI2 is slave; no MCLK on the interface | [O-2](../decisions.md#o-2), [D20](../decisions.md#d20), [R-29](../decisions.md#r-29) |
| Where the 12.288 MHz comes from | A 12.288 MHz crystal in a 74LV00 gate oscillator (U105, Y102) on the module, into the MCU's I2S_CKIN pin (PC9) (V) | A packaged 12.288 MHz oscillator beside the codec | [R-29](../decisions.md#r-29) |
| Codec reset | RST (pin 15) tied straight to +3V3 (V) | A local reset circuit, also driven by the power-fail supervisor | [D21](../decisions.md#d21), [RR-11](../decisions.md#rr-11) |
| Codec VDD (pin 7) | The module's +3V3, through the edge connector (XP301 pins 2, 4) (V) | Its own 3.3 V regulator on 5V_A, so VCC comes up before VDD | [D22](../decisions.md#d22), [R-30](../decisions.md#r-30) |
| Codec VCC (pin 24) | +5VA, a TLV70450 from +12 V on the carrier (V) | 5V_A through R_5VA | CODEC-02 |
| Input impedance | About 20 kΩ, ±5 V Eurorack levels (V: R357 20k in series) | ≥ 1 MΩ for a guitar | [analog.md](../analog.md) §2 |

## 3. Does it give a reason to revisit the clock source (O-2, D20)?

**No, not on its own.** It does add to the evidence for the other approach, so the reasoning is set down here.

**The two designs agree on the important part.** Neither takes the codec's clock from the MCU's fractional PLL. b:art runs a dedicated 12.288 MHz crystal into the H7's I2S_CKIN pin, which feeds the SAI clock directly. We put a 12.288 MHz oscillator at the codec. Both avoid the PLL3 jitter that the v1 design left to bench measurement ([processor-and-memory.md](../processor-and-memory.md), the *Not in force* line under PLL3).

**Where they differ is who is master, and with b:art the count of open designs with the MCU as master is now three.**
- b:art, OSCAR and the Daisy Seed all make the MCU the master and send MCLK to the codec ([proven-reference-designs.md](proven-reference-designs.md) §0 records OSCAR and Daisy).
- Ours is the less common arrangement. It was chosen for constraints that b:art does not have:
  1. **The interface has no MCLK pin, and only two grounds.** The 40-pin header follows the Daisy Seed pinout so that a real Seed can stand in during development ([O-16](../decisions.md#o-16), [RR-4](../decisions.md#rr-4)). Its only ground pins are 20 and 40, and neither is beside the clock pins ([architecture.md](../architecture.md) §4.6; risks R-6 and R-15). A 12.288 MHz clock across that header is a signal-integrity risk the 3.072 MHz bit clock already carries. b:art's 75-pin card edge was designed for the job, so the same concern does not arise there.
  2. **The local codec reset depends on it** ([D21](../decisions.md#d21)). The PCM3060's reset needs its clocks running. With the oscillator on the pedal, a local reset circuit can meet that sequence without the module. With the MCU as master, the codec's clock would stop whenever the module is in reset or not fitted.

**What would reopen it.** If the module connector ever changes, for example to an M.2-style edge for stack height, then reason 1 goes. Our "MCLK is not on the interface" would then be a choice, not a constraint. At that point the three designs above are the case for the MCU as master, and D21's reset would be re-examined with it. Until then the open cost of our choice stays where [processor-and-memory.md](../processor-and-memory.md) puts it: the SAI kernel clock in slave mode (SAI-KERNEL-CLOCK-SLAVE) and the oscillator's jitter, which has no 12.288 MHz figure ([analog.md](../analog.md) §13).

## 4. Does it give a reason to revisit hardware-mode codec control (D2)?

**No reason to change the default. It is evidence that the I²C build works, and the hardware does not need to change to keep that option.**

- **b:art runs the PCM3060 in software mode in a design that has been powered and measured** (§1). MODE is tied straight to ground, which our CODEC-06/CODEC-10 transcription of SLAS533B reads as I²C mode, and the two control pins go to an MCU I²C port (V).
- **Our pedal keeps that build by fitting parts:** fit both CODEC-10 links to the expansion bus, fit the MODE 0 Ω, remove the 220 kΩ, and swap the pin-2 pull-down for the not-fitted pull-up. No copper changes ([schematic-checklist.md](../schematic-checklist.md) CODEC-10's sheet note). The population rule draws the hardware-mode build only ([CR-PEDAL-POPULATION](../decisions.md#cr-pedal-population)).

**What software mode would buy (U: from general knowledge of the part; SLAS533B's register map was not re-read for this note):**
- digital attenuation and soft mute;
- de-emphasis and filter options;
- a register-commanded reset after the clocks start. b:art appears to rely on this, since its RST pin is simply tied high (V for the tie; U for the reason).

A pedal might want soft mute around bypass switching. That would be a reason to choose the I²C build, and it is the owner's call.

**What it would cost us:**
- **No sound until the firmware runs.** Audio would depend on firmware configuring the codec before the first sample.
- **The codec's I²C shares the expansion bus.** That bus crosses the module/pedal power-domain boundary ([architecture.md](../architecture.md) §4.5, PB8/PB9).
- **One more owner decision to reconsider.** In software mode pin 27 becomes an address bit (CODEC-07), so master or slave would be set by a register, not by IFMD. D20's "IFMD to VDD" would need restating for that build.

## 5. Other differences, not reasons to revisit

- **Codec supply sequencing.** b:art feeds the codec's VDD from the module's +3V3 over the edge connector, and its VCC from a separate LDO on +12 V. No circuit sets which comes first (V). Ours gives VDD its own regulator on 5V_A so that VCC comes first ([D22](../decisions.md#d22)). Ours is the more conservative of the two. Whether the order matters in practice for b:art is not known.
- **PB5.** The b:art core uses PB5 as the EEPROM's write-protect line (V; R104 to U104 pin 7). That does not settle our freeze blocker FB-AN2606, which asks whether the ST ROM bootloader drives PB5 on the **H743**. The bootloader application note lists pins per device, and the H723 is a different device.
- **Module power.** b:art's module makes its own +3V3 with a TPS62840 buck and its VDDA with an LDO and ferrite (V). Our module's 3V3 buck still has an open loop-stability check, which is a freeze blocker ([decisions.md](../decisions.md) R-18). b:art's choice is a reference for that work only, not evidence for our part.
- **The front end** is built for Eurorack levels and ±12 V supplies, and does not apply to a 9 V guitar pedal.

## 6. What this note does not claim

- It is not a review of b:art's design or of ours. Nobody here has built or measured either.
- The "measured" draw is b:art's own statement in its README (R).
- Whether b:art ships the board as a product is not established here.
- The software-mode capabilities in §4 are marked U and were not checked against SLAS533B for this note.
