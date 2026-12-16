# A card's steps, live

[Knowledge base](../../index.md) · [Reference](../index.md) · [Features](index.md) · [The Factory](factory.md)

**Type:** Reference · Answers: how does a running card's line reach the page, and why does nothing else on the page draw again?

While a card builds, its builder writes a line every few seconds. The page
shows them in the card's panel (History, "See what it's doing"). Sending the
whole factory state, about 100 KB, for each line made every component that
reads the state draw again, the whole board included. Now a line goes alone.

## What happens

- **The server.** A line the builder writes is an `activity` event on the
  page's stream (`/api/events`) with the card's number, its latest step and its
  last steps (`ActivityView`, `packages/server/src/api.ts`). It is written to
  the page's watchers only (`packages/server/src/app/activity.ts`).
- **The state.** The whole state is sent when something other than a job's
  line changed. `whenStateChanges` compares the state's text, with the jobs'
  lines left out, to the last one sent; the same sends nothing. `/api/state`
  still carries the lines, so a fresh read or a reconnect shows them.
- **The page.** `src/api/activity.ts` keeps each card's line under its own
  query, `["activity", number]`. Only what shows the steps reads it
  (`useActivity`, the card panel's History); the board, Settings and the other
  pages read the state's query and are not told. Every state (from the stream
  or a read) also sets the lines, so a line is never older than the state.
- **The list.** A new step rises in at the end of the steps (`AgentTrace`,
  `src/lib/trace-rows.ts` gives each row a key of its own); once the window of
  the last 40 steps is full, the oldest fades out. No row moves up.

## The board follows the steps

A line is not a step. When the build line goes on to its next step (taking
the card is the first), the board is read again at once, for every kind of
board (`onStep` of `Jobs.run`, `board-work.ts`), so the card's column, the step
in its chip and the stage line follow the builder with no press of "Read it
again". A board on this computer sends no events of its own, and a code host's
live events only repeat the reading (`builder-board-follows.test.ts`).

## What it leaves

The app API's stream (`GET events`, [app API](../app-api.md)) does not carry
lines. The page still reads again on a reconnect, and reloads when a new build
of the page is served ([after an update](after-an-update.md)).

## Checked and not checked

Checked: a build's lines cause no change of the whole state and are an
activity of their card (`builder-activity.test.ts`); an `activity` event and
an unchanged state sent once, over a real stream, and states that differ only
in the lines read the same (`activity-stream.test.ts`); the page's cache: an
activity event reaches the card's line and tells no reader of the state
(`activity.test.ts`); the rows keeping their keys (`trace-rows.test.ts`).

Not checked: how the page draws. It has no test that renders components (no
render count); the cache test above shows the readers of the state are not
told, which is what makes a component draw. The fade and the rise are looked
at in a browser, not tested.
