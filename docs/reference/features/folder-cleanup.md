# When a copy's folder goes

[Knowledge base](../../index.md) · [Reference](../index.md) · [Features](index.md) · [The builder's working copies](build-copies.md)

**Type:** Reference · Answers: when does a card's folder go, what goes with it, and what is kept?

After each reading of the board
([decision 0113](../../decisions/0113-folders-go-when-their-card-is-done.md)):

| Card                         | What goes                                                                                                                                       |
| ---------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| In progress, paused or stuck | Nothing, but after a day unused its installed packages and build folders, where git ignores them, never while a program runs in it or beside it |
| Back in To do, or in Review  | The folder and what is beside it, once everything is on the code host; `card-7-data` stays                                                      |
| Merged or closed             | Everything named `card-7` (never `card-70`), and its prototype's folder, after saving what is not on the code host                              |

"Beside it" is what starts with `card-7-` or `card-7.` (demo factories, data,
ports), and the check of main in the computer's temporary folder
(`builder/card-folders.ts`, `builder/finished-cards.ts`). Programs running
there are stopped first. The code host is fetched again before anything goes;
when it cannot be reached or saving fails, the folder stays and the server's
log says why, once. What git ignores (a local database, a build) goes with the
folder. A card the board no longer lists counts as closed only when the
tracker says so. The hub does the merged and closed cards, and the emptying,
for a closed project.

Programs left in a copy or its demos are also stopped after each turn and
before the checks (`builder/leftovers.ts`; a start of the copy's products,
Sieve's `tryout` and a card's Try it do the same first).

An older Kobble's folders (`build`, `build-2` …) go the same way, their card's
work saved first; one in which a program runs, or with work on no card's
branch, stays for a person to look at. A card whose work is in a folder where a
program runs waits, alone, and looks again every ten minutes
(`builder/folder-busy.ts`).

A copy whose folder was deleted is made again when it is next needed. When
another of the factory's folders was deleted while on a card's branch (an
older Kobble's `build`, say), git forgets it, so the card's own folder can
take the branch.

## What was checked

`card-folders.test.ts` (what goes with a card, what stays) and
`tidy-projects.test.ts` in `packages/server/test`, with real git.
