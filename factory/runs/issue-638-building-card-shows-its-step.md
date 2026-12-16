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
