# Card #625: Doodle reasons before asking, settles a stale pick, says back big changes, never goes silent

Card: https://github.com/danielplan/software-factory-core/issues/625

## What was built

- `packages/skills/guides/exploration-coach.md`: think and explain first, ask
  last; a refused ask is asked in words; every turn ends with words; check the
  page loads before "done"; say back big or two-way requests; a pick the team
  worked past is settled by Doodle itself (`pick_way`) and never asked, also at
  hand-off; logic over time is drawn first; an open Expert point is raised once
  and before hand-off. The Expert and Hand-off sections moved to `exploration-handoff.md` (read every turn) so the coach guide shrank (1,376 to 1,241 words) while gaining rules.
- `pick_way` tool (`arrange-tools.ts`): Doodle's own pick of a way; the `ask`
  refusal for waiting ways tells it to (`asks.ts`).
- `kept-steps.ts`: a refused `ask` is not kept as a step, so the chat never
  shows "Asked you a quick question" for one that did not reach the team.
- `turn-prompt.ts`: the per-turn reminder says words always, after the work,
  question last.
- Dashboard: `pick_way` step words in en/it/de, and its icon.
- Tests: `talk-steps`, `drawing-ways`, `exploration-guide`.

## Not checked

Replaying X-36's messages against a live Doodle needs the owner's AI key.

## Refactor review

Reviewed the diff (tools, ask refusal, kept steps, guides, tests, docs)
against its callers. No new behaviour. Small changes: the ask refusal reads
as one `waiting` value; a comment in `turn-prompt.ts` is wrapped.

Later (optional): when an `ask` that succeeded is followed by a second,
different `ask` that the box refuses, the step before it is dropped from the
chat steps although the first question still shows under the answer; the
steps are only a display, so it was left. `docs/reference/features/explorations.md`
(6,384 words) still lacks `pick_way` in its tool list and needs splitting first.

## Result (feature check)

Checked by a second conversation that did not build it, against the card's
agreed plan (the card has no prototype).

### Journeys

1. **A person wants to open Kobble and reach an exploration.** Steps: open the
   page, Explorations, X-1. Happened: the board and Doodle's chat load as
   before; the changes on this branch (a new step word and icon) do not touch
   them. The console shows one hydration warning ("a button cannot be inside a
   button") from the page's frame, which no file of this branch touches.
   ![home](factory/runs/issue-625-home.png)
   ![the exploration](factory/runs/issue-625-exploration-x1.png)
2. **A person wants Doodle to settle a stale pick, ask last, and never show a
   refused question.** Not clicked: it needs Doodle live. Checked through the
   tests instead: `drawing-ways` (refused ask names `pick_way`, the pick is
   made, the repeated ask goes through, only B stays on the board),
   `talk-steps` (a refused ask leaves no "Asked you a quick question" step),
   `exploration-guide` and `exploration-guide-chat` (the guides carry the new
   rules and are read every turn). 45 tests pass; `npm run typecheck` passes.
3. **A person wants the new step to read right in every language.** `pick_way`
   has its words in English, Italian and German and an icon; no word is
   written straight into a screen.

### Feature check limited

Needs a live AI service (Doodle's own answers) and the demo server has no
stand-in for it. Not tried, with how the owner tries it:

- **Replay X-36's messages against the new guide.** In an exploration with
  ways drawn and never picked, build a prototype on one, then say "Let's change
  the tiles": expect no refused ask shown, one line "We're working in B, so I
  took B", and the way marked on the board.
- **Hand-off with a stale pick.** Press Hand off with the prototype built on B
  and the ways unpicked: expect the summary, no request to tap "Pick this way".
- **Say-back.** Send "Just a list of issues" and "Hand off all": expect one line
  saying what will change before it changes.
- **A question about states or order.** Ask Doodle about new evidence arriving
  for a signal already handed off: expect a states diagram on the board with
  the open spot marked, and the question asked there.
- **No silent turn, order of a reply, open Expert point:** read a few turns:
  every one ends in words, "done" after the work, and an open Expert point is
  mentioned once and again before hand-off.

### Fixed while checking

Nothing.

### Later

- The hydration warning on every page (a button inside a button in the page's
  frame) is older than this branch.
- The branch is behind main (#627 was merged since): the factory's merge of main
  brings it in; the guides `exploration-coach.md` and `exploration-journeys.md`
  are both touched by #627 and this card, so look at that merge.

Knowledge base: lessons (ways on the board) and the what-you-will-get page updated; nothing else to record.
