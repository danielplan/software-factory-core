# #688 Sieve animation on Signals is too slow when a signal is handed off

Card: https://github.com/danielplan/software-factory-core/issues/688

## The agreed plan

Hand off and Dismiss keep the signal where it is, working ("Handing off…", the X spinning, the other
buttons resting), and it slides into Done only once the card exists: no empty gap. Hand off N bugs: all
say so and leave together; on a failure the ones with a card leave. Explore does not wait. Leaving and
returning shows the same; Kobble's server knows what is being worked on, so no second card.

## Plan and checks

- Server: working, refusal of a second press, failure, batch (`server/test/sort-working.test.ts`).
- Unit: which signals slide away (`dashboard/test/signals-leaving.test.ts`).
- Browser, slow and failing card-making: one signal, all bugs, Dismiss, leave and return, Explore.

## Reach

Signals page (rows, Hand off N bugs, Done, the source chips), `GET /api/kobble/signals` (`working`, and
the signals of working things), Sieve's run (unchanged), the signal's own page (`/signals/<id>`, its Fix
is not part of this). Sidebar and Home counts use the new signals only. No board cards.

## Done

- Server: `working.ts`, `POST /api/kobble/signals/group/handoff-all`, `working` in the view.
- Page: `use-thing-act.ts`, `thing-leaving.tsx`, `leaving.ts`; a failure is said also after leaving
  (`said.ts`); slide and close in 0.25 s (`motion.css`).
- Temporary slow and failing card-making was added for the browser checks and removed.

## Later

- When the last new signal is handled, the page changes to "all quiet" at once, without the slide or Done.

## Refactor review

Reviewed: the server's working set and its callers (sorter, view, routes, the batch hand-off), and the
page's row, header button, slide-away and message.

- The card page's "Where it lives" now names the page's new files.
- Kept as they are: the row's spinner follows the page's usual `LoaderCircle`; the pills were plain
  buttons before. `leaving.ts` stays apart from its component so it can be tested without a page.
- Checked by reading; no code changed, so the earlier checks still stand.
- Later: Go through them, pressed while Hand off N bugs runs, can take a signal that already has its card
  off the page before the run ends.

## Screenshots

![One signal handing off](issue-688-handing-off.png)
![All bugs handing off](issue-688-all-bugs.png)
![A failed hand-off says why](issue-688-failed.png)
![Dismiss waiting on a phone](issue-688-dismissing-phone.png)
