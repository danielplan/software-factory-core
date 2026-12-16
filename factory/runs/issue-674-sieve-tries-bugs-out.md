# Card #674: Sieve tries a new bug out itself, then says what is wrong

Card: https://github.com/danielplan/software-factory-core/issues/674

## Plan (from the card)

When Sieve sorts a new signal as a bug, it tries the bug out by itself in a
copy of the product (the feature check's copy, start and browser), one at a
time, waiting while the builder works, in 15 minutes at most, following the
`try-out` skill (#675) up to its step 8. The signal shows one of: Seen, Not
seen, Could not try; "Sieve is trying it out" with Stop while it runs;
**Try it out** / **Try again** on any bug; other bugs found are listed and
become signals only when the team adds them. Fix starts from the result.

## Status

done (session 1)

## Decisions

- A "signal" on the page is Sieve's thing (a group, `G-n` in
  `signals/.sorting.json`). The result is kept on the group (`tryOut`), so it
  sits beside its quotes, which stay as they are. Pictures live in the signals
  folder (`kobble/signals/tryouts/<group>/`, out of git like the quotes).
- Only a thing **made new** in a Sieve run that ends as a bug is tried by
  itself; a bug already on the page (or one that only got another quote) is not.
- The copy comes through the Factory's `work` plug (`inCopy`): the Factory owns
  copies, the start and the stand-ins; Signals never reaches into it.
- A bug found on the way that the team adds becomes a team note of type bug,
  marked `foundBy: "sieve"`, so Sieve does not try that one out by itself.
- Time limit: Claude gets 15 minutes; when it runs out, one short follow-up in
  the same conversation asks it to write what it has.
- A try-out that was waiting or running when the factory stopped reads as
  "Could not try: the factory stopped".

## Reach

- `KobbleSignal` gained `foundBy` and a thing gained `tryOut`: every place that
  builds a `SortGroup` (`sort.ts` `groupOf`) sets `tryOut: null`; the sorting
  run keeps a try-out that changed meanwhile (`keptOf`). Files in the old shape
  read fine (defaults), so no migration.
- `WorkPlug` gained `inCopy`: the Factory is its only offerer.
- Hand off (`hand-off.ts`, three ways: card, Add to #N, an issue) all carry the
  try-out text; Bolt's plan (`fix-plan.ts`) starts from a seen bug and is made
  again when a try-out sees one (`Sorter.replan`).
- The page: the row (state pill, button), the opened thing (the result), the
  locale files in en, it and de.
- No migration: the guide `try-out.md` ships with the skills package, the new
  fields are optional, `kobble/signals/` is already ignored, and
  `kobble/tryouts/` (the pictures a card carries) is meant to be in git.

## Done

- Core: `try-out.ts` (result schema), `try-out-files.ts` (picture folders).
- Server: `signals/try-out*.ts` (queue, copy call, answer reading, prompt,
  routes, card text), `hand-off.ts`, `factory/builder/try-copy.ts`, the
  `work` plug's `inCopy`, the guide `try-out.md`, `fix-plan.md` line.
- Page: the try-out button, row hint, result, other bugs (by a helper agent;
  screenshots `factory/runs/issue-674-*.png`).
- Docs: `docs/reference/features/sieve-try-out.md`, a lesson page.
- Tests: core 4, server 19 + 4 + 3 (queue, states, stop, limit, card text,
  copy), page 8 logic tests.

## Decisions made that the card left open

- Only a thing made new in a run is tried by itself; interview-only things and
  bugs Sieve found itself are not. The button works on any bug.
- Pictures stay with the signals (ignored); on Hand off they are copied to
  `factory/kobble/tryouts/` so the card can show them.

## Not proven here

- The card's "with the real AI, on a demo product with a bug put in on
  purpose" checks (Seen with the right steps and a picture, Not seen on
  something that works, Could not try on a product that does not start, two
  bugs at once, the builder working) are tested with a stand-in Claude and a
  stand-in copy only: this session cannot start a copy that outlives a command.
- A real copy made by `inCopy` (git worktree, install, start) has not been run.
- Fix on a Seen bug: the card text is tested; no real card was made.

## Refactor review

Reviewed the diff against the card and its callers (queue, copy plug, sorter
hook, hand-off, page). No change in behaviour. Two small cleanups: the
"change told to the page" route helper is shared (`signals/changing.ts`)
instead of copied into `try-out-routes.ts`, and the numbered-steps formatter is
one (`numbered` in `try-out-card.ts`). Server tests near the change pass
(try-out, sorting, signals, backlog); type check and lint pass.

Later (not done, no worth yet):

- A try-out whose thing was handed off or dismissed while it ran still runs to
  its end (its result is dropped, its pictures stay in `kobble/signals/tryouts/`).
  A check of the thing before the copy starts, and a cleanup of its folder when
  it leaves, would save the time.
- `waiting` does not say whether it waits for the builder or for its turn; the
  page says one sentence for both.
