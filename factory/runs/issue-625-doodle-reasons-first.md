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
