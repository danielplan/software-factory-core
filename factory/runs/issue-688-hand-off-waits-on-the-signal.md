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

## Screenshots

![One signal handing off](issue-688-handing-off.png)
![All bugs handing off](issue-688-all-bugs.png)
![A failed hand-off says why](issue-688-failed.png)
![Dismiss waiting on a phone](issue-688-dismissing-phone.png)
