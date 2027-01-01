# Kobble's own errors

[Knowledge base](../../index.md) · [Features](../index.md)

**Type:** Reference · Answers: when does an error of Kobble itself come into Signals, and what does it say?

## What it does

In the project that is Kobble's repository, an error of the Kobble you use
comes in by itself, as a bug from the source `errors`: an uncaught error or
refused promise of the page, a card or sketch of Doodle's that was stopped,
and an error of Kobble's server that nobody caught. It says what stopped
working, the error, the version and the page. In every other project nothing
is kept; the sidebar still offers to report it.

- **A Kobble that ended without saying why** comes in at the next start, with
  what is known: how its watching process saw it crash, or that the computer
  has not started again since. A switched-off or restarted computer is not an
  error and does not come in ([Kobble's log](../../built/kobble-log.md)).
- **The same one comes once.** It counts up on its signal and on the ticket
  that holds it ("12 times, last today, 0.16.8"). The same means the same
  words and place, whatever the version: short names a release build makes up
  and numbers are left out of the comparison.
- **It comes back after a fix.** Seen in a release that has the repair of the
  card its signal went to, it is a new signal and says so.
- **Not counted:** the notice that a layout took one more frame, a lost
  connection, a copy Kobble runs only to be tried, and a mistake in one
  drawing's own script (Doodle repairs that one). It counts when the error is
  in Kobble's part of the card's frame, or when three drawings or more stop
  with the same error.
- **Nothing of anybody's is in it:** addresses, folders, emails, keys, quoted
  words and the names of projects are taken out, so its ticket may be public.
- It never floods: a page sends one error at most every ten seconds, with how
  often it happened, and at most ten new error signals come in within an hour.

## Where it lives

| Part                      | Where                                                                  |
| ------------------------- | ---------------------------------------------------------------------- |
| What counts, what is kept | `packages/server/src/own-errors.ts`                                    |
| Counting on the signal    | `packages/server/src/extensions/signals/caught.ts`                     |
| The page's reports        | `packages/dashboard/src/api/own-errors.ts`                             |
| Whose mistake a card's is | `packages/dashboard/src/extensions/explorations/board/sketch-broke.ts` |

## Checked and not checked

Checked by `own-errors.test.ts`, on the server and on the page. Not checked by
a test: that the browser names the file of an error in a card's frame, which
tells Kobble's part from the drawing's.
