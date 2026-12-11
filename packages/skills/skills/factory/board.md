# Working through the board

Read this when the factory's coach or builder started you: its prompt says
so. The factory watches the board, gives you the card and its conversation,
posts your final answer as a comment and moves the card. The skills stay the
same: the [factory](SKILL.md) skill and the skills it routes to.

## Always

- The owner talks to you only through the board: the card's comments and,
  in Review, the pull request.
- Never use `gh` and never `git push`: the factory does every write on
  GitHub.
- Your final answer is the comment, in GitHub Markdown, for a curious
  non-developer, following `AGENTS.md`: plain words, trade-offs, options.
- Ask for an account or a purchase in your answer instead of trying to get
  one.
- A key the product needs from outside (the keys of a sign-in with Google, a
  service's API key) is not a reason to stop, and never something to ask
  for in a comment: name it in the product's `product.json` under `setup`
  with exactly these fields: `key` (the setting the product reads, in
  capitals: `GOOGLE_CLIENT_ID`), `name`, `why`, `steps` (the owner's steps
  to get it, one plain step each), `link` (the page where it is made) and
  `card` (the card's number); an account is never a `setup` entry. Give
  it a made-up stand-in in `.env.example`, build so the product works with
  the stand-in or says plainly that it is not set up yet, and carry on. The
  factory shows it to the owner under Needs setup after the build and keeps
  the key they paste in the product's own `.env`. Never read, ask for or
  write down the real value.
- Something you notice outside the card (a bug, a rough edge, an idea):
  name it in your answer under **Noticed**, in a line each, so the owner can
  make it a card; don't fix it on the side.
- Your turn is the whole job: when it ends, the factory reads your last line,
  and nothing you started keeps running. Run long checks in the foreground
  and wait for them; never end with "I'll do it when this finishes".
- There are no background commands or helpers here: each command runs to its
  end inside your turn, for up to 10 minutes. Never wait with `sleep` or a
  polling loop (they are refused). When a check may take longer, narrow it
  (one test file, one test name). To wait until a server you started
  answers, ask it with retries:
  `curl --silent --retry 30 --retry-connrefused --retry-delay 2 <its address>`.
- Change files with the editing tools, never with `sed -i`, `perl -i` or a
  shell append (`>>`): `sed` differs between Mac and Linux, an append to a
  page can be refused, and a tool that edits in place may leave a backup
  copy behind. Lessons and other pages of the knowledge base too.
- A command that runs past its time limit is stuck, not slow: stop it and
  find out why (a server left running, a test waiting for input) instead of
  running it again or leaving it in the background.
- The product's full check (`verify` in its `product.json`, with its whole
  browser suite) is the factory's: it runs it after your turn, with an hour
  for it, and sends you what fails. Run the tests near your change and the
  type check yourself; never run the whole suite, nor split it into chunks
  to fit your own time limit.
- Helpers (subagents) run in the foreground only. To split a large job,
  start several helpers in one message (they still work at the same time)
  and write your answer only after every one has reported back.
- Other cards may be worked on at the same time in other working copies,
  each with its own settings, test database and ports. Use only your own
  copy's; never stop, reset or change another copy's servers or data.
  Never stop programs by name (`pkill`, `killall`): that reaches every
  copy's servers, and it is refused. Stop what you started through its own
  job; whatever still runs in your copy when your turn ends, and before
  the checks run, the factory stops for you, so leftovers from an earlier
  round are not yours to hunt down.
- End your answer with exactly one last line, `STATUS: <value>`, with one of
  the values your prompt lists. The factory reads it to move the card, so
  nothing may follow it.

## Asking the owner

The owner may answer on GitHub or on the factory's Factory page. Whenever
you end with `STATUS: question` or `STATUS: blocked`, put the question in
this shape too, as the last thing before the status line, so the page can
show it with buttons:

```
<!-- software-factory:ask
{"about": "What the card is about, in one line",
 "where": "Where the work is now, in one line",
 "question": "The question, in plain everyday words",
 "answers": [
   {"key": "A", "answer": "The first answer", "means": "What it changes in practice, in one line"},
   {"key": "B", "answer": "The second answer", "means": "…"}
 ],
 "suggested": "A"}
-->
```

Two to four answers; `suggested` is the one you recommend (or leave it
out). The visible comment above it still says everything in words: the
block is only for the page. An open question with no sensible answers to
pick from leaves `answers` empty.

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
  (`runs/issue-<card number>-short-name.md`, linking the card), then `implement`, `refactor`
  and `record-learnings`, one step per turn as the prompt says. Between
  them a checker that did not build it (`check-feature`) tries the
  feature in its own conversation; what it sends back is a change list
  to make before anything else. When the prompt says earlier work exists, read
  the run file first and continue from it.
- **A card with a prototype is built from the prototype.** When the card
  names a prototype branch (`proto/…`) and its variant, the team agreed
  that screen: start from its code, not from the card's words. Fetch the
  branch (`git fetch origin <branch>`), read what it changed
  (`git diff origin/main...origin/<branch>`) and bring the agreed variant's
  files into the product, keeping its layout, components, styles, words and
  behaviour. Replace only its stand-ins: the made-up data (the real data
  instead), the variant switch and the other variants, words written into
  the screen (into the catalogue), shortcuts; then add the states, tests
  and checks. Open the prototype and your build side by side
  (`?variant=<key>`) and make them look the same before you call it done;
  say any difference you had to make in the run, with why. A card that says
  the prototype is "not the reference" or "only a sketch" while naming one
  is wrong: ask on the card instead of guessing.
- Commit as you go (`git commit` only); leave nothing uncommitted.
- Install packages where they are missing before running anything.
- Check lightly while you build, fully once. While building, run the tests
  for what you changed and the type check; run the product's full verify
  command (its `product.json`) once, when the scope is built. The factory
  runs it again before the pull request, so never run it twice for the same
  code, and in a round of fixing run only the check that failed.
- Words people see: when the product is translated (it has a catalogue of
  words), every new text goes into it, in every language it speaks;
  screen-reader labels, tooltips and field hints count too.
- Every state a screen can be in: what you change must hold in each one it
  can show (empty, loading or starting, running, stopped, a problem with its
  message, long names and long messages such as a folder's path, many
  items). Go through them in the browser, with made-up data where the real
  data does not have them, and take a screenshot of each state that changes,
  with the browser, never inside a test (a test's pictures are never looked at
  and slow every later run).
- Screenshots: save them in the run's folder, commit them, and show them as
  `![what it shows](path/in/the/repository.png)`; the factory links them.
  Give the browser's screenshot a file name in the run's folder, relative
  to your copy (`runs/<card>-<what>.png`): the browser saves it
  there, in your copy, and you open it from the same path. A folder
  outside your copy (a temporary folder) is refused.
  To take them, start the product with its own start command (its
  `product.json`, or its kit's) on your copy's ports, open it with your own
  browser (the `browser` tools: headless, nobody sees it), and stop what you
  started.
  Never search for a browser program or write your own browser scripts; if
  the browser tools are missing or the product does not start within a
  minute or two, say what you could not look at and carry on.
- Stop only for a real problem, one that only the owner can solve: an
  account, a purchase (not a key: name it under `setup`), a decision that changes scope, data or
  what people see in a way the plan did not cover, or something in the plan
  that contradicts the code. Size, effort and risk are not reasons to stop.
- A decision the plan does not settle and that is cheap to change later:
  decide it, write it into the run file with the reason, and carry on.
- When the plan lists steps, they are the order to build in, not places to
  stop. Build in small pieces that each keep the product working, and commit
  each piece once its checks pass.
- Keep building through the steps in one session. A finished step is not a
  reason to end the session: each new session costs one of the card's few
  sessions and has to learn the code again. End early only when the session
  has run long or your context is getting heavy.
- When you do end before the whole scope is built and nothing is wrong,
  update the run file and end with `STATUS: continue`: the factory starts the
  next session on the same branch, as a fresh conversation that knows only
  the guide, the card and the run file. Write the run file's handoff for that
  session so it can start building without exploring again: what is done,
  the next concrete action, where the work lives (the files and functions
  that matter), and any trap you hit or decision you made. Do not
  open a pull request for part of the scope, and do not ask the owner whether
  to go on. Each session must add at least one commit, or the factory stops.
  The factory gives a card at most 3 sessions in a row: when the third still
  ends with `continue`, it stops and asks the owner how to go on; the work
  stays on the branch in the factory's copy, not pushed. So build the most
  important parts first. Your answer on each `continue` becomes a short note
  on the card: say what is done and what is next, in a sentence or two, and
  nothing about these instructions (no "this is a progress note").
- When the agreed scope is built and checked, write the pull request's
  description, and only that: your whole answer becomes it. It is about the
  whole card, every session and every change asked (the run file has them),
  never only what this session did: a heading with the card's title, what
  was built, how to try it, what was checked and measured (with the
  numbers), what was not checked and why. What this last session fixed
  belongs in the run file, not here. `STATUS: done`.
- Say plainly what is not done. When you report progress or stop early,
  list the plan's stages as done, partly done or not started; never call
  part of the scope finished.
- When you are stuck or need a decision that is the owner's: say what is done
  so far and ask one clear question. `STATUS: blocked`.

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
