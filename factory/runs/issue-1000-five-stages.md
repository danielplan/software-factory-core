# Five stages, Mimic plans its tests, Parcel ships (#1000)

Card: https://github.com/danielplan/software-factory-core/issues/1000 (agreed plan and sketch code on the card).

## Built

- Sidebar with five stages, new addresses with the old ones leading there, en/it/de.
- Looking back is part of the factory; migration 0.16.8 (`upgrade/looking-back-built-in.ts`).
- Testing: Plan a run, plan, Send them in, several people in one test, personas on the page.
- Shipping: Parcel keeps the next version ready; GitHub's release workflows shown as steps.
- Docs and decision record `docs/decisions/1000-five-stages-and-parcel.md`.

## Decisions

- Page ids in code stay (explore, releases); only addresses and words change.
- The switch is per computer (settings/retrospectives.json kept as the file, read by the factory). A project that had Retrospectives also gets a committed default from the migration so other computers keep "on".

## Mimic's try-out

A small shop (scratch, not committed) with four faults: what is half typed is
lost on leaving, a second press orders twice, the basket is gone the next day,
the address cannot be corrected. Five plans (Bruno, Mia, Noah, Noah, Mia, from
the example company), two days each, real Claude and a real browser; Mimic not
told. Found = runs of five that reported it.

| Fault | Today's skill (main) | New skill, before | New skill, after |
| --- | --- | --- | --- |
| basket gone | 4 | 5 | 5 |
| half-typed lost | 1 | 0 | 4 |
| second press orders twice | 0 | 0 | 3 (and twice "Add" counted two) |
| address cannot be corrected | 0 | 1 | 2 |
| faults found at least once | 2 of 4 | 2 of 4 | 4 of 4 |

- "After" added three habits to Part 1 of the skill: leave mid-typing, press
  twice when hurried, make a slip and try to fix it. Written after seeing the
  misses, so that round is not blind.
- No run read like a tour of features. Five runs with a question ("Can people
  tell what their order will cost them?"), before and after: each answered in
  one sentence, or said the days did not show it.
- A side effect: a double press on a button that adds one item adds two, and
  Mimic files that as a bug when the app barely showed the first press.

## Later

- `docs/decisions/index.md` and `docs/reference/features/index.md` clashed with
  main's #993 and #1005 (both sides added rows). Every card adds to them: a
  candidate to split.
- `npm run test:file` runs its files in one process, where `trial-board.test.ts`
  leaks `KOBBLE_TRIAL` into `support-kobble.test.ts` (on main too; the full
  run gives each file its own process).
