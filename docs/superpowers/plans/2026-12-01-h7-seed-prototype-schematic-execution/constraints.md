Binding constraints for every implementer and reviewer on this plan. Read all of them.

Project
- Repo worktree: /Users/orion/work/audio-circuits-work/digital-pedal-platform, branch feature/digital-pedal-platform. Work only here; do not cd to another checkout.
- Read CLAUDE.md (project) before starting. It outranks your defaults. CONSTITUTION.md outranks CLAUDE.md.
- Spec (binding authority): docs/superpowers/specs/2026-12-01-h7-seed-tht-prototype-design.md.
- The circuit model conventions are in CLAUDE.md "Circuit Conventions": a circuit is a function returning a Network; nets implied by pin names; include() composition with explicit ports; semantic ids; values are strings.

Plan global constraints (verbatim intent)
- Transcription: every component, value and connection cites a spec line, a docs/h7-platform/ line, a data sheet (document number, revision, page, table, URL), or a controller ruling. Nothing from memory. A data sheet that cannot be fetched is never stood in for: what depends on it stays open and the record says so.
- Every part the Seed-default configuration fits is through-hole. The board codec's path is surface-mount footprints, not fitted.
- KiCad symbol and footprint names are verified on disk, never from memory: symbols under /Applications/KiCad/KiCad.app/Contents/SharedSupport/symbols, footprints under /Applications/KiCad/KiCad.app/Contents/SharedSupport/footprints.
- No change to the h7-pedal, h7-module or bring-up carrier models, pages or contract. Shared tooling may gain a capability, with its own test. Every committed h7 page keeps its sha256. circuits/h7-platform/module-interface.json is not edited.
- Controller rulings go in docs/h7-seed-prototype/decisions.md, labelled "Controller ruling (the owner may override)". NEVER edit docs/h7-platform/decisions.md.
- TypeScript: no `any`, no `as` casts, no `@ts-ignore`. Relative imports with the `.ts` extension. Files under 500 lines.
- No placeholder data or fallbacks outside tests. Every throw names what is missing, where to fix it, and why it is not defaulted.
- Never type control-character escapes into a tool parameter; build them in code.

Shell and git
- No `#` characters inside Bash heredocs or multi-line quoted arguments. Write multi-line content (including commit messages) with the Write tool, then `git commit -F <file>`.
- Never use sed for writes (no sed -i). Use the Edit/Write tools.
- Prefer writing a script file over a complex one-liner.
- Use nohup for runs over 10 minutes.
- Commit and push (git push) after each coherent step. No AI attribution in commits: no Co-Authored-By, no Claude-Session, no generated-with footer. No git hooks, no --no-verify. No PR, no merge.
- Never write memory files (~/.claude/projects/*/memory/).
- Python on downloaded files: run with `python3 -I`, keep downloads in their own empty directory.
- Never call anything "production-ready".

Checks that stay green after every task
- `bun run typecheck` clean.
- `bun test` shows no new failure (compare against a baseline run before your change if anything fails).
- `PEDALS_REPO=/Users/orion/work/pedals-work/digital-pedal-platform bash docs/superpowers/plans/2026-11-10-digital-pedal-platform-port-execution/verify.sh` prints 17 PASS.

Drawings
- Forbidden words about any drawing: better, best, good, clean, readable, legible. No agent evaluates a drawing.

Reports
- Write your full report to disk with the Write tool at the path you are given. Agents often fail to write their work to disk; do it.
- You do not dispatch subagents.
