---
title: CAT22 source search and decision record
date: 2026-12-08
status: Draft for operator review
spec: https://github.com/audiocontrol-org/acfx/blob/feature/dolby-a-encoder/docs/superpowers/specs/2026-12-08-a-type-encoder-acfx-design.md
---

# CAT22 Source Search Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development
> (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps
> use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Find the best available evidence for the Dolby A CAT22 encoder circuit, and end
in a written decision record. The record says, block by block, whether the circuit can be
**transcribed** from a documented source or must be **synthesized**, and it hands the
operator the choices that are theirs.

**Architecture:** This is research, not code. The outputs are evidence documents in
`docs/cat22/` (public, in this repo) and copies of copyrighted sources in a private
repository, `oletizi/cat22-sources`. Each task produces one evidence document with a
checkable completeness condition. The plan ends at the decision record. Transcription,
simulation and reference curves are later plans.

**Tech Stack:** markdown; `gh` for the private repository; `pdfimages`/`pdftoppm`
(poppler) for extracting patent figures.

**Spec:** the acfx design record (link above), §4 (two-repo split, copyrighted vs. the
circuit), §5 (Approach A, the decision record, go/no-go), §5a (what "band off" means). The
requirements baseline is the operator's input spec (§5.1–5.4, §6.5) in the same directory.

## Global Constraints

- **Copyrighted material lives only in `oletizi/cat22-sources` (private).** That means
  service-manual scans and pages, and anything copying their expression, such as a
  page-faithful redraw. Public documents **cite** these sources (title, revision, page)
  and never reproduce them.
- **Patent documents are public** and may be cited, quoted and have their figures
  reproduced in this repo.
- **The circuit itself is not subject to copyright.** Topology, part values and
  connections may be recorded publicly, each with its citation.
- **Every material claim carries a §5.3 evidence class:** Documented, Derived, Measured,
  Simulated or Estimated. An Estimated claim is never presented as a reference value.
- **Transcription is evidence, not memory** (this repo's `CLAUDE.md`). Every part, value
  and connection cites the source and page it was read from. Nothing comes from what
  "this kind of circuit usually looks like".
- **An agent never authors acceptance criteria for what it produces.** The decision
  record's possible outcomes are fixed by the spec (Transcribe / Synthesize / mixed per
  block). Choosing the reference revision and the go/no-go are the operator's.
- **A figure in prose is a transcription with a date on it** (`CLAUDE.md`). Counts and
  statuses in these documents name their date and source.
- Commit and push after each task: public docs to this branch, copyrighted files to the
  private repo. Do not propose a merge.
- **Every public push is preceded by the leak check** (Task 1, Step 6):
  `bash tools/cat22-leak-check.sh`, then a read of the staged diff. The check is a command
  run on purpose, never a git hook.
- **If a leak reaches the public remote anyway: stop and tell the operator.** Removing it
  needs a history rewrite and a force-push to a public repository. That is the operator's
  call, and no task does it on its own.

## Review Focus

1. **A citation that doesn't say what it is cited for.** A reviewer opens the cited page
   and finds the claimed value or figure. Each task's check step spot-checks citations
   against the source.
2. **A copyrighted page leaking into this public repo** (a pasted manual excerpt, a
   cropped schematic image, a page-faithful redraw as KiCad or SVG). The leak check runs
   on the staged files before **every** public push, repo-wide, not only at the end.
3. **Revision mixing.** Values from two CAT22 or host-unit revisions are combined as if
   they were one circuit. Task 4 records the revision for every value, and Task 6 refuses
   mixed-revision rows.
4. **The modification recorded as a fact when the evidence is anecdote.** Forum accounts
   of "the trick" must be classified as such. Task 5 classifies each variant's evidence.
5. **"No schematic found" read as "no evidence".** Patent figures plus published curves
   may still cover individual blocks. Task 6's matrix records the best evidence per block,
   not one verdict for the whole circuit.

---

### Task 1: Private source repository and the public evidence index

**Files:**
- Create (private repo `oletizi/cat22-sources`): `README.md`
- Create: `docs/cat22/README.md`

**Interfaces:**
- Produces:
  - **The private repo layout,** which later tasks file into:
    - `manuals/<model>/<file>` for manuals;
    - `scans/<source-id>/` for scans;
    - `transcription/` for the later transcription work.
  - **Source ids** in the form `src-<short-name>` (e.g. `src-361-manual`), used by every
    later document.

- [ ] **Step 1: Create the private repository.**
  Run: `gh repo create oletizi/cat22-sources --private --description "Copyrighted CAT22 source documents - never public"`.
- [ ] **Step 2: Write its `README.md`.** It says:
  - what the repo holds and why it is private (copyright; the acfx design record §4,
    linked);
  - the directory layout above;
  - that nothing here may be copied into a public repository.
- [ ] **Step 3: Verify it is private.**
  Run: `gh repo view oletizi/cat22-sources --json visibility -q .visibility`
  Expected: `PRIVATE`
- [ ] **Step 4: Write `docs/cat22/README.md`.** It holds:
  - the purpose of the directory;
  - a link to the acfx design record;
  - the §5.3 evidence-class legend, verbatim from the input spec;
  - the public/private rule above;
  - the source-id convention;
  - an index of the documents Tasks 2–7 create.
- [ ] **Step 5: Write `tools/cat22-leak-check.sh`** (explicit, never a hook). It lists the
  files staged for commit (`git diff --cached --name-only`) and also every file on the
  branch since it left `main` (`git diff --name-only main...HEAD`). It exits non-zero,
  naming each offender, for any file anywhere in the repo that:
  - ends in `.png`, `.jpg`, `.jpeg`, `.tif`, `.tiff`, `.pdf`, `.svg`, `.kicad_sch` or
    `.djvu`; and
  - is not under `docs/cat22/patents/`.

  Otherwise it prints `cat22 leak check: clean` and exits 0.
- [ ] **Step 6: Verify the check both ways.**
  - Stage a dummy `docs/cat22/x.png` and run `bash tools/cat22-leak-check.sh`. Expected:
    non-zero, naming `docs/cat22/x.png`.
  - Unstage and delete the dummy, then run it again. Expected: `cat22 leak check: clean`.

  From here on, **every public push in every task** is preceded by this check plus a read
  of `git diff --cached`. The read looks for quotations from non-patent sources longer
  than one sentence, and for transcribed page layout.
- [ ] **Step 7: Commit and push both repositories** (leak check first).

### Task 2: Source inventory

**Files:**
- Create: `docs/cat22/sources.md`
- Add (private): obtained copies of copyrighted sources, under `manuals/` and `scans/`

**Interfaces:**
- Consumes: the source-id convention (Task 1).
- Produces: `sources.md`, a table with one row per source and columns `id`, `title`,
  `revision/date`, `url`, `found via (the citation, post or link that led to it)`,
  `claims to contain`, `obtained (y/n, date)`,
  `held (public cite | private path | patent public | not held)`,
  `copyright (patent | copyrighted | unknown)`. Any cell may hold `unknown` or `n/a`
  explicitly. A blank cell is never allowed.

- [ ] **Step 1: Seed the table with the known candidates:**
  - US 3,665,345 and US 3,631,365 (Google Patents);
  - Dolby 361 and 360 manuals (bh.hallikainen.org `Dolby361.pdf`, `Dolby360.pdf`);
  - the 363 manual mentioned on GroupDIY ("dolby.87099");
  - Dolby 280 manual (richardhess.com);
  - R. M. Dolby, "An Audio Noise Reduction System", *JAES*, Oct 1967;
  - US 5,907,623;
  - AudioThing, "The Dolby A Trick".
- [ ] **Step 2: Widen the search.** Follow the patents' family members and cited/citing
  patents for A-type circuit disclosures. Search archive.org, worldradiohistory.com and
  repair forums (GroupDIY, Gearspace, tapeop) for CAT22 schematics, revision lists and
  "CAT22" or "Cat. 22" service sheets. Add a row for every source found, including dead
  ends marked `not obtained` with the reason.
- [ ] **Step 3: Obtain every source that can be obtained.** Copyrighted ones go to the
  private repo, with their path recorded in `held`. Patents are recorded as `patent
  public`.
- [ ] **Step 4: Check.**
  - Every row has every column filled, with `unknown`/`n/a` where nothing is known, and
    every row has a `found via` entry.
  - Every `private path` exists in the private repo.
  - `git -C <this repo> status` shows no PDF or image of a non-patent source.
- [ ] **Step 5: Commit and push both repositories.**

### Task 3: Patent circuit disclosures

**Files:**
- Create: `docs/cat22/patents.md`
- Create: `docs/cat22/patents/<patent>-fig<n>.png` (extracted figures)

**Interfaces:**
- Consumes: the patent rows of `sources.md`.
- Produces: per patent, a table of figures with columns `figure`, `shows`,
  `CAT22 block(s)`, `part values present (y/n)`, `topology complete for block
  (full | partial | block-diagram)`.

  The **block vocabulary** is used by every later task:
  - `band1-filter`, `band2-derivation`, `band3-filter`, `band4-filter`
  - `gain-element`, `detector`, `rectifier`, `limiter`
  - `summation`, `io-stages`, `calibration`

- [ ] **Step 1: Read each A-type-relevant patent in full,** including the claims and the
  description of every figure.
- [ ] **Step 2: Extract the circuit figures** as PNGs (`pdfimages`), named
  `<patent>-fig<n>.png`.
- [ ] **Step 3: Fill the table.** Quote the passage that ties each figure to its block,
  with column and line. Record any values stated in the text.
- [ ] **Step 4: Check.** Spot-check three rows against the patent text. Every block in the
  vocabulary appears in the summary line "covered by patents: … / not covered: …".
- [ ] **Step 5: Commit and push.**

### Task 4: Manuals, revisions and published curves

**Files:**
- Create: `docs/cat22/manuals.md`
- Create: `docs/cat22/revisions.md`
- Create: `docs/cat22/published-curves.md`

**Interfaces:**
- Consumes: the manual and paper rows of `sources.md`.
- Produces:
  - **`revisions.md`:** one row per known CAT22 or host-unit revision, with `revision id`,
    `evidence (source id, page)`, `differences known`.
  - **`published-curves.md`:** one row per published response curve, with `source id`,
    `figure/page`, `quantity (static gain | frequency response | phase | timing)`,
    `conditions`, `revision`, `digitizable (y/n)`, and `same curve as (row ids, or n/a)`.
    The last column marks the same curve republished in several sources, so a curve can't
    end up in both the fitting set and the held-out set under two citations.

- [ ] **Step 1: Inspect each manual** (private copies). In `manuals.md`, record by page
  (citation only, no reproduction):
  - whether a CAT22 schematic is present;
  - revision identifiers;
  - component values;
  - the calibration procedure and reference level;
  - test points;
  - any response curves.
- [ ] **Step 2: Build `revisions.md`.** Every value recorded anywhere in `docs/cat22/`
  names its revision.
- [ ] **Step 3: Build `published-curves.md`** from the AES paper, the manuals and any other
  source. Do **not** mark any curve as held out: which curves are held out of fitting is
  the operator's decision, made at the decision record.
- [ ] **Step 4: Check.**
  - Spot-check three citations against the private copies.
  - `docs/cat22/` contains no image except the patent figures.
- [ ] **Step 5: Commit and push.**

### Task 5: The studio-trick modification

**Files:**
- Create: `docs/cat22/modification.md`

**Interfaces:**
- Consumes: `sources.md`, `revisions.md`.
- Produces: one row per documented variant of the modification, with `variant`,
  `physical change (what was cut, jumpered or switched, and where)`, `bands affected`,
  `evidence (source id, page/post)`, `evidence kind (service doc | patent | first-hand
  account | second-hand account | commercial-product claim)`, `§5.3 class`.

- [ ] **Step 1: Collect every account** of the modification: AudioThing, forum threads,
  interviews, and Dolby's own notes if any.
- [ ] **Step 2: Fill the table.** Where accounts disagree, give each its own row. Never
  merge them.
- [ ] **Step 3: Record shared circuitry.** For each variant, note whether its change sits
  on circuitry shared with other bands (spec §6.5). Mark it `unknown` where the evidence
  doesn't show this.
- [ ] **Step 4: Check.**
  - No row is classed Documented unless its evidence kind is service doc or patent.
  - Every account found in Step 1 is a row.
- [ ] **Step 5: Commit and push.**

### Task 6: Block coverage matrix

**Files:**
- Create: `docs/cat22/coverage.md`

**Interfaces:**
- Consumes: Tasks 3–5.
- Produces: **one matrix per candidate pairing** of CAT22 revision and host unit, taken
  from `revisions.md`. With one candidate there is one matrix. Each matrix has one row per
  block (Task 3 vocabulary) plus one row per modification point (Task 5), and columns:
  - `topology evidence`, `values evidence` (both for **this pairing only**);
  - `§5.3 class achievable`;
  - `outcome (transcribe | synthesize)`;
  - `trick-relevant (y | n | unknown)`.

  Each matrix ends with a summary line: `pairing outcome: transcribe | synthesize | mixed`.

- [ ] **Step 1: Fill each pairing's matrix** using only evidence that applies to that
  pairing. Evidence from another revision may appear only as a note. It never counts
  towards a `transcribe` outcome. Outcome rules:
  - **`transcribe`** only when both topology and values reach Documented or Derived for
    that pairing.
  - **`synthesize`** otherwise.
- [ ] **Step 2: Set `trick-relevant`.**
  - **`y`** for band 3, band 4, their gain elements and detectors, and every modification
    point.
  - **`unknown`** for any block whose connection to the band 3/4 paths or the modification
    points Task 5 left unknown. That covers lower-band networks, calibration stages and
    summing nodes, unless the evidence shows they are independent.
  - **`n`** only when the evidence shows independence.
- [ ] **Step 3: Check.**
  - No matrix row draws on another pairing's evidence.
  - Every cell cites a document in `docs/cat22/`.
  - The rules in Steps 1–2 hold for every row.
  - No `trick-relevant` = `n` lacks cited evidence of independence.
- [ ] **Step 4: Commit and push** (leak check first).

### Task 7: Decision record and unresolved questions

**Files:**
- Create: `docs/cat22/decision.md`
- Create: `docs/cat22/unresolved.md`
- Modify: `docs/cat22/README.md` (index)

**Interfaces:**
- Consumes: `coverage.md`, `revisions.md`, `published-curves.md`, `modification.md`.
- Produces: the hand-off to the operator, and to the next plans (transcription or
  synthesis; simulation; acfx research write-up).

- [ ] **Step 1: Write `decision.md`:**
  - **Outcome per candidate pairing:** each pairing's summary outcome and per-block
    outcomes from `coverage.md`. **The overall outcome is the outcome of the pairing the
    operator selects** (decision 1), never a blend across pairings.
  - **What was found:** each source's authority and its revision.
  - **Studio-trick definition** (design §5a). Either:
    - the variant from `modification.md` that the evidence best supports, with its class
      and the other variants listed; or
    - a plain statement that it can't be verified, which brings in the design's
      "Studio trick (estimated)" default.
  - **Operator decision 1 — reference pairing.** Only when there is more than one
    candidate: list the CAT22 revision and host-unit pairings, with their differences and
    each one's outcome.
  - **Operator decision 2 — go/no-go.** Required when, **in the selected pairing** (or in
    any candidate pairing, while decision 1 is open):
    - any row with `trick-relevant` = `y` or `unknown` is `synthesize`; or
    - the pairing outcome is `synthesize` (a wholly reconstructed circuit).

    The record must say plainly that **work stops here** until the operator decides.
  - **Operator decision 3 — fitting and held-out curves.** Two explicit sets, each listed
    by source id and figure, from `published-curves.md`: curves **approved for fitting**
    and curves **held out**. Republished duplicates (`same curve as`) go in the same set.
    Or a plain statement that the data is too sparse to hold any out.
  - **Hand-off requirement for any reconstruction plan:** it must log, per reconstructed
    value, which curves (source id and figure) informed it. Validation then checks that
    nothing it used is in the held-out set.
- [ ] **Step 2: Write `unresolved.md`.** One entry per open technical question, each with
  its blocks and what evidence would close it.
- [ ] **Step 3: Final leak check across the whole branch.**
  - Run: `bash tools/cat22-leak-check.sh`
    Expected: `cat22 leak check: clean`
  - Read `git diff main...HEAD` for any quotation from a non-patent source longer than one
    sentence, or transcribed page layout. Expected: none.
- [ ] **Step 4: Commit and push.** Then put the operator decisions to the operator,
  linking `decision.md`. This plan ends here.
