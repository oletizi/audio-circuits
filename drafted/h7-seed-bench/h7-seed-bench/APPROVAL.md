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
| floorplan-intent.json | `377ab216fb32d3c42ec8bc0fa3920a2964cb366b7b7078ac3c904f54970e1800` |
| placement-rules.json | `b360ea17b55efb4d45619f9ae984fda8d08b688323e7baf400d356570ebf918e` |
| placement-policy.json | `1176a9a7ccfa755641400b58726fabfe74da9b287affabe6b38a16cc7a1ba60e` |
| route-fab-floor.txt | `637984b8d1dc8a2ff60248a1249ef77d936d3a43735e655557a4881264b85007` |
| h7-seed-bench.kicad_dru | `4bb0d6ec03b24a5ff74990dea1afa77f6c762ffe9f153449cdbc50f64704cca6` |

The first four hashes are of the files after one edit made on recording the approval: each file's
"DRAFT, not approved" status text was replaced by text saying it is reviewed and owner-approved; in
placement-policy.json the routing-flag proposal's status became "ACCEPTED" under G338; and in
placement-rules.json J19's spec departure now cites G337 instead of awaiting the owner. No zone,
rule, severity, predicate, flag or figure changed in that edit; `git diff 79444c78` on the four
files shows the status text alone. The .kicad_dru is unchanged from 79444c78.
