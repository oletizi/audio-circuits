Items earlier tasks carried to bring-up (Task 12). Each must appear in docs/h7-seed-prototype/bring-up.md, citing the ruling in docs/h7-seed-prototype/decisions.md (find each by grepping decisions.md; cite the CR-SEED-* id). Read the ledger progress.md beside this file for the full ruling text.

1. Before seating a Rev7: measure unpowered DC resistance from Seed pin 16/17 to the codec input (T7 Rev7 DC hazard ruling; coupling cap and 1 MOhm bleed).
2. Trims start at minimum; the input is not overdriven (T7 overdrive bound, R_S 2.2 kOhm). Folds into the brief's calibration procedure.
3. LM2940 dropout quiescent current: measure it (T5; the 50 mA dropout allowance is an allowance, not a data-sheet figure under this condition).
4. Pot pin order 1-2-3 (RV16AF-41 project footprint, Task 4b): confirm on a fitted part before soldering all six.
5. TN0702 pinout: diode test before fitting (pads 1 S / 2 G / 3 D, T8 ruling).
6. Power-down pop: observe at the output jacks against the computed bounds 5.37 / 4.61 / 3.58 V (T8); the prototype has no early power-fail relay drop, so the pop is not prevented (controller ruling, owner may override).
7. Relay flyback: scope check, the analysis was taken at -40 C (T8).
8. Relays may not pull in above about 70 C ambient (T8 ruling).
9. VMID_PROTO follower: check for oscillation on a scope (T5/T7).
10. Rev7 calibration procedure (the brief's list).
11. USB cross-shunt hazard (usb_links shunts) and the pin 11 USB_EN_N note: put where the builder sees them; the pin 11 note is already a page note on the seed page, and NOTES in circuits/h7-seed-prototype/board.ts holds every builder-visible note (Task 10, fix round 1 added the codec note lines). bring-up.md should carry every NOTES line or point to where each is.
12. Adapter: a 12 V adapter is recommended; on 9 V the output is about 1 dB short of full swing (needs >= 9.87 V) (T5 ruling).
13. MIDI: HC125 VIH/VOL at 3.3 V are interpolated, check on the bench; no floor on MIDI OUT loop current (T9 minors); R_TXS 1 kOhm limits back-feed when the board is off and the Seed is powered.
14. In the board-codec configuration U_ISO_M sits on pin 38 as the contract designs it; nothing sits on pin 38 in seed-default.
15. Jack ESD diodes are not fitted (OWN-03 stays open for this board).
16. Firmware note: both audio paths invert twice, so firmware does not negate (docs/h7-seed-prototype/firmware-notes.md); link it.
