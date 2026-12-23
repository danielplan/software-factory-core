# When the card is unclear: look, then ask

Read this from [implement](SKILL.md). There is something to build, but the
card names something it does not explain, the prototype lacks a part the
card describes, or a drawing and the text differ.

Only a gap a person would notice counts: would another reasonable choice
change what a person sees or gets? Code structure, naming and tests are
yours to decide, with no question.

1. **Look.** The card names its exploration ("Explored in X-…"). Read
   `factory/kobble/explorations/<id>/` first: `conversation.md`,
   `board.json` and `pictures/` (the drawings, which you look at as
   pictures). In a picture, a hand-drawn orange line and its tag are
   Doodle's notes (what is new, or still open): never part of the screen to
   build.
2. **When that settles it,** build that and say so in the run file: what was
   unclear and where the exploration answers it.
3. **When it does not,** ask on the card before building that part
   ([asking](../factory/asking.md)): what you saw, one question, your best
   guess as the suggested answer, finish `needs_you`. Never settle it only in
   the run file. Build the rest only where it does not depend on the answer.
