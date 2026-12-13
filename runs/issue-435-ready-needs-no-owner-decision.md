# A card is Ready only when no owner decision is left (card #435)

## Request

[Card #435](https://github.com/danielplan/software-factory-core/issues/435),
agreed plan on the card. Fixes #419: build time is not spent on cards that
cannot be finished. When a plan is agreed (a hand-off, or `card agree`), a
readiness check reads it for open owner decisions; with one, the card does not
go to Ready: the question goes on the card and it waits in the backlog,
"Waiting for your answer". The builder, when it still meets an owner decision,
stops at the start (before `implement`), asks on the card and moves it back.

## Plan and checks

- **The judgement** (`cards/readiness.ts`, `ownerCheck`): Claude Code, no
  tools, read-only, once per plan; its last line is `READY` or
  `OWNER: <question>`; no word matching. Nothing readable (no Claude Code, a
  failed run, another last line) lets the card through; the builder is the
  second guard.
- **Holding** (`holdForOwner`): a `question` note on the card with the ask
  block (so the Factory page shows it), the stuck label, then Backlog. This
  is what the builder's own question does, so answering (Factory page, or a
  comment and To do) hands the card to the builder with the existing rules
  (`decide.ts`); the check does not run again on the answer.
- **`card agree`** (`cards/verbs.ts`): the plan is written first, then the
  check; `bin/command.ts` gives it the computer's Claude Code (a
  `WarmClaude`, stopped after).
- **Hand-off** (`explorations/hand-off-cards.ts`, `split.ts`, `later.ts`):
  `finishedCards` checks each card's text; a held card is told to Doodle
  (`waits` on the answer) and the other cards go to To do as before.
- **Builder** (`packages/skills/skills/factory/first-look.md`, linked from
  board.md "Building"; it also took over the already-done bullet, as board.md
  may not grow): reads
  the plan's steps for an owner decision first and stops before `implement`
  with `STATUS: blocked` and the ask block. The `plan` skill says to settle
  owner decisions before agreeing.
- Checks: `packages/server/test/readiness.test.ts` with the pretend Claude
  (agree with and without an owner decision, an unreadable answer, the last
  line only, `finishedCards`, a hand-off of one card and Doodle's words).

## Decisions the plan did not settle

- **A check that cannot answer lets the card through.** Planning must not stop
  because Claude Code is missing or slow; the builder's stop at the start
  catches what is missed. Cheap to change later.
- **The marks are written again in `cards/readiness.ts`**, not imported from
  the Factory extension (`builder/protocol.ts`): extensions do not reach into
  each other. A test reads the note back with `protocol.ts`.
- **The installed copy of the guide** (`.claude/skills/factory/board.md`) is
  not edited: it is the factory's own and the upgrade rewrites it from
  `packages/skills`.
- A new page, `docs/reference/features/ready-cards.md`, instead of growing
  `factory.md` (3,467 words).

## What a company has to do

Nothing: the check and the new words in the guides arrive with the upgrade.
No migration: no file a company writes changed.

## Later

- A dashboard test of the card's line for the held card is not added: it is the
  same `question` note the builder already writes, and
  `card-view.test.ts` covers "Waiting for your answer" for it.

## Refactor review

Reviewed the diff against its callers (`card agree`, the hand-off and split
paths, Doodle's words). One change: the held cards' shape, written out in four
files, is one type, `Waiting` (`cards/readiness.ts`). Nothing else worth
changing: the check, the holding and `readyOrHold` each have one job, no
library covers the judgement, and the marks written again in `readiness.ts`
are a decision above (extensions do not reach into each other). No new
behaviour; the nearby tests pass again.

## Result (feature check)

**What was built.** A readiness check (`cards/readiness.ts`) reads an agreed plan
for open owner decisions: `card agree` and every hand-off path (one card, a split's
parts) hold such a card in the backlog, stuck, with the question as a `question`
note carrying the ask block; other cards go to To do as before. The builder's
`first-look.md` stops at the start, before `implement`, when a step is still the
owner's call. Docs: `docs/reference/features/ready-cards.md`.

**What I tried.** The change has no screen of its own: the held card reuses the
note the builder's own question writes, which the board and Factory page already
show as "Waiting for your answer". So no screenshots, and no browser session.

- `readiness.test.ts` (pretend Claude), `card-view.test.ts`, `cards.test.ts` and
  the skills test pass; `tsc --noEmit`, eslint on the changed folders and
  `check:docs-follow` are clean.
- The real judgement, once, with this computer's Claude Code, outside the repo:
  a plan whose first step says "the owner decides which email provider and
  whether it goes out Monday or Friday" came back with the one question
  ("Which email service should send the weekly digest, and should it go out on
  Monday or on Friday?"); a plan with every choice made came back with no
  question (the card would go to Ready). So the prompt works as meant, not only
  against the pretend answer.

**Not tried.** The held card on the running board and the Factory page (no
UI changed; covered by the existing note's tests), and the builder's stop at the
start (a skill guide, read by the builder; the owner sees it on the first card
that slips past the check).

**How the owner tries it.** Agree a plan whose first step says "the owner
decides …" (`card agree <n> --plan-file <file>`, or a hand-off): the card stays in
Backlog with the question; answering on the Factory page hands it to the builder.

## Later

- `packages/skills/skills/plan/SKILL.md` also lost a few unrelated phrases ("give
  them the address", "never real people's", "or a shortcut to a screen", "while
  prototyping"); presumably to keep the file's size, but not said in this run's
  notes. Worth a look in the pull request.
