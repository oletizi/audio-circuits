Task 9a report: the h7-pedal usb, midi_i2c and fsw_led pages

RENDERS FIRST (150 dpi PNG, white background)
- usb: /private/tmp/claude-501/-Users-orion-work-audio-circuits-work-digital-pedal-platform/c729a991-f777-4832-b741-bdd4bc3b0883/scratchpad/t9a/final/usb-white.png
- midi_i2c: /private/tmp/claude-501/-Users-orion-work-audio-circuits-work-digital-pedal-platform/c729a991-f777-4832-b741-bdd4bc3b0883/scratchpad/t9a/final/midi_i2c-white.png
- fsw_led: /private/tmp/claude-501/-Users-orion-work-audio-circuits-work-digital-pedal-platform/c729a991-f777-4832-b741-bdd4bc3b0883/scratchpad/t9a/final/fsw_led-white.png
- Committed SVGs: drafted/h7-platform/h7-pedal/usb.svg, midi_i2c.svg, fsw_led.svg

All three pages are UNREVIEWED. Nothing was sent to the owner.

STATUS: DONE_WITH_CONCERNS (concerns at the end; none withholds a page; no ERC allowance was needed)

COMMITS (pushed to origin feature/digital-pedal-platform; no AI attribution)
- 766dda7 draughting: net_strokes.py places a mirrored part's pins as the sheet draws them
- 37aaf63 h7 pedal: the usb page
- 0185444 h7 pedal: the midi_i2c page, and page notes in the shared tools
- 33b210c h7 pedal: the fsw_led page

PAGES
| page | sha256 | verify.sh | block sheet under one-block root | crossings | ports on wrong net |
| --- | --- | --- | --- | --- | --- |
| usb | efe062770501a63ad44dfe33558fcb54f7bd6676b5bab682b25278317aecb653 | exit 0, model 0/0/0/0 | /usb/ 0 errors, 0 warnings | 7 (draft 23) | 0 of 6 |
| midi_i2c | fb12cf76ea6924f8cc1a983c9eaed4f85a004e15e399836941852d0e818afc4f | exit 0, model 0/0/0/0 | /midi_i2c/ 0 errors, 0 warnings | 1 (draft 0) | 0 of 9 |
| fsw_led | de6b3e173b854daef218356aa2ade4c1b66cdd5277eed411b969780865fb2021 | exit 0, model 0/0/0/0 | /fsw_led/ 0 errors, 0 warnings | 0 (draft 1) | 0 of 7 |

Every page fits US Letter; 0 orphan junctions, 0 tees without a dot, 0 collinear pairs, 0 multi-stroke
wire groups; symbols and pins unchanged from the draft. Full before/after tables are in RECORD.md, one
section per page.

STEP: make draught-doctor matched every pinned tool. make draw (the replay's) drafted all fifteen
blocks: no ADVISORY section, one NO INDEPENDENT NETLIST block; usb on A4, midi_i2c and fsw_led on A5,
each re-papered to US Letter and fitting the frame (of the nine Task 8 drafts only codec overshoots,
east by 8.213 mm). replay.sh now checks all fifteen draft sha256s (it checked six).

SHARED-TOOL CHANGES
1. net_strokes.py ignored a symbol's mirror (766dda7). On the usb draft copperhead mirrors J7, so J7's
   pins were seeded at unmirrored places, J7's SBU2 (no net) landed on another net's wire, and the tool
   crashed sorting a None net name. It now reflects after rotation, as pins.py does, and refuses an
   unknown mirror atom. Measured over every committed .kicad_sch (drafted/, tests/fixtures/,
   docs/research/, circuits/) and the 15 pedal drafts: no sheet where old and new both run and
   disagree; five the old tool crashed on now run (pultec-low-boost, two research sheets, the usb and
   expr_ref drafts). New test tests/draught/net-strokes-mirror.test.ts (the approved pultec-low-boost
   page, one mirrored pot): passes with the fix, fails with the previous tool.
2. Page notes (0185444). page.Wiring.note(lines, at) emits an akcli add_text (lines joined by
   chr(10)); text_edits.py step 4 left-justifies each note (akcli writes no justify; KiCad centred a
   probe note) and refuses a count other than layout.NOTES's; its caption regex now requires the
   caption's (at ...) to end the line (copperhead's form, not akcli's). A page without NOTES gets no
   op and no edit.
   - Pedal replay into a new directory: every sha256 reached, the six earlier pages byte-identical.
   - Module replay into a new directory: exit 0, 14 byte-identical lines (every sheet, root, .kicad_pro).
3. Measured, not changed: KiCad mirrors a field's justification on a part mirrored left to right (as
   on a rotation of 90/180). On usb's U15 a field written "left" rendered right-justified, so U15's
   layout.py writes "right". text_edits.py flips only for rotation; I did not extend it to mirrors
   (that would change no earlier page, but I did not test it on the module).

