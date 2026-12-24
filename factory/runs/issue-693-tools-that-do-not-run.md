# Run #693: git or Claude Code cannot be run, or the branch is open by hand

Card: https://github.com/danielplan/software-factory-core/issues/693

## Agreed plan

- Before taking a card and before each step, check that git and the agent's
  command run. If not, the card waits, keeps its work, says what to do and
  carries on by itself.
- Also look for Claude Code in its usual install folder.
- A branch found open at sync puts the card in Backlog, saying where it is
  and how to free it.

## Plan and checks

- `tools-wait.test.ts` (server): missing agent command before taking; git
  failing during Implement; branch opened between Take and Sync.
- `claude-command.test.ts` (core): PATH, usual folders, CLAUDE_PATH, the
  program's own words.

## Built

- `core/src/agents/claude-command.ts`, `Claude.problem()` (Claude Code, Codex,
  the chosen-model wrapper).
- `server/.../builder/tools-pause.ts`, pause reason `tool-missing` (words in
  en, de, it), a made-up paused card on the stand-in board.
- Sync with main leaves a branch opened by hand, as Take does.
- The Stuck box of a card open by hand says how to free it; stand-in card #912
  shows it, #6 shows a card waiting for git (both were "the build is wrong" /
  not seen in an earlier attempt). The Stuck box is read only while the builder
  or the coach is on.

## Reach

- Every Claude Code start (builder, coaches, Settings' sign-in look, the Linux
  service's needs check) uses the same command lookup.
- The new pause reason: the card's sign, the Factory page's pause words, run
  history ("transient"), the stand-in board.
- The Board gallery is the exploration whiteboard's cards: not touched.

## Not tried

- A real unaccepted Apple licence, macOS and Windows: git was made to fail
  with a shim in a test.
- A real computer without Claude Code, and Codex missing: a pretend agent.

## Refactor review

Reviewed the diff and its callers. Fixed, test first: a wait could stay silent
when what was missing changed back to an earlier one; the command lookup read
`CLAUDE_PATH` from the process, not the environment it was given. No other
change worth making; `jobs.ts` is close to its line limit.

## Later

- The demo board is seeded once; a copy made before a new made-up card does
  not show it until the seed script is run again.

## Feature check, round 2 (on the real builder of the demo project)

### Change list

1. **A card waiting in To do never says why.** This is the "before taking a
   card" case. Its box only says "Paused, it carries on by itself": no program
   named, nothing to do. The board shows no chip on it either, and the Stuck
   box does not list it. The note with the fix is only in the card's comments,
   which the page does not show.
   - Steps: Settings, AI models, choose Codex for Bolt (not installed here),
     move a demo card to To do, switch Bolt on, refresh the board, open the card.
   - Where: `server/src/extensions/factory/factory-card.ts` `pauseShown` reads
     a pause only for `stage === "doing"`. A To do card's pause should show the
     same words as a Building card's. Check what **Carry on now** does there
     (`card-controls.ts` `pausedOrRefuse`), and show it only if it works.
     Test first.
   - ![waiting in To do](factory/runs/issue-693-check-waits-in-to-do.png)

### Fixed while checking

- A Building card only said "A program the factory needs cannot be run". The
  reason now names git and the AI's app and says what to check (en, de, it).
  Seen in English; `i18n.test.ts` and `sign-look.test.ts` run.

### Seen working (keep for the next round)

Made with #913 and #914 in the demo project. The missing program was real:
Codex chosen for Bolt on a computer without it.

- Missing between steps: #913 paused at "Record learnings", kept its commits,
  carried on by itself after the wait once Claude Code was chosen again, and
  reached Ready to merge.
  ![paused mid-build](factory/runs/issue-693-check-waits-mid-build.png)
  ![carried on](factory/runs/issue-693-check-carried-on.png)
- Missing before taking: #914 stayed in To do, untaken, and was taken by
  itself once the program was back.
- Branch opened by hand after the take (in the demo folder): #914 went to
  Backlog, Stuck, naming the folder. With the folder clean, the arrow appeared
  after a board refresh; **Take it back** freed the branch and the card was
  built to Review.
  ![open by hand](factory/runs/issue-693-check-open-by-hand.png)
  ![after Take it back](factory/runs/issue-693-check-taken-back.png)

Not seen on screen: git itself failing (the factory's running server cannot be
given a broken git; `tools-wait.test.ts` covers it), and Claude Code found in
its usual folder only (`claude-command.test.ts`).

### Later

- Settings, AI models stays on "Loading available models…" on a computer
  without Codex: `GET /api/ai/models` did not answer in 40 s. The code that
  waits on Codex is as on main.

## Sent back after round 2: a To do card said no reason (fixed)

- The card panel reads a pause in To do as in Building (`factory-card.ts`
  `pauseShown`, `card-view.ts` `statusOf`). No Carry on now there: it refuses a
  card that is not in Building.
- Found on the way: a repeat wait wrote nothing, so after five minutes no page
  said why. The note is now rewritten in place with its new end
  (`stopped-step.ts`), the local board keeps a comment up to date, GitHub's
  remembered comment id is used only for the same kind of comment, and the
  board is read as a shared wait ends (`SharedWait`), not at the next timer.
- Seen on the demo's real builder with Codex chosen and not installed: #914
  waiting in To do, and still saying why after a retry nobody triggered
  (`issue-693-waits-in-to-do.png`, `issue-693-waits-after-retry.png`).
- While setting that up, a demo card (#913) was built by the real Claude: the
  provider was first written in the demo project instead of the demo's home
  (`build-2-demo-home/general/settings/`), where AI settings live.
