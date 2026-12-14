# Sketches and the product's look

[Knowledge base](../../index.md) · [Reference](../index.md) · [Lessons](index.md)

**Type:** Reference · Answers: what must whatever reads a product's look, and whatever shows a tool's step, take care of so that a sketch is drawn and the chat says the truth?

- **What reads a product's look keeps only what the board takes.** The board
  refuses a drawing whose look tokens hold quote marks, a backslash, a long
  value or an odd name, and a theme written the usual way
  (`"Inter Variable", sans-serif`) did all of that, so every sketch in such a
  product was refused. Keep: the reader takes quote marks off a value and
  asks core's one rule (`fitsLookToken`) for each token, never a copy of it.
- **A tool the board refused is not a step done.** The chat showed "Drew a
  sketch" for a drawing the board refused, because the step is written when
  the tool is called. Keep: a tool's error answer is a line of its own
  (`TOOL_FAILED`), and the step before it is kept as failed
  ("Couldn't draw the sketch"); only the draw tool is shown so far
  ([card 514](../../../runs/issue-514-sketches-with-quoted-fonts.md)).
