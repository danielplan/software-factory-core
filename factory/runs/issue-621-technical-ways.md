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
