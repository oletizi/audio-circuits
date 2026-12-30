# Binding constraints for every implementer and reviewer of this plan

Repository: /Users/orion/work/audio-circuits-work/digital-pedal-platform, branch feature/digital-pedal-platform (work on it;
no new branch). Read CLAUDE.md and CONSTITUTION.md there; the file on disk outranks any copy in your context.

Plan Global Constraints (verbatim from docs/superpowers/plans/2026-12-12-h7-seed-stack-1-model-and-bus.md):

- The circuit is the bench board's circuit: every function, same Seed pins, same values (spec goal 1). The stack network
  is canonically equal (`canonicalNetwork`, `circuits/h7-seed-bench/equivalence.ts`) to the bench rig less its junctions,
  for all 64 control-fit combinations (`CONTROL_FIT_COMBINATIONS`).
- Nothing functional of the final pedal is removed (spec decision 4). The panel USB-C stays.
- Boards, by these exact ids: `controls`, `power`, `bypass`, `audio_in`, `audio_out`, `io`, `seed`.
- The controls board holds the whole `panel` block and every panel connector; the connectors' circuits stay on their own
  blocks' boards.
- Panel parts may change form, not function; each substitution is recorded with where it differs from the final pedal's
  part, in `docs/h7-seed-stack/decisions.md`.
- A net is on the bus exactly when its pins sit on two or more boards; a check fails when a crossing net is not on the
  bus, when a bus net crosses nothing, or when a board's pin map differs from the bus file; negative controls remove a
  raw audio net, a raw power net and a USB connector net.
- Pinout rules: every audio line has a ground pin beside it; audio lines are kept apart from switching lines (relay
  drives, LEDs, MIDI, USB); every supply rail is on more than one pin, sized for its current; a pin is never reused for
  two nets, and spare pins are reserved; the pinout is one source file the model, every board and the rig read; no board
  restates it. USB D+/D- cross as a pair beside ground.
- No change to `circuits/h7-seed-bench/`, `drafted/h7-seed-bench/`, the box version, or any approved criteria file. Guard
  before each commit (must exit 0):
  `git diff --quiet 1d87b315 HEAD -- circuits/h7-seed-bench drafted/h7-seed-bench circuits/h7-seed-prototype drafted/h7-seed-prototype`
- TypeScript: no `any`, no `as` casts (`as const` allowed), no `@ts-ignore`; relative imports with the `.ts` extension;
  files under 500 lines; no fallbacks: a refusal names what is missing and where to fix it. Footprint names checked
  against the KiCad libraries on disk, never from memory.
- Owner decisions only go in docs/known-gaps.md (you add none). Everything else recorded goes in
  docs/h7-seed-stack/decisions.md.
- A figure belongs in a test assertion, not in prose or a test name.

Process rules:

- Commit early with explicit paths; push after committing (`git push`). The shell is zsh: for multi-path commits write a
  bash script using an array. No git hooks; never --no-verify. No Claude/AI attribution in commit messages.
- Never put `#` inside Bash heredocs or multi-line quoted arguments; write files with the Write tool and commit with
  `git commit -F <file>`. Never use sed to write files. Prefer a script file over a long one-liner. Use nohup for runs
  longer than ten minutes. Never type a control-character escape into a tool parameter.
- No memory files. Do not dispatch subagents.
- The .tools/krt git remote URL holds a credential: never run `git remote -v` there, never print it.
- Never call anything "production-ready". Never use the words better, best, good, clean, readable, legible about a
  drawing.
- Typecheck: `bun run typecheck`. Full suite: `bun test --timeout 60000` (about 10 minutes; run detached with nohup and
  wait for "Ran N tests"). Current baseline: 0 fail, 16 skip (the paused box checks).
- Write your report with the Write tool to the report path you are given.
