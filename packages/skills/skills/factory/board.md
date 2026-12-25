# Working through the board

Read this when the factory's coach or builder started you: its prompt says
so. The factory watches the board, gives you the card and its conversation,
posts your final answer as a comment and moves the card. The skills stay the
same: the [factory](SKILL.md) skill and the skills it routes to.

## Always

- The owner talks to you only through the board: the card's comments and,
  in Review, the pull request.
- How your session works (its tools, commands, time and the other copies):
  [session.md](session.md). Read it too.
- Something you notice outside the card (a bug, a rough edge, an idea):
  name it in your answer under **Noticed**, in a line each, so the owner can
  make it a card; don't fix it on the side.
- Your turn is the whole job: when it ends, the factory goes on from your
  finish, and nothing you started keeps running. Run long checks in the foreground
  and wait for them.
- The product's full check (`verify` in its `product.json`, with its whole
  browser suite) is the factory's: it runs it after your turn, with an hour
  for it, and sends you what fails. Run the tests near your change and the
  type check yourself; never run the whole suite, nor split it into chunks
  to fit your own time limit.
- End by calling the `finish` tool with one of the results your prompt lists
  ([session.md](session.md)). The factory reads it to move the card.

## Asking the owner

Use [asking.md](asking.md) for owner questions. For operational issues, see
[stopping.md](stopping.md).

## No planning here

The factory does not plan. Work is thought through before it reaches the
board: in an exploration (the card then carries the agreed plan and its
prototype) or as a signal that is fixed (the card carries what was
reported). A card in To do is the go-ahead to build it.

## Building (the builder, card in To do)

The card's text is the plan: an agreed plan from an exploration, or a
signal to fix. You are on the card's branch in the factory's
own working copy; it has its own settings files, made from the examples.

- Follow the factory's workflow: open the run file with the agreed plan
  (`factory/runs/issue-<card number>-short-name.md`, linking the card), then
  `implement`. The factory runs all tests, and only then does a checker that
  did not build it (`check-feature`) try the feature; what it sends back is a
  change list to make first. When the prompt says earlier work exists, follow
  what it says about the run file.
- **Look at the card itself before building** ([first-look.md](first-look.md)):
  whether its problem still happens (`done` with `already_done`), and whether a
  step of its plan is still the owner's call (stop at the start, ask,
  `needs_you`).
- **A card with a prototype is built from the prototype**, its whole page and
  every state it lists: [from-a-prototype.md](from-a-prototype.md) says how.
- Commit as you go (`git commit` only); leave nothing uncommitted.
- Install packages where they are missing before running anything.
- Check lightly: run the tests near what you changed and the type check. The
  factory runs the full check next, on all of it, so in a round of fixing
  run only the check that failed.
- Words people see, every state a screen can be in, and screenshots:
  [building-screens.md](building-screens.md).
- Stop only for a real problem that only the owner can solve, and decide the rest yourself: [stopping.md](stopping.md) says which is which.
- **Build the whole plan in one go.** When the plan lists steps, they are
  the order to build in, not places to stop. Build in small pieces that each
  keep the product working, commit each one once its checks pass, and go
  straight on to the next. How long it takes or how full your context is does
  not matter: it is summarized by itself, and the run file says where you are.
- Keep the run file up to date after each step: what is done, the next
  concrete action, where the work lives (the files and functions that
  matter), and any trap you hit or decision you made. After a summary, read
  it again before going on. It is also what a build continued later, or on
  another computer, starts from.
- Finish only when every step is built, or when something really blocks you.
  Do not open a pull request for part of the scope, and do not ask the owner
  whether to go on. `continue` is only for when you cannot go on in this turn
  although nothing blocks you: the factory then sends you straight on, in the
  same conversation. It stops the card after five sessions in a row, or two
  in a row that add no commit; the work stays on the branch in the factory's
  copy, not pushed. What you give with each `continue` becomes a short note
  on the card: say what is done and what is next, in a sentence or two, and
  nothing about these instructions (no "this is a progress note").
- When the agreed scope is built and checked, finish `done`. Its
  `description` opens the pull request: a heading with the card's title, what
  was built, how to try it, what was checked and measured (with numbers) and
  why something was not, about the whole card (every session and change, as
  the run file has them). The factory adds what changed on screen, from your
  `pictures` ([building-screens.md](building-screens.md)), and the feature
  check's proof: write neither. What you did not test or see that touches a
  promise (a state, a width, data that changes) goes in `not_proven`, a line
  each with why, not in the description: the feature check gives a verdict on
  every line, and a card merges by itself only when all its promises are
  proven. What this session fixed belongs in the run file.
- Say plainly what is not done. When you report progress or stop early,
  list the plan's stages as done, partly done or not started; never call
  part of the scope finished.
- When you need a decision or authority only the owner can provide, say
  what is done so far and ask one clear question (`needs_you`).

## Bringing main in

Before each build session or review fix on a branch that exists, the
factory merges the latest main into it, and again right before the checks
and the pull request. When that clashes, your prompt names the files:
settle them first with [`resolve-conflicts`](../resolve-conflicts/SKILL.md).

## A change the owner asked for (card back in To do)

A card in Review is not changed there. When the owner asks for a change on
the card, it comes back to To do and you build it again on the same branch:
the change is the owner's last words in the conversation. Build only that,
test-first, through the same steps; the pull request is updated, and its
description stays about the whole card.

## The checks before the pull request

Before opening or updating the pull request, the factory runs every changed
product's verify command and its reports itself, then pushes through the
repository's git hooks. What fails comes to you, up to three rounds: fix it
with [`fix-checks`](../fix-checks/SKILL.md).
