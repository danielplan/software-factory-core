# Sketches and the product's look

[Knowledge base](../../index.md) · [Reference](../index.md) · [Lessons](index.md)

**Type:** Reference · Answers: what must whatever reads a product's look, and whatever shows a tool's step, take care of so that a sketch is drawn and the chat says the truth?

- **Whatever hands a look to a drawing goes through one gate.** The board
  refuses a drawing whose look tokens hold quote marks, a backslash, a long
  value or an odd name, and a theme written the usual way
  (`"Inter Variable", sans-serif`) did all of that, so every sketch in such a
  product was refused. There are two readers of a product's look (the theme
  file in `product-look.ts`, the design pages' style files in
  `design-words.ts`); card 514 fixed one, and the sketches were still refused
  through the other. Keep: core's `drawableLook` / `drawableLookValue` takes
  quote marks off and asks the one rule (`fitsLookToken`); every reader, and
  `drawnLikeTheProduct` as the last gate before a drawing is saved, goes
  through it, never a copy. A test of one reader is not a test of the rule:
  check a drawing's tokens against the schema for each reader
  ([card 517](../../../runs/issue-517-quoted-fonts-second-reader.md)).
- **A tool the board refused is not a step done.** The chat showed "Drew a
  sketch" for a drawing the board refused, because the step is written when
  the tool is called. Keep: a tool's error answer is a line of its own
  (`TOOL_FAILED`), and the step before it is kept as failed
  ("Couldn't draw the sketch"); only the draw tool is shown so far
  ([card 514](../../../runs/issue-514-sketches-with-quoted-fonts.md)).