TABLES
- pwr-flag-homes.ts: 3V3_D homed on the ROOT. /usb/ reported power_pin_not_driven on "Symbol U15
  Pin 10 [VCC, Power input, Line]". Survey of h7Pedal(): 3V3_D's pins are J2 pin 18 (passive),
  passives, and U10/U15/U16 VCC (power_in); no power output.
  - Effect on earlier pages: only interface has a 3V3_D port. Its one-block root `/` went from 66 to
    64 warnings. All six earlier pages still verify exit 0 at 0/0 on their block sheets, sha256s
    unchanged.
- cross-page-drivers.ts and erc-allowances.ts: unchanged (still no allowance).
- decisions.md: no new entry (no allowance or ruling was needed).

MIDI_PIN4 / MIDI_PIN5 (the brief's specific question)
- Neither is drawn to anything; each ends in its hierarchical label at the east edge, pointing east.
  No connector or stand-in part on the page.
- Sheet alone: MIDI_PIN4's label reports pin_not_connected (as all nine labels do, with no parent
  sheet); MIDI_PIN5's reports isolated_pin_label, a warning (one pin, R92's 1).
- Under the one-block root: /midi_i2c/ is 0 errors, 0 warnings. On `/`, MIDI_PIN4's stub label is one
  of three label_dangling errors (with 3V3_P and MIDI_UART_TX), which erc_sheets.py admits for every
  page's stubs; MIDI_PIN5's stub is an isolated_pin_label warning.
- So no ERC error comes from the ruled omission on the block's sheet, and I did NOT propose
  CR-PEDAL-MIDI-UNDRAWN-ERC. On the assembled root (Task 11) these two sheet pins reach no other
  sheet, and a dangling-label finding there is to be expected; that is the root's check, and the
  allowance ruling, if wanted, belongs with it (recorded in RECORD.md's midi_i2c section).
- The page note (text on the sheet) states:
  - The MIDI OUT connector and the CA-033 ferrites are not drawn (CR-PEDAL-MIDI; MIDI-OUT-CONNECTOR).
  - The MIDI IN receiver is not drawn until MIDI-IN-RECEIVER-STOCK closes.
  - An I2C expansion connector is not drawn (CR-PEDAL-I2C-EXPANSION; I2C-EXPANSION-CONNECTOR).
  - J8 (USB-08, OWN-04) is drawn and NOT FITTED (CR-PEDAL-POPULATION class 2).
  RECORD.md quotes it and tabulates each undrawn part with its open row (open-items.md lines 62, 73,
  128, 129) and ruling.

RECORD.md, REPLAY.md, REPLAY
- RECORD.md:
  - sheet and status rows (UNREVIEWED);
  - the nine new drafts' sha256 table and their make-draw facts;
  - draft-suite rows;
  - the mirror and page-note repair notes;
  - "The tables after Task 9a";
  - one section per page. Each section has:
    - every ruling id the block's module cites, plus the symbol/pin rulings;
    - checklist items (USB-01/02/04/05, USB-08, CTL-04/05) named as checklist items, not rulings;
    - drawing choices;
    - before/after tables;
    - every ERC warning with its cause, checked against the sheet;
    - an extends field table for each stock extends symbol: U14 USBLC6-2SC6 (parent USBLC6-2P6,
      SOT-666 footprint trap), Q9 AO3401A (parent TP0610T), Q7/Q8 AO3400A (parent Q_NMOS_GSD);
    - why the page has its crossings, as observations;
    - observations of the page.
  - 0 NUL and 0 CR bytes (counted). The forbidden words appear nowhere in the added text (grep).
- REPLAY.md: three end rows, the fifteen-draft start row, the NOTES file-table entry.
- replay.sh: BLOCKS = all 15 with draft sha256s; REPAIRED gains usb, midi_i2c, fsw_led; three
  repair_block calls.
  - Replayed into a new directory after each page; the last (scratchpad/t9a/replay-fsw): exit 0,
    "every sha256 reached".
  - interface 963777f3..., entry 5352fd5b..., pf 7096a9be..., modsw 89ed82bc..., prail f440c0c3...,
    ldo_vmid 584cdc4c..., usb efe06277..., midi_i2c fb12cf76..., fsw_led de6b3e17... are each
    byte-identical to the committed sheet.

DRAWING CHOICES (each in its layout.py and RECORD.md)
- usb:
  - J7 west; U14 at rotation 0 with each I/O pair joined by a loop round the body (D+ over, D- under).
    The symbol's pins 1/6 and 3/4 are separate pins: the first version ran each data row through U14
    and verify.sh refused it on netMembership.
  - U15 mirrored left to right, so its connector side faces U14.
  - USB_VBUS_SENSE's label mid-page.
  - A top GND row joined round J7's west side.
  - The 7 crossings, each forced by pin order: the J7 D-/D+ swap; the VBUS drop over the D+ loop; the
    GND drop under the D- loop; the CC/C58 GND bar over VBUS; S's drop over OE; the 3V3_D vertical to
    R83 over USB_DP and USB_DM.
- midi_i2c:
  - The MIDI OUT chain west to east; Q9 mirrored top to bottom.
  - J8 turned 270 and mirrored, pins up (3V3_D, TX, RX, GND).
  - The lower 3V3_D row is joined to the top one west of MIDI_UART_TX's label.
  - 3V3_P's and MIDI_UART_RX's labels mid-page.
  - C61's GND drop crosses the gate row once (U16's VCC is above the chain, its GND below).
