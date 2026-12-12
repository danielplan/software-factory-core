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
