# Card #621: Explorations open up technical ways too, and can try them out

Card: https://github.com/danielplan/software-factory-core/issues/621

## Plan and checks

Doodle gets a guide for technical ways and for trying them; one small piece of
code lets a technical way stand beside the product ways.

1. Guide: `exploration-technical-ways.md` (new, read at every turn through
   `doodleGuides()`, under 400 words): when (only if the how changes the
   result; none on a plain UI feature), how (two to four logic sketches,
   `technical: true`, the Expert weighs them once, narrow down like product
   ways), how to try (one small try per way in the exploration's copy, never
   the live data, same input, side by side with numbers, a mix is a new way),
   hand-off (the pick and its try result as proof on the Tech line).
   Test: `exploration-technical-ways.test.ts`.
2. Code: a way may be `technical` (core `drawingThingFields`, the `draw` tool,
   `drawings.ts`). Picking a way removes only the other ways of its own set
   (`wayPicked`), and `waysWaiting` counts each set on its own. Without this a
   pick in one set would have taken the other set off the board. Test:
   `drawing-ways.test.ts`.
3. Page: the way's tag says "Technical way A" (`sketch.way.technicalTag`, in
   English, Italian, German). Doodle reads "technical way" in the board's
   words and in a pick (`drawing-words.ts`, `person-acts.ts`).
4. Board gallery (X-6): two technical ways beside the three product ways, one
   with a very long title; `demo-board-gallery.test.ts` keeps them.
5. Docs: decision 0094 and its index line, `drawings.md`, `environment.md`.

## Decisions

- The coach guide (`exploration-coach.md`) is over its limit and may not grow:
  its "builder's" line now points to technical ways, and a few untested words
  were cut elsewhere (1,374 words, was 1,376; a test holds it at 1,376 or less).
- `call_expert` says "never by yourself"; the card asks for trade-offs "from
  the Expert", so its description now allows one unasked call, right after
  technical ways are opened up.
- A try is built by Doodle with the tools it has (the `prototype` copy, Bash,
  `draw`); no new tool or service. "Never touches the live product" is a rule
  in the guide (copy only, a copy of the material, a hosted model's cost said
  first), not code.
- A mix of ways is "tried as a new way": with four ways standing, one is
  crossed out first (the limit of A to D stays).
- Product and technical ways share the board's one column of open ways
  (`group-layout`); the tag tells them apart. Left as is: a separate column
  would be a layout change nobody asked for.
- No migration: no file a company writes changes; an old board has no
  `technical` and reads as before.

## Reach

- The things that read a drawing's `way`: `wayPicked`, `waysWaiting`
  (`asks.ts` refuses a question while a set waits), `drawing-words.ts`,
  `person-acts.ts` (the pick's words), the dashboard's `isOpenWay`, tag and
  Pick button: all work for a technical way as for a product way.
- Every Doodle turn now carries the new guide (about 390 words more).
- The Expert's tool description changed (one sentence).

## Result

Checked: `drawing-ways`, `exploration-technical-ways`, `exploration-guide`,
`exploration-ask-rules`, `demo-board-gallery` (server), dashboard
`own-things`; type check, lint on the touched folders, knip, dashboard
borders, docs check, `check:records` and the docs-follow check pass.
`expert.test.ts` has the same 5 tests failing as in card #609's run (an extra
Doodle turn, 3 not 2), not touched by this change.

