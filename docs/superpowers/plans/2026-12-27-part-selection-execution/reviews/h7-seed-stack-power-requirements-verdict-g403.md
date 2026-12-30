Requirements verdict: h7 Seed stack boards with a height bound, G403 re-review
==============================================================================

Reviewer: independent requirements reviewer (agent), G403 re-review. I did not write these requirements or the
change. Reviewed at commit `2e7a49bb` (requirements, `circuits/h7-seed-stack/bom/conditions.ts`) with the tool change
`c4779b52` (`tools/bom/requirements.ts`, `needs.ts`, `run.ts`, `run-set.ts`, `selection.ts`, `render-selection.ts`,
`types.ts`). This file holds the shared findings for the five boards; each other board's verdict file is short and
points here.

**Verdict: APPROVED for all five boards.**

| Board | Reviewed sha256 |
| --- | --- |
| h7-seed-stack-power | `7be5e6e9d1aa9179979cb6f1a6438b7e730068851a5e015837942a8726f37f90` |
| h7-seed-stack-io | `6726fba65a0a466b3206c25b12a17af33b648755bb08dd503e0a013c81c41e54` |
| h7-seed-stack-audio-in | `80b4c57b49162ba9af5b0abf2ec0d32e77eac432a1de62d47a259f8dc374b363` |
| h7-seed-stack-audio-out | `f372491fbdfc1b1961a20dbb030046fbcdca075eb14679651bf2e3b5f35a301d` |
| h7-seed-stack-bypass | `84e6c68b6bf9804337b59e883d9e503f8efde9a2531288fec5b97d8d783e5f60` |

h7-seed-stack-seed is rearmost and takes no bound: `make -C boards/h7-seed-stack-seed bom` raises no review-record
refusal, so its hash `fd4e24bf...` is unchanged and its record stands.

What G403 decided (docs/known-gaps.md G403, read verbatim)
----------------------------------------------------------

The owner: *"for the prototype, ignore stacking"*. Read there as: a part's body height is not a reason to refuse it on
any h7 Seed stack board; footprints, holes and spacing stay fixed (G385); the frame's limit is not deleted and still
binds any production PCB or BOM; a pick taller than it, or stating no height, is flagged "prototype only" in BOM.md.

Findings
--------

| Check | Finding |
| --- | --- |
| Only change to the requirements since each board's last reviewed commit is the waiver | PASS. `git diff 63ff7cdd HEAD -- circuits/h7-seed-stack` changes `conditions.ts` (the waiver plus a doc comment) and `power.ts` (G401, already reviewed at `287cfdfb`). `git log 287cfdfb..HEAD -- circuits/h7-seed-stack/bom/` shows only `2e7a49bb`. `STACK_BODY_HEIGHT_MAX` is the one shared constant, used by the five non-rearmost boards, which is why exactly those five hashes moved. |
| Bound's value and source unchanged | PASS. `value: heightLimit()` and the `source` string are untouched in the diff; only the `waivedForPrototype` field and a comment are added. |
| Waiver cites G403 and matches it | PASS. The string reads "docs/known-gaps.md G403: the owner, 'for the prototype, ignore stacking'; the bound still binds any production PCB or BOM". That matches G403 (prototype only; production keeps the bound). No footprint, hole or spacing field is touched. |
| Fit check applies no height bound | PASS. `enforcedHeightMaxMm` returns undefined when the waiver is declared. It feeds `compareBom` (`run.ts:139`) and the extras' candidate filter (`selection.ts:174`); `deriveRequiredNeeds` (`needs.ts:338-346`) puts no `bodyHeightMaxMm` on an upright line and carries `prototypeHeightBound` instead, so `requirement-fit.ts:147-149` (which reads `line.bodyHeightMaxMm`) checks nothing. A grep of `tools`, `lib`, `circuits`, `integration` finds no remaining direct read of `bodyHeightMaxMm?.value`; the other reads are the validator, the waiver derivations, and `boundDeclared` (a presence flag, correct). |
| A pick over the bound, or stating no height, is flagged "prototype only" | PASS. `render-selection.ts` `heightOverWaiver` flags both cases for lines (via `line.prototypeHeightBound`) and for upright extras (via `FlaggedBoard.heightWaiver`, read from `heightWaiver(requirements)` in both `run.ts` and `run-set.ts`); a pick at or under the bound is not flagged; non-upright extras and laid-down lines are not. |
| Tests cover it | PASS. `tests/bom/render-selection.test.ts` (line flag for no-height, 12.5 mm over 11, 11 mm not flagged, the requirement cell text; extras: upright 14 mm flagged, fixed extra not), `tests/bom/required-needs.test.ts` (no bound on an upright line, waiver carried, a resistor unaffected), `tests/bom/requirements.test.ts` (waiver read, `enforcedHeightMaxMm` undefined when waived and 11 when not, a non-string waiver refused). `bun test tests/bom/` at `2e7a49bb`: 566 pass, 5 fail, the five being the review-record sha mismatches of these five boards. |

Concerns (not blocking)
-----------------------

1. G403 also says the part search "does not hold a candidate to the fitted part's height". I found no such rule in the
   tool code, `.claude/agents/part-researcher.md` or the part-selection spec to change (a grep for "taller" and
   "height" there finds nothing); the only height check in the tool is the board bound, now waived. If that ruling
   lives in a prompt to the part researcher outside the repository, it is not covered by this change.
2. No test runs the waived bound through `compareBom` or `buildSelection` end to end (a line over the bound passing the
   fit check); the coverage is on the three pieces that produce its inputs (`enforcedHeightMaxMm`, `deriveRequiredNeeds`,
   `flagRows`). The wiring in `run.ts:139` and `selection.ts:174` is one call each and reads correctly.
3. The flag text says a body "taller than the stack's height bound would allow is accepted for the prototype only";
   for the no-height case the sentence reads awkwardly ("a body taller than ... would allow") but is correct in effect.
