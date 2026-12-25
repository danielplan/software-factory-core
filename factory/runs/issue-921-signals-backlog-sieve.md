# Card #921: Signals becomes a simple backlog, Sieve writes goals, clear bugs fix themselves

Card: https://github.com/danielplan/software-factory-core/issues/921
The agreed plan is on the card (product, UI, architecture, testing, Sieve's files).
The agreed sketch is in the owner's first comment on the card (save it in `factory/scratch/` and open it with the browser).

## Order (from the plan), and where it stands

All seven pieces are built and committed. 1 Bolt fixes from a goal. 2 Versions, tickets on the board, takeover. 3 Sieve's folder, tools, one run. 4 The page. 5 Bolt's goal question to Explore and back (real AI, seen on screen: `issue-921-goal-question*.png`). 6 Clear bugs go by themselves, Take back, recurring, labels (tests; the row seen with made-up answers to the page: `issue-921-by-itself*.png`; reduced motion checked). 7 Docs and removal (`check:docs-follow` passes).

## Next step (session 3 is the last: end with `done`)

Three small things of the plan are still missing; build each, or say it in `not_proven` / the description:

- Two computers: a second computer does not show another's tickets (issues with the hidden mark are skipped in `backlog.ts`; a group needs at least one signal today). Plan: "both see the same tickets, so the second one adds to what is there".
- A group's icon is not kept in its label's description.
- Persona tests record no version on their signals, so a report from a test never makes a bug recurring.

Then finish with `done`. Pictures: `factory/runs/issue-921-{before-signals,waiting,working,done,open,edit,moved,finished,phone,sieve-panel,went,de,it,tickets,handed-off,goal-question,goal-question-phone,by-itself,by-itself-phone}.png`.

Not proven, for the finish: try-out ending then the bug going by itself, not run end to end (only the rule and taking back are tested); Take back not pressed against the server on screen; `auto-fix`/`recurring` on a real GitHub pull request; merging alone for a proven auto-fix; Bolt-fixes with planted bugs and code-or-data with real AI; Stop not re-tried on screen since its fix; the "Put these on the board" bar not seen on screen; a dismissed ticket shows in the board's Done column; Kobble's board shows no labels, so the Board gallery is unchanged.

Traps: copy's products restart through `FACTORY_CHECK_RESTART_URL`; after a schema change restart the dashboard too. Browser tests with node cannot import `@/` paths, so keep tested logic in files that import only types that way. A new word needs de and it, Italian also `_many`. To show page states, answer `/api/kobble/signals` from the browser (a regular expression, it has a query).

## Reach

- Hand off no longer plans: Signals page (signal detail's Fix button now hands off at once, Sieve's rows), try-out result (no cause, no file), Sprocket's `send_signal`.
- Feature check finish: `cause` for bug cards; a cause not corrected rides in the not-proven lines, so Review and Merge show it.
- A team's line can no longer leave the check out for a bug (`server/src/lines.ts`).

## Decisions taken while building

- A card is a bug when it carries `type: bug`; a hand-off from Signals sets it.
- "Covered up" / "can't tell" ride in the card's not-proven lines, so Review and Merge already treat them as open.
- "Back to Bolt once": the finish refuses `done` with `covered-up` on the check's first round (`factory/builder/bug-check.ts`).
- The Fix popup is gone: with no plan to show there is nothing to confirm, as for Explore and Dismiss.

`npx software-factory card show` reads the real board, not the copy's local one.
