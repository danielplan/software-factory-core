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

Also done: cards set side by side widen; a card that stops is told to Doodle
with the next words (`broke` act). Checked in the browser: Bigger, the version
before and newer, "1 other, show it", Bring back, phone width without sideways
scroll. Not checked: German and Italian on screen, keyboard, a broken card live.

Also done (second session): the Doodle and Expert buttons open the panel
Sieve has (`components/agent-panel.tsx`, `GET /api/kobble/explorations/agents`);
the Expert reads its folder before its old guides; "What do you mean?" and
"What would you do?" (with "Do that") under Doodle's question (`ask-helps.tsx`),
tried with the real AI. The running app is the `prototype` thing on the board
(its states are the named addresses): kept as it is rather than moved into
`card`, to say in the pull request.

- Piece 4: the plan is one text (`plan-text.ts`, `plan-view.tsx`); Doodle
  writes it with the real AI, a person edits it, a picture chip shows its card.
- Piece 5: the Expert reads at sending (`last-read.ts`); found points offer
  "Let's settle it" / "Let Bolt decide"; tried with the real AI (it found the
  never-said line and the gap). `kobble hand-off` prints the finding.
- Piece 6: Plan/Board switch, "Show me" and stacked cards on a phone, a line
  in the talk linking the card. Phone checked without sideways scroll.

![Doodle wrote the plan](issue-985-doodle-wrote-plan.png)
![The Expert at sending](issue-985-sending-found.png)

## Next

- Piece 7: remove Doodle's old tools and guides (and their tests), old boards,
  docs and `docs/decisions/0985-…`.

## Piece 7 so far

Doodle's and the Expert's old tools are gone (draw, decide, pick_way, adding
a web page); the Expert changes cards, undo keeps every version; `remove` takes
off a prototype only. Old boards open as before and a person can still tap
their choices. Tests of the removed tools are deleted or moved to cards.

## Open traps

- Nine copy-server/feedback tests fail only when the whole server suite runs
  at once; they pass alone.
- The demo project the running server reads is the copy
  `card-985-demo-server/`, not `examples/`.

## Where old lessons go

- `exploration-design-rules.md` (a correction becomes a `Correction:` line in
  the plan, asked only on a clash): into the plan-writing guide, piece 4.
