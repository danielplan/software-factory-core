# Doodle finds the holes and asks (card #534)

## Request

[Card #534](https://github.com/danielplan/software-factory-core/issues/534):
Doodle thinks the chosen way through against other data and situations, asks
about tooling and holes instead of filling them as Proposed, and only fills
what the team hands it ("you decide").

## First look

The problem is there: the guide says "You decide the rest ... and write it
on the plan" and marks lines proposed; no think-it-through step; Tech says
"which service".

## Plan and checks

1. `exploration-coach.md`: tooling in "The team decides", "You decide only what
   the team hands you", the 13 Dec lines back (test each way, look for what
   breaks it) and a "Think it through" bullet, Tech names the tool, plan lines
   decided or left to Doodle, hand-off asks open holes first. The size check lets a long file not grow, so the made-up world section moved
   to `exploration-world.md` (read every turn by `doodleGuides`) and other lines
   were tightened: the guide is 1,381 words (was 1,385).
2. `handoff-spec.md`: no _Proposed_ filling; Open points go back to the chat.
3. `exploration-prototype.md`: the cases found become states (480 words, as before).
4. Plan tool's description (`card-tools.ts`): "left to you" with the team's
   words as why. Stored shape unchanged (`agreed: false` + `why`).
5. Test in `exploration-guide.test.ts`; decision 0085, `explorations.md`.

## Decisions

- Data model, spec label (_Proposed:_) and the page's words are unchanged
  ("no new words on the page"); only what Doodle writes changes.
- No migration: the guide ships with the core.
- "On screen" checks need a real Doodle conversation (a Claude key); not
  run here. The guide text is asserted by the test instead.
