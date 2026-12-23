# Card #775: the feature check waited most of an hour asleep

Card: https://github.com/danielplan/software-factory-core/issues/775

## Request

While checking a card, agents waited for slow trial and demo runs with sleeps
of several minutes, missed early results and restarted the check to keep it
alive (also signals S-0190, S-0194, S-0195).

## Plan and checks

1. Refuse `sleep` for factory agents (`core/src/agents/claude.ts`).
2. One way to wait, for building and checking: `browser_wait_for` in rounds of
   30 seconds, until success or failure shows (`factory/session.md`, pointed to
   from `check-feature`).
3. At most 10 minutes in all, then Not proven; never restart a product to keep
   the check alive.

Checks: the refused list (`core/test/agent-allowed.test.ts`), the guides'
rules (`skills/test/skills.test.ts`), Doodle's refusals
(`server/test/doodle-refusals.test.ts`).

## Reach

- Every agent's run gets the refused list, not only the build line's: Sprocket,
  the Expert, Doodle and the others.
- Doodle's refusals are filed as Kobble bugs: a refused `sleep` is now one of
  the expected ones (`explorations/refusals.ts`).
- Codex has no refused list beyond its prompt: it gets the guide's rule only.
- A `sleep` inside `sh -c` or a script is not caught; the guide rules it out.

## Refactor review

Reviewed the diff and who uses it: the refused list is built in one place
(`claudeArgs`), and the full waiting rule is in one guide, with a short
pointer in `check-feature`. No change to make.

## Later

- A `sleep` behind `timeout` or `nohup` is refused too, but Doodle's refusals
  would still file it as a Kobble bug (`explorations/refusals.ts`). Rare.

## Result

Built as planned. `browser_wait_for`'s first-of-two behaviour was read in the
source of the browser tool's package. Not seen: a real agent checking a card
with a slow trial run.
