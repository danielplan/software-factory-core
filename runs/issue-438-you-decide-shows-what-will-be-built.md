# "You decide" still shows what will be built (card #438)

## Request

[Card #438](https://github.com/danielplan/software-factory-core/issues/438),
agreed plan on the card (by danielplan, 2026-12-12): before a hand-off,
Doodle shows what the person will get and the few choices (at most three)
that would change it; one press ("Looks right") accepts them all. Proposed
lines that do not change what the person sees or gets stay _Proposed_ and
are not asked. No prototype.

## Plan and checks

- **Core:** a plan line may carry `shapes: true` (the test: would another
  reasonable choice change what the person sees or gets?). A quick question
  in the chat has a third kind, `result` ("What you'll get": 2-4 lines and up
  to three picks, each a plan line with Doodle's pick and its why).
- **Server:**
  - `card.ts`: `writeLines` takes `shapes`, refuses more than three lines
    that shape and are still proposed, and refuses it on Testing; `planGap`
    answers `shaping` while such a line is still proposed; `cardText` marks
    them for Doodle.
  - `actions.ts`: `prototypeToHandOff` refuses on `shaping` (Hand off button
    and `hand_off` tool alike, with or without a prototype).
  - `asks.ts` + `ask-tool.ts`: the `show_result` tool puts the card in the
    chat; a tap on Looks right agrees the lines it shows. Writing something
    else leaves them proposed, so the hold stays.
  - Dashboard: the hand-off needs say it too; the `result` card in the chat
    (en/it/de).
- **Docs and guides:** `exploration-coach.md`, the plan skill, the core
  `kobble` skill (card new + card agree) and the factory guide for the builder
  (never decides one of these itself: it asks on the card); decision 0074;
  `docs/reference/features/explorations.md`.
- Tests (server, pretend Claude): an outcome-shaping proposed line holds the
  hand-off, `show_result` shows the card and waits; Looks right agrees the
  lines and the hand-off goes; a plan with only internal proposals hands off
  with no question; the cap of three; the page's hand-off needs.
- No migration: every file is the core's own and is overwritten by the
  upgrade; a company writes nothing by hand for this.

Decisions (cheap to change, decided here):

- _Shown_ is _agreed_: a line that shapes is held until the team agrees it
  (Looks right, or Doodle writes it agreed after the team changed it), not a
  separate "shown" flag.

## Status

in progress

## Result

_not yet_
