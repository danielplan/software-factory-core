# Card #627: Hand-off summary: just a few lines of what you'll get

Card: https://github.com/danielplan/software-factory-core/issues/627

## Plan and checks

1. The `ready` card (`ask` tool) holds 2 to 4 short lines and nothing else:
   `journeys`, `settled` and `checks` are not in the core's `askSchema`, the
   `ask` tool, `asks.ts` or the dashboard (`ready-journeys.tsx` and
   `ready-drawn.ts` removed). The card is the lines and the two buttons, so it
   fits one screen. An older card that drew journeys, settled points or checks
   reads as its lines only.
2. Words: `needs` and `settled` removed from en/it/de.
3. Doodle's guides (`exploration-journeys.md`, `exploration-coach.md`), the ask
   tool's description and the hand-off turn (`talk-routes.ts`): journeys, needs,
   settled points and checks stay in the plan; before showing the card each line
   is checked against the latest decisions, and a contradicting line is fixed.
4. Docs: `what-you-will-get.md`, decision 0093.
5. Not built: the optional quiet "Details" link (the card said "may").

Checks: `ready-card.test.ts` (lines, limits, an older card reads as its lines),
`exploration-guide.test.ts` (the guide's rules), `hand-off-press.test.ts`.
Not checked by a test: that Doodle fixes a contradicting line in a real turn.

## Reach

- A company changes nothing: the guides ship with the core and are overwritten
  by the upgrade; no migration. Older chat cards that drew journeys now show
  only their lines.

## Result (check-feature)

**What was built.** The "What you'll get" card in an exploration's chat holds
only 2 to 4 short lines and the two buttons, Hand off and Change something.
Journeys, needs, settled points and checks are gone from the card (they stay in
the plan); a card an older chat saved with them reads as its lines only.

**How to try it.** Open an exploration with a ready card and look at the card;
press Change something (the message box gets the cursor) and Hand off (the card
folds to "Answered", "Hand it off." goes into the chat). The demo has no ready
card of its own (Doodle makes it with a live AI), so I put two into the demo
project's chat files by hand (not in the repository): a new card with 3 lines on
X-1, and an old-style card with journeys and three settled points on X-4.

### Journeys

1. **A person wants to read the summary before handing off.** Steps: Explorations,
   X-1, read the card. Happened: three lines and the two buttons, all inside the
   chat panel at 1280×720 with no scrolling of the card. No console errors.
   ![the new card](factory/runs/issue-627-ready-new.png)
2. **A person opens a chat whose old card drew journeys and settled points.**
   Steps: Explorations, X-4. Happened: the card shows its two lines and the
   buttons only; nothing of the journeys or settled lines. (Its exploration was
   already handed off, so I did not press the buttons.)
   ![the old card](factory/runs/issue-627-ready-old.png)
3. **A person wants to change something first.** Steps: X-1, Change something.
   Happened: the cursor went to the message box; the card stayed open.
   ![after Change something](factory/runs/issue-627-change.png)
4. **A person hands it off.** Steps: X-1, Hand off. Happened: POST `/answer` 200,
   the card folded to "Answered", "Hand it off." appeared as the person's message,
   Doodle began its turn. No console errors.
   ![after Hand off](factory/runs/issue-627-handed-off.png)

In reach, not in the card: the board, the plan button and the rest of the chat
were unchanged by the diff (only `ask-widget.tsx` and the card's words changed on
the page) and looked as before.

**Not checked.** What Doodle does after "Hand it off." (writes the plan and the
card): it needs a live AI and there is no stand-in. That Doodle writes only a few
lines and fixes a contradicting line in a real turn: the guides' rules are
tested, but no live turn was tried. A phone's width was not tried. The optional
"Details" link was not built (the card says "may").

**Fixed while checking.** Nothing.

**Later.** Nothing.

**Noticed.** The page logs a console error on every load: a `<button>` inside a
`<button>` in the closed Sprocket bar (`Face` button inside `SprocketAsk`). It is
not from this card.

## Knowledge base

Already updated with the build: `docs/reference/features/what-you-will-get.md`
(the card is the lines and two buttons; the line check against the latest
decisions) and decision 0093 ("The summary is short"). Nothing more to change:
no new rule for how things look, no trap beyond what those pages say.

Seen in the run: the first session built a one-line "checks" block on the
card before the plan said the card shows nothing else; it was removed. When
a summary may hold something besides its lines, the card's plan says so.

## Later

- The optional quiet "Details" link that opens the plan from the card is not
  built.
- Not looked at in a browser: how the card looks on a real exploration (X-36).
