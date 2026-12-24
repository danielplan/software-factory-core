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

## Result

When git or the AI's app cannot be run, a card now waits, says why, keeps its
work and carries on by itself. A branch opened by hand after its card was taken
sends the card to Backlog, saying where it is and how to free it.

How to try it: on the Factory page, open a waiting card. Card #6 on the demo
board waits for git, and #912 in Stuck has its branch open by hand.

### Proof

Not proven: promises 4 and 5.

1. **Promise:** A card is not taken while the agent's command cannot be run; it waits in To do and says what to do.
   - **Did:** Settings, AI models: chose Codex for Bolt. Made demo card #913, moved it to To do, switched Bolt on, opened the card.
   - **Mocked:** the missing program is Codex, which is not installed on this computer, in place of a missing Claude Code.
   - **Saw:** #913 stayed in To do. Its box said "Paused: git or the AI's app (Claude Code or Codex) cannot be run. Check that both start in a terminal; on a Mac, Apple's licence may need accepting. Carries on by itself at about 05:13 PM", with no Carry on now. After that time it looked again by itself and said the same with 05:18.
     ![waits in To do](factory/runs/issue-693-check-waits-in-to-do.png)
     ![still says why after the retry](factory/runs/issue-693-check-still-waits.png)
   - **Verdict:** Proven: the card waits untaken and keeps saying why.
2. **Promise:** A card whose program goes missing between steps waits and keeps its work.
   - **Did:** While #913 was building, chose Codex for Bolt again, then opened the card once it paused.
   - **Mocked:** Codex not installed, as in promise 1.
   - **Saw:** Paused at "Check the feature" with five steps ticked, the same words and Carry on now.
     ![waits partway](factory/runs/issue-693-check-waits-mid-build.png)
   - **Verdict:** Proven: paused partway, with the finished steps kept.
3. **Promise:** The card carries on once the program is back.
   - **Did:** Chose Claude Code again. In To do, waited. Partway, pressed Carry on now.
   - **Saw:** #913 was taken by itself at the end of the wait. After Carry on now it went on from "Check the feature" and reached Ready to merge, with the real Claude.
     ![carried on](factory/runs/issue-693-check-carried-on.png)
     ![ready to merge](factory/runs/issue-693-check-done.png)
   - **Verdict:** Proven: both ways of carrying on worked.
4. **Promise:** When git cannot be run (such as Apple's licence not accepted), the card waits with a clear note and resumes once fixed.
   - **Did:** Looked at the made-up card #6 on the demo board and ran `tools-wait.test.ts`, where a stand-in git fails during Implement. The running server's git cannot be made to fail.
   - **Saw:** The test passes. No card was seen waiting on a git that really failed.
   - **Verdict:** Not proven: git could not be made to fail in the running product.
   - **Look at:** A card waiting because git cannot be run
   - **Try it:** The next time git stops working (such as after an Apple update, before the licence is accepted), open a card in To do or Building on the Factory page, then fix git.
   - **Should see:** The card says git cannot be run, and carries on by itself a few minutes after the fix.
5. **Promise:** Claude Code is found in its usual install folder, and a card waits when Claude Code itself is missing.
   - **Did:** Ran `claude-command.test.ts`. Claude Code on this computer could not be hidden from the running server.
   - **Saw:** The tests pass. The real builder ran with Claude Code, but it was never missing or found only in that folder.
   - **Verdict:** Not proven: Claude Code could not be hidden in the running product.
   - **Look at:** The factory starting Claude Code on a computer where the terminal does not list it
   - **Try it:** Start the factory on a computer where Claude Code is installed only in its own folder, and move a small card to To do.
   - **Should see:** The card is built, with no note that a program cannot be run.
6. **Promise:** A branch opened in your own folder after the card is taken puts the card in Backlog, saying where it is and how to free it, and freeing it works.
   - **Did:** Moved demo card #914 to To do and opened its branch in the demo folder just after it was taken. Then switched the folder back to main and pressed Send and let it try again. The round before, pressed Take it back on such a card.
   - **Saw:** Stuck showed #914 with the folder and "Free the branch: Take it back (the arrow, when that folder has nothing uncommitted), or switch the folder to another branch and send." After Send it was built past Sync with main. Take it back had freed the branch too.
     ![open by hand](factory/runs/issue-693-check-open-by-hand.png)
     ![building again](factory/runs/issue-693-check-taken-back.png)
   - **Verdict:** Proven: the card explains it and both ways free it.

### Journeys

1. **A program goes missing and comes back**, on the demo's real builder
   (#913): waits in To do, is taken, waits again partway, carries on, ends in
   Review. No console errors.
2. **A branch opened by hand** (#914): Backlog, Stuck, freed, built again.

The AI and the builder were real. The demo board's other cards are made-up
stand-ins. In the demo project: made #913 and #914 and moved #48 and #49 to
Backlog. The builder is switched off.

### Feature check limited

git and Claude Code on the running server cannot be broken or hidden.

- git failing: try it as in promise 4.
- Claude Code missing or only in its usual folder: try it as in promise 5.

### Later

- On the board, a card waiting in To do has no Paused chip; the reason shows
  once it is opened.
- The note rewritten on a GitHub board was tested against a pretend GitHub only.
- Windows and macOS were not tried.
- Settings, AI models stays on "Loading available models…" on a computer
  without Codex, in code this card did not change.

### Try it

- **Open:** /factory

### Next step

- **Answer:** Safe to merge, look at one thing after
- **Say:** A waiting card was seen saying why and carrying on, with a missing
  AI app. Nobody has seen it with git or Claude Code itself failing. If that
  part is wrong, a card stops as it did before; look the next time it happens.

## Learnings

Knowledge base: the lessons page `docs/reference/lessons/waits-that-repeat.md`,
listed in the lessons index. The behaviour is on the feature page
`stuck-and-paused-cards.md`; the design rule it follows (the real reason and
what to do next) was there already.

Suggestion for the factory core: a wait that is tried again keeps one note up to
date with its new end, so the reason never leaves the screen while it lasts.
