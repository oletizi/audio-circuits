# h7 Seed bench board: placement intent, rules, policy, fab floor and DRC rules - owner approval

The h7 Seed bench board plan, Task 9 step 3 (docs/superpowers/plans/2026-12-07-h7-seed-bench-board.md).

## What was shown

`renders/intent.png` (sha256 `551308d0076a2448c44f0fb5376c9240a470128fe29379254ec10d42085a4639`),
rendered from the files at commit 79444c78, after the independent review and its three re-reviews
came back ready. It was sent to the owner on its own, with only the question:

> These are the zones the placer will work to on the bench board, with the Seed where it will sit. What is your verdict?

Before it, the two questions the review left open went to the owner and were answered 2026-12-08,
*"yes to both"*: J19 (the USB-C receptacle) fixed in place before layout, docs/known-gaps.md G337;
and routing-program options allowed for this plan, G338.

## The owner's words, verbatim (2026-12-09)

> approved. proceed

## The files this approval binds

The five files below bind only while their sha256 matches. A changed file invalidates this record
for that file, and it goes back to the owner.

| file | sha256 |
| --- | --- |
| floorplan-intent.json | `71f850b875151457cd97e954d602b607446c22a4e237e0ed0c78faec51f7b7cf` |
| placement-rules.json | `2b37f454ebd432175b8a68054013ca317d3ac2aa69d5d7d46ab4bd05eeec1bda` |
| placement-policy.json | `b49e22dedd0f3c1249385893a3495ab8336b2f737ae1dd0a1d4d4d0279ead737` |
| route-fab-floor.txt | `637984b8d1dc8a2ff60248a1249ef77d936d3a43735e655557a4881264b85007` |
| h7-seed-bench.kicad_dru | `39ef9a32dcaad6effe1c42a7c51c328730f611a915d0a478fa06c5c588bc2097` |

(History: as first recorded on 2026-12-09; later amendments below replace hashes in the table, see the fix-round-1 amendment.) The first four hashes are of the files after one edit made on recording the approval: each file's
"DRAFT, not approved" status text was replaced by text saying it is reviewed and owner-approved; in
placement-policy.json the routing-flag proposal's status became "ACCEPTED" under G338; and in
placement-rules.json J19's spec departure now cites G337 instead of awaiting the owner. No zone,
rule, severity, predicate, flag or figure changed in that edit; `git diff 79444c78` on the four
files shows the status text alone. The .kicad_dru is unchanged from 79444c78.

## Amendment, 2026-12-09: the DRC rules accept the standard footprints (G339)

KiCad DRC on the committed board found 50 clearance, 32 annular-width and 14 hole-to-hole reports, every
one inside a single footprint: J19 (`Connector_USB:USB_C_Receptacle_GCT_USB4085`), Q1, Q3, Q4, Q5
(`Package_TO_SOT_THT:TO-92_Inline`) and U15 (the TI DGN0008D VSSOP). The owner was shown
`docs/h7-seed-bench/footprint-question/` and asked whether to keep these parts and relax the rules, or
move four of them to other footprints. Their words, verbatim (docs/known-gaps.md G339):

> You should use standard footprints. Why would you suggest using non-standard footprints?

So the five footprints stay, and three rules were appended to `h7-seed-bench.kicad_dru`, the text from
`docs/h7-seed-bench/footprint-question/FACTS.md`, "The rule option (ii)": pads inside one footprint may
sit 0.15 mm apart; component-hole rings of J19, Q1, Q3, Q4 and Q5 may be 0.15 mm; J19's own holes may be
0.45 mm apart. The two earlier rules (hand-assembly courtyard 2 mm, no silkscreen under a washer) are
unchanged, and no other criteria file changed. The table above carries the new file's sha256
(previously `4bb0d6ec03b24a5ff74990dea1afa77f6c762ffe9f153449cdbc50f64704cca6`). With the new file, DRC
on the committed board reports 4 violations (3 silkscreen-at-edge warnings, 1 courtyard overlap C17 / MH3)
where it reported 100.