- fsw_led:
  - The LEDs west, the footswitches east, each channel 2 the mirror of channel 1 about one GND row.
  - The rail rows joined outside the labels. No crossing.
- Undrawn-net strokes follow copperhead's family rule (engine.ts netColorsOf), written out in each
  layout.py.
- Fields, rectangles and the note were moved after renders; 300 dpi crops of usb and midi_i2c were
  looked at.

CHECKS (after the last commit)
- bun run typecheck: clean (exit 0).
- PEDALS_REPO=... port-execution verify.sh: 17 PASS, 0 FAIL.
- Carrier sha256 c9355a88d72d589edccc457b3648e0141baf9f5cceb231adb94c3af69061d8f8: unchanged.
- Module: replay into a new directory exit 0, 14 byte-identical; verify-root.sh "every check passed";
  erc-control.sh "every control came out as stated".
- Pedal erc-control.sh: "every control came out as stated".
- verify.sh on all nine pedal pages: exit 0 each.
- bun test: 3314 pass, 1 fail. The failure is the pre-existing tests/stripboard/temp-scratch.test.ts,
  flagging only "schgen-trial/comparator-controls.test.ts: 1 unnamed site(s)".

CLAUDE.md drift: spot check, not a full diff. Five passages of the injected copy were each found once
on disk, and a control phrase was found 0 times. The file was last changed 2026-11-01.

FETCHES: none (no data sheet was needed; every part, value and pin came from the Task 8 model).

CONCERNS
1. usb has 7 crossings. Each is forced by pin order, as above. I found no arrangement with fewer that
   keeps J7 west and the MCU side east; the owner judges the page. The approved carrier and module USB
   pages used power symbols, which a block page may not (CR-MODULE-PAGE-RAILS).
2. Labels mid-page: USB_VBUS_SENSE (usb), 3V3_P and MIDI_UART_RX (midi_i2c), placed so that a rail or
   GND could pass. Recorded as observations.
3. Shared-tool changes beyond the brief: the net_strokes mirror fix, and page notes in page.py and
   text_edits.py. Earlier pedal pages, the module and all other committed sheets were checked
   unchanged, as above.
4. The MIDI_PIN4/MIDI_PIN5 sheet pins on the assembled root (Task 11) will likely need the allowance
   the brief sketched; it is not needed for this page.
5. text_edits.py does not flip justification for a mirrored part; usb's U15 works around it in its
   layout.py. Extending the tool is untested on the module.
