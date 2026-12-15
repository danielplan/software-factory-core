# Card #567: The factory checks what a change reaches: a board gallery, and main vs copy for screens in reach

Card: https://github.com/danielplan/software-factory-core/issues/567

## Plan (from the card)

- `implement`: before building, list what the change reaches (data whose shape
  or limits change: every place that shows it; shared components and styles:
  their other users) in the run file under "Reach".
- `check-feature`: a step after reading, "What else it reaches": one journey for
  each screen in reach that the card does not name; for shared screens, the
  same screen on main and in the copy, same data, same width, side by side;
  judgement, not a pixel diff; an unmeant change is a finding. Also in
  `journeys.md`.
- `demo`: a product's demo data covers the hard states (none, one, many, long
  words, an old record).
- Kobble: a "Board gallery" exploration in the demo (`examples/acme`), and a
  rule in Kobble's AGENTS.md that a change to board things is checked against it
  on main and in the copy.

## Reach

This card changes skill texts, the demo's data and one rule; it loosens no
limit of what the board holds and touches no shared component.

- The demo's explorations list (`examples/acme/factory/kobble/explorations/`):
  shown by the Explorations page (open ones) and counted in
  `packages/server/test/environment-pages.test.ts` (updated to include X-6).
- The installed copies of the skills (`.claude/skills`, `.agents/skills`) are
  what the core's own agents read; synced with the same function an upgrade
  uses (`installSkills`).
- Page limits: `implement/SKILL.md` and `check-feature/SKILL.md` were at the
  1,200-word limit; the detail went to `implement/reach.md` and
  `check-feature/journeys.md`.

## Done

- **Board gallery** (X-6, exploring): a choice with a trade-off table (long
  option names, long lines, Expert notes, Recommended, a picked option, long
  cells), a plain list choice, choices answered as several, scope, order and
  amount; a sketch with open spots, tappable answers (`data-choices`) and a
  clickable spot (`data-say`); three stacked ways (A to C); a prototype card
  (variants, states, history); a Mermaid diagram with a long title; a note; and
  a long plan card (`card.json`: 16 lines, one over 200 characters, some still
  proposed, two pictures). Test: `packages/server/test/demo-board-gallery.test.ts`.
- **Skills:** `implement` (`reach.md`), `check-feature` (step 2 and the section
  "What else it reaches" in `journeys.md`, with a line for the Result's
  Journeys), `demo`.
- **AGENTS.md** rule, and docs: `environment.md`, `feature-check.md`
  (`factory.md` was already over its page limit and may not grow).

## Decisions

- Main in the check: the factory runs only the copy's products for the check and
  has no address for main, so the check compares with the builder's `before`
  pictures (`issue-<card>-before-<screen>.png`, taken before changing code, when
  the product starts within a minute or two) or with main's address when a
  prompt names one; when neither exists it says so and judges by the card and
  the diff. Starting main as a second product is a later card (see Later).
- The card says "factory/AGENTS.md"; Kobble has no such file, its rules are the
  repository's `AGENTS.md`, so the rule went there.
- No migration: the skills are replaced as a whole at every upgrade
  (`installSkills`), and a company has nothing to change by hand.

## Later

- The factory could start main beside the copy for the check (a second set of
  ports, same demo data), so the side-by-side needs no `before` pictures.
- The gallery has no picture, file, link or mark cards; they need files in the
  exploration's folders.

## Checked

Tests: `demo-board-gallery.test.ts`, `environment-pages.test.ts`,
`environment.test.ts`; `npm run check:records` (the demo's records hold).
Not looked at in a browser by me: the Board gallery's page, see the check.

## Refactor review

Reviewed the diff against the card: the gallery's data, its test, the three
skills and their installed copies, the rule and the docs.

- Fixed: the gallery test checked the sketch with string splitting. It now reads
  the sketch with the server's own readers (`openSpots`, `spotAnswers`,
  `saysOf`, `checkHtml`), so it holds only while the page can offer what the
  gallery says it holds, and a sketch Doodle could not draw would fail it.
- Checked, no change: the installed skill copies equal their sources (same
  function an upgrade uses); no page is over its word limit (`implement` 1199,
  `check-feature` 1196, `feature-check.md` 1181); no code was added, so no
  library or boundary question; the gallery has no word of a company.
- Left: `implement/SKILL.md` lost "Explain useful milestones." to stay under the
  page limit; it said nothing the rest of the skill does not.
  Checks: gallery and environment tests, eslint, tsc.

## Result

**Built:** the "Board gallery" exploration (X-6) in the demo, three skill changes
(`implement`'s Reach, `check-feature`'s "What else it reaches", `demo`'s hard
states), a rule in `AGENTS.md`, and the docs. **To try it:** open Explorations,
then "Board gallery", and move around the board (zoom with the wheel, "Plan" for
the long plan).

### Journeys

Reach: the card changes skill texts and demo data and loosens no limit, so the
one screen in reach is the Explorations list and Home's "being explored" block
(they now count X-6). Main's address was not given, so there is no side by side
with main; I judged these two by the card and the diff.

1. **A person wants to find the Board gallery.** Steps: Home, Explorations in
   the sidebar, "Board gallery". Happened: it is listed with "1 prototype to
   try" and Product/UI/UX "Proposed so far", Tech "Agreed"; Home says "4 being
   explored". The page opened, all requests 200. _(In reach, not in the card:
   the Explorations list and Home block; nothing looked broken.)_
   ![the whole board](factory/runs/issue-567-gallery-full.png)
2. **A person wants to see every kind of card at once.** Steps: open the board,
   look at it whole, zoom into the sketch and the trade-off table. Happened: a
   choice with a trade-off table (long names and lines, Expert notes,
   Recommended, a picked option), a plain list choice, choices answered as
   several, scope, order and amount, a sketch with an open spot and tappable
   answers, three stacked ways, a prototype card, a Mermaid diagram and notes
   are all there. The table shows the old layout bug of #566 (columns C and D
   run into each other): the gallery exists to show this, it is not this card's.
   ![the trade-off table](factory/runs/issue-567-gallery-tradeoff3.png)
3. **A person wants to read the long plan.** Steps: "Plan" on the board.
   Happened: Product, UI/UX, Tech and Testing sections, long lines, proposed
   and agreed lines, a diagram; reads fine.
   ![the long plan](factory/runs/issue-567-gallery-plan.png)

Console: two errors on every page, "`<button>` cannot be a descendant of
`<button>`" in the Sprocket bar (the face button inside the "Ask anything"
button). Not from this branch (no dashboard code changed); see Noticed.
Network: no failed request; one aborted prototype request while it loaded.

Also: the gallery test, `environment-pages.test.ts` pass; the installed skill
copies equal their sources.

### Fixed while checking

Nothing.

### Not checked

Main's own board (no address for main): the gallery was not compared with
main. The prototype card was seen on the board but its prototype was not
clicked through (the card changes none of it). The skills were read, not run
in a factory.

### Later

- The trade-off table's column overlap with long lines (#566) is now visible in
  the gallery.
- The nested button in Sprocket's bar.

## Learnings recorded

Lessons in `checking-the-core.md` (the no-company test reads the demo's data,
a new demo exploration changes a pinned list, the skills' installed copies)
and `size-limits.md` (a skill near its limit gets a page of its own);
`feature-check.md` says how main is seen in the check.

Later, a suggestion for the core's maintainer: the factory could start main
beside the copy for the check (see Later above).