The 0.15 mm component rings are below PCBWay's published 0.254 mm component-ring figure; that departure is
recorded in `docs/standards/pcbway-fab-rules.md`.

## Amendment, 2026-12-10: a routing-program option added under G338

`placement-policy.json` gained one entry, in `operations.route.allowed` and nowhere else: `--grid-step`, allowed at
`0.05` only, with its reason (the router's search grid on the fine-pitch passes; docs/h7-seed-bench/decisions.md
CR-BENCH-ROUTE-GRID). G338 is the owner's permission for exactly this (their words, *"yes to both"*); the entry in
docs/known-gaps.md records what it binds: the bench's policy may list routing-program options the plan needs, each
with its reason, and it removes or loosens no criterion - the policy's post-conditions and the fab floor stand. No
clearance, track width, via size, fab floor, predicate, post-condition or other entry changed; `git diff` on the file
shows the one added entry and the comma it needs after the entry before it. The table above carries the new sha256 (previously
`1176a9a7ccfa755641400b58726fabfe74da9b287affabe6b38a16cc7a1ba60e`). The other four files are unchanged.

## Amendment, 2026-12-10: the --grid-step reason widened to the closing pass (G338, ruling R34f)

The `--grid-step` entry's reason text in `operations.route.allowed` now says where the runner uses the option: on the
fine-pitch passes and on the closing pass, which routes only the nets the whole-board pass left open with every other
net excluded (docs/h7-seed-bench/decisions.md CR-BENCH-ROUTE-CLOSING). Where an allowed option is used is a stated
reason, not a criterion. The entry's flag and value (`0.05`) are unchanged, and so is every clearance, width, via size,
fab floor, predicate and post-condition. G338 is the owner's permission for routing-program options with their reasons
(their words, *"yes to both"*). The table above carries the new sha256 (previously
`8cf42dbdc7d520c4e8583c4ad0e7d242c71c7ecf143c8fe8da7335c5f017da2e`). The other four files are unchanged.

## Amendment, 2026-12-10: the --grid-step reason states the closing pass's measured result (G338, review m-8)

The `--grid-step` entry's reason text in `operations.route.allowed` now also states what the closing pass measured on
405 x 108 seed 1: it joined one of four ground islands to another and left three, and one other net open, 4 unconnected
items against 5 without it (docs/h7-seed-bench/decisions.md CR-BENCH-ROUTE-CLOSING). The text was made after the size
search finished, because a policy edit during the search would have changed every later size's identity. The entry's
flag and value (`0.05`) are unchanged, and so is every clearance, width, via size, fab floor, predicate and
post-condition. G338 is the owner's permission for routing-program options with their reasons (their words, *"yes to
both"*). The table above carries the new sha256 (previously
`8515315245ddd4b61d8b206e6d9834a974c49a5031251a81816241c130614be6`). The other four files are unchanged.

## Amendment, 2026-12-11: the 2 mm part spacing replaced by the courtyard (G341)

The owner's decision for this board, docs/known-gaps.md G341, their words verbatim:

> remove my 2 mm rule in favor of industry best practices

Read as the box board's ruling R25 read the same words under G326: the footprint courtyard is the spacing, courtyards
may touch but never overlap (KiCad Library Convention F5.3, citing IPC-7351C). Recorded for this board as
docs/h7-seed-bench/decisions.md CR-BENCH-PART-SPACING-COURTYARD. G315 is not withdrawn; it still governs other boards.

What changed, and nothing else:

- `placement-rules.json`: `separation.part_to_part` min_gap_mm 2.0 to 0.0, with its what, why, source and enforcement
  rewritten to cite G341, and a note that G315 no longer binds this board; `derived_from` names G341; the decoupling
  bound's derivation notes it was made at 2 mm and stays feasible (the 10.0 figure is unchanged). It cites the box
  version's ruling R25 by name and through docs/h7-seed-bench/decisions.md, not by a box-version path, which the bench's
  isolation test refuses in a criteria file.
