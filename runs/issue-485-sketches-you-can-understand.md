# Sketches you can understand, with a short caption (card #485)

## Request

[Card #485](https://github.com/danielplan/software-factory-core/issues/485):
the ways Doodle draws on the board are understandable at a glance, as screens
of the real product or as logic sketches, each with a two or three line
caption (what happens, the trade-off). The agreed plan is on the card.

## First look

The problem is there: the guide asks for "pictures" and a way carries no
words besides its title; decision 0068 still says pictograms.

## Plan and checks

1. Guide: replace the pictogram wording (screen of the real product / logic
   sketch, the "understood at a glance" bar, the `caption`), without growing
   the file (size check: 1,409 → 1,392 words). Test: `exploration-guide.test.ts`.
2. `caption` stored on a drawing (`drawingThingFields`), set by `draw`
   (new or redrawn), read by Doodle on the board (`drawing-words.ts`).
   Tests: `drawing-captions.test.ts`.
3. Limits kept where Doodle writes: `drawing-caption.ts` (two or three
   lines, at most 80 letters each; a way without its caption is refused).
4. Board: the caption shows under the drawing (`Caption` in `drawing-way.tsx`).
5. Docs: decision 0081 (refines 0068, which now points to it), `drawings.md`.

## Decisions

- Caption stored beside the drawing (`caption`, a list of lines), not in
  `data-choices` or in the drawing's HTML: the drawing keeps its own limit of
  short labels, and the board shows the lines in its own type.
- The caption is optional on a drawing that is not a way (allowed, shown);
  required on a way. A redraw keeps the old caption unless a new one comes.
- 80 letters a line (about a short sentence in the card's width).
- The guide has no example drawings (it must stay slim); the `draw` tool's
  description says what a screen and a logic sketch are.
- No migration: the guide, tool and board ship together.

## Checked

Unit and server tests above, the type check and the lint for the changed
folders. By eye in the browser: the board of a made-up exploration
(`runs/issue-485-ways-captions.png`) with three ways, two as timelines and one
as a screen, each with its caption.

![Three ways with captions](factory/runs/issue-485-ways-captions.png)

## Not checked

Whether Doodle really draws sketches that meet the bar (needs a real Claude
key); decision 0081 says it is looked at on the first real explorations.

## Refactor review

Reviewed the diff against the card and the callers of the caption (the `draw`
tool, `newDrawing`/`drawingActed`, the board line Doodle reads, the node that
draws it). The rule (two or three lines, 80 letters) sits once, in
`drawing-caption.ts`; the guide does not repeat it; the board only shows the
lines. `drawAct` was split (`htmlAct`) to stay under the complexity limit. The
only gap was a redraw: it keeps its caption or takes a new, checked one, and
no test showed it, so `drawing-captions.test.ts` now does. No further change:
the schema's 2 to 3 lines in core and the tool's limits in the server are two
statements of one shape (the stored thing and what Doodle may write), kept
apart on purpose so an old board never fails to read.

## Result (feature check)

**Could not test in the running product.** The main flow (a way drawn on the
board with its caption, screen and logic sketches side by side) was not
clicked through in this copy.

- The prompt gave no address for this copy's server, and Kobble's page was not
  started ("waiting for Kobble's server").
- `http://127.0.0.1:5173` answers with another app (a Coval welcome page, no
  Explorations route), not Kobble's page.
- `http://127.0.0.1:4300` (the port in the server's `product.json`) serves a
  page build (`index-DGRjkAMk.js`) that is not this copy's `packages/dashboard/dist`
  (`index-DhqYpEVE.js`, built 13 Dec, before the caption change), so it is
  another copy's server, not this one. Neither was used.
- Doodle also needs a real Claude key to draw; the server declares no
  stand-ins (`standIns` is absent in both `product.json` files), so what Doodle
  would really draw (the bar: understood at a glance) is not checkable here.

What was checked instead: the diff against the card (guide wording replaced,
not grown; `caption` stored on the drawing, 2 or 3 lines of at most 80 letters
refused with why, never cut; a way without its caption refused; the board's
`Caption` under the drawing; decision 0081 and 0068 pointing to it), and
`drawing-captions`, `drawing-ways` and `exploration-guide` tests: 13 pass. The
builder's own screenshot of three ways with captions
(`factory/runs/issue-485-ways-captions.png`) looks right: two timelines and one
screen, each with two short lines under it, nothing cut off.

What would make it testable: the factory starting this copy's server with the
rebuilt page (`npm run build` in `packages/dashboard`) and giving its address,
or a stand-in that lets a test exploration receive three drawn ways.

### Noticed

- The 5173 address answered with a Coval page: a company's product on a port the
  factory may hand to this copy. Worth checking that nothing of it ends up in
  the core.

## Result (feature check, second try)

**Passed, with made-up drawings.** I built this copy's page (`npm run build`
in `packages/dashboard`), started its server on its own port (20101, from
`FACTORY_PORT`) on a fresh demo project, and opened it with the browser. Doodle
needs a real Claude key, so I put two made-up sets of ways on boards of the
demo project (not the repository): three logic sketches and two screens, each
with a two-line caption, as the draw tool stores them.

- Logic sketches (when a tour starts: on its own, offered with one tap, only by
  button): three short timelines with the one step that differs marked, and the
  caption under each reads at a glance, what happens and the trade-off.

  ![Three logic sketches with captions](factory/runs/issue-485-logic-ways.png)

- Screens (where the total sits in a basket): the same screen twice with the
  differing box marked and a caption under each.

  ![Two screens with captions](factory/runs/issue-485-screen-ways.png)

Nothing cut off, no "…", the captions sit under the drawing and the Pick this
way buttons work from the card as before. The two kinds sit side by side on
different boards without a change in how the board draws them.

Not checked: what Doodle really draws, and so whether its sketches meet the bar
(needs a real Claude key); decision 0081 says it is looked at on the first real
explorations. The server I started is stopped.

## Refactor (second look, after the feature check)

Read the diff again against the card and its callers; nothing to change. The
caption's limits sit once (`drawing-caption.ts`), the draw tool only calls it,
the board only shows the lines, and the guide states the bar once where Doodle
draws ways. Type check, lint on the touched folders and the three tests
(16) pass.

## Result (feature check, third try: the factory's own running copy)

**Holds up.** The page (`http://127.0.0.1:20199/`) and server of this copy ran
with the factory's screen; Doodle answered for real in the demo company, so the
main flow was clicked through to the end with what Doodle itself drew.

### Journeys

1. **A person wants to understand each way of a UI question without the chat.**
   Steps: Explorations, start the waiting exploration "Guests cannot tell if
   the order went through". Happened: Doodle put three ways in a group, each a
   screen with real labels (a confirmation page, an orders list with the new
   order marked, an order tracker) and two lines under each: what happens and
   the trade-off ("Smallest change; less of a moment of reassurance."). No
   console errors beyond the one under Noticed, every request 200.
   ![Three screens with captions](factory/runs/issue-485-three-screens.png)
2. **A person wants to pick a way.** Steps: click Pick this way on A. Happened:
   A showed "Picked" with its caption kept, B and C folded to a title and
   "Show it", Doodle wrote the plan and asked its quick question.
   ![After the pick](factory/runs/issue-485-picked.png)
3. **A person wants to compare ways of a timing question.** Steps: ask "when
   should the confirmation appear?" with three ways. Happened: three logic
   sketches in a new group (tap to confirm, after payment, after the shop
   accepts), each a short step flow with the differing step marked and the
   caption under it, e.g. "Few seconds' wait; a safe, honest middle."
   ![Three logic sketches with captions](factory/runs/issue-485-three-timelines.png)
   ![One logic sketch, close up](factory/runs/issue-485-timelines-zoomed.png)
4. **A person wants to see two screens of a UI question in another company
   flow.** Steps: in "One invoice a month for businesses" ask for the two ways
   as screens. Happened: a monthly invoice page and a checkout page, each with
   three short lines (one was three lines, within the limit).
   ![Two screens with captions](factory/runs/issue-485-doodle-reply.png)
5. **A person reloads in the middle.** Steps: reload the board after the
   drawings. Happened: all six drawings came back with their captions in the
   same order; the picked way stayed picked.

### What I did not check

A phone's width (the board is a computer page). Which words Doodle chooses
varies from run to run; I saw four runs, all within the caption limits.

### Later

- Asked loosely ("a timing question … put the ways on the board") in the
  invoice exploration, Doodle drew **one** timeline with the three answers as
  `data-choices` chips under it, and the caption was one for the whole
  picture, not one per way
  (`factory/runs/issue-485-timing-zoomed.png`). The guide allows it (an open
  spot with clear answers), the picture still reads, and a clearer ask gave
  three ways each with a caption (journey 3). If real use shows it often,
  the guide's "Ways side by side" line could say that ways that differ in
  how it works are one picture each, not chips.
- The caption sits under the picture inside the card; on a very zoomed-out
  board it is small, like the rest of the card.

### Noticed

- The console shows a React hydration error on every page: a button inside a
  button in Sprocket's closed dock ("Meet Sprocket and the team" inside the
  "Ask anything" button). It is not from this card.

## Record learnings

Two lessons added: the tool keeps the caption limit and Doodle once drew one timeline for three ways (`docs/reference/lessons/doodles-guide-and-tools.md`); trying a copy without a Claude key by seeding a demo board (`docs/reference/lessons/trying-kobble-in-a-copy.md`). Decision 0081, decision 0068 and `docs/reference/features/drawings.md` were updated by the build.