Not checked: Doodle itself on a feature like Sieve's redesign (a live AI, none
here): whether it opens technical ways unasked, builds and runs the tries, and
draws them side by side; and the page in a browser (the tag, two sets of ways
in one column, the Board gallery's new cards, Italian and German words). The
feature check looks at the gallery.

## Later

- `exploration-coach.md` and `explorations.md` are over their size limits.
- A try that reads the product's real material is only a rule in the guide:
  nothing stops Doodle's Bash from writing to the live data. A real fence
  (a read-only copy of the data) would be a card of its own.

## Refactor

Reviewed the diff against its callers: the `draw` tool, `drawings.ts` (pick and
waiting), `asks.ts` (a question refused while a set waits), the words Doodle
reads (`drawing-words.ts`, `person-acts.ts`), the page's tag, and the guide
with its tests. One change: the "same set of ways" test was written twice in
`drawings.ts` (`wayPicked`, `waysWaiting`); it is now one helper, `inSet`.
Behaviour is the same; `drawing-ways` and `exploration-ask-rules` tests, the
type check and lint pass. Left as is: "technical way" is worded in three
places (a Doodle note, a pick's words, the page's tag) in different words and
languages, so one helper would not fit them. No library or kit row is needed.

## Feature check

Checked by a second conversation, in the running copy (Kobble's page on its own
port, the demo company), against the card's plan and the diff. No prototype on
this card. Reach: the things that read a drawing's `way` (the tag, the Pick
button, Doodle's words for a pick, the waiting check); only the Board gallery
holds technical ways, so that is the screen looked at.

### Journeys

1. **A person wants to see technical ways beside the product ways.** Steps:
   Explorations, open "Board gallery", zoom into the column of ways. Happened:
   the three product ways (tagged "Way A/B/C") and two technical ways (tagged
   "Technical way A/B") stand in one column; the very long title of technical
   way B wraps over rows without cutting or overlapping; the Pick button shows
   on all five. No new console error, no failed request.
   ![technical ways beside product ways](factory/runs/issue-621-gallery-ways.png)
2. **A person wants to pick a technical way.** Steps: press "Pick this way" on
   technical way B. Happened: technical way B shows "Picked", technical way A is
   gone, the three product ways are still there with their Pick buttons; the
   header still says a choice is open (right: the product ways wait); Doodle got
   "I pick the technical way B: …" in the chat.
   ![after picking a technical way](factory/runs/issue-621-picked-technical.png)
3. **A person wants to pick a product way after that.** Steps: press "Pick this
   way" on Way A. Happened: Way A and technical way B both show "Picked"; Ways B
   and C are gone; no Pick button is left; Doodle got "I pick way A: …". The
   pick of one set did not touch the other.
   ![both sets picked](factory/runs/issue-621-picked-both.png)
4. **A person wants to see what the card leaves alone (in reach, not in the
   card).** The product ways of the gallery look and pick as before ("Way A" tag,
   one set); the other cards of the gallery are unchanged. The catalogue test
   (`i18n.test.ts`) passes: the new tag word exists in English, Italian and
   German. Not compared with main side by side (no picture of main).

### Feature check limited

Needs a live AI (Doodle). The card's main promise is Doodle's behaviour, which
the copy cannot run: no stand-in is declared. Not tried:

- **Doodle opens technical ways unasked** on a feature whose result depends on
  the how (an AI pipeline, a data model), and **opens none on a plain UI
  feature.** Try it: start an exploration for each kind of idea and watch the
  board after Doodle's first drawings.
- **Doodle builds a small try per way in the exploration's copy, runs them on
  the same input and draws the results side by side with numbers on top.** Try
  it: say yes to the offer to try the ways; check that nothing in the live
  product's data changes.
- **A mix of ways tried as a new way**, and **the hand-off carrying the picked
  way and its try result on the Tech line.**
- The Italian and German tag was checked through the catalogue test only, not
  on screen (the page's language is the browser's, and the copy's browser is
  English).

What was checked here instead: the board with technical ways and the two picks
above in the browser, and the tests `drawing-ways`, `exploration-technical-ways`,
`demo-board-gallery` and the dashboard's `i18n` (all pass).

### Fixed while checking

Nothing to fix: no small thing found.

### Later

- The nested button error in the console on every page ("`<button>` cannot be a
  descendant of `<button>`", in the Sprocket dock: the face button inside the
  "Ask anything" button) is not from this branch; it was there before.

## Record learnings

Knowledge base: one lesson added to `docs/reference/lessons/ways-on-the-board.md`
(a pick removed every other way, so a second set of ways needs its own flag; the
tries are a guide rule only). Decision 0094, `drawings.md` and `environment.md`
were brought in line in the build step.

Suggestion for the core in general terms (already core): when a guide sentence
says what an AI may do on a shared board, check the code that does it first;
here the pick would have deleted the other set.
