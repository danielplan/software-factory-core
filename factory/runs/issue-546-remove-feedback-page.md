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
