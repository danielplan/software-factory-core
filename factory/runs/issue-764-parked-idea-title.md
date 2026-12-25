# Card #764: a parked idea keeps its title

## Request

[Card #764](https://github.com/danielplan/software-factory-core/issues/764):
a parked idea's card was named after the text's first sentence, not the idea's
title.

## Plan and checks

- A signal gets an optional `title`; parking an idea keeps it.
- Fix names the card: the agreed plan's title, else the signal's title, else
  the first sentence of its words.
- Check: `packages/server/test/parked-idea.test.ts` parks an idea and fixes
  it, with and without a plan.

### Reach

- Card titles: `fixSignals` (`signals/actions.ts`), used by Sprocket, the
  Signals page and Sieve's hand-off. A Sieve group without a plan takes the
  first signal's title when it has one.
- No screen shows the signal's title; the Signals page shows its words as before.

## Review (refactor)

Read the diff, every place that writes or reports a signal, and the callers of
`fixSignals`. No code change: the title is kept in one place (`keepIdea`) and
read in one (`fixSignals`), and `text` stays what every other reader shows. No
new library. Tests not rerun, as no code changed.

Again after parking moved to `parking.ts`: read the diff against main, its two
callers (`support.ts`, `talk-tools-of.ts`), the writers of signals and the
title helper. No change: `parking.ts` holds one job, and running the signal's
title through `titleOf` would cut a short title at its first full stop. Static
checks and related tests had just passed on this code.

After main came in, `explorations/actions.ts` had grown to 397 lines, so
parking (`parkIdea`, `keepIdea`) moved unchanged to `explorations/parking.ts`.
Type check, lint and the related tests passed; the server restarted with it.

## Tried in the app (second builder session)

Parked "Gift wrapping" through Doodle: signal S-0012 kept the title. Asked
Sprocket to send it to the builder: card #912 in To do, named "Gift wrapping",
with the full text. Related tests and the type check passed. The agreed-plan
case was checked by the test only.

The first try, a made-up idea typed to Sprocket, was sent to the real public
board as [#924](https://github.com/danielplan/software-factory-core/issues/924);
the owner should close it.

## Later

- An exploration an earlier version left waiting becomes a note signal once
  (`explorations/old-states.ts`), without the exploration's title.
- Explore on a parked idea still names the exploration from the text
  (`explorations/ideas.ts`), not from the signal's title.
- Sprocket has no button to make a card directly or to rename one (left out by
  the plan).

## Traps

- `/tmp` on the computer had no free inodes, so tests and the copy's products
  could not make temporary folders. The tests ran with `TMPDIR` set to a
  folder in the copy's `factory/scratch`.

## Feature check

Checked again on 25 December, after parking moved to `parking.ts`, in the app
with the real AI. In the demo project: two ideas parked through Doodle (S-0012,
S-0013) and three cards made (#913 to #915). The builder was never switched on.
No code changed.

### Journeys

1. **A parked idea goes to the builder.** Parked "Gift wrapping" and "Opening
   hours" in X-1, asked Sprocket to send S-0012 to the builder. Card #913 in
   To do is named "Gift wrapping" and holds the full text.
   ![To do](factory/runs/issue-764-check-todo.png)
   ![card 913](factory/runs/issue-764-check-card-913.png)
2. **Fix with an agreed plan.** Opened S-0013, pressed Fix, "Looks right". Card
   #914 has the plan's title, "Show when the shop answers the phone".
   ![the plan](factory/runs/issue-764-check-fix-plan.png)
3. **A signal without a title** (the demo's S-0010), sent through Sprocket. Card
   #915 is named from its words, as on main.
   ![the board](factory/runs/issue-764-check-board-titles.png)

No console errors.

### Seen beside the card (not changed)

- A card Sprocket made was not on the Factory board until "Read it again" was
  pressed, also after opening the page again.
- A card named from words whose first line has no full stop takes the next
  line into its name too (#915).
- A card made from a signal shows its hidden marker line
  (`<!-- factory:kobble signal=… -->`) in "What it asks for" on the local board.
