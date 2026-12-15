# Card #563: Doodle explores with sketches first; prototypes only after a pick or when asked

Card: https://github.com/danielplan/software-factory-core/issues/563

## Agreed plan

Doodle opens an exploration with two to four `way` drawings (a screen of the
real product, or a flow), stacked and picked with **Pick this way**. A
prototype follows the pick (one line offers it) or comes when the team asks.
Words only: the coach guide, the `draw` and `prototype` tool descriptions, the
opening. Decision 0087 replaces the 14 Dec "always propose prototypes" rule.

## Result

### What was built

- `exploration-coach.md`: "Ways are sketches, stacked; prototypes come later";
  "A prototype follows the pick, or when the team asks"; "First open up, then
  narrow down" says drawings first.
- `draw-tool.ts`: a `way` is a screen or a flow; the "prototype variants, not
  drawings" sentence is gone.
- `prototype-tool.ts`: starts only after a pick (and a yes) or when asked;
  `variant` only for a detail.
- `opening.ts`: the first turn draws, never prototypes yet.
- Decision 0087; test `exploration-guide.test.ts` follows the new words.

### How to try it

Open Explorations, press **New exploration**, write an idea. Doodle answers
with two to three stacked drawings and no prototype. Press **Pick this way** on
one. A prototype starts only after a yes, or when you ask ("Can I try this in
the real product first?").

### Journeys

Doodle answered with the real AI service in this copy (not a stand-in), so its
replies differ from run to run.

1. **A person wants to open up an idea.** Steps: Explorations, New
   exploration, typed "Let guests save their basket and finish paying on
   another device". Happened: Doodle drew three stacked ways (Sketch Way A, B,
   C: screens of a basket with their labels and the steps below), each with
   **Pick this way**; no prototype, no copy made. No new console errors.
   ![three ways, no prototype](factory/runs/issue-563-ways.png)
2. **A person wants to pick a way.** Steps: pressed **Pick this way** on B,
   answered Doodle's one detail question ("24 hours"). Happened: the other two
   ways were removed and B stayed (Picked); **but Doodle then started building a
   prototype at once, with no one-line offer and no yes** (before the fix below).
   ![the picked way, then a prototype started unasked](factory/runs/issue-563-after-pick.png)
3. **The same again, after the fix** (new idea: a delivery day on product
   pages). Three stacked drawings, pick B, then three detail questions on the
   board and in the chat. Happened: no prototype was started at all. At the end
   Doodle said everything was decided and showed the hand-off summary, **but
   still never offered the prototype in a line**.
   ![ways](factory/runs/issue-563-ways-2.png)
   ![after the pick: no prototype](factory/runs/issue-563-pick-2.png)
   ![hand-off asked, no prototype offer](factory/runs/issue-563-offer-4.png)
4. **A person asks for a prototype.** Steps: in the same exploration, typed
   "Can I try this in the real product first?". Happened: Doodle said yes and
   built Prototype A from the picked way, shown on the board with an arrow from
   the drawing.
   ![prototype built on request](factory/runs/issue-563-asked-prototype.png)

Console: two errors on every page (`<button>` inside `<button>`, the dock's
face in the Sprocket bar); not from this card, see Noticed.

### Fixed while checking

- **A guide Doodle reads at every turn contradicted the card.**
  `exploration-prototype.md` still said "build the prototype ... from the first
  answer. Start at once", `variant` "adds another way to compare, stacked under
  the first" and "Logic and flows stay sketches beside the prototypes". That is
  why journey 2 built a prototype right after the pick. Now: it builds once the
  team says yes to trying a picked way or asks for one; `variant` only for a
  detail to try in the real product. The unchanged 480-word limit holds (480).
- `exploration-coach.md`: "On yes or a request, `prototype` `start` builds
  it" in the line that offers the prototype, and at "ready" Doodle mentions
  that it can build the picked way as a prototype (journey 3 showed it was
  never offered). Kept at 1381 words, the size limit of that page, by
  shortening two other phrases.

### Not checked

- After these two last edits I did not run a full idea through again, so
  whether Doodle now offers the prototype line at the end (journey 3's gap) is
  not seen; it is a model's choice each time. The guide tests pass (14).
- Taking the prototype offer with a yes (journey 4 was by asking).

### Later

- `packages/skills/skills/kobble/SKILL.md` (and its copies) still lists "two or
  three ways should be tried side by side as prototypes" as a reason to move a
  chat into an exploration; "seen side by side as drawings" would fit. Left, as
  the card does not name it.
- Doodle asks its detail questions before it offers the prototype; the card
  says "after the pick, one line". If the owner wants the offer right after
  the pick, the coach guide must say it comes before the details.
