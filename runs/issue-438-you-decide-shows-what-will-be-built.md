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
  (never decides one of these itself: it asks on the card); decision 0075;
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

- Doodle's rules live in a new guide, `show-what-you-get.md` (loaded beside
  `exploration-coach.md` in `talks.ts`), and the plan skill's prototype part
  and the builder's stopping rules moved to `with-prototypes.md` and
  `stopping.md`: the pages over their limit may not grow.
- "Hand off" says why it waits through `missingWords` (the words are in
  `chat.json`: `explore.json` is over its limit and may not grow).

## Status

done

## Result

Built as planned: `shapes` on plan lines (cap of three, never in Testing),
the hold in `planGap` and `prototypeToHandOff`, `show_result` and the
`result` quick question, the chat card in the page (en/it/de, voice too),
guides and skills, decision 0075 and `features/what-you-will-get.md`.
Checked: `outcome-shaping.test.ts` (server, pretend Claude), the hand-off
needs and chat words in the dashboard, lint, types, dead code.
Not checked: the card in a browser with a real Doodle turn (it needs the
owner's AI key).

## Refactor review

Reviewed the whole diff against its callers: the hold (`planGap`,
`heldByPlan`), the `result` question (`resultOf`, `agreeShown`), the page's
twin of `planGap` in `hand-off-needs.ts` (the same pattern the page already
had, kept in step by `hand-off-needs.test.ts`), the three call sites of
`missingWords`, and the size of every touched file (none grew past a limit).
No worthwhile change: no duplicated rule beyond that existing pattern, no
unused export (knip is clean), no new library. Nothing changed in this step.

## Feature check

Checked by someone who did not build it, once, against the card (no prototype).

- Tests: `outcome-shaping.test.ts`, `hand-off-needs.test.ts` and
  `chat-ask.test.ts` all pass (16 tests): hold on an outcome-shaping proposed
  line, "What you'll get" shown and waiting, Looks right agrees the picks and
  the hand-off goes on, only-internal proposals hand off with no question, the
  cap of three, never in Testing.
- In the browser (the page's sources on a throwaway server in the example
  company, whose Doodle was the tests' pretend Claude: it wrote a plan with
  two lines that shape and one that does not, tried Hand off, then called
  `show_result`):
  - The chat shows one card: "What you'll get" (three bullet lines, a long one
    wraps well), "Doodle's picks for you" (the two lines that shape, each with
    its why; the line that does not shape is not shown), **Looks right** and
    "Change one". It matches the chat's other quick answers.
    ![What you'll get in the chat, Hand off waiting with its reason](runs/issue-438-what-youll-get.png)
  - While it waits, Hand off is disabled and says why ("Doodle shows you what
    you will get, and the few choices that change it, before it is handed
    off.").
  - Looks right: the card folds to "Answered" with the result lines kept, the
    person's message "Looks right" shows, the Plan dots go green and Hand off
    turns on.
    ![After Looks right: answered, Hand off ready](runs/issue-438-looks-right.png)
  - Change one puts the cursor in the chat's box without error.
- Console: two React warnings (a button inside a button in Sprocket's dock at
  the bottom of the page). They come from code this branch did not change.

Not tried: a real Doodle turn writing the plan and calling `show_result` (it
needs the owner's AI key); to try it, give Doodle an idea and say "you decide,
hand it off" and watch for the card before the hand-off. Not looked at: the
card at a phone's width, in Italian and German (the words are in `chat.json`
for all three), by voice, and the card with a sketch or prototype (the page
shows only the lines and picks; the card text says "plus the picture when
there is one", see Later).

## Knowledge base

Decision 0075 and `features/what-you-will-get.md` (written while building);
two lessons in `lessons/working-on-the-core.md` (size limits cover words
files, guides and skills; a tool's input drops an unnamed field); Doodle's
guide files in `kobolds.md`.

## Later

- The "What you'll get" card shows no picture: the card's UX line says "plus
  the picture when there is one". The `result` question has no field for a
  picture, so a sketch or prototype is not part of the card. If the owner
  wants it, it is a small follow-up (the board's picture next to the lines).
  Not sent back: the board with its sketch or prototype is on screen beside
  the chat while the card waits, and the owner reviews the pull request.

- The spec writer for an exploration with no plan card
  (`handoff-spec.md`) still hands off _Proposed_ lines unshown; those are
  older explorations only.
