# Card #531: The Expert no longer looks after a hand-off

Card: https://github.com/danielplan/software-factory-core/issues/531

## Result (feature check)

### What was built

Handing off no longer starts an Expert look (the `handoff` moment is gone,
and its case in the Expert's prompt). `ExpertInChat` checks that the
exploration is still "exploring" when a look starts (after waiting for the
chat to be quiet) and again before it posts a point, so a closed exploration
never shows "Expert is thinking…".

### How to try it

Open an exploration with the Expert switched on (Explorations → "The basket
is empty…"), press **Hand off**, then **Build now**. The chat shows no
"Expert is thinking…" and no Expert point. On another open exploration,
**Ask the Expert to check the board** still gets an answer.

### Journeys

(Answers of the Expert and the spec writer were the demo's stand-ins.)

1. **A person wants to hand off an agreed plan with the Expert switched on.**
   Steps: Explorations → X-1 → Hand off B → (kept for later: builder
   estimate over the limit) → Build now. Happened: "Writing the spec", then
   "Making the card on the board", then the list of explorations; X-1 is
   `handed-off`, `expert.thinking` false, no Expert message, no failed
   requests except two aborted loads of the prototype frame.
   ![before](factory/runs/issue-531-before-hand-off.png)
   ![writing the spec](factory/runs/issue-531-after-hand-off.png)
   ![kept for later](factory/runs/issue-531-hand-off-running.png)
   ![making the card](factory/runs/issue-531-built-now.png)
   ![after](factory/runs/issue-531-handed-off.png)
2. **A person wants the Expert still to answer on an open exploration.**
   Steps: Explorations → X-2 → "Ask the Expert to check the board".
   Happened: "Looking over the whole board…" (chip and card "Looking…"), and
   after about 50 seconds the Expert's point appeared; `thinking` went back
   to false.
   ![looking](factory/runs/issue-531-expert-asked.png)
   ![answered](factory/runs/issue-531-expert-answered.png)
3. **A look queued before a hand-off.** Could not be clicked: the demo's
   Doodle answers too fast to catch a look waiting for it, and hand-off needs
   the chat to be quiet. Covered by the unit tests `a look that waited for
   Doodle does not start once the exploration left exploring` and `a point
   that arrives after the exploration left exploring is dropped` (all 10 in
   `packages/server/test/expert.test.ts` pass).

### Fixed while checking

- `docs/reference/features/explorations.md` still said the Expert jumps in
  "when the team asks to hand off": changed, and the dropped-look rule added.

### Later / Noticed

- The console shows two React errors on every page: a button (Sprocket's face)
  inside a button (the dock's "Ask anything"). Not from this card.
- Hand-off said "Kept for later: the builder would need about 1.5–3 h, longer
  than your limit" in the demo and needs **Build now** to go on; unchanged by
  this card.