- `placement-policy.json`: the placer's required `--clearance` 2.0 to 0.25 (the board's copper clearance; the placer's
  one clearance is both courtyard gap and pad clearance), its forbidden entry to "any value but 0.25", and the texts
  that named G315's 2 mm now name G341. The `kicad_dru` description, which said "Two rules" though G339 had made it
  five, now lists them.
- `h7-seed-bench.kicad_dru`: regenerated by `bun circuits/h7-seed-bench/layout/drc-rules.ts --write`; its first rule is
  now "courtyards touch, never overlap (G341)", courtyard_clearance min 0mm at error. The washer and G339 rules are
  unchanged.
- `floorplan-intent.json`: `envelope.size_bounds_mm.width.min` 140.61 to 80.94, the parts' floor re-derived by
  circuits/h7-seed-bench/layout/zone-fit.ts at the approved gap, and the texts that cited G315's 2 mm (the envelope's
  why, the fractions' derivation, the legality budget's overlap line). No zone, fraction, block, edge connector,
  budget or tolerance changed.

`route-fab-floor.txt` is unchanged. The table above carries the new sha256s (previously: floorplan-intent.json
`377ab216fb32d3c42ec8bc0fa3920a2964cb366b7b7078ac3c904f54970e1800`, placement-rules.json
`b360ea17b55efb4d45619f9ae984fda8d08b688323e7baf400d356570ebf918e`, placement-policy.json
`ebf42a2c6ba29515abfe643a3f8c9acba40f6fde15c0cdcafe42167dad8c1d74`, h7-seed-bench.kicad_dru
`306069fab0bf0a127b9eb8ede2cac5592a5cd5b9040df42a260952bc7e6739d4`).

Consequences outside these files: the intent's first fit falls from 148.3 to 139.7, so the provisional outline
(`OUTLINE_SIZE`) and the size search's lower bound are 140 x 108, and the committed board's geometry was rewritten at
140. `renders/intent.png`, the page the owner approved, was drawn at 150 and is not redrawn.

## Amendment, 2026-12-11: G341 fix round 1 (review of the G341 change)

- `placement-rules.json`: the courtyard rule's `enforced_by` text was corrected. The DRC test now reads KiCad's own
  measured gap. At min 0, KiCad 10 fails courtyards it measures as 0.0000 apart (touching or overlapping) and passes a
  0.05 gap, so DRC holds a positive gap, slightly stricter than "may touch". A second test raises the rule in a scratch
  copy to show that KiCad applies it by name. Only the text changed: the figure, the rule and the enforcement are the
  same. The table above carries the new sha256 (previously
  `b294d8c0eb7906f78d002caef4b438d622b82df151ba6c4bd8cd38c832d759c7`).
- **THE PAGE THE OWNER APPROVED NO LONGER DESCRIBES THE COMMITTED STATE, AND THE REDRAWN ONE AWAITS THEIR VERDICT.**
  - "What was shown" above records `renders/intent.png` at sha256
    `551308d0076a2448c44f0fb5376c9240a470128fe29379254ec10d42085a4639`. That is the page drawn at 150 x 108, with a
    first fit of 148.3 and a caption about parts "2 mm apart".
  - Under G341 the committed state is 140 x 108 with a first fit of 139.7, so the page was redrawn with
    `bun docs/h7-seed-bench/intent-render/intent.ts`. The caption now states the gap the rules file gives.
  - The redrawn `renders/intent.png` has sha256 `1111283dc548fee0bdf6231f8b31807ff5cd90f49db8455582ccda150042b527`.
  - It has NOT been shown to the owner and is NOT approved. The 150 page's approval does not transfer to it. It goes to
    the owner, with a question only, and their verdict is recorded here when given.
  - The zones are fractions and did not change, so the five files the table binds are unaffected by the redraw.
- **The "first four hashes" passage under "The files this approval binds" is stale.** It describes the table as first
  recorded on 2026-12-09. Every amendment since then has replaced hashes in that table, and each one records the hashes
  it replaced. Read that passage as history of the first entry, not as a description of the current table.
