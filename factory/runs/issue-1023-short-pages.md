# #1023 Build and Try it tell the AI only what it can't know

Card: https://github.com/danielplan/software-factory-core/issues/1023

The agreed plan is on the card. Everything in it is built.

## Reach

- "How it builds" (Build, Try it) shows the real files: seen.
- Upgrade: `upgrade/pages-gone.ts`, a 0.16.8 migration. If 0.16.8 is released
  before this merges, give the migration the next number.
- `skills/factory/SKILL.md` linked the design-rules page; it links screens.md.
- Not the board cards, so not the Board gallery.

## Does shorter still work? (25 December)

Agents started from the building session, each in its own throwaway copy, told
the first message the code makes (old: `e3db4e48`, new: this branch). No
browser and no `note`/`done` tools, the same for both.

| Case                               | #990 pages       | Shorter pages    |
| ---------------------------------- | ---------------- | ---------------- |
| Try it #962: Stop does not hold    | 3 of 3           | 3 of 3           |
| Try it #962: Merge lost in Resolve | 2 of 3           | 2 of 3           |
| Try it #962: "not proven" skipped  | 0 of 3           | 2 of 3           |
| Bug: cause corrected               | 3 of 3           | 3 of 3           |
| Bug: stored data left, and named   | 3 of 3           | 3 of 3           |
| Bug: old months show right         | 0 of 3           | 3 of 3           |
| Screen: both states, both langs    | 2 of 2           | 2 of 2           |
| Time, middle run (Try, Bug, Scr.)  | 5.6 min 40 s 31 s | 8.2 min 39 s 27 s |

No line came back. One difference: with the shorter pages the report was also
changed to work each price out from the till's text, so old months show right
without touching stored data. With the old pages the report was left and the
owner asked, or told.

## Traps

- Throwaway copies that link this copy's `node_modules` broke it (an
  `npm ci` in a copy wrote through the links). Repaired with `npm ci`.
