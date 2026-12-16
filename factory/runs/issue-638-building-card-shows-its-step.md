# Card #638: A building card shows the step it is on

Card: https://github.com/danielplan/software-factory-core/issues/638

Prototype: none (the design is exploration X-32's stage line).

## Plan and checks

The card's agreed plan (on the card): the chip names the step ("Refactor 4 min", no "·"),
the panel's Live tab draws the card's line of steps (done ticked, current lit and named,
the rest plain) with one sentence under it, "Last sign of life" only for a card built on
another computer, no "·" in any words this card touches, in three languages.

Build order, each piece tested first:

1. `card-chip.ts`: a chip carries its words in two parts (the step in the chip's weight,
   the minutes lighter); building with a step says the step, with no step "Building".
   Test: `card-chip.test.ts`.
2. `stage-line.ts` (new, pure): from the line the card runs on (the Factory page's flow,
   narrowed by the team's line the card's panel names), the card's sign and its run's
   steps, which steps are done, current, to come; a step gone back to is current again;
   a fixer (Resolve conflicts, Fix the checks) lights the step it sits beside; a stopped
   card (asks, paused, stuck) is lit where its run stopped. Test: `stage-line.test.ts`.
3. `step-names.ts` (new): a step's name in the language shown (the core's steps have a
   word in each language; a team's own step shows the name the team gave it).
4. `panel-live.tsx` + `stage-line.tsx`: the line drawn as small marks, only the current
   one named, the others' names on hover and for screen readers; fits 460 px and a phone.
5. Words: no "·" in the chip, the stage line's sentence, paused, asks, stuck, in en/it/de.
6. Docs: `factory-cards.md`, `building-status.md`.

Checks: chip for each step, no step yet, several sessions, another computer, paused, asks,
stuck, a long German step name; stage line for first, middle, last step, a step gone back
to, steps left out, a team's own step; in the browser with a card moving through steps.

## Reach

- The chip is the board card's (`board-card.tsx`) and the panel's head (`card-panel.tsx`)
  and the Live tab's stage line: all use `chipOf`/`StatusSign`.
- `signWords` (`sign-look.ts`) words are used by the chip's hover and the stage line's sentence.
- Words in en/it/de `factory.json` (`chip`, `sign`, `pause`).
- Docs: `docs/reference/features/factory-cards.md`, `building-status.md`.

## Decisions

- The sign's `step` is the step's **name** (the server's `Step.name`), not its id: the page
  finds the step on the line by that name. No server change, so a card built on another
  computer (status comment) works the same.
- A card that is not building has no step in its sign (the thread says the state), so the
  step it stopped at comes from the run's record (`/api/kobble/factory/runs`), the same
  data "See where it is on the line" uses.

## Result

Built (all of the plan): the chip names the step with the minutes lighter and no dot; the
stage line (`stage-row.tsx`, worked out in `stage-line.ts`) draws the card's line, on the
Live tab and, for a card that is not worked on right now (built elsewhere, asking, paused,
held, stuck), on the Card tab; no "·" in the words of the chip, the sentence, the pause,
asks and stuck words (a test over every state and language); "Last sign of life" only for a
card built on another computer; step names and sentences in en/it/de (`factory.stage`).
Docs: `factory-cards.md`, `building-status.md`.

Decisions along the way:

- The step names of the line's page itself (flow chart, step panel) are still the server's
  English names; only the chip and stage line say them in the language shown. Left as is
  (the card says no other change); named under Noticed.
- The card's stage line also shows on the Card tab for a card with a sign that no agent works
  on right now: the Live tab is only there while an agent works on the card, and a paused,
  asking or stuck card has none.
- The step a stopped card was on comes from this computer's run record, so a card built on
  another computer and then stopped shows its line with nothing lit.

Looked at in a browser on a demo server (card on each step, restarted between steps; the panel
stayed open and followed): `issue-638-panel-refactor.png`, `-implement.png`,
`-checks-noreload.png`, `-paused.png` (lit at the step its run stopped), `-fixer.png`,
`-phone-stopped.png`, `-phone-de.png` (375 px, German, no wrapping).

Not proven: the Live tab with a real builder moving a card through steps (the demo has no
running agent, so the cards are built "elsewhere" and show on the Card tab; the same component).

Later: the plain status line of the Card tab ("Building, session 1 of 3") comes from the
factory's last note and may differ from the sign's session; the page's flow chart shows
English step names.

## Feature check (a checker who did not build it)

Tried in the browser on the copy's demo server. A card moving through steps was made by writing
the status comment a builder on another computer keeps (step, minutes) into a demo card and pressing
the page's "Read it again"; cards stopped at a step by a run record (`build-runs.json`) and the
asks/stuck notes; a team line by `factory/lines.json` (leaves out Refactor); German by the
browser's language. All of that is in the demo's folder, not in the repository.

### Fixed while checking

- **A console error and a false "The factory's window seems closed" banner on every Factory page**
  (`use-flow.ts`): `useFlow` read the page's state with a second `useQuery` whose `queryFn` was
  `skipToken`. TanStack ran that as the state query's function when the state was read again, it
  failed ("Attempted to invoke queryFn when set to skipToken"), and `useFactoryState` took the
  failure for the server being away (`connected` false). The banner showed over the board, in
  the builder's own screenshots too. The observer now carries the state's own read (`readState`,
  exported from `api/live.ts`) and never fetches (`enabled: false`). After: no banner, the console
  holds only the two older Sprocket-dock errors that Home has too (`<button>` in `<button>`).
  Type check, lint, prettier, the dashboard's border check and the nearby tests pass.

### Proof

Not proven: promise 7 (the Live tab with a real builder; see "Feature check limited").
The other 9 promises are proven.

1. **Promise:** The chip names the step ("Refactor 4 min"), no dot, the minutes lighter and set apart by space; on the board and in the panel's head.
   - **Did:** Made card #46 "Refactor, 4 min ago", pressed "Read it again", opened #46.
   - **Saw:** Board card and panel head both read "Refactor 5 min", minutes in a lighter weight, no "·".
     ![Refactor](factory/runs/issue-638-check-46-refactor.png)
   - **Verdict:** Proven.
2. **Promise:** "Building" shows only before the first step has begun; the strip stays.
   - **Did:** Set #46 to no step; read #46's chip and panel.
   - **Saw:** Chip "Im Bau 4 Min." (Building) with every step to come; with a step it names the step; the thin strip stays on the board card.
     ![before the first step](factory/runs/issue-638-check-state-46.png)
   - **Verdict:** Proven (the strip is on the board card in every picture; the diff leaves the "Now: …" line's words and place alone).
3. **Promise:** The chip follows each step without a reload and always names the same step as the stage line.
   - **Did:** With the panel open, wrote Take the card, Implement 2/3, Refactor, Check the feature, Fix the checks, Resolve conflicts, Open the pull request, one after the other, pressing "Read it again" each time.
   - **Saw:** Chip and stage line changed together every time, the panel stayed open, no reload.
     ![Implement, session 2 of 3](factory/runs/issue-638-check-implement-s2.png)
   - **Verdict:** Proven.
4. **Promise:** The stage line shows the card's steps in order: done ticked, the current one lit with its name, the ones to come plain; first, middle and last step; one sentence says what the step does.
   - **Did:** Took the card (first), Refactor and Implement (middle), Open the pull request (last).
   - **Saw:** 0 / 3 / 2 / 7 ticks before the lit step, the rest plain; each sentence is the step's ("Builds the card test-first from its plan.").
     ![first](factory/runs/issue-638-check-take.png) ![last](factory/runs/issue-638-check-last-step.png)
   - **Verdict:** Proven.
5. **Promise:** A step with several sessions says "Session 2 of 3" in the sentence; not in the chip.
   - **Did:** Implement 2 of 3 (picture above).
   - **Saw:** Chip "Implement 12 min"; sentence "Builds the card test-first from its plan. Session 2 of 3. …".
   - **Verdict:** Proven.
6. **Promise:** A step gone back to is current again, those after it to come; a fixer lights where it sits under its own name.
   - **Did:** Went from Open the pull request back to Implement; then Fix the checks and Resolve conflicts.
   - **Saw:** Implement lit, the later ones plain; "Fix the checks" lit in the checks' place, "Resolve conflicts" next to Sync.
     ![Resolve conflicts, 375 px, German](factory/runs/issue-638-check-phone-de-46.png)
   - **Verdict:** Proven.
7. **Promise:** The Live tab (an agent works on the card) draws the same line.
   - **Did:** The Live tab only exists while a builder runs on this computer, which this copy cannot have. Read the code: `panel-live.tsx` draws the same `StageLine` as the Card tab I tried.
   - **Verdict:** Not proven: no live builder here (limited check below).
8. **Promise:** A card that asks, is paused or stuck shows the same line lit where it stopped, in its tint, and says what happens next in words.
   - **Did:** #3 (asks, stopped at Implement), #4 (stuck, at Run the checks), #2 (paused, at Check the feature), #5 (paused, at Fix the checks), in German.
   - **Saw:** Each lit where its run stopped, with the asking, stuck or paused look; the sentence says "Es geht von selbst weiter gegen 12:02 PM" for the pause. A card built on another computer that stopped has nothing lit (no run on this computer; the builder named it).
     ![asks](factory/runs/issue-638-check-de-3.png) ![stuck](factory/runs/issue-638-check-de-4.png) ![paused](factory/runs/issue-638-check-de-2.png)
   - **Verdict:** Proven.
9. **Promise:** "Last sign of life" only for a card built on another computer.
   - **Did:** Read the sentence of cards built elsewhere (#46, #47) and of #3/#4 (this computer).
   - **Saw:** "Letztes Lebenszeichen um …" on the elsewhere ones only; the stopped ones on this computer have none.
   - **Verdict:** Proven.
10. **Promise:** A line with steps left out, a team's own step; fits 460 px and a phone, no wrapping; names in en/it/de; no "·".
    - **Did:** `lines.json` "Quick fix" leaving out Refactor on #47; a step the line does not know ("Make coffee"); German at 460 and 375 px; searched en/it/de words for "·".
    - **Saw:** #47's line has 7 steps without Refactor, Check the feature lit; the unknown step names the chip and lights nothing; 335 px wide section, 307 px list, nothing wrapped or cut (long German names are shortened with "…", the full name on hover). No "·" in the chip, sign, pause or stage words in any of the three languages. A team's own step with its own name was not set up (no extension) — its name is taken from the line, covered by `step-names.test.ts`.
      ![team line](factory/runs/issue-638-check-team-line.png) ![phone, stuck](factory/runs/issue-638-check-phone-de-4.png)
    - **Verdict:** Proven (a team's own step: by its unit test only).

### Journeys

1. **A person wants to see which step a building card is on.** Board → #46 on each step, panel open. Chip and line agree; no console error after the fix. ![](factory/runs/issue-638-check-board-fixed.png)
2. **A person wants to follow a card moving through steps without reloading.** Panel open, nine step changes. Followed each time.
3. **A person wants to see why a card stopped.** #3, #4, #2, #5: lit where it stopped.
4. **A person reads it in German on a phone.** 375 px, #46 and #4: fits.
5. **A person on a team line.** #47 on "Quick fix".
In reach, not in the card: the board's other chips (Paused, Asks, Stuck, Not proven) and the panel's Card tab status line: the same as before, with "Building, session 1 of 3" still from the factory's last note (named by the builder). No main to compare against; judged by the diff.

### Feature check limited

Needs a live builder on this computer (the Live tab). To try: take a card to To do with the builder on, open it from the board while it builds (the panel opens on Live); the line above Bolt's trace names each step as the builder moves on.

### Later

- On the board a long step name ("Open the pull request", German "Prüfungen laufen lassen") shortens with "…" and takes the minutes with it; the full words are on hover.
- A card that stopped on another computer shows its line with nothing lit.
- Demo cards on this computer show "since ." with no time when no start note carries a time (demo data only).

## Refactor review

Reviewed the diff against the card and its callers (board card, panel head, Live and Card
tabs). The split holds: `card-chip.ts` and `stage-line.ts` and `step-names.ts` are pure and
tested, `stage-row.tsx` and `use-flow.ts` are the only parts that read the page's state.
Changed (no new behaviour): removed the `factory.panel.sessions` words, left unused when the
session dots went; the stage line takes its tint from `TINTS` instead of building all the
sign's words twice. Nothing else worth changing: the `Where` part of `panel-card.tsx` was
extracted to keep `CardTab` within the line limit and is used once, by that tab.

Knowledge base: lessons added (`trying-a-card-on-the-demo-board.md`, three bullets in `building-the-page.md`) and a convention for labels with a number (`conventions/page.md`).

Later (a suggestion for the factory core, in general words): a lesson for any company whose page shows a build line: the sign says a step by name, so a part that needs more than the name finds the step on the line by it.
