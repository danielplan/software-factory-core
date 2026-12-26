# Lessons from Doodle's permissions and refusals

[Knowledge base](../../index.md) · [Reference](../index.md) · [Lessons](index.md)

**Type:** Reference · Answers: which traps have we hit in what Doodle's session may run, and what is a refusal worth filing?

- **A Bash refusal rule is a text match, so a loose one refuses the build.**
  `Bash(*.env*)` kept Doodle out of `.env` files but also refused any command
  with `process.env` or `import.meta.env` in it. Keep: match `.env` only at
  the start of a command or after a space, `/`, a quote or `=`, and allow the
  build's commands (`npm`, `npx`, `git`, `node`, `sed`, scripts) by name so
  auto mode never judges them. `git -C <folder> push` slips past
  `Bash(git push *)`, so it has its own rule. The test judges the arguments
  Doodle gets the way Claude Code does (`doodle-builds.test.ts`); it models
  Claude Code's matching, so it is not proof that the installed version reads
  the rules the same way (uncertain until seen in a live exploration)
  ([card 495](../../../runs/issue-495-doodle-gets-things-done.md)).
- **A rule cannot say "everything but these files".** Claude Code's permission
  rules have no "not this path", so a session that only reads but may write a
  few places gets the edit tools and a hook that refuses every other file
  (`packages/core/src/agents/write-guard.ts`); Codex gets the same places in
  its sandbox profile. Keep: try such a limit with the real program, not only
  by reading the arguments
  ([card 1028](../../../factory/runs/issue-1028-shared-memory.md)).
- **A refusal Doodle still meets is Kobble's bug, unless it is the protection
  working.** The result event has `permission_denials` (tool and input); the
  server files each as a signal and Doodle never tells the team
  (`refusals.ts`). Commands naming the product's folder, `.env` files and
  pushes are refused on purpose, so they are not filed, and the guide has
  Doodle look at the product with its reading tools. Doodle ran `ls`, `wc` and
  `sed` on the folder and filed three bugs ([card 582](../../../factory/runs/issue-582-doodle-reads-with-reading-tools.md)).
  Keep: a new deny rule in `rightsFor` needs its twin in `isExpected`, and
  the guide's "never ask for permissions" line only goes with a matching rule.
- **Codex's limits must allow Codex's own program.** Its sandbox helper starts
  Codex again inside a session's limits, so a session with restricted reads
  stopped with `execvp() of '…/codex' failed`. The folder of each link on the
  way to the program is needed, not only the real file's
  (`packages/core/src/agents/codex-limits.ts`). In a direct try, `node`, `npm`
  and `git` installed outside the system's folders were refused inside those
  limits; Doodle on Codex still made a prototype in the page that opened and
  worked. A fake app-server cannot show any of this: try it with the real Codex
  ([card 739](../../../factory/runs/issue-739-codex-doodle.md)).
- **Codex also loads the computer's own connected tools.** A factory session
  showed tools set up for Codex on that computer, although the factory's
  arguments ask for `mcp_servers={}`. Do not count on a Codex session having
  only the factory's tools (same card).
- **Codex gets no tools from a quoted server name.** In a `--config` key
  Codex keeps the quotes as part of the name, so `mcp_servers."finish"` offered
  no `finish` tool, to the builder or to Doodle, with no error. Write the name
  bare, and so use only plain words as names (same card).
