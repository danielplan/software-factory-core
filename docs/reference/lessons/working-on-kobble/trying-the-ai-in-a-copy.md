# Lessons: trying the AI in a factory copy

[Knowledge base](../../../index.md) · [Reference](../../index.md) · [Lessons](../index.md)

**Type:** Reference · Answers: can a copy's Kobble use the real AI, and what did trying Doodle and the builder there show?

- **Switch the AI on first** ([closed copies](../../features/factory/copies/closed-copies.md#the-ai)):
  create `factory/scratch/real-ai` in the copy and restart the server.
- **Try Codex once, at the end, on the everyday model.** Without a model named,
  Codex takes its largest one: about 45 long test talks for card 1202 used up
  the owner's limit in 40 minutes, before the final wording could be tried.
  Keep: work the wording out on Claude Code, then have one or two talks on
  Codex, one at a time, with `gpt-6.2-sol` named (`eval:agents` takes
  `--model`). One last talk on Codex's own default is worth it only when the
  wording itself is what changed, since that is what Doodle runs on there.
- **The demo's Doodle is then the real one.** The copy's server uses the computer's
  own signed-in `claude` (`WarmClaude`, started with `CLAUDE_PATH` or `claude`;
  the launcher passes the environment on), so a message gets a real answer
  within a couple of minutes, and every run counts against the owner's Claude
  usage. An older note called Doodle there a stand-in that answers every
  message the same way; that was wrong. A message said in X-1 (`software-factory
kobble say X-1 …`, `wait X-1`, run from the demo project's folder) got a real
  reply that asked the person to tap a choice. Keep: say in the Result what was
  said, quote the answer
  ([card 649](../../../../factory/runs/issue-649-feature-check-real-ai.md)).
- **The builder works a card in the demo project, started from the page.**
  Make a small card in the demo project (`<copy>-demo-server`) with the command
  run in that folder (`env -C <folder> node --experimental-strip-types
<copy>/packages/server/bin/software-factory.ts card new …`, then `card move
<n> ready`; run in the copy itself it would make a card on Kobble's own
  board), then press the builder's switch on the Factory page: a script that
  sends the switch's request from outside the page is refused ("Only the
  factory's page may"). Its work stays in the demo
  (`<copy>-demo-server-factory-copies`, `origin` a folder inside the project):
  a small card passed implement and refactor in about a minute.
- **The made-up paused cards stay untouched, the demo's own To do cards do
  not.** The paused cards are held by another computer, so the builder leaves
  them. It takes every card in To do, so the demo's own two (#48, #49) would be
  built too: move them to Backlog before switching on, and switch it off again
  at the end. Keep: stop the server by its process id, and say in the run what
  was made in the demo.
- **A card can stop in the demo for the demo's own reason.** Its
  `shop/.gitignore` does not list `node_modules/`, so the factory's commit
  takes the installed packages and Refactor stops the card. Implement having
  passed is then still visible: the card reached Refactor
  ([card 739](../../../../factory/runs/issue-739-codex-doodle.md)).
- **A hand-off is Doodle's to make.** The button asks Doodle to check the plan,
  and an open choice or question holds it. Answering, then writing "Hand it off
  now. You decide everything still open", got the pictures made. A browser
  script that waits silently for over 300 s is stopped: wait in shorter calls
  ([card 846](../../../../factory/runs/issue-846-sketch-cards-grow.md)).
- **Restarting the copy's server makes the demo afresh.** A card made before
  the factory's restart was gone after it: restart first, then set up the try
  (same card).
- **Let each exploration get its own title before starting the next.**
  Starting a second exploration while the first was unnamed reused the draft
  and put both ideas in one chat. When comparing how the AI handles different
  ideas, wait for the first title and check that each case has its own
  exploration number and chat before counting it as evidence.
  [Independent check on card 692](../../../../factory/runs/issue-692-expert-asks.md#independent-check-after-merging-main)
- **A change to a skill's words is tried by a fresh agent in a throwaway
  project.** The demo's builder starts from the demo's `origin/main`, and a
  session that may not push cannot put the new skill there. Keep: make a small
  project with the real commit hook, give a new agent only the skill and the
  run to record, not what is being tested, and read the hook's log and the
  commit
  ([card 726](../../../../factory/runs/issue-726-lesson-page-size.md#proof)).
- **A copy's Sprocket can post publicly.** A made-up wish about Kobble, typed
  to Sprocket, went to the real public board. Keep: test with ideas about the
  demo shop, parked through Doodle
  ([card 764](../../../../factory/runs/issue-764-parked-idea-title.md)).
- **Fix can swap the plan you are reading.** On the page in development it
  asks Bolt for a plan twice, so the second can replace the first a few
  seconds later. Keep: wait for it before comparing a plan with its card
  (same card).
