# Card #921: Signals becomes a simple backlog, Sieve writes goals, clear bugs fix themselves

Card: https://github.com/danielplan/software-factory-core/issues/921
The agreed plan is on the card (product, UI, architecture, testing, Sieve's files).
The agreed sketch is in the owner's first comment on the card (save it in `factory/scratch/` and open it with the browser).

## Order (from the plan), and where it stands

1. Bolt fixes a bug from a goal, and the feature check's extra question. **Done** (not tried on screen).
2. The version on signals, tickets on the board, today's things taken over. **Mostly done, seen on screen** (real AI, local board: `issue-921-tickets.png`, `issue-921-handed-off.png`). Not yet: a merge proposal does not close the removed thing's ticket ("Moved into #N"); a second computer does not take in another's tickets; a group's icon is not in its label's description; persona tests record no version; the "Put these on the board" bar not seen on screen (needs things sorted before this change). A dismissed ticket shows in the board's Done column: check that is wanted.
3. Sieve's folder, its tools and the one run. **Done and switched on**; `sort.ts`, `describe.ts`, `read-interview.ts` and their guides are gone. Real-AI comparison (40 signals + a long interview) done: not clearly worse than before; it recognises fixes, quotes exactly.
4. The page. **Done, seen on screen** with real AI (`issue-921-{waiting,working,done,open,edit,moved,finished,phone,phone-panel,sieve-panel,went,de,it}.png`; before: `-before-signals.png`). Left: the clear-bugs row and "goes by itself if it is seen" (with piece 6); reduced motion not checked; Stop not re-tried on screen since its fix (test covers it); the Board gallery not checked (board cards only get new things with piece 6).
5. Bolt's question to Explore and back to the same card. Not started (bugs.md only says to ask with `needs_you` for now).
6. Clear bugs go by themselves (only when the real-AI test holds). Not started, with the `auto-fix` and `recurring` labels.
7. Docs, and what is no longer used taken out. Not started.

## Next step

Piece 5: Bolt's question to Explore and back to the same card (Kobble opens an exploration from the card, keeps its branch, the card waits there; the exploration opens with question, findings, suggested answer, one button to agree; bugs.md today says ask with `needs_you`). Then piece 6 (run the real-AI way-out test first: a clear one that should be open means it stays off; `auto-fix` and `recurring` labels, Take back), then piece 7.

Traps: copy's products restart through `FACTORY_CHECK_RESTART_URL`; after a schema change restart the dashboard too. Browser tests with node cannot import `@/` paths, so keep tested logic in files that import only types that way. A new word needs de and it, Italian also `_many`.

## Docs still to bring in line (piece 7, or before `done`)

Pages that still say Hand off makes Bolt's plan, or that the try-out gives a cause: `docs/reference/features/signals.md` (names `fix-plan.ts` and its guide, both gone), `sieve.md` (also names the removed `sort.ts`, `describe.ts` and guides), `sieve-backlog.md`, `sieve-try-out.md`, `testing.md`, `interviews.md` (`cardWords` is now in `card-words.ts`), `docs/reference/kobolds.md`, `docs/reference/lessons/signals-rows.md`. New: the decisions and the explanation page the card names. `check:docs-follow` fails until then.

## Reach

- Hand off no longer plans: Signals page (signal detail's Fix button now hands off at once, Sieve's rows), try-out result (no cause, no file), Sprocket's `send_signal`.
- Feature check finish: `cause` for bug cards; a cause not corrected rides in the not-proven lines, so Review and Merge show it.
- A team's line can no longer leave the check out for a bug (`server/src/lines.ts`).

## Decisions taken while building

- A card is a bug when it carries `type: bug`; a hand-off from Signals sets it.
- "Covered up" / "can't tell" ride in the card's not-proven lines, so Review and Merge already treat them as open.
- "Back to Bolt once": the finish refuses `done` with `covered-up` on the check's first round (`factory/builder/bug-check.ts`).
- The Fix popup is gone: with no plan to show there is nothing to confirm, as for Explore and Dismiss.

## To see on screen

- A signal's Fix button hands off at once.
- A Seen try-out shows steps, what happened and pictures, no cause.
- Before pictures: only possible from main; else after alone, said in the caption.

`npx software-factory card show` reads the real board, not the copy's local one.
