# Card #609: Doodle walks the feature through

Card: https://github.com/danielplan/software-factory-core/issues/609

## Plan and checks

Only Doodle's system prompt changes (`packages/skills/guides/exploration-coach.md`).
No code, no new service.

1. Tests (`packages/server/test/exploration-guide.test.ts`): the guide has
   Doodle walk the feature as journeys (every step as a real person on today's
   install, each step on the board with what it needs, a red card per problem),
   dig at each step from the step itself, plan an Install offer with manual
   steps when a needed tool is missing on an existing install, and run a
   readiness check at hand-off (every step covered in UI/UX and Tech, every
   Tech line a real tool, no Expert point open) before the summary. The new guide
   stays under 400 words.
2. The guide: a new `exploration-journeys.md`, listed in `doodleGuides()`
   (`turn-prompt.ts`), so it is read at every turn.
3. Decision 0093, the decisions index, and the `what-you-will-get` page.

## Decisions

- Nothing is built for the Install offer: it is a rule in the prompt (the
  factory's existing setup installable, manual steps as the fallback).
- The "Testing" line of the card is _Proposed_ and "left to Doodle": trying the
  prompt on a past feature needs a live Doodle, so it is not run here; the
  tests check the guide's words.
- The first try put the new text in `exploration-coach.md` (squeezed under its
  1,500-word test), but the size check in the git hook refuses a page over its
  limit that grows (it was 1,376 words, past 1,200). So the coach guide is
  untouched and the new part has a page of its own, as the size-limits lesson
  says; a test holds it under 400 words and checks `doodleGuides()` includes it.
- The hand-off summary rule in the coach guide ("say in two to four lines...")
  stays; the journeys guide says the readiness check comes before it.
- Docs: `explorations.md` is over its limit too, so only one phrase changed there
  (same word count); the detail is in `what-you-will-get.md`.

## Result

Checked: `exploration-guide.test.ts`, `exploration-ask-rules.test.ts`,
`doodle-builds.test.ts` pass; type check, lint, docs check pass.
`explorations.test.ts` "people agree, choose..." fails on an exploration number
(X-7 not X-6), which this change does not touch. Not tried: Doodle on a past
feature (speech interviews), which needs a live Doodle (the card's Testing line
is left to Doodle).

## Refactor

Reviewed the diff (new guide, its line in `doodleGuides()`, the tests, decision
0093, two doc pages) against its one caller (the turn prompt reads every guide
in that list) and the size limits. The change made: the test imports
`doodleGuides` at the top like the file's other import from `turn-prompt.ts`,
not inside the test. Nothing else worth changing: the new guide is small and
has one job; the coach guide and `explorations.md` stay over their limits and
could be split (later, not part of this card).

## Feature check (round 1)

Checked by a conversation that did not build it.

### Journeys

1. **A person opens an exploration to hand it off** (X-1, "The basket is empty
   when people come back to pay"). Steps: Home, Continue, the exploration page
   with its board, Doodle's chat and the top bar's **Hand off B**. Happened: the
   page loads, no failed requests. The console shows two errors (a button inside
   a button in Sprocket's dock), in code this branch does not touch.
   ![the exploration before hand-off](factory/runs/issue-609-exploration-x1.png)
2. **A person presses Hand off.** Not pressed (it would make a card in the copy's
   demo), read in the code instead: `HandOffButton` (`exploration-page.tsx`)
   posts `explorations/hand-off`, which `routes.ts` hands to `handOffNow` with no
   Doodle turn. So the readiness check cannot run on this click; the wrap-up's
   Hand off (`wrap-up.tsx`) does the same. Only the **Hand off on Doodle's "what
   you'll get" card** (`ask-widget.tsx`) sends "yes" to Doodle, and that card
   comes after the summary the check should come before.

### Finding

The card's Product and Testing lines say clicking Hand off first runs the
check, asks gaps in the chat, and shows the summary only after. The card's Tech
line says only Doodle's prompt changes, no code. They cannot both hold: the
top-bar button never reaches Doodle. The guide's sentence "Clicking Hand off runs
it first" is therefore not true of the button; it holds only when the team tells
Doodle in the chat to hand it off.

### Not tried

Doodle itself (a live AI, no stand-in in this copy): whether it walks the
journeys, digs, plans an Install offer and runs the check on a past feature
(speech interviews). The card's Testing line is left to Doodle.

## Owner's answer to round 1 (2026-12-15)

"When handed off it should look into the plan and propose the final summary of
the plan, maybe this could be visual?" So the card's Product line stands (Hand
off runs the check first) and its Tech line ("only the prompt, no code") does
not: the click has to reach Doodle. This needs code, not a few lines.

## Change list (round 1, back to implementing)

1. **Hand off goes through Doodle.** The top bar's **Hand off**
   (`HandOffButton`, `exploration-page.tsx`, `press("hand-off", {})`) and the
   wrap-up's Hand off (`wrap-up.tsx:53`) call `POST /api/kobble/explorations/hand-off`
   (`routes.ts:310`), which runs `handOffNow` at once. Make the click send
   Doodle a turn instead (as the "what you'll get" card does, `ask-widget.tsx`
   ~148: `answer(["yes"], …)`): Doodle runs the readiness check from
   `exploration-journeys.md` on the plan, asks any gap in the chat, and only a
   plan that passes gets the summary. The exploration is handed off when the
   team agrees to that summary, not by the first click. Keep the server's own
   guard (`handOffMissing`) and the existing agreed-prototype rules.
   Evidence: code read in the check; the button was not pressed (it makes a
   real card in the copy's demo).
2. **The summary of the plan is visual.** The owner asks the final summary to
   be shown visually: after the check passes, Doodle's proposal ("what you'll
   get") shows as a card or board view (the journeys with their steps, what
   each needs, what was settled) rather than only two to four lines of text.
   Use what the dashboard already has for Doodle's cards (the ask widget, the
   board's things) and the react-web-app kit; all words through i18next in
   English, Italian and German.
3. **Tests and words to follow.** A test that the click sends the turn and does
   not hand off by itself; update `exploration-journeys.md` ("Clicking Hand off
   runs it first" becomes true) and the docs pages the change touches; add the
   case to the Board gallery if a board card changes (AGENTS.md); a migration
   is not needed unless a company must change something by hand.
4. **Decide at build time:** the top bar's Hand off with Split (`split: true`)
   should keep working through the same path.

Not changed by the checker: nothing, since all of the above is behaviour. Not
tried: Doodle itself (a live AI, no stand-in here). Separate, noticed: the
nested button in `SprocketAsk` (a `Face` button inside the ask button) logs two
console errors on every exploration page; it deserves its own card.

## Round 2: Hand off goes through Doodle (the owner's answer)

Reach (who else shows or uses what changed): the three places that press Hand
off (`HandOffButton` in `exploration-page.tsx`, `wrap-up.tsx`, Sprocket's
window `dock-parts.tsx`) all call one helper, `pressHandOff` (`top-bar-press.ts`);
the route `explorations/hand-off` stays (scripts, `environment-hand-off.test.ts`,
the owner's command line) and still hands off at once. The `ready` ask is read by
`voice-answer.ts` and `chat-ask.test.ts` (lines only: unchanged).

Built, test first:

1. **Hand off is a turn for Doodle.** New route
   `POST /api/kobble/explorations/hand-off-check` (`talk-routes.ts`): refuses an
   exploration that is not open, tells Doodle "they pressed Hand off: run your
   readiness check …" (`personDid`) and says the team's words in the chat. Nothing
   is handed off by it (`hand-off-check.test.ts`). The click on the page sends
   `chat.ask.handOffCheck` ("Hand it off. Check the plan first.", in the three
   languages); the team's yes to Doodle's `ready` card still hands off
   (`hand_off`). The page closes when the exploration is handed off (`useClosed`,
   `useGone`), as it already did for a hand-off by Doodle; the toast from the old
   route's answer (`toastAnswer`) had no caller left and was removed.
   Split stays with Doodle's `hand_off` tool (`split: true`): the page has no
   Split button.
2. **The summary is drawn.** The `ready` ask takes optional `journeys` (name,
   steps with what each needs; at most 4 journeys of 8 steps) and `settled` (at
   most 6): core `askSchema`, `readyOf` in `asks.ts` (limits refused with why),
   the `ask` tool's input. `ready-journeys.tsx` draws them under the lines:
   numbered steps with a "Needs" tag, then "Settled" with ticks. New words
   (`chat.ask.handOffCheck`, `needs`, `settled`) in English, Italian, German.
3. **Guide, docs.** `exploration-journeys.md`: Hand off is a turn for Doodle,
   never the hand-off itself; the proposal is the drawn `ready` card; hand off
   only on their yes (339 words, under 400). Decision 0093, `what-you-will-get.md`,
   `quiet-hand-off.md`, and one phrase in `explorations.md` (same word count).
4. **Board gallery:** not changed: no board card changed. The new card lives in
   the chat, not on the board.

Checked: `hand-off-check`, `ready-journeys`, `exploration-ask*`,
`exploration-guide`, `doodle-tools` (server) and every dashboard test pass; type
check, lint on the touched folders, knip, docs and size checks pass.
`expert.test.ts` (5 tests) fails the same on main without this card, and
`explorations.test.ts` "people agree, choose…" fails on the exploration number
(see Round 1): not from this change.

Not tried: the page in a browser (no address for this copy's products was given
in this step, so no screenshots of the drawn card: its states to look at are
no journeys, one journey with one step and no needs, four journeys of eight
steps, a long step and a long need, only `settled`, narrow window in Sprocket's
chat); Doodle itself on a past feature (no live AI here).

## Later

- The nested button in `SprocketAsk` (a `Face` button inside the ask button)
  logs two console errors on every exploration page.
- `explorations.md` and `exploration-coach.md` are over their size limits.

## Feature check (round 2)

Checked by a conversation that did not build it, in the copy's running product
(its Doodle is live there). Each change asked in round 1 is made.

### Journeys

1. **Hand off pressed on a ready exploration (X-1).** Pressing the top bar's
   Hand off sent "Hand it off. Check the plan first." to Doodle; nothing was handed
   off. The page stayed open, no failed requests, no new console errors. Doodle
   wrote on the plan, found a gap (nothing named who sends the basket email),
   put a choice on the board, said it would check again and show the summary
   after. ![after the click](factory/runs/issue-609-after-hand-off-click.png)
   ![the gap, asked on the board](factory/runs/issue-609-doodle-after-wait.png)
2. **The gaps are asked one at a time.** Picking Resend: Doodle re-checked, added
   an "Email fails" state and held the hand-off for an open Expert point
   ([picture](factory/runs/issue-609-summary.png)); then the last open point
   (how long the link works) as a question with taps
   ([picture](factory/runs/issue-609-summary2.png)). Only then did it hand off. This
   run's own message said "Now hand it off", which counts as their go-ahead, so
   X-1 went through without the drawn card (it is now handed off in the copy's demo).
3. **The drawn summary (X-2).** Told to decide the rest and show what they'll
   get, Doodle showed the card in the chat: lines, the journey as numbered steps
   with a "Needs" tag each, "Settled" with ticks, then Hand off and Change
   something. Reads well in the narrow chat; long lines wrap.
   ![the drawn summary](factory/runs/issue-609-x2-after.png)
4. **Hand off not allowed yet (X-2 before).** With a choice open the button is
   switched off and says why ("A choice is still open on the board: decide it
   first"). ![disabled](factory/runs/issue-609-x2.png)

Tests near the change pass (`hand-off-check`, `ready-journeys`,
`exploration-guide`, dashboard `hand-off-press`: 28 of 28).

### Not checked

- Doodle's Install offer for a missing tool and a past feature (speech
  interviews on an old install): the card's Testing line leaves it to Doodle; the
  basket example never needed a tool, so no Install offer showed.
- The wrap-up's and Sprocket window's Hand off (same helper, `pressHandOff`).
- Italian and German words of the new card, by eye.
- Pressing Hand off on the drawn card (its yes) on X-2, to keep that demo card.

### Later

- The nested button in `SprocketAsk` still logs two console errors on every page.
- `explorations.md` and `exploration-coach.md` are over their size limits.

## Record learnings

Knowledge base: one lesson added (`docs/reference/lessons/doodles-guide-and-tools.md`:
a guide sentence about a button is true only if the button reaches Doodle).
Decision 0093, `what-you-will-get.md`, `quiet-hand-off.md` and `explorations.md`
were brought in line in the build step. The lesson holds for any company's
factory, so it is a suggestion for the core in general terms: when a card
says "only the prompt changes", follow every click it names to the route it
calls before building.

### Later (seen in this run)

- `expert.test.ts` fails 5 tests (an extra Doodle turn: `seen.length` 2, not 1)
  on main without this card; the cause was not looked into. Several server test
  files run together in one process (`--test-isolation=none`) can also fail
  where each passes alone.
