# #848 Doodle draws its notes on a sketch by hand, so they never look like the screen

Card: https://github.com/danielplan/software-factory-core/issues/848

## The agreed plan

In a sketch of a screen, what is in Doodle's orange with a hand-drawn line is Doodle talking; the rest is
the real screen. Only the one new thing is marked.

- A loose line around the new part, drawn in under a second, stays; it replaces the dotted outline. Then a
  white tag with Doodle's face, "New: …". The same part several times: a line each, one tag. The tag covers
  no text (first free edge, or the one covering least).
- Doodle's face in the card's corner hides and shows the notes (click, tap, keyboard); no notes, no face.
- An open spot is drawn the same way with "?"; its answers stay under the picture.
- Doodle's explanations go below the screen; flows and diagrams keep their words inside.
- Reduced motion: no drawing step by step. Moving the board does not draw again.
- `[data-new]` / `[data-open]` stay, so saved sketches get the look. The frame runs no scripts. The
  hand-off's picture shows the finished line and tag; the builder's guide says so.
- Doodle's instructions change; the draw tool gets an optional `note`. New words in en, de, it.

## Plan and checks

- Unit: the pen line, the tag's place, what has notes (`core/test/drawing-notes.test.ts`); the face is
  Doodle's (`dashboard/test/drawing-notes-face.test.ts`).
- Real browser (`server/test/sketch-notes-browser.test.ts`): chip under text, list under title, three
  parts with one tag, open spot, older "New: " mark, none, finished in the picture.
- By eye: the Board gallery, hide/show, keyboard, phone, reduced motion, move and zoom, the picture.

## Reach

Board frame (`drawing-html.tsx`), card bar (`drawing-node.tsx`), hand-off picture and its cache key
(`drawing-pictures.ts`), the words of a drawing for Doodle and the card (`drawing-words.ts`), Doodle's
instructions, the builder's guide (`implement/unclear.md`), the drawing's schema, the Board gallery.

## Done

