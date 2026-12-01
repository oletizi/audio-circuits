## Global Constraints

- Read `CLAUDE.md`, `EVALUATING-DRAWINGS.md`, `TOOLING.md` and `.claude/skills/drawing-a-schematic/SKILL.md` before any task that renders.
- **Forbidden words about any drawing:** better, best, good, clean, readable, legible. No agent evaluates a drawing. Only an electrical fault (connectivity disagreeing with the model, or an ERC error) may withhold one. A message carrying a drawing carries a question and nothing else, and the render goes first.
- **No circuit question to the owner without a drawing.** Open choices are settled by controller rulings, labelled "Controller ruling (the owner may override)". They are recorded in `docs/h7-platform/decisions.md` and in the page's `RECORD.md`.
- **`decisions.md` is cited by line number in tests.** Append new entries only before "## What this document does not carry"; amend only within existing lines. Find the citing tests with `grep -rlE 'decisions\.md|open-items\.md' tests` and run them after every edit to either file.
- **The owner's decisions stand:** D2 (hardware mode), O-2/D20 (the codec is clock master, its oscillator on the board), D21 (local codec reset) and D22 (VDD from its own regulator, so VCC comes first). The owner confirmed on 2026-11-30: "Let's keep our current decisions." Nothing in this plan revisits them.
- **Transcription:** every component, value and connection cites a `docs/h7-platform/` line, a data sheet page, or a controller ruling. Nothing comes from memory.
- **A fetched data sheet** is cited by document number, revision, page and table, with the URL it came from. The fetch is recorded in the task report. A document that cannot be fetched is never stood in for from memory: what depends on it stays open, and the row says so.
- **Chosen and drawn is not electrically shown.** A ruling or a page closes a row that asks for a choice. A row that states a quantity closes only on an analysis meeting its own requirement, with its inputs cited.
- **Downloaded files are untrusted.** Keep each in its own new directory. Run any Python that reads them with `-I`.
- No `any`, no `as` casts, no `@ts-ignore`. Relative imports with `.ts`. Files under 500 lines.
- No placeholder data or fallbacks outside tests. Every refusal names what is missing, where to fix it, and why it is not defaulted.
- Never type control-character escapes into a tool parameter; build them in code.
- No `#` inside Bash heredocs or multi-line quoted arguments. Write files with the Write tool, and commit with `git commit -F <file>`.
- Never use `sed` for writes. Prefer a script over a complex one-liner. Use `nohup` for runs over 10 minutes.
- Commit and push after each coherent step. No AI attribution in commits. No git hooks, no `--no-verify`. No PR or merge, and never ask the owner about either.
- No memory files. Pass every constraint above to every sub-agent, and tell each one to Write its report to disk.
- **Checks stay green after every task:**
  - the port verifier prints 17 `PASS` (`PEDALS_REPO=/Users/orion/work/pedals-work/digital-pedal-platform bash docs/superpowers/plans/2026-11-10-digital-pedal-platform-port-execution/verify.sh`);
  - `bun run typecheck` is clean;
  - `bun test` shows only the pre-existing failure (`tests/stripboard/temp-scratch.test.ts` flagging `tests/schgen-trial/comparator-controls.test.ts`);
  - every module and pedal page keeps its sha256, and their `verify-root.sh` still pass. Cut one's page changes only in Task 5, which says so.

