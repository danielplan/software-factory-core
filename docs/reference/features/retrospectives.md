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
  as a bug, by itself, with the person's own GitHub sign-in. **Send the
  factory's problems to Kobble by themselves** is on from the start; a
  team that switches it off keeps its factory findings waiting for **Send
  to Kobble** ([decision 0027](../../decisions/0027-factory-findings-go-to-kobble-by-default.md)).
  The board is public, so what goes there is only what went wrong in
  Kobble, in general words (see below); a finding that names something of
  the team's waits for **Send to Kobble**.
- **Not sure**: it waits, with both buttons.

The page (`/retrospectives`) shows when it last looked, **Look back now**,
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
  digit turned into a dash. A run's sessions are those that
  began while it lasted (the first line's time, so a session of the card
  before it in the same copy that ended just before the run began is not
  counted) and began on its card's branch (`factory/issue-<n>`, which Claude
  Code writes on every line; the first one that names a branch counts, so a
  later switch to this card's branch changes nothing): a card in another
  copy at the same time is not counted either. A session that names no
  branch goes by the time it began alone.
- **Sleep:** on a Mac, when the computer slept (`pmset -g log`), so a wait
  that only lines up with the lid being closed is not blamed on the app.

Each run becomes a short digest (`traces.ts`): its steps, then per session
the calls that took two minutes or more, calls never answered, errors, what
was done three times or more, and its last words. Why a page would not open
in the browser is kept whole; other errors are cut short. The kobold reads only the
digests, with no tools (`look-back.ts`).

## What goes on the public board

A post says the finding's title, what happened, why it is Kobble's, and
the version; never the lines from the trace, which stay on this computer.
The kobold writes a factory finding's words for the public board: which
step, check, hook, skill or guide, time limit, or missing file or tool,
in general terms, with no names, paths, data, people or quoted code of the
product (`look-back.ts`). Before sending, `public-text.ts` checks the
words with the board's own check (`feedback/team-words.ts`, shared with
what Sprocket sends) against the team's own, read from its factory: the company's name
and its brand's, its products' names and ids, their folders, the project's
path and folder name, the home folder; and against any email, web address,
path on this computer, key or password, or quoted code. Sent by itself, a finding with any
of these is refused and waits on the page; sent by the team with **Send to
Kobble**, they are replaced by `[taken out]`. The same switch tells
[Sprocket](sprocket.md) whether it may send what it finds wrong with Kobble
on its own.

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
  personal settings folder (never in git). The switch is kept there as
  `toKobble` only once the team uses it (`on` or `off`); none is on. The
  `sendToKobble` that cores up to 0.15.6 wrote was written on every save,
  whatever the team did, so it is read as never chosen.
- Its POSTs are answered only from the factory's page.

## Where it lives

| Part           | Where                                                                                                                             |
| -------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| The extension  | `packages/server/src/extensions/retrospectives/`: `traces.ts`, `look-back.ts`, `public-text.ts`, `retrospectives.ts`, `routes.ts` |
| Kobble's board | `FeedbackBoard` in `packages/server/src/feedback/board.ts`                                                                        |
| The page       | `packages/dashboard/src/extensions/retrospectives/`                                                                               |

The routes: `GET /api/kobble/retrospectives`, and the POSTs
`/api/kobble/retrospectives/look`, `…/send` (`id`, `to`: `factory` or
`app`), `…/dismiss`, `…/restore` and `…/send-to-kobble` (`on`).

## Checked and not checked

Checked by tests: the digest of a session, the sleep read from the power
log, which sessions belong to a run, reading the kobold's answer, the app's
findings becoming signals, the factory's going by themselves from the
start (also in a factory from before) and waiting once switched off, the
team's words, emails, paths and quoted code kept off the public board and
the trace's lines never in a post,
counting a problem seen again, the newest runs first, a failed look, and
running without Signals (`retrospectives.test.ts`); the page's groups and
buttons (`packages/dashboard/test/retrospectives-view.test.ts`). Not
checked: the kobold's judgement on real runs, and the sleep log on a
computer that is not a Mac (there it reads none).
