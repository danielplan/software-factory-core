# Card #921: Signals becomes a simple backlog, Sieve writes goals, clear bugs fix themselves

Card: https://github.com/danielplan/software-factory-core/issues/921
The agreed plan is on the card (product, UI, architecture, testing, Sieve's files).

## Order (from the plan), and where it stands

1. Bolt fixes a bug from a goal, and the feature check's extra question. (in progress)
2. The version on signals, tickets on the board, today's things taken over.
3. Sieve's folder, its tools and the one run, saved signal by signal.
4. The page: groups, Next, the slim row, editing, the Sieve panel.
5. Bolt's question to Explore and back to the same card.
6. Clear bugs go by themselves (only when the real-AI test holds).
7. Docs, and what is no longer used taken out.

## Reach

- Hand off no longer plans: Signals page (Fix popup, Sieve's rows), try-out result
  (no cause, no file), Sprocket's `send_signal`.
- Feature check finish: new fields for bug cards; Review and pull request show them.

## Decisions taken while building

- A card is a bug when it carries `type: bug`; a hand-off from Signals sets it.
- "Covered up" / "can't tell" ride in the card's not-proven lines, so Review and
  Merge already treat them as open.
