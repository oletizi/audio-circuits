# Standing constraints for every task in this plan

Working tree: /Users/orion/work/audio-circuits-work/guitar-ml (branch feature/guitar-ml). Stay on this branch.

Read before writing code: the repository's CLAUDE.md (project rules), the spec
docs/superpowers/specs/2026-12-20-soundsketch-enclosure-3d-design.md (the binding authority), and your task brief.

## Source material you may read but never name

The owner has existing CAD code of his own that does much of this job, in a PRIVATE repository
[path and directory list removed from this committed copy; the owner's rule is that this public repository never names it].
Read it freely and bring its ideas and code in as this repository's own, rewritten to this repository's conventions.
This repository is PUBLIC. NEVER write that path, the private repository's name, any branch name or commit id
from it, or "ported from"/"adapted from" notes into any file, comment, test, or commit message here.
Do not copy third-party STEP/stp files from it into this repository; manufacturer models are downloaded by checksum (Task 3).
Models it generated from datasheets may be regenerated here from their generators, citing the public datasheet.

## Plan global constraints (verbatim)

- Every model and limit cites a public source: a manufacturer datasheet or drawing, KiCad's libraries, a published standard, or this repository.
- Third-party STEP files are never committed: downloaded from the manufacturer URL into .tools/cad-models/ (gitignored), verified by sha256.
- Imports are explicit relative paths with the .ts extension (CLAUDE.md, "Imports").
- Code files at most 500 lines. No fallbacks or defaults for missing data: throw, naming what is missing, where to fix it, and why it is not defaulted.
- Tests live under tests/ (bunfig root = "tests"). A test that needs the CAD environment, KiCad or .tools/soundsketch fails with the make target to run; it never skips.
- The fork's Soundsketch.kicad_pcb (.tools/soundsketch/hardware/pcb/) is never edited. Models are applied to a render-only copy.
- No acceptance limit is authored by the implementer. Limits are published tolerances (cited) or values in enclosure.json that the owner confirmed. A check with no limit reports "no limit", never a pass.
- kicad-cli: use defaultKicadCli() from lib/kicad/install.ts (on this laptop it is /Applications/KiCad/KiCad.app/Contents/MacOS/kicad-cli, not on PATH).

## Controller rulings that bind all tasks

- R2: GeneratedModel and VendorModel each carry `datums: { name: string; mm: number; cite: string }[]`, snake_case names
  (bushing_dia, thread_len, nut_thk, washer_thk, lead_len, min_pin_protrusion, axis_height, ferrule_shank_len, nose_dia,
  hole_dia_recommended, ...). Fit checks read them by name; a missing datum makes a check "not run" naming it.
- R4: PartSet has `stacked: { name: string; model: string; source: "generated" | "vendor"; on: string[] }[]` for a module
  on other parts (the Daisy Seed on J6+J7).
- R5: regeneration tests compare geometry (bbox within 0.01 mm, volume within 0.1%), not bytes.
- R6: relative imports with .ts (the repo has no path alias).

## Owner's working rules

- Commit and push after each coherent unit (git push to origin feature/guitar-ml). Never add AI attribution
  (no Co-Authored-By, no Claude-Session line, no "Generated with") to commits.
- Never put `#` characters inside Bash heredocs or multi-line quoted arguments: write commit messages with the Write tool
  to a file under /private/tmp/claude-501/s/742793887320/scratchpad/ and use `git commit -F <file>`.
- Never use sed to write or execute. Use Edit/Write. Prefer writing a script file over a complex one-liner.
- Never write memory files (~/.claude/projects/*/memory/).
- Do not use the words better, best, good, clean, readable or legible about any drawing or render (EVALUATING-DRAWINGS.md).
- Use the Write tool to put your work on disk.
