Researcher dispatch for Task 10b (one board per dispatch)

You are the part researcher for ONE board. Your instructions are in .claude/agents/part-researcher.md; read it first, because it is your job description. These rules bind as well:

- docs/superpowers/plans/2026-12-27-part-selection.md, Global Constraints. They are copied to .superpowers/sdd/2026-12-27-part-selection/global-constraints.md. They include the owner directive G385: the stack's PCB layouts are in fabrication, so no candidate may need a different footprint, holes or spacing.
- Spec docs/superpowers/specs/2026-12-27-part-selection-design.md §2, §2b, §2c, §4 and §7.

Your input is each line's full requirement. Get it by running the board's real derivation. Write a small bun script under the scratchpad that loads the board as tools/bom/run.ts `evaluate()` does: the circuit, the conditions, `declaredRequirements`, `deriveRequiredNeeds`. For every line, call `candidatesFor` (tools/bom/candidates.ts) against the catalog. For each line the script prints:
- its key;
- its requirement label;
- its quantity;
- how many candidates qualify at Mouser and at Digi-Key.

The goal is that every line has qualifying candidates at both sites where the market has them, with the cheapest few in the catalog. Look first at lines with zero candidates, then at lines whose only candidates are dear. Work cheapest first, and use the 100-unit price break, because cheap parts are bought by the hundred.

For each part:
1. Write or complete a catalog entry with evidence, as the agent file says.
2. Write sources with `bun run parts source`, so status comes from the tool.
3. Record `device` on actives, using exactly the position's envelope `named`. Record dielectric and tolerance on capacitors, tolerance on resistors, ESR where a constraint or coupling needs it, and `parameters` for tier-2 envelopes.

Never derive a value the datasheet does not state. ESR is not impedance or tan delta.

SCRATCH. Keep your scripts and scratch files in your own subdirectory of the scratchpad, named after your board (for example scratchpad/research-<board>/). Other agents share the scratchpad, and they have overwritten each other's files there.

COMPOSITION (controller ruling). A part that meets the line's full requirement is a candidate. A resistor's film type (carbon or metal) is not a requirement unless the position declares one, so do not leave a cheaper part out on that ground.

ALLOWANCES (known). bom.json body allowances are still keyed by the old line keys, so they match nothing until Task 11 re-keys them. A body over the footprint's D that an existing allowance covers is still a candidate worth recording. Note it in your report.

HEIGHT (controller ruling). The h7 stack boards are stacked, and their layouts are in fabrication. The fit check has no height field yet. On a stack board, do not add a candidate whose datasheet body height (or length, for a radial part) is greater than the stated height of the part currently fitted on that line. Record the height with evidence in the entry's `parameters` as `body-height-mm`, so Task 11 can check it.

For an audio-path position, a different device than the envelope's named one is not added to requirements. List it in your report as a candidate needing a simulation or no-model check. Do not edit any `bomRequirements` export, any bom.json, or any circuit, layout or footprint file.

After adding entries:
- re-run your script and record the before and after candidate counts per line;
- run `bun test tests/bom tests/suppliers` and `bun run typecheck`;
- confirm `loadCatalog` loads all of parts/.

Commit only parts/*.json, in coherent commits, then push. Before every commit, run both freeze guards; both must exit 0:
- `bash docs/superpowers/plans/2026-12-12-h7-seed-stack-2-schematics-execution/freeze-check.sh`
- `git diff --cached --quiet 2cb8598c2690bd60a4c49769d3d8ee1ab2921197 -- ':(glob)circuits/h7-seed-stack/*.ts' circuits/h7-seed-stack/drawing circuits/h7-seed-stack/footprints.pretty ':(glob)drafted/h7-seed-stack/h7-seed-stack-*/*.kicad_sch'`

Rules:
- Supplier credentials are read only by tools/suppliers/credentials.ts. Never read, print or commit a key.
- No subagents. No memory files. No AI attribution.
- No `#` in Bash heredocs or multi-line quoted args. Write the commit message with the Write tool and commit with `git commit -F`.
- No sed writes.
- Stage explicit paths only. Never add drafted/h7-seed-stack/h7-seed-stack-seed/fab/h7-seed-stack-seed-fab/.
- Work in /Users/orion/work/audio-circuits-work/digital-pedal-platform on branch feature/digital-pedal-platform.

Write your report with the Write tool to the report path in your dispatch. If the Write tool is refused, put the full report in your reply. The report contains:
- a per-line table: key, label, candidates before and after at each site, the cheapest candidate at 100;
- the entries added;
- lines still without a candidate at either site, and why;
- audio-path different-device candidates needing a check;
- any value you could not find stated.

Reply in under 15 lines with: status; commits; lines with zero candidates before and after; your concerns; and the report path.
