# Retrospectives

[Knowledge base](../../index.md) · [Reference](../index.md) · [Features](index.md)

**Type:** Reference · Answers: how does Kobble look back at how each card was built, and where do the problems it finds go?

## What it does

Retrospectives is an extension a team installs in the Marketplace; it is
not on by itself. After the builder finishes a card, a kobold looks back at
what its agents did and names what went oddly: a command or test that hung
or took far too long, an agent waiting or trying the same thing again and
again, a guide or skill it looked for that was not there, work done twice.
Each finding says where it belongs, and goes there:

- **The app** (the product's own tests, start, build, packages): the
  finding becomes a signal (source `errors`, type `bug`) through Signals'
  plug, so the team's own flow turns it into work. Without Signals it waits
  on the page.
- **The factory** (Kobble itself: the build line, its checks and time
  limits, the git hooks, the guides and skills, files or tools it should
  have provided): the finding goes to [the feedback board](feedback-board.md)
  as a bug, with the person's own GitHub sign-in. The board is public, so a
  factory finding is sent by itself only while the team has switched
  **Send the factory's problems to Kobble by themselves** on; otherwise it
  waits for **Send to Kobble**.
- **Not sure**: it waits, with both buttons.

The page (`#retrospectives`) shows when it last looked, **Look back now**,
the switch, the findings to look at (where each belongs, what happened, why
it belongs there, and the lines from the trace, folded), what was sent with
its link, and what was dismissed (with **Bring back**).

## What it reads

All of it is on this computer, where the builder works
([decision 0023](../../decisions/0023-a-factory-on-this-computer-only.md)):

- **The runs:** `build-runs.json` in the builder's copies
  (`<project>-factory-copies/`), the steps of each card's run.
- **The sessions:** Claude Code keeps each session it ran in a copy as a
  JSONL file under `~/.claude/projects/` (or `$CLAUDE_CONFIG_DIR`), in a
  folder named after the copy's path with every sign other than a letter or
  digit turned into a dash. A run's sessions are those written while it
  lasted.
- **Sleep:** on a Mac, when the computer slept (`pmset -g log`), so a wait
  that only lines up with the lid being closed is not blamed on the app.

Each run becomes a short digest (`traces.ts`): its steps, then per session
the calls that took two minutes or more, calls never answered, errors, what
was done three times or more, and its last words. The kobold reads only the
digests, with no tools (`look-back.ts`).

## Rules that must hold

- It looks every ten minutes for runs the builder finished, and when the
  team presses **Look back now**; one look at a time, at most the three
  newest runs waiting. Older runs waiting (when it is first installed) are
  passed over.
- The same problem has the same key every time. Seen again, it is counted
  on its finding (`seen 3 times`), never sent twice; a dismissed one stays
  dismissed.
- A look the kobold could not answer says so on the page; the same runs are
  looked at next time.
- What it found is kept in `factory/settings/retrospectives.json`, the
  personal settings folder (never in git).
- Its POSTs are answered only from the factory's page.

## Where it lives

| Part           | Where                                                                                                           |
| -------------- | --------------------------------------------------------------------------------------------------------------- |
| The extension  | `packages/server/src/extensions/retrospectives/`: `traces.ts`, `look-back.ts`, `retrospectives.ts`, `routes.ts` |
| Kobble's board | `FeedbackBoard` in `packages/server/src/feedback/board.ts`                                                      |
| The page       | `packages/dashboard/src/extensions/retrospectives/`                                                             |

The routes: `GET /api/kobble/retrospectives`, and the POSTs
`/api/kobble/retrospectives/look`, `…/send` (`id`, `to`: `factory` or
`app`), `…/dismiss`, `…/restore` and `…/send-to-kobble` (`on`).

## Checked and not checked

Checked by tests: the digest of a session, the sleep read from the power
log, which sessions belong to a run, reading the kobold's answer, the app's
findings becoming signals, the factory's waiting or going by themselves,
counting a problem seen again, the newest runs first, a failed look, and
running without Signals (`retrospectives.test.ts`); the page's groups and
buttons (`packages/dashboard/test/retrospectives-view.test.ts`). Not
checked: the kobold's judgement on real runs, and the sleep log on a
computer that is not a Mac (there it reads none).
