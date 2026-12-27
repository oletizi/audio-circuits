# Requirements verdict: h7-seed-stack-seed

Reviewer: independent requirements reviewer (agent), part-selection plan Task 9 Step 2. I did not write these
requirements. They were reviewed at commit `6a961676`, `circuits/h7-seed-stack/bom/seed.ts` (`bomRequirements`),
against `circuits/h7-seed-bench/blocks/seed.ts`, the stack's layout height model and the stack design's owner
decisions.

**Overall: CHANGES REQUIRED** (J1 and J2), and the proposed owner question should not go to the owner.

## Positions

| Designator | Id | Requirement | Verdict | Reason |
| --- | --- | --- | --- | --- |
| J1, J2 | `seed_j_seed_a/b` (bom:15-28) | envelope 801-43-020-10-012000, tier 1, "pending the owner" | **FAIL** | Stricter than anything the circuit needs, held only on an owner question that the repository already answers. See below. |
| J38, J39 | `bus_seed_*` | envelope ESQ-1x4-14-G-D | PASS | As on every board (circuits/h7-seed-stack/bus.ts:31-35). |

## The socket question can be settled from the repository

The proposal asks the owner whether the Seed's seated height matters on the stack (proposal, "Owner questions" 1),
and holds J1/J2 to the Mill-Max part alone until he answers. The repository already answers it.

- **The owner put the Seed at the back, and said depth does not limit the stack.** From
  docs/superpowers/specs/2026-12-12-h7-seed-stack-design.md:31-36, decisions 2 and 3, verbatim: *"my eurorack case is
  a custom-built 19" rack unit with an open back--there's at least 16 inches of depth behind the front panel"* (the
  spec: "Depth does not limit the stack") and *"We can mount the seed at the end of the stack so it's easy to reach
  from behind."* The board order is in the same spec at :94: "7 | Seed, at the back".
- **The stack's height model sets no limit on the Seed board.** circuits/h7-seed-stack/layout/heights.ts:113-114 says
  `REARMOST = "seed"` ("nothing stands behind the Seed board's back face"). `heightCensus` (heights.ts:127-150) checks
  the rearmost board's back face against `limit = undefined`, the seated Seed included (:146-147). The 801-43's
  4.19 mm insulator enters only `SEATED_SEED_TOP`, which is reported and never compared against anything.
- The 15.17 mm stack height and R-61 belong to the full pedal's enclosure (docs/h7-platform/mechanical-and-controls.md:62,
  :216). CR-SEED-HEADERS, which carried the part to the bench, is a controller ruling and gives no height reason
  (docs/h7-seed-prototype/decisions.md:200-210).

So height is not a requirement here. What the position does depend on is a 1 x 20 female strip at 2.54 mm pitch,
through hole on `PinSocket_1x20_P2.54mm_Vertical` (blocks/seed.ts:1-6), whose contacts accept and hold the Seed's
pins. The 801-43 "accepts 0.025-0.037 in leads", decisions.md:207-208, and the seat geometry is in
docs/h7-seed-bench/decisions.md:300-304. The footprint check already covers package, rows, pins and pitch
(`tools/bom/fit.ts:166-172`). Mating does not follow from the footprint, so the requirement should state it. The
envelope may name the Mill-Max, but it should admit a strip that meets those parameters. It should not hold the named
device alone on a height the circuit does not ask for. The sockets were about 24.54 USD of the order (proposal), which
is exactly the judiciousness the owner asked for (spec, "The owner's words").

**The question should not go to the owner.** CLAUDE.md requires a search of the repository before an owner question
is raised: "a question he could not answer from the circuit is a question that was never his". This one is answered
by his own recorded words and by the stack's height model.
