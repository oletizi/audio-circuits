Task 7c re-review, fix round 1 (19414c9..da25117). Read from the diff file and the report; no tests re-run.

### Finding Verdicts

- Important 1 (net_strokes.py not converted to multi-unit; false cause in record) - ADDRESSED. draughting/pages/net_strokes.py now loops `sheet.instance_pins(s)` (diff lines 357-365). layout.py's UNDRAWN_STROKES drops VMID_L and VMID_R, keeping only 5V_A_CODEC, and its comment now states the real cause. net_strokes.json gains VMID_L and VMID_R with `(color 130 50 170 1)`, the value the hand entries carried. RECORD.md's "drew no wire for" is struck and the multi-unit note names net_strokes.py. No .kicad_sch is in the file list, and the report says replay reaches 584cdc4c... and the module's shas.
- Minor 1 (instance_pins weaker re-implementation, no Pin.name, no count check) - ADDRESSED. kicad_sheet.py: Pin gains `unit`; lib_pins tags each pin from its enclosing sub-symbol and refuses a pin in no sub-symbol; instance_pins is a one-line filter over lib_pins. Names and the require_complete check now apply. The report gives a 61-sheet comparison.
- Minor 2 ("OUT_A"/"OUT_B" slip) - ADDRESSED. RECORD.md now reads "OUT A" and "OUT B".

### Confirmations asked for

- No .kicad_sch in the diff: confirmed. The changed files are RECORD.md, layout.py, net_strokes.json, kicad_sheet.py, selftest.py, net_strokes.py and the new test. git diff --stat shows 0 .kicad_sch lines.
- tests/draught/net-strokes-multi-unit.test.ts could fail on the old tool: yes by reading. The old tool placed every library pin at each instance, last instance winning, so on the dual-op-amp fixture it would find only the supply unit's nets (VCC, VEE). The test expects all six, so it would fail. The report says it was run against the swapped-in previous tool and failed. I did not re-run it.
- RECORD.md new text makes no quality claim about a drawing: the added lines say "OUT A"/"OUT B", the stroke source, and that the tool fails on the former one. None of better, best, good, clean, readable or legible appears in them.

### New Breakage in the Fix Diff

None blocking. Observation, Minor: lib_pins now raises SheetParseError for a sub-symbol not named `<name>_<unit>_<body style>`. That applies to every sheet read, where before only multi-unit instance_pins did. The report's 61-sheet run had 0 parse errors, which covers the repository's sheets. A future library symbol with a different name form would now refuse loudly, which fits the repository's rules.

### Out-of-Scope Observations

Minor 3 (empty list for a lib_id with no entry) and Minor 4 (standInKind called twice) are left, as the report states. Both are non-blocking.

### Verdict

**Fix round:** All findings addressed, no new Critical/Important breakage.
