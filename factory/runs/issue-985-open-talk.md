# Card #985: Explore becomes one open talk

Card: danielplan/software-factory-core#985

## Done

- Piece 1: the `card` board thing, the `card` and `arrange` tools, the frame,
  taps, versions, putting away; Doodle's and the Expert's folders; cards in the
  Board gallery.
- Piece 2: Doodle runs on its folder with `card` and `arrange`
  (`doodle-files.ts`); old guides are no longer read.

## Try-out with the real AI (piece 2)

Left: today's Doodle. Right: cards with no type. Same five first messages.

![Old beside new](issue-985-try-old-new.png)

Judged good enough on the first try: each card is understood without the talk,
they look like one product, none is broken, each asks one question a non-builder
can answer. Left to improve: cards were narrow, so two ways stacked.

## Next

- Pieces 3 to 7 (running app card, plan text, sending, page, old boards,
  docs and decision).

## Open traps

- 19 tests in `exploration*`/`doodle*`/`sketch*` still drive Doodle's old tools
  (draw, decide, choice, question box). They go with those tools in piece 7,
  and must be green before the card is done.
- The demo project the running server reads is the copy
  `card-985-demo-server/`, not `examples/`. X-7 there is a throwaway.

## Where old lessons go

- `exploration-design-rules.md` (a correction becomes a `Correction:` line in
  the plan, asked only on a clash): into the plan-writing guide, piece 4.
