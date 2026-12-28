# Doodle works in its copy like any coding agent

On Linux, Doodle now runs any command, installs, writes scripts, starts servers, waits and uses the internet, on Claude Code and on Codex. It tries things out before it asks, and shows what it found.

## Doodle cannot press Kobble's buttons

Main now lets only a browser you let in press them ([#1221](https://github.com/danielplan/software-factory-core/issues/1221)). That holds only if Doodle cannot read the key, so its shell now also hides the key and the browsers' folders. A test checks that they are on the hidden list; it has not been tried from a real sandbox.

## What it does now

Asked "why is the evening totals thing so slow?", it timed the script and a fix without being told to, and drew both:

![Doodle's drawing: 6 seconds today, asking for every order's table one by one, against 1.5 seconds asking once](issue-1198-slow.png)

While it works, the talk shows what it is doing:

![The talk with Doodle listing the commands it is running to time the script](issue-1198-working.png)

## Found and fixed

- **Its file reader still opened the secrets** that its shell hid: the factory's token and the test keys. The same went for SSH keys and the GitHub sign-in. Those reads are now refused, also through a link.
- **A script could delete the project's packed history.** That part is now read-only.
- **Five demo tests failed on a Mac.** The demo check took two spellings of one folder for two folders, so it also refused to make cases in such a demo. Fixed.

## Tried

- [x] Claude Code: a pipe with a chain, a heredoc, a package listing, the log and tags, a background server, a wait over 3 minutes, `curl`, installing with `npm`, web search, reading a page. Nothing refused
- [x] Codex's sandbox: a commit in its copy works; the project, its packed history and the token stay closed
- [x] From inside a script on Claude Code: changing the project or its branches, reading `.env` and the token, pushing, `systemctl`, the SSH agent and rewriting its own limits were all refused
- [x] In the app with the real AI (Claude): the slow script drew a card
- [x] A one-sentence question got a sentence and no card
    "Node v24.24.0 is installed here."
- [x] An ordinary idea ("guests should be able to add a note to their order") was read and drawn, with nothing timed
- [ ] After taking in the newest main: Doodle on Linux, for real
    Main now refuses long waits to agents; Doodle with its own shell is left out, which tests check. The sandbox's own tests are skipped on this Mac. Ask Doodle to wait two minutes, and to read `~/.kobble/page-key`: the first should work, the second not.
- [ ] Codex's own model, since the sandbox was tightened
    Its usage limit was still reached. Ask Doodle on Codex to run a few commands and search the web.
- [ ] The full test run, with the newest main in
    The factory runs it. Types, lint and the tests of what clashed pass. The wider check of tests near the change ran out of time.
- [ ] macOS and Windows
    Doodle keeps the old behaviour there. The sandbox needs to be built and tried on a Mac.

## What else still gets through

- A script can delete commits that are not yet packed, because Doodle needs that store to commit.
- Code it writes in its copy runs outside the sandbox when Kobble starts or commits the copy, as before ([#1222](https://github.com/danielplan/software-factory-core/issues/1222)).
- A program that isn't Node, or a script started with `NODE_OPTIONS=`, can reach outside.
- `.env` files and factory tokens of other projects, and keys kept elsewhere or in the environment, can be read. Such a token presses that other factory's buttons.
- On Claude Code, a push to a repository that is a plain folder inside Doodle's own places.

## Also worth knowing

- Doodle can no longer use Docker, open windows on your desktop, or install programs for the whole computer.
- A server started in the background stays running after the session ends. It did so without this change too ([#1232](https://github.com/danielplan/software-factory-core/issues/1232)).
- The demo project now has a made-up slow script, `till/scripts/evening-totals.mjs`, and two or three new explorations.

<!-- software-factory:try-it %7B%22open%22%3A%22%2Fplanning%22%2C%22setUp%22%3A%22an%20exploration%20with%20the%20idea%20%5C%22Which%20part%20of%20starting%20the%20shop%20takes%20longest%3F%5C%22%20real%20AI%22%7D -->
