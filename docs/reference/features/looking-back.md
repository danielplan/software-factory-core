# Looking back at a card

[Knowledge base](../../index.md) · [Reference](../index.md) · [Features](index.md)

**Type:** Reference · Answers: how does Kobble look back at how each card was built, and where do the problems it finds go?

## What it does

Looking back is part of the factory, in every project. After the builder
finishes a card, a kobold looks back at what its agents did and names what
went oddly: a command or test that hung or took far too long, an agent waiting
or trying the same thing again and again, a guide or skill it looked for that
was not there, work done twice. Each finding says where it belongs, and goes
there by itself:

- **The app** (the product's own tests, start, build, packages), and what is
  unsure: a signal (source `errors`, type `bug`) through Signals' plug, so
  Sieve sorts it. Without Signals it waits.
- **The factory** (Kobble itself): [the feedback board](feedback-board.md), as
  a bug, with the person's own GitHub sign-in, only while **Send what is wrong
  in Kobble to its makers** is on; otherwise a signal too. The board is
  public, so what goes there is only what went wrong in Kobble, in general
  words; a finding that names something of the team's is never sent by itself
  and becomes a signal.

The switch is in Settings, Advanced, Looking back. A computer that chose keeps
its choice; otherwise the team's (`factory/looking-back.json`, which the
upgrade writes for a team that had the Retrospectives extension), else off.
An opened card shows what was found while it was built, with a link to the
signal or the post. Findings left waiting on the former Retrospectives page
become signals once; dismissed ones stay dismissed.

## What it reads

All of it is on this computer, where the builder works
([decision 0023](../../decisions/0023-a-factory-on-this-computer-only.md)):

- **The runs:** `build-runs.json` in the builder's copies
  (`<project>-factory-copies/`), the steps of each card's run.
- **The sessions:** Claude Code keeps each session it ran in a copy as a
  JSONL file under `~/.claude/projects/` (or `$CLAUDE_CONFIG_DIR`), in a
  folder named after the copy's path with every sign other than a letter or
  digit turned into a dash. A run's sessions are those that began while it
  lasted (the first line's time) and on its card's branch
  (`factory/issue-<n>`, the first line that names a branch counts). A session
  that names no branch goes by the time it began alone.
- **Sleep:** on a Mac, when the computer slept (`pmset -g log`), so a wait
  that only lines up with the lid being closed is not blamed on the app.

Each run becomes a short digest (`traces.ts`): its steps, then per session the
calls that took two minutes or more, calls never answered, errors, what was
done three times or more, and its last words. The kobold reads only the
digests, with no tools (`look-back.ts`).

## What goes on the public board

A post says the finding's title, what happened, why it is Kobble's, and the
version; never the lines from the trace, which stay on this computer. Before
sending, `public-text.ts` checks the words with the board's own check
(`feedback/team-words.ts`, shared with what Sprocket sends) against the
team's own, read from its factory, and against any email, web address, path,
key or password, or quoted code. The same switch tells
[Sprocket](sprocket.md) and the builder whether they may send what they find
wrong with Kobble on their own.

## Rules that must hold

- It looks every ten minutes for runs the builder finished; one look at a
  time, at most the three newest runs waiting. Older ones are passed over.
- The same problem has the same key every time. Seen again, it is counted on
  its finding and shows on both cards, never sent twice.
- A look the kobold could not answer is tried again next time.
- What it found is kept in `factory/settings/retrospectives.json`, the
  personal settings folder (never in git).

## Where it lives

| Part           | Where                                                                                                                    |
| -------------- | ------------------------------------------------------------------------------------------------------------------------ |
| Server         | `packages/server/src/extensions/factory/looking-back/`: `traces.ts`, `look-back.ts`, `public-text.ts`, `looking-back.ts` |
| Kobble's board | `FeedbackBoard` in `packages/server/src/feedback/board.ts`                                                               |
| Page           | `packages/dashboard/src/extensions/factory/`: `looking-back-found.tsx` (on the card), `looking-back-setting.tsx`         |

The routes: `GET /api/kobble/looking-back?card=<n>` and
`POST /api/kobble/looking-back/send-to-kobble` (`on`).

## Checked and not checked

Checked by tests: the digest of a session, the sleep read from the power log,
which sessions belong to a run, reading the kobold's answer, signals and the
board with the switch on and off, the team's choice and a computer's own,
findings left waiting, the team's words kept off the public board, counting a
problem seen again, a failed look, and running without Signals
(`looking-back.test.ts`, `looking-back-reading.test.ts`), and the upgrade
(`upgrade-looking-back.test.ts`). Not checked: the kobold's judgement on real
runs, and the sleep log on a computer that is not a Mac.
