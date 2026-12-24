# How your session works

Read this with [board.md](board.md) when the factory's builder started you.
The factory starts your Claude Code session on the owner's Mac, in your
card's copy, and sets what it may do. What follows is what the session
allows, so you never spend a turn on a command it refuses.

## Commands

- Never use `gh` and never `git push`: the factory does every write on
  GitHub. Nothing in your work needs them: a run is named after its card
  (`factory/runs/issue-<card number>-…`), a new decision takes the next free number
  in `docs/decisions/` (a clash with main is settled when main is brought
  in), and cards are read with `npx software-factory card show <number>`
  or `card list`.
- Run a `npx software-factory card …` command as a command of its own, not
  chained with others (`&&`, `;`, a pipe). Read files with the reading
  tool, not `cat` in the same command.
- Commit in your copy as you go (`git add`, `git commit`): the build line
  expects it, the git hooks run, and the owner reviews every commit in the
  pull request.
- Never start a command with a folder change (`cd <folder> && …`). The
  auto-mode check that reviews each command sees it without the `cd`, and the
  shell has moved since, so it cannot say what would run and blocks it. Run
  from the folder the session starts in, or give full paths (`git -C <folder>`,
  `npm --prefix <folder>`). The same goes for the feature check.
- Change files with the editing tools, never with `sed -i`, `perl -i` or a
  shell append (`>>`): the computer is a Mac, whose `sed` differs from
  Linux's, an append to a page can be refused, and a tool that edits in
  place may leave a backup copy behind. Lessons and other pages of the
  knowledge base too.

## Time and waiting

- There are no background commands or helpers here: each command runs to its
  end inside your turn, for up to 10 minutes. `sleep` is refused, and there
  is no Monitor tool. When a check may take longer, narrow it (one test
  file, one test name). To wait until a server you started answers, ask it
  with retries:
  `curl --silent --retry 30 --retry-connrefused --retry-delay 2 <its address>`.
- To wait for slow work on screen (a trial or demo run, an AI's answer), in
  building and checking, watch its page in rounds: `browser_wait_for` with
  `text` (words that show it succeeded), `textGone` (words shown only while
  it runs, so they go when it fails too; see them on screen first) and
  `time: 30`. The first of the two ends the round; a round that times out
  means not yet. Stop as soon as it has succeeded or failed. Reload between
  rounds when the page does not update itself.
- At most 10 minutes of waiting in all in a step (20 rounds). Then go on and
  finish: that promise is Not proven. Never restart a product to keep the
  wait or the check alive.
- No other way of waiting for it: not `browser_wait_for` with only a `time`,
  not a browser script or a command that waits or polls.
- A command that runs past its time limit is stuck, not slow: stop it and
  find out why (a server left running, a test waiting for input) instead of
  running it again or leaving it in the background.
- Helpers (subagents) run in the foreground only. To split a large job,
  start several helpers in one message (they still work at the same time)
  and write your answer only after every one has reported back.

## Search tools that do not know your copy

Your copy is a new folder, which a tool set up on this computer may not
know. When a code search or index tool does not know your copy or refuses
it, read and search the files directly and carry on, even when instructions
call that tool required (the project's, the company's or your own). Note in
the run file, and in what you finish with, that you worked without the tool
and why. This alone is never a reason to stop, and you do not try to add
your copy to the tool. Real access limits still hold: a file or command you
are not allowed to reach stops you as [stopping.md](stopping.md) says.

## Your copy and the others

- Other cards may be worked on at the same time in other working copies,
  each with its own settings, test database and ports. Use only your own
  copy's; never stop, reset or change another copy's servers or data.
  Never stop programs by name (`pkill`, `killall`): that reaches every
  copy's servers, and it is refused. Stop what you started through its own
  job; whatever still runs in your copy when your turn ends, and before
  the checks run, the factory stops for you, so leftovers from an earlier
  round are not yours to hunt down.
- A step that tries the product gets its copy's products in its prompt:
  how to start each one and its address. Never read the factory's or the
  owner's settings, nor list the computer's programs and ports, to find
  servers.
- The owner's keys (an AI service's key among them) stay in their own
  settings and never reach your copy; its settings hold the stand-ins of
  the examples. In Implement and the feature check the factory also switches on the
  stand-ins a product declares (`standIns` in its `product.json`) for
  what needs a key or an account; the flows behind them are clicked
  through against those, as `check-feature` says.

## How a session ends

Every session on a card ends by calling the `finish` tool (of the `finish` MCP
server), once, as its last act. Your prompt lists the results your step may end
with and the fields each needs. The factory reads only that call: never your
last words, nor headings in a file. A call with something missing is refused
and says what: correct it and call again. `gave_up` is for work you really
cannot go on with.
