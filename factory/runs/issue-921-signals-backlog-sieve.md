# Card #921: Signals becomes a simple backlog, Sieve writes goals, clear bugs fix themselves

Card: https://github.com/danielplan/software-factory-core/issues/921
The agreed plan is on the card (product, UI, architecture, testing, Sieve's files).
The agreed sketch is in the owner's first comment on the card (save it in `factory/scratch/` and open it with the browser).

## Order (from the plan), and where it stands

1. Bolt fixes a bug from a goal, and the feature check's extra question. **Done** (not tried on screen).
2. The version on signals, tickets on the board, today's things taken over. **Partly:** the version is kept (live export, app API, retrospective issue). Not from persona tests (a test records no version). Tickets on the board: not started.
3. Sieve's folder, its tools and the one run, saved signal by signal. Not started.
4. The page: groups, Next, the slim row, editing, the Sieve panel. Not started.
5. Bolt's question to Explore and back to the same card. Not started (bugs.md only says to ask with `needs_you` for now).
6. Clear bugs go by themselves (only when the real-AI test holds). Not started, with the `auto-fix` and `recurring` labels.
7. Docs, and what is no longer used taken out. Not started.

## Next step

Piece 2, tickets on the board. Where things are:

- Today's records: `.sorting.json` (`core/src/kobble/sort-schemas.ts`, `sorting.ts`), groups = tickets to be; `done` = Handed off and finished.
- Sieve today: `server/src/extensions/signals/` (`sorter.ts`, `sort.ts`, `describe.ts`, `read-interview.ts`; `actions.ts`, `hand-off.ts`, `issue-acts.ts`; `backlog.ts` reads Backlog issues as signals and must leave out issues carrying Sieve's hidden mark).
- The board: the `Cards` type in `server/src/cards/cards.ts` (`list`, `show`, `create`, `comment`, `move`, `place`, `close`, `setType`). Never call GitHub from Signals.
- Agent tools served over MCP: `explorations/board-tools.ts` with `answers.ts` (how Doodle gets its tools), `factory/builder/finish-tool.ts` (`local-mcp.ts`).

## Docs still to bring in line (piece 7, or before `done`)

Pages that still say Hand off makes Bolt's plan, or that the try-out gives a cause: `docs/reference/features/signals.md` (names `fix-plan.ts` and its guide, both gone), `sieve.md`, `sieve-backlog.md`, `sieve-try-out.md`, `testing.md`, `interviews.md` (`cardWords` is now in `card-words.ts`), `docs/reference/kobolds.md`, `docs/reference/lessons/signals-rows.md`. New: the decisions and the explanation page the card names. `check:docs-follow` fails until then.

## Reach

- Hand off no longer plans: Signals page (signal detail's Fix button now hands off at once, Sieve's rows), try-out result (no cause, no file), Sprocket's `send_signal`.
- Feature check finish: `cause` for bug cards; a cause not corrected rides in the not-proven lines, so Review and Merge show it.
- A team's line can no longer leave the check out for a bug (`server/src/lines.ts`).

## Decisions taken while building

- A card is a bug when it carries `type: bug`; a hand-off from Signals sets it.
- "Covered up" / "can't tell" ride in the card's not-proven lines, so Review and Merge already treat them as open.
- "Back to Bolt once": the finish refuses `done` with `covered-up` on the check's first round (`factory/builder/bug-check.ts`).
- The Fix popup is gone: with no plan to show there is nothing to confirm, as for Explore and Dismiss.

## To see on screen (the products did not start in the session that built this; they should now)

- Signals: a signal's Fix hands off at once; a bug row in Sieve's things has no "Bolt is planning" line.
- A Seen try-out shows steps, what happened and pictures, no cause.
- Before pictures: only possible from main; else after alone, said in the caption.
