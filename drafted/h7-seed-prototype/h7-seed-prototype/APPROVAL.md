# h7 Seed prototype: placement intent, rules, policy and fab floor - owner approval

Plan 2, Task 7, step 3 (docs/superpowers/plans/2026-12-02-h7-seed-prototype-layout.md).

## What was shown

`renders/intent.png` (sha256 `e70c865a36443a39364dde522d053c868765aff5aa07fc280cdf3d9599b1456a`),
rendered from the files at commit f3fe2177, after the independent review and its re-reviews came back
with no open findings. It was sent to the owner on its own, with only the question:

> These are the zones the placer will work to on the main board. What is your verdict?

## The owner's words, verbatim (2026-12-03)

> looks good. approved

## The files this approval binds

The four files below bind only while their sha256 matches. A changed file invalidates this record
for that file, and it goes back to the owner.

| file | sha256 |
| --- | --- |
| floorplan-intent.json | `881d8db997f41fa898b9d5e78681ffa6d6cbf51ec1f1fe65d4f9350042c7dcc4` |
| placement-rules.json | `6e2147766868bc5939bf92bcc2011eb3aa62c43a17bf0750848f1de83ac0f771` |
| placement-policy.json | `b611605ee9248470e88d3fd242916989ee043bc85739234f7a0660ef596187cf` |
| route-fab-floor.txt | `73bd101c03fcf3e827e0c7c0fe488ca2e1703babeec48a52b105c837dde02b6a` |

These hashes are of the files after one edit made on recording the approval: each file's
"DRAFT, not approved" status line was replaced by a line saying it is reviewed and owner-approved.
No zone, rule, severity, predicate or figure changed in that edit; `git diff f3fe2177` on the four
files shows the status lines alone.

## Amendment 1 (2026-12-04): routing-program flags added to placement-policy.json

The owner was asked: *"May I add `--no-fix-drc-settings` to the approved rules, so routed boards are
checked against the board-maker's minimums instead of the loosened ones?"* Their words, verbatim
(recorded as docs/known-gaps.md G327):

> yes, yoy may add any option/flag to the routing program you need to complete your plan

Under that decision three `allowed` entries were added to placement-policy.json, each with its
reason in the file: `--no-fix-drc-settings` on `route` and on `zone-refill` (route_planes.py), and
`--output` on `zone-refill` (the kicad-cli refill's report path). Nothing was removed or loosened;
every post-condition and the fab floor stand. The policy's sha256 at the original approval was
`f64e973763cce59eae9ff411e22d09905dffca6cf1714110d73aa753fbbb95a7`; the table above carries the
amended file's. The other three files are unchanged.
