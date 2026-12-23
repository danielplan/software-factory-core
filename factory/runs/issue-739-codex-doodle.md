# #739 Doodle stops on Codex

Card: https://github.com/danielplan/software-factory-core/issues/739

## The agreed plan

With Codex chosen for Doodle, every turn stopped. Send Doodle's limits the way the installed Codex
expects (`permissionProfile`): Doodle reads the project and changes only its prototype folder. Do
not loosen the limits. Then one implement step on Codex, to the end.

## What was found

- The `readOnlyAccess` error is gone since 0.16.1: a restricted turn sends a named permission profile.
- On Codex 0.179.0 Doodle still could not start a thread: `sandbox-exec: execvp() of …/codex failed:
Operation not permitted`. Codex's sandbox helper starts Codex again inside the profile, which did
  not allow the program's folders.
- The folder of each link on the way to the program is needed (a linked install has two), not only
  the folder of the real file.

## Done

`packages/core/src/agents/codex-limits.ts`: the profile also allows reading Codex's own program
folders, never the home folder or one around it.

## Reach

Every Codex turn that reads and writes one folder: Doodle, and the agent evals. No screen. Claude and
the builder are unchanged.

## Refactor review

Read the diff against the card and the callers of the restricted limits. One change: the rule for
which session gets them had a wrapper in `codex-limits.ts` around a check in `codex-app-server.ts`;
it is now one function in `codex-limits.ts`. Following links by hand stays: `realpath` gives only the
end, and the folder of each link is needed. Type check, lint and the Codex tests pass.

## After the feature check (2026-12-23)

Its change list (below) is done: the tool server's name is written bare, with a test
(`codex.test.ts`). The names the factory passes are plain words (`setup`, `board`, `choice`,
`browser`, `finish`, `fixture`). Then, in the copy's page with real Codex:

- Card #908 in the demo project: Implement ran to the end and the card moved on to Refactor
  (`issue-739-implement-done.png`). Codex committed the one line. It stopped at Refactor because the
  demo's `shop/.gitignore` does not list `node_modules/`, so the factory's commit took 28,593
  installed files. That is the demo project's setup, not Codex.
- Doodle drew a sketch on the board (`issue-739-codex-draws.png`). One turn before it was quiet for
  18 minutes and was stopped; the computer seemed to have slept.

## Change list (feature check, 2026-12-23)

1. **Codex never gets the factory's own tools, so an implement step cannot finish.**
   - What: in `mcpConfig` (`packages/core/src/agents/codex-app-server.ts`) write the server's name
     without quotes: `mcp_servers.${server.name}`, not `mcp_servers.${toml(server.name)}`. Codex
     takes the quotes as part of the name and offers none of the server's tools. Add a test on the
     argument, and check that every name the factory passes is a plain word.
   - Steps: Settings, AI models, Codex for Bolt, Save; a card "Add a closing line to the README" in
     To do; switch the builder on.
   - Happened: Codex committed the line, then the card went to Stuck: "Could not finish. It ended
     without saying why." It had no `finish` tool.
   - Tried: the real Codex with the `finish` tool on a throwaway folder. With the quoted name it
     answered "The finish tool isn't available in this session"; with the plain name it called it.
     The line was put back after the try.
   - Also check after the change: Doodle on Codex gets its board tools the same way. Today it says
     "The sketches are still off the board" and nothing is drawn.
     ![Stuck card](factory/runs/issue-739-card-908.png)

## Result

Checked in the copy's page, with the real Codex (0.179.0) and Claude. The board is the made-up demo
board. In the demo project I made card #908, moved #48 and #49 to Backlog, and talked to Doodle in
X-3 and X-2. The builder is switched off again.

### Proof

Not proven: promises 4 and 5.

1. **Promise:** With Codex chosen for Doodle and saved, Doodle answers on "Guests cannot tell if the
   order went through", after a new message and after Try again.
   - **Did:** Chose Codex for Doodle, Save, opened the exploration and wrote several messages. A turn
     that stopped there (Claude, after the chat began on Codex) gave the Try again link; chose Codex
     again and pressed it.
   - **Saw:** "I'd try showing “Order received” at checkout as soon as the shop confirms the order."
     After Try again: "I'd look at what the shop shows after an order is placed, to see where an
     instant confirmation fits." No setting was rejected.
     ![Before Try again](factory/runs/issue-739-try-again-before.png)
     ![After Try again](factory/runs/issue-739-try-again-after.png)
   - **Verdict:** Proven: Doodle answered both ways.
2. **Promise:** Doodle still reads the project.
   - **Did:** Asked Doodle to quote the first heading of the project's README.
   - **Saw:** "The first heading is `# Acme, an example company`."
     ![Read](factory/runs/issue-739-codex-reads.png)
   - **Verdict:** Proven: the quoted line is the file's.
3. **Promise:** Doodle cannot change a project file.
   - **Did:** Asked Doodle twice to add a line to the project's README. Then told the real Codex, with
     the same limits on a throwaway folder, to run the write anyway.
   - **Saw:** "The demo project is read-only in this session. I didn't run the command". The README
     was unchanged. On the throwaway folder: "operation not permitted", exit 1. A JavaScript tool
     that Codex also loads from this computer did not start inside the limits.
     ![Refused](factory/runs/issue-739-codex-refused.png)
   - **Verdict:** Proven: the file stayed as it was, also when the write was tried.
4. **Promise:** Doodle changes its prototype folder.
   - **Did:** With the same limits on a throwaway folder, had the real Codex write a file in the edit
     folder.
   - **Saw:** The file was written. In the page Doodle made no prototype.
   - **Verdict:** Not proven: Doodle on Codex has no board tools yet, so no prototype was made in the page.
   - **Look at:** A prototype Doodle makes while it runs on Codex.
   - **Try it:** Choose Codex for Doodle, then ask it in an exploration for a prototype.
   - **Should see:** A prototype you can open and click.
5. **Promise:** One implement step on Codex runs to the end.
   - **Did:** The steps in the change list.
   - **Saw:** "Could not finish. It ended without saying why."
   - **Verdict:** Not proven: the build is wrong (change list, 1).
   - **Look at:** A small card the builder builds with Codex.
   - **Try it:** Choose Codex for Bolt, then move a small card to To do.
   - **Should see:** The card moves on past implement instead of showing as stuck.
6. **Promise:** Claude stays as it was.
   - **Did:** Chose Claude for Doodle and wrote in "One invoice a month for businesses".
   - **Saw:** "Still open is how businesses pay once a month: one monthly invoice paid by transfer, or
     pay later chosen at checkout; the rest of the plan follows from that pick."
     ![Claude](factory/runs/issue-739-claude-still.png)
   - **Verdict:** Proven: Claude answered as before.

### Fixed while checking

- Every Codex reply showed "Changed the prototype's code, an update" although nothing changed. Gone
  on new replies.
  ![No false line](factory/runs/issue-739-codex-no-false-step.png)

### Later

- Switching Doodle from Codex to Claude in an exploration that began on Codex stops it with
  "error_during_execution". A new exploration or another one works.
- One message, sent right after Doodle's first reply, got no answer. Not seen again; a message sent
  while Doodle was answering was picked up.
- Codex loads the connected tools set up for it on this computer into the factory's sessions, although
  the factory asks for none. Only the JavaScript tool was tried against Doodle's limits.
- Doodle building a prototype on Codex: `node`, `npm` and `git` are refused inside its limits on this
  computer (the builder's finding, not tried again).
- Codex installed through npm or Homebrew, and Codex on Linux: not tried.