- Core `drawing-notes.ts` places the notes for the board and the picture; the CSS marks and their room in
  the layout (#846) are gone; `drawing-marks.ts` is now `drawing-breaks.ts`.
- An older mark whose words start with "New:" is shown with it once.
- Space on the face button was taken by the board's panning: the button has `nokey`.
- Gallery: `drawing-11` (a chip three times, a note).

## Refactor review

Reviewed: the notes module and its two callers (board frame, picture), the drawing card, the draw tool,
the words of a drawing, the docs.

- A drawing in HTML has its own body; the other forms no longer pass its two props through.
- A pending re-place of the notes is cancelled with the frame's listeners.
- When a sketch's notes were first drawn is kept once per sketch, not once per version of its HTML.
- Kept as they are: Doodle's face and colour exist in the core and the page, held together by a test; the
  picture's script lists the functions it needs, held by the browser test.
- Checked: type check, lint, borders, duplicates, size, drawing tests. Not clicked on the board after these
  changes (no product runs in this step).

## Later

- A sketch with many marks in tight rows, scaled down on a phone, has tags over each other and over words.

## Result

Checked in the running product by a checker that did not build it. Doodle, the Expert and the hand-off were
the real AI, in the demo project. No stand-in touched what the card changes.

**Built:** in a sketch of a screen, Doodle draws an orange line by hand around the new or still open part, with a
small tag and its face; the face on the card hides and shows the notes; Doodle's explanations stand below
the screen; the hand-off's picture shows the finished line and tag.

**How to try it:** open an exploration and ask Doodle to sketch a screen with a new part.

**Made in the demo project:** explorations X-7 and X-8 (X-8 handed off as #909, moved to Backlog so nothing
builds it). Two made-up sketches were added to X-4 for promise 7 and taken out again. Two taps of mine at phone
width landed on "Ask the Expert", so the Expert also ran on X-8 and on the Board gallery. The builder stayed off.

### Proof

It works as intended: all 16 promises proven.

1. **Promise:** What is orange and drawn by hand is Doodle's; the rest is the real screen with its final words.
   - **Did:** Asked the real Doodle for a sketch of orders with a Paid or Open chip (X-8), read it on the board.
   - **Saw:** The screen held only "3 orders", order numbers, dates and chips. Lines, tag and note were Doodle's. The dotted grey outline is gone.
     ![The sketch](factory/runs/issue-848-check-drawn.png)
   - **Verdict:** Proven: nothing inside the screen explains the sketch.
2. **Promise:** Only the one new thing the choice is about is marked.
   - **Did:** Sent two different requests to the real Doodle (X-7: a pickup or delivery chip; X-8: a paid chip).
   - **Saw:** Each sketch marked the chip and nothing else. In X-7 Doodle wrote "I sketched a chip **beside the order number**". In X-8: "I sketched a single list of **three orders**, each with a **Paid** or **Open** chip."
     ![Doodle's first answer](factory/runs/issue-848-check-doodle-board.png)
   - **Verdict:** Proven: one new thing each time.
3. **Promise:** A new part gets a loose line, drawn in under a second when the sketch appears, and it stays.
   - **Did:** Opened X-8 and read the line while it was drawn.
   - **Saw:** The line went from 79% undrawn to 0% in about 0.7 s and stayed.
     ![Line drawn, tag not yet there](factory/runs/issue-848-check-half-drawn.png)
   - **Verdict:** Proven.
4. **Promise:** The line is drawn once when a sketch appears or changes, not again when the board is moved or zoomed.
   - **Did:** Zoomed and dragged the board; then asked Doodle to rename the sketch's heading to "Your orders".
   - **Saw:** After moving, the line stayed finished. After the change it was drawn again (96% undrawn down to 0%), then the tag came.
   - **Verdict:** Proven.
5. **Promise:** A moment later a small white tag with Doodle's face appears on the line, "New: …", and stays.
   - **Did:** Watched the same drawing, and hid and showed the notes.
   - **Saw:** The tag stayed invisible while the line was drawn, then faded in: "New: Payment status".
   - **Verdict:** Proven.
6. **Promise:** The same new part shown several times gets a line each and one tag.
   - **Did:** First real run (X-7), then, after the fix below, a second one (X-8); also the gallery sketch with three chips.
   - **Saw:** X-7 marked only the first of two chips. X-8 marked all three, with one tag. The gallery sketch: three lines, one tag.
     ![Three chips, one tag](factory/runs/issue-848-check-drawing-11.png)
   - **Verdict:** Proven: after Doodle's instruction was completed.
7. **Promise:** The tag covers no text where a free spot exists, and otherwise covers as little as it can.
   - **Did:** Added a chip right under a line of text and a list right under a title to a demo board, and measured every tag against every word.
   - **Mocked:** the two sketches were written by hand, as Doodle's would be.
   - **Saw:** Neither tag covers a word. In the crowded gallery sketches some tags do cover words (see Later).
     ![Chip under text](factory/runs/issue-848-check-check-chip.png)
     ![List under a title](factory/runs/issue-848-check-check-list.png)
   - **Verdict:** Proven.
8. **Promise:** Doodle's face in the card's corner hides and shows the notes by click and keyboard, says what it does and looks dimmed while hidden.
   - **Did:** Clicked it twice; then pressed Enter and Space on it, and Tab to it.
   - **Saw:** Lines, tag and note went and came back. Its words changed between "Hide Doodle's notes" and "Show Doodle's notes"; hidden, it was faded and grey; the keyboard ring showed.
     ![Notes hidden](factory/runs/issue-848-check-hidden.png)
     ![Shown, with keyboard focus](factory/runs/issue-848-check-focus.png)
   - **Verdict:** Proven.
9. **Promise:** The face also works with a tap on a phone.
   - **Did:** Opened X-7 at phone width with touch and tapped the face twice.
   - **Saw:** First tap: tag, lines and note gone. Second tap: back.
     ![Before](factory/runs/issue-848-check-phone-en.png)
     ![After one tap](factory/runs/issue-848-check-phone-en-hidden.png)
   - **Verdict:** Proven: with touch emulated at 390 px, not on a real phone.
10. **Promise:** A sketch without notes has no face.
    - **Did:** Looked at the gallery's sketches with nothing new, open or to say.
    - **Saw:** Only "Looks right" in the corner.
      ![No face](factory/runs/issue-848-check-drawing-9.png)
    - **Verdict:** Proven.
11. **Promise:** An open question is drawn the same way with "?" in its tag, its answers under the picture.
    - **Did:** Opened the gallery's basket sketch.
    - **Saw:** Line and "? Delivery day"; "Next day", "Pick a day", "Same day" below.
      ![Open spot](factory/runs/issue-848-check-drawing-1.png)
    - **Verdict:** Proven.
12. **Promise:** Doodle's explanations stand below the screen, set apart as Doodle's; flows keep their words inside.
    - **Did:** Read the real Doodle's sketches in X-7 and X-8 and their hand-off.
    - **Saw:** Below a hand-drawn orange rule, with the face: "The first two orders come from the bakery example. The third is a made-up paid order for the same customer so both chips are visible." Flows kept their steps inside.
    - **Verdict:** Proven.
13. **Promise:** With reduced motion the line and tag are simply there.
    - **Did:** Switched reduced motion on and reloaded.
    - **Saw:** Line finished and tag fully visible as soon as they existed.
    - **Verdict:** Proven.
14. **Promise:** An older saved sketch gets the new marks by itself.
    - **Did:** Opened the gallery's older sketches, some with "New: " written into the mark.
    - **Saw:** Lines and tags, with "New:" said once.
      ![Older marks](factory/runs/issue-848-check-drawing-10.png)
    - **Verdict:** Proven.
15. **Promise:** The picture made at hand-off shows the finished line and tag, and the builder's guide says they are notes.
    - **Did:** Handed X-8 off with the real Doodle and opened the picture it saved.
    - **Saw:** Three lines and one tag, finished. The guide (`implement/unclear.md`) says they are "never part of the screen to build".
      ![The hand-off's picture](factory/runs/issue-848-check-handoff-picture.png)
    - **Verdict:** Proven.
16. **Promise:** The new words exist in English, German and Italian, with no middle dot.
    - **Did:** Opened the board with a German and an Italian browser.
    - **Saw:** "Neu: Kind chip", "Notizen von Doodle ausblenden / einblenden"; "Nuovo: Kind chip", "Nascondi / Mostra le note di Doodle".
      ![German at phone width](factory/runs/issue-848-check-phone-de.png)
    - **Verdict:** Proven.

### Journeys

1. **A person asks Doodle for a sketch of a screen.** New exploration, one message, read the board (X-7, then X-8).
   Doodle marked the chip and put its words below. No console errors or warnings.
2. **Look at it, hide it, move about.** Click, keyboard, zoom, drag, reduced motion, reload. As promised.
3. **Change and hand off.** Renamed a heading, then Hand off; Doodle asked one business question first, then made #909
   with the picture.
4. **The Board gallery** (every sketch with notes, and one without) at computer width, and sketches at 390 px.
   Not compared side by side with main: there is no picture of main.

### Fixed while checking

- Doodle marked only one of two new chips. Its drawing instruction now says to give each place the same
  `data-new` words (`draw-tool.ts`, `drawing-parts.md`). The next real sketch marked all three.

### Later

- The line, 5 px outside the part as planned, can run through the bottom of a line of text right above it
  (see the two sketches under promise 7).
- In very crowded sketches (gallery: tiny boxes side by side at the bottom edge, tight table rows) tags lie
  over words, because a tag only tries the edges of its own part.
- Hiding the notes also removes the note, so the card gets shorter and the board may re-fit and move a little.

### Try it

- **Set up:** an exploration with the idea "I want a small chip on each order that says whether it is a pickup or a delivery. Sketch the screen for me."

### Next step

- **Answer:** Ready to merge
- **Say:** The hand-drawn line, the tag, hiding the notes and the hand-off picture were all seen working, with the real Doodle.
