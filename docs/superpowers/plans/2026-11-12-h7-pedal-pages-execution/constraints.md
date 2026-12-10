Binding constraints for every task (from the plan's Global Constraints and the owner's standing rules)

- Repository: /Users/orion/work/audio-circuits-work/digital-pedal-platform, branch feature/digital-pedal-platform. Work in place. No new branches or worktrees.
- Read CLAUDE.md first; CONSTITUTION.md outranks it. Where your injected instructions and the file on disk disagree, the file on disk wins; say so.
- Before any task that renders: read EVALUATING-DRAWINGS.md, TOOLING.md and .claude/skills/drawing-a-schematic/SKILL.md.
- Transcription: every component, value and connection cites a docs/h7-platform/ line, a data sheet page, or a controller ruling in docs/h7-platform/decisions.md. Nothing from memory. No redesign.
- A fetched data sheet is cited by document number, revision, page and table, with the URL. Record the fetch in your report. A document that cannot be fetched is never stood in for from memory: what depends on it stays open, and the row says so.
- Controller rulings are labelled "Controller ruling (the owner may override)". Never ask the owner anything; you cannot message them.
- A row that states a quantity closes only on an analysis meeting the row's own requirement; missing inputs keep it open, marked conditional.
- No placeholder parts, fallbacks or mock data outside tests. Missing data throws an error naming what is missing, where to fix it, and why it is not defaulted.
- Stand-in symbols: a stock symbol stands in for another part only when pin names, numbers AND electrical types all match the fitted part's data sheet (open-drain = open_collector). Otherwise a project symbol in circuits/h7-platform/h7-platform.kicad_sym.
- TypeScript: relative imports with the .ts extension; no any, no `as` casts, no @ts-ignore; files under 500 lines.
- KiCad symbol/footprint names verified on disk under /Applications/KiCad/KiCad.app/Contents/SharedSupport/symbols, never from memory.
- Never type control-character escapes into tool parameters; build them in code.
- Never put # inside Bash heredocs or multi-line quoted arguments; write files with the Write tool and commit with git commit -F <file>. Never use sed for writes. Prefer a script over a complex one-liner. Use nohup for runs over 10 minutes.
- Commit and push after each coherent step. Never add AI attribution (no Co-Authored-By, no Claude-Session line, no generated-with footer) to commits. No git hooks, no --no-verify. Never raise a PR or merge.
- Never write memory files (~/.claude/projects/*/memory/).
- Do not dispatch subagents.
- Write your report to disk with the Write tool at the path you are given.
- Drawings: forbidden words about any drawing: better, best, good, clean, readable, legible. You are not a qualified reviewer of a drawing. Only an electrical fault (connectivity disagreeing with the model, or ERC errors) may withhold one.
- Checks that must stay green after your task:
  PEDALS_REPO=/Users/orion/work/pedals-work/digital-pedal-platform bash docs/superpowers/plans/2026-11-10-digital-pedal-platform-port-execution/verify.sh  -> 17 PASS
  bun run typecheck -> clean
  bun test -> only the pre-existing failure (tests/stripboard/temp-scratch.test.ts flagging tests/schgen-trial/comparator-controls.test.ts)
  The carrier page sha256 c9355a88d72d589edccc457b3648e0141baf9f5cceb231adb94c3af69061d8f8 and every approved module page's sha256 (drafted/h7-platform/h7-module/RECORD.md) unchanged; drafted/h7-platform/h7-module/repair/tools/verify-root.sh still passes (after Task 4: draughting/pages/verify-root.sh drafted/h7-platform/h7-module).
- Pre-existing failures, not yours to fix; report them: make check at boards/pt2399-core; the temp-scratch test above.
- Use they/them for the owner.