6. The pedal pages are still not registered in tests/circuits/drafted-render-binding.test.ts (7a
   concern).
7. One process slip: two of my Bash calls used heredocs containing '#' characters (the RECORD.md usb
   append and a Python edit), against the standing instruction. No file was affected; later edits used
   the Edit and Write tools.
8. Pre-existing failures, not mine: tests/stripboard/temp-scratch.test.ts; make check at
   boards/pt2399-core (not run).


FIX ROUND 1 (review: task-9a-review.md, Minors 1-5)

STATUS: DONE. Commit 8246d2d, pushed (no AI attribution). No sheet changed: every pedal page's and
every module page's sha256 is the same as before, and so is the carrier's.

1. net-strokes-mirror.test.ts docstring: it now states what the former tool actually does on
   pultec-low-boost, measured here with commit 766dda7's parent. It exits 1 with "net_strokes: net GND
   carries [... (color 130 50 170 1) ..., ... (color 70 70 70 1) ...] on the draft - not choosing", the
   two-stroke refusal: RV1's pin 1 (GND), unmirrored, landed where lo_boost_in's purple wire ends. The
   TypeError is attributed to the usb draft, where it happened.
2. RECORD.md, usb "wires, total length": now 1120.14 mm. counts.py on the committed sheet reads
   "wires 71; total length 1120.14 mm". The row says it read 1115.06 before.
3. Controller ruling, the mirror trap, applied in text_edits.py:
   - A part mirrored left to right, (mirror y), now swaps left and right justification. This combines
     with the rotation 90/180 swap.
   - A justified field on a part mirrored top to bottom at rotation 90/270 is refused, because that
     case is unmeasured. No page has one: modsw's Q1 is rot 270 + mirror x, with centred fields.
   - Each part's mirror is now held to layout.PARTS, as its position and rotation already were.
   - Layouts now state the justification the page shows:
     - usb U15: "left". Its FIELDS comment was rewritten.
     - midi_i2c J8: "right". J8 (rot 270, mirror y) had the same trap: it was written "left" and read
       right-justified on the page. The brief named only U15.
   - Results:
     - Pedal replay into a new empty directory: exit 0, "every sha256 reached"; all nine pages
       byte-identical.
     - Module replay into a new directory: exit 0, 14 byte-identical.
     - Carrier: c9355a88... unchanged. Its repair uses its own copy of the tools.
   - New test, tests/draught/text-edits-mirror-justify.test.ts:
     - On a copy of each committed page, with the wire strokes and the note's justify reset to akcli's
       form, text_edits.py reproduces the committed bytes.
     - U15 is written "right" and J8 "left".
     - Control: U15's layout set to "right" makes the tool write "left".
     - The test uses fs.mkdtempSync with fs.rmSync in finally; the temp-scratch guard does not flag it.
4. The mirror test now also asserts the strokes of RV1's two nets. GND is (70 70 70) and lo_boost_in is
   (130 50 170). These are the strokes of the wires ending at RV1's mirrored pins, read off the sheet
   with kicad_sheet.
5. decisions.md: a new entry, CR-PEDAL-SYMBOL-AO3400A-AMENDED.
   - Labelled "Controller ruling (the owner may override)". It adds Q_LED1 and Q_LED2 (fsw_led's Q7 and
     Q8) to the cost list, and its Amended clause says why it is not inline.
   - Placed after the last CR-PEDAL entry, before "What this document does not carry". The diff's only
     hunk starts at line 2213. The highest decisions.md line any test cites is 2210, so no cited line
     moved.
   - 0 NUL and 0 CR bytes.

CHECKS (after the fix)
- verify.sh: exit 0 on all nine pedal pages (usb, midi_i2c, fsw_led included).
- typecheck: clean.
- Port verify.sh: 17 PASS, 0 FAIL.
- Module verify-root.sh: "every check passed".
- Module and pedal erc-control.sh: "every control came out as stated".
- bun test: 3316 pass, 1 fail. The failure is the pre-existing temp-scratch test, flagging only
  "schgen-trial/comparator-controls.test.ts: 1 unnamed site(s)".

CONCERNS
- J8's layout entry was changed as well as U15's (the same trap). Neither page's bytes moved.
- The rot 90/270 + mirror x case is refused, not measured. A later page that wants justified fields on
  such a part needs a render measurement first.
