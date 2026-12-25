# A decision takes its card's number, so cards built side by side never clash on it

[Card #992](https://github.com/danielplan/software-factory-core/issues/992)

## The agreed plan

**Product.** A new decision takes its card's number (card 962 records 0962).
Decisions that exist keep theirs. The list puts itself together from the
records.

**Rules.** Name as today (`0962-title.md`, at least four digits). A second
decision of a card is 0921b, then 0921c; a number already taken starts at b;
without a card, the pull request's number (none: make a card first). The list
is in the order of the numbers; in a young project the date decides where
numbers mix. "Superseded by" stays visible and comes from the record. #921 and
#962 are not changed.

**UI/UX.** No change on any page.

**Architecture** (proposed in the card). The rule in the how-to, the
`record-learnings` skill and the session guide; `check-docs` refuses a number
twice and a stale list; a list that alone clashes is written again when main
comes in; list-only notes move into the record; an upgrade brings rule and
list and renames nothing. Not: the lessons list, renumbering old decisions.
The pull request closes #680, #960 and #963.

**Testing.** Real git: two branches each add a decision, no clash, no agent.
Same number twice refused; two decisions per card; a young project; an old
record with "partly superseded". This repository's list compared line by line.
An upgrade of the example changes no record.

## Choices made while building

- The writing and checks are one module, `packages/knowledge-base/src/decisions.ts`;
  the core now depends on `@software-factory/knowledge-base` for the merge.
- The command that writes: `software-factory check-docs --write`.
- "The date decides where numbers mix": the line above the list names the day
  numbering by card began; records dated up to then stand first. Sorting by
  date alone would have reordered today's list (0001/0002, 0046/0047 …).
- #962 has not reached main. Its merge job brings main in through the same
  `mergeMain` (`main-merge.ts`), where the list is now settled.
- This repository keeps two lists (`decisions/index.md`, `first-fifty/`): one
  list of about 1,470 words is refused by the released size check that runs in
  the git hooks. The card says "in both folders".

## Reach

- Readers of decision records: `check-docs` (name rule, lists), `check-size`
  (lists keep no limit), main merge, upgrade. No server or page code reads
  `docs/decisions/`; the Expert's and Sieve's "decisions" are Kobble's own
  records (`D-…` ids), not these files. So nothing on a screen changes.
- Every caller of `bringInMain`: build, turn, Resolve, explorations' catch-up.

## Checked

- Today's 113 list lines against the written lists: all there; 0075 gains
  "(superseded by 0077)" from its record, 0106 shows its full title; 0992 is
  new. Status lines of 0030, 0031, 0036, 0037, 0050, 0051 and 0105 took what
  only the list said.
- Tests, type check, lint, borders, docs check of the branch's own command.
- No screenshots: nothing on screen changes.

## Feature check

### Journeys

No page changes. All in the demo project of the check's copy (made-up board,
real Claude).

1. **Two cards each record a decision, built side by side** (#913, #914;
   neither card named a number). The builder named the records
   `0913-…` and `0914-…`. #913 was merged while #914 was still building;
   #914 showed "Clashes with main" in Review; Merge brought main in
   ("Bring in the latest main", no agent) and merged. Main's list holds
   0000, 0913 and 0914, with no conflict marker, and `check-docs` passes on
   it. No console errors. The demo has no installed `software-factory`, so
   its agents could not run `check-docs` and wrote the list line by hand.
2. **A young project with a taken number and a list under headings** (a
   throwaway script): refused with the name to use; the upgrade moved both
   notes into the records. A list grouped under headings is gathered under
   the first one; the other headings stay, empty.
3. **This repository's two lists** compared with main line by line: nothing
   missing; only 0075's note, 0106's title and the new 0992 differ.

### Later

- The upgrade could say so when a list was grouped under headings.
- A branch cut before this change that wrote a note only in its list line
  loses that note when its list is written again.
