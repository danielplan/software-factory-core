# Doodle's notes on a sketch

[Knowledge base](../../index.md) · [Reference](../index.md) · [Features](index.md)

**Type:** Reference · Answers: how does a sketch show what is Doodle's and what is the screen?

## What it does

Doodle's notes are drawn over the [drawing](drawings.md), never part of it. Everything in
Doodle's orange with a hand-drawn line is Doodle talking; the rest is the real
screen with its final words. A part marked new or still open gets a loose line
around it, as with a pen, and a small white tag with Doodle's face: "New: Kind
chip", or "? Delivery day" for an open spot. The same part several times gets
a line each and one tag. The tag takes the first place at the edges of those
parts that covers no words, or else the one that covers least. The line is
drawn once when a sketch appears or changes (at once with reduced motion).
Doodle's words about a screen (the drawing's `note`) stand below it; a flow or
a diagram keeps its words inside. Doodle's face in the card's bar hides the
lines, tags and words and brings them back; a sketch with none has no face.
The board draws them into its frame from the page, and the hand-off's picture
runs the same functions (`drawing-notes.ts` in the core); the picture's tags
are in English, as the card is.

## What was checked

`drawing-notes.test.ts` (the line, the tag's place), `sketch-notes-browser.test.ts`
(the tag covers no words, one tag for a part marked three times, the finished
picture), `drawing-notes-face.test.ts` (the face is Doodle's).

## Open

On a sketch with many marks in tight rows, scaled down on a phone, tags lie over
each other and over words.
