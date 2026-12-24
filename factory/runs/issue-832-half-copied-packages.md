# Card #832: a leftover packages folder never stops the card

Card: https://github.com/danielplan/software-factory-core/issues/832

## Plan and checks

1. A passing folder that cannot be removed no longer stops the step; packages
   are installed with `npm ci` when nothing could be borrowed. Built:
   `sweep` in `builder/package-donors.ts` uses `removeWhatItCan`, which now
   says in the log what it left. Check: `server/test/install-clone.test.ts`
   (a folder that cannot be removed, after a good and after a failed clone).
2. Prototype protection: kept, nothing rebuilt. Check:
   `server/test/prototype-start-copies.test.ts` (own home, told nothing of the
   running Kobble) and `server/test/second-kobble.test.ts` (refuses and says
   where the first runs). Not tried live: a prototype started while a card
   builds.

## Reach

- `bringFromProject` has one caller, `installIfStale` (sync and the checks).
- `prototypes/packages.ts` (prototypes' and try copies' clone) removes its
  passing folder the same unguarded way: left, see Later.

## Refactor

Read the diff against its caller. No code change: `sweep` reuses the helper the
failed put-in-place already had, and no other code calls it. Sharing that helper
with `prototypes/packages.ts` would change how that path behaves, so it stays
under Later. No new library.

## Later

- `bringPackages` (`prototypes/packages.ts`) says it never fails, but a
  passing folder it cannot remove throws.

## Feature check (2026-12-24)

All promises proven in the running product; no code changed. Seen there too: a
prototype does not start when the same kind of folder is left
(`issue-832-prototype-stopped.png`), the path listed under Later.
