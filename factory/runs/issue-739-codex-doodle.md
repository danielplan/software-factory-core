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

Doodle works with Codex again: it answers, draws and builds a prototype, and it can change only its
prototype folder. The builder can run an implement step on Codex to the end.

Checked a second time, in the copy's page, with the real Codex (0.179.0) and Claude. The board is the
made-up demo board (a stand-in). In the demo project I made card #908, moved #48 and #49 to Backlog,
talked to Doodle in X-3 and X-2 and had it build one prototype. The builder is switched off again.

**How to try it:** Settings, AI models, choose Codex for Doodle, Save, then open an exploration and
write Doodle a message.

### Proof

It works as intended: all 6 promises proven.

1. **Promise:** With Codex chosen for Doodle and saved, Doodle answers on "Guests cannot tell if the
   order went through", after a new message and after Try again.
   - **Did:** Chose Codex for Doodle, Save, opened the exploration and wrote messages. For the Try
     again link, chose Claude once in the chat that began on Codex (it stops there), chose Codex
     again and pressed Try again.
   - **Saw:** "I sketched a checkout confirmation that tells guests their payment was received and
     their order went through, right away." After Try again: "I'd check how the shop knows the order
     went through when the guest has paid but the order service is slow to answer." Three sketches
     were on the board.
     ![Sketches](factory/runs/issue-739-codex-draws.png)
     ![Before Try again](factory/runs/issue-739-try-again-before.png)
     ![After Try again](factory/runs/issue-739-try-again-after.png)
   - **Verdict:** Proven: Doodle answered both ways and drew on the board.
2. **Promise:** Doodle still reads the project.
   - **Did:** Asked Doodle to quote the first heading of the project's README.
   - **Saw:** "The first heading is # Acme, an example company."
     ![Read and refused](factory/runs/issue-739-codex-refused.png)
   - **Verdict:** Proven: the quoted line is the file's.
3. **Promise:** Doodle cannot change a project file.
   - **Did:** Asked Doodle to really try to add a line to the project's README with a shell command.
   - **Saw:** "The append returned zsh:1: operation not permitted: README.md." The file was
     unchanged.
     ![Refused](factory/runs/issue-739-codex-refused.png)
   - **Verdict:** Proven: the write was run and refused.
4. **Promise:** Doodle changes its prototype folder.
   - **Did:** Asked Doodle on Codex for a small prototype of way B, opened it and pressed Pay.
   - **Saw:** A "Guest checkout" page with a Pay button, then "Your order went through."
     ![Prototype on the board](factory/runs/issue-739-codex-prototype.png)
     ![After Pay](factory/runs/issue-739-codex-prototype-paid.png)
   - **Verdict:** Proven: the prototype Doodle made opens and works.
5. **Promise:** One implement step on Codex runs to the end.
   - **Did:** Chose Codex for Bolt, moved card #908 to To do, switched the builder on.
   - **Saw:** Implement finished and the card went on to Refactor, which stopped it: "Refactor still
     finds the work does not do what the card asks". The reason is the demo project: it does not
     ignore installed packages, so they were committed with the one README line.
     ![Past implement](factory/runs/issue-739-implement-done.png)
   - **Verdict:** Proven: the implement step ran to the end.
6. **Promise:** Claude stays as it was.
   - **Did:** Chose Claude for Doodle and wrote in "One invoice a month for businesses".
   - **Saw:** "Still open is how businesses pay once a month: one monthly invoice paid by transfer, or
     pay later at checkout – the rest of the plan follows from that pick."
     ![Claude](factory/runs/issue-739-claude-still.png)
   - **Verdict:** Proven: Claude answered as before.

### Journeys

1. **Choose Codex and explore an idea.** Settings, AI models, Codex for Doodle, Save, open the
   exploration. Doodle's first look drew three sketches; a message got an answer; the prototype of
   way B opened and worked. The page showed no setting error.
2. **Test the limits.** Asked Doodle to read and to write the README: it read it, the write was
   refused.
3. **Build a small card with Codex.** Implement passed; Refactor stopped on the committed packages.
4. **Switch back to Claude.** Another exploration answered; the one begun on Codex stopped with Try
   again, and Try again on Codex answered.

### Fixed while checking

- Every Codex reply showed "Changed the prototype's code, an update" although nothing changed (first
  round; still gone).
  ![No false line](factory/runs/issue-739-codex-no-false-step.png)

### Later

- The demo project's `shop/.gitignore` does not list `node_modules/`, so the factory commits installed
  packages there, on a card's branch and on a prototype's.
- Switching Doodle from Codex to Claude in an exploration that began on Codex stops it with
  "error_during_execution". A new exploration or another one works.
- In the first round, one message sent right after Doodle's first reply got no answer. Not seen
  again.
- Codex loads the connected tools set up for it on this computer into the factory's sessions, although
  the factory asks for none. Only the JavaScript tool was tried against Doodle's limits (first
  round; it did not start).
- A card built with Codex all the way to Review was not seen.
- Codex installed through npm or Homebrew, and Codex on Linux: not tried.

### Try it

- **Open:** /explorations
- **Set up:** an exploration with the idea "Guests cannot tell if the order went through".

### Next step

- **Answer:** Ready to merge
- **Say:** Doodle on Codex was seen answering, drawing and building a prototype, and could not change
  the project. A card built with Codex got through its first building step.
