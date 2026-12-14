# Card #546: Remove the Signals feedback page

Card: https://github.com/danielplan/software-factory-core/issues/546

## Plan (from the card)

Dashboard only. The Signals page loses the Feedback board filter, the posts
this person sent, and the feedback extras in the list and the detail. The
Feedback row in Sprocket and the feedback board API stay. No server change,
no migration.

## Done

- Deleted `feedback-signals.tsx` (sent posts, filter), `feedback-extras.tsx`
  (board icon, state bar, persona line, link) and `state-pill.tsx` from
  `packages/dashboard/src/extensions/signals/`.
- `signals-page.tsx`, `signal-list.tsx`, `signal-detail.tsx`, `sieve-view.tsx`
  (`above` prop gone): one plain list of signals; a feedback-source signal
  looks like any other (persona face or source icon, `StepOf`).
- Removed the words only these used from `feedback.json` (en, it, de):
  filterAll, filterFeedback, you, change, noPersona, personaSure,
  personaPicked, personaUnsure, teamsWant plurals. `useBoardName` unused, removed.
- Docs: `feedback-board.md`, `signals.md`.

## Checked

tsc, eslint, prettier, knip, dashboard tests (285 pass), docs-follow.
Not looked at in the browser by me (the factory's check-feature does).

## Left

`POST /api/feedback/persona` stays on the server, now unused by the page.

## Refactor review

Reviewed the diff against the card: nothing left that reads or writes the
removed pieces (knip, tsc, eslint clean), `Listed`/`isSent` and the `above`
prop went with them, and no new abstraction was needed. Only change: the
header comment of `signals-page.tsx` was re-wrapped after the edit.

## Later

`POST /api/feedback/persona` (server) has no caller in the page any more.

## Result (check-feature)

**Built:** the Signals page without the feedback page: no Feedback board
filter, no "sent" posts, no feedback extras in the list or the detail. The
Feedback row in Sprocket and the feedback board API are unchanged.

**How to try it:** open Signals (`/signals`), then a signal (`/signals/S-0003`,
Mia's "Feedback" signal in the example company), then Sprocket's "Send feedback".

### Journeys

1. **A person wants to see what came in.** Steps: open Signals. Happened: the
   source chips (Backlog, Usage, In the app, Mission) and Sieve's "Go through
   them" bar show; the list holds only signals; there is no Feedback board
   filter and no sent posts. The failed-request list is clean.
   ![Signals list](factory/runs/issue-546-signals-list.png)
2. **A person wants to read a signal that came from the feedback board.**
   Steps: open `/signals/S-0003` (a signal Mia gave, type Feedback). Happened:
   the list with the signal picked beside the detail; face, name, type chip,
   words, Fix / Explore / Dismiss; no feedback state bar or board link.
   ![Signal detail](factory/runs/issue-546-signal-detail.png)
3. **A person wants to send feedback from Sprocket.** Steps: click "Send
   feedback" in the sidebar. Happened: Sprocket opens its ask panel as before.
   ![Sprocket](factory/runs/issue-546-sprocket-feedback.png)

### Not checked

- The empty state (all quiet): the example data has seven signals and I did
  not dismiss them to keep the demo data intact; the code for it is untouched
  by the branch.
- A signal whose source is the feedback board itself: the example data has
  none (S-0003 is a "test" source with type Feedback). Its list row now goes
  through the same code as every other signal, which journey 2 exercised.
- Italian and German: only removals from the locale files; the dashboard tests
  (285) passed per the builder.

### Noticed

- The console shows two React errors on every page: a `<button>` inside a
  `<button>` in Sprocket's closed dock (`Face` button inside the "Ask
  anything" button). Not from this branch; it is in code the diff does not touch.

### Fixed while checking

- Re-wrapped the header comment of `Shown` in `signals-page.tsx` that the edit
  had left as one long line.

### Later

- `POST /api/feedback/persona` has no caller in the page any more (as the
  builder noted).

## Learnings

Written into docs/reference/languages.md: removing a word means removing every
plural form in all three languages (Italian's `_many` was left behind once).
