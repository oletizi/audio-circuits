# codec_sup: the pedal's page, copied

`../../codec_sup.kicad_sch` is `../../../h7-pedal/codec_sup.kicad_sch`, copied byte for byte (sha256
`9f98870190e4b1207c005494b73ec8fb75f2f48857df9723e612a96902ce3147`), with its render `codec_sup.svg`.

**Why a copy.** The controller ruling for Task 5's reused pages: where the carrier's `DrawingPage`
for a block equals the pedal's, the pedal's committed sheet is the page, an existing page whose draft
step is skipped. Compared on 2026-11-30 (`drawingPages()` in `circuits/h7-platform/carrier-board.ts`
and `circuits/h7-platform/pedal-board.ts`, as JSON): the intents are equal and the 6 ports are equal,
parent nets included; the carrier's `make draw` intent is byte-identical to the pedal's committed
`../../../h7-pedal/repair/codec_sup/intent.json`, and its draft to the pedal's recorded draft. The block is
the pedal's own (`include()`d, CR-CARRIER-LOOPBACK-FORM), with the pedal's designators
(CR-CARRIER-DESIGNATORS).

**How it was made** is the pedal's record, not duplicated here: `../../../h7-pedal/repair/codec_sup/` (its
layout, op-lists and intent) and `../../../h7-pedal/repair/REPLAY.md`. `../replay.sh`
(`copy_pedal_page`) copies the pedal's sheet, checks the sha256 above and the committed copy byte for
byte, and first re-checks the equality the copy rests on: the carrier's generated intent against the
pedal's committed intent, and the carrier's ports (`draughting/pages/ports.ts`) against the pedal's
committed `ports.json`. If either ever differs, the replay stops and names this file: the page is
then repaired from the pedal's sheet as an existing page, not copied.

**What a copy carries over unchanged**, as an observation: the title block reads `h7-pedal: codec_sup`
and the date 2026-11-13, the pedal's (`../tools/title_block.py` is not applied to a copy).
