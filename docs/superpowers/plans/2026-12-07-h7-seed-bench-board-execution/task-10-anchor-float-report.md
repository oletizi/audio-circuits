Task 10: anchor float defect (size search refused staging 270x108)

ROOT CAUSE
tools/pcb/footprint-poses.py converted millimetres with pcbnew.FromMM. In KiCad 10 that is
int(float(mm) * float(pcbIUScale.IU_PER_MM)), so it truncates (read with inspect.getsource from this
machine's bindings). 263.9 * 1e6 is 263899999.99999997 in floating point, so KiCad stored 263899999 nm.
The anchor arithmetic (270 - 6.10) was right. The exact read-back in place-anchors.ts was right too.
Running every candidate the search derives through the real writer, before the fix, found four sizes that
refuse:
- 265: J19 at 258.899999
- 270: J19 at 263.899999
- 310: J2 at 260.310999
- 315: J2 at 265.310999

FIX
- tools/pcb/kicad_nm.py: nm(mm) = int(round(mm * IU_PER_MM)), the nearest integer nanometre. footprint-poses.py
  uses it for anchors and for parking.
- The read-back check is unchanged and still exact. KiCad stores board coordinates as integer nanometres, and a
  six-decimal mm figure names exactly one count. A figure that is not a whole count still refuses at read-back.
- tools/pcb/update-from-schematic.py has the same FromMM truncation on its populate grid. Its behaviour is left
  as is and a comment beside the call says why: changing it would change the bytes of re-populated committed
  boards, and so the size-search identities bound to them.
- decisions.md: CR-BENCH-ANCHOR-NANOMETRE (what, fix, what was not changed, resume, cost if wrong).

TESTS (both failed before the fix, both pass after it)
- tests/pcb/place-anchors.test.ts: a new case that anchors at x 263.9 on the fixture board.
- tests/circuits/h7-seed-bench-anchor-poses.test.ts (new): every candidate from OUTLINE_SEARCH.bench.lowerBound
  plus outlineCandidates (140..405 x 108, 270 asserted among them), written through pcbnew on a copy of the
  committed board and read back exactly.
- Run: bun test tests/pcb/place-anchors.test.ts tests/circuits/h7-seed-bench-anchor-poses.test.ts: 7 pass, 0 fail.
- bun run typecheck: clean.
- tests/pcb/anchors-check.test.ts "anchors survive the run" fails. It checks the h7-seed-prototype (box)
  committed board against its recorded anchors with a pure file read and never calls the writer. It is not
  caused by this change, and the box is off-limits, so it was not touched.

COMMIT
95293c3a "pcb tooling: write anchor and park poses at the nearest nanometre (CR-BENCH-ANCHOR-NANOMETRE)"
(pushed). Box guard: git diff --quiet 62f46517 HEAD over the four box paths was clean.

SEARCH
Launched detached with nohup, appending to size-search.log. pid 44448.
A record's identity does not include the writer's source, so 405x108 resumed. Log lines:
  RESUME 405x108: its record's identity f3898e977f41026c1a0a96650cb4c93bdf0da1265ac5d141ce06d9257312f641 is the candidate's; seeds judged: 1,2,3,4
  PASS   405x108: a passing run
  PROBE 270x108: bracket below .. 405x108 (passes)
  RUN    270x108 seed 1
  RUN    270x108 seed 2
