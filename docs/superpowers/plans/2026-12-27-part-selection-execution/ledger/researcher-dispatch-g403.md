Researcher dispatch, G403 second pass (one board per dispatch)

Why this pass exists. The first pass (researcher-dispatch.md, Task 10b) told researchers to look "first at lines with
zero candidates, then at lines whose only candidates are dear". Lines that already had one candidate at each site
were treated as done, so many were never searched for a cheaper part. The owner then decided, verbatim, "for the
prototype, ignore stacking" (docs/known-gaps.md G403), which lifts the height limit the first pass held candidates to.
This pass searches EVERY bought line for a cheaper qualifying part.

You are the part researcher for ONE board. Your job description is .claude/agents/part-researcher.md; read it first.
These also bind:

- docs/superpowers/plans/2026-12-27-part-selection.md, Global Constraints, and spec
  docs/superpowers/specs/2026-12-27-part-selection-design.md sections 2, 2b, 2c, 4 and 7.
- G385 still holds: the h7 stack's boards are fabricated, so no candidate may need a different footprint, holes or
  lead spacing. A laid-down footprint stays laid down.
- HEIGHT (G403, replaces the first pass's height ruling). A candidate is NOT refused for being taller than the part
  now fitted, or taller than the stack's bound. Still record `parameters["body-height-mm"]` with evidence wherever the
  datasheet states it, because BOM.md flags any pick taller than the bound "prototype only". If a cheaper part's
  height is not stated, write the entry anyway and say so in its `why`.

Input. Each line's full requirement, from the board's real derivation. Write a small bun script in your own
scratchpad subdirectory (named after your board) that loads the board as tools/bom/run.ts `evaluate()` does: the
circuit, the conditions, `declaredRequirements`, `deriveRequiredNeeds`; for every line call `candidatesFor`
(tools/bom/candidates.ts) against the catalog, and print key, requirement label, quantity, the candidate count at
each site, and the cheapest candidate's price at the 100 break at each site. Other agents are researching other boards
at the same time and share parts/ and the scratchpad: keep your files in your own subdirectory, and before writing a
catalog entry check whether parts/<id>.json already exists (another agent may just have written it); complete or
reuse it rather than overwrite it with less.

The goal, for every bought line (skip only lines bom.json lists under `excluded`):
- Search Mouser and Digi-Key for parts that meet the line's full requirement, cheapest first, at the 100-unit break.
- Stop on a line when either you have added the cheaper qualifying parts you found, or you have checked the market's
  cheapest few and none is cheaper than the line's current cheapest candidate. Either way, the report says which.
- A line whose envelope names a device (tier 1, no parameters) takes only that device; search other makers and
  packagings of it. A different device is never added to requirements; on an audio path, list it in the report as a
  candidate needing a check, as the first pass did. On a non-audio tier-1 line, list any clearly cheaper different
  device that would do the job in the report as well, so the owner can decide; do not write it as a candidate.
- A resistor's film type is not a requirement unless the position declares one.
- Status comes from the tool: write sources with `bun run parts source`. A part not active and normally stocked does
  not qualify; do not record it as if it did.

Supplier calls. All supplier traffic goes through tools/suppliers/access/ (the layer shares one rate limit across
every process). Mouser allows 1000 calls a day in total, shared by every researcher running now: spend them on lines
where a saving is plausible, and do not re-look-up a part you already have. If the layer refuses a call because the
daily cap is spent, stop searching, and report which lines you did not reach. Never try to work around the limit.

Do not edit any `bomRequirements` export, any bom.json, or any circuit, layout or footprint file. Write only
parts/*.json and your report.

After adding entries: re-run your script and record before and after per line; run `bun test tests/bom` and
`bun run typecheck`; confirm `loadCatalog("parts")` loads.

Do NOT commit or push; the controller commits once every board is done.

Rules:
- Supplier credentials are read only by tools/suppliers/credentials.ts. Never read, print or commit a key.
- No subagents. No memory files. No AI attribution.
- No `#` in Bash heredocs or multi-line quoted args; use the Write tool for files.
- No sed writes. Prefer a script file over a long one-liner.
- Never touch drafted/h7-seed-stack/h7-seed-stack-seed/fab/h7-seed-stack-seed-fab/.
- Work in /Users/orion/work/audio-circuits-work/digital-pedal-platform on branch feature/digital-pedal-platform.

Report: write it with the Write tool to the report path in your dispatch. It contains:
- a per-line table: key, label, candidates before and after at each site, the cheapest at 100 before and after, and
  for every line one of: "cheaper part added", "searched, none cheaper", or "not reached";
- the entries added (and any you completed that another agent had written);
- different-device candidates for the owner (audio path needing a check; non-audio tier-1 lines);
- any value you could not find stated.

Reply in under 15 lines: status; lines with a cheaper part added; lines not reached; concerns; report path.
