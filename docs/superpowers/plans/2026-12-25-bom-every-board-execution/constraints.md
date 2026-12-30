## Global Constraints

- Nothing in `tools/` may name a circuit, a board or a footprint library by name; rules key on the model's kind, its
  values and the footprint's NAME pattern (a project library that forks a stock footprint keeps its name).
- Refuse rather than guess: a kind, footprint or condition the tool has no rule for refuses, naming what is missing and
  where to add it. No fallbacks, no defaults that hide a missing fact (CLAUDE.md).
- `make bom` never changes a choice; choices are made by a person or the `part-researcher` agent.
- Stack purchasing, verbatim from the spec: one set, `prototype` mode, `stockQuantity` 100, `maxStockUnitPrice` 0.15
  (USD), `maxStockOverage` 0.5, `shrinkage` 0.1.
- Stack exclusions, the owner's words: *"I have my own seed modules I will use for this prototype build. I can also
  order the buss headers, standoffs, and screws myself."* - the bus headers are the `ESQ-132-14-G-D` and
  `ESQ-114-14-G-D` parts on every board. The Seed module is not a model part; standoffs and screws are not either.
- Stack calls the owner approved: DIP sockets under every DIP part (extras); the Seed board's two 1x20 sockets
  (`801-43-020-10-012000`) stay; the small pin headers and the four loop test points (`5001`) stay; bare-pad test
  points need no part.
- Credentials are read only by `tools/suppliers/credentials.ts`; never print, log or commit a key.
- TypeScript: no `any`, no `as` (except `as const`), no ts-ignore, relative `.ts` imports, files under 500 lines.
- The plan 2 freeze guards must exit 0 before every commit (the stack's circuit modules and drawings are frozen):
  `bash docs/superpowers/plans/2026-12-12-h7-seed-stack-2-schematics-execution/freeze-check.sh` and
  `git diff --cached --quiet 2cb8598c2690bd60a4c49769d3d8ee1ab2921197 -- ':(glob)circuits/h7-seed-stack/*.ts' circuits/h7-seed-stack/drawing circuits/h7-seed-stack/footprints.pretty ':(glob)drafted/h7-seed-stack/h7-seed-stack-*/*.kicad_sch'`
- Process: commit and push each task with explicit paths, `git commit -F <file>`, no AI attribution lines; no `#` in
  Bash heredocs or quoted multi-line args; no sed writes; no memory files; nothing added to `docs/known-gaps.md`.
- Unit-tier baseline (from plan 4 Task 9): 4531 pass, 6 skip, 3 fail (print-pdf and bench-isolation time out at 1 s,
  the controls board's round-trip, G356). A task may not add a failure.

## Review Focus

1. A line silently missing from the order: every model part ends as a line, an excluded line with a reason, or a
   named no-part rule; the set total equals the sum of its boards. Pinned in Tasks 3 and 4.
2. A 1/4 W resistor that needs more passing because a bound was loose or absent. Pinned in Task 2 (a resistor with no
   bound under a rail it cannot survive refuses; a bound whose arithmetic exceeds the rating refuses).
3. A part counted per board instead of per set, so 100 bought six times. Pinned in Task 4.
4. An upload file that a supplier rejects or misreads (wrong columns, a supplier SKU from the other site, a quantity
   below the minimum break). Pinned in Task 5 against each supplier's documented format.
5. A stale `BOM.md` or upload file committed after a catalog or bom.json change. Pinned in Task 5's `check` hook.

---
