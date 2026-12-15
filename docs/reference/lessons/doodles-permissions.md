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
- **A refusal Doodle still meets is Kobble's bug, unless it is the protection
  working.** The result event has `permission_denials` (tool and input); the
  server files each as a signal and Doodle never tells the team
  (`refusals.ts`). Commands naming the product's folder, `.env` files and
  pushes are refused on purpose, so they are not filed, and the guide has
  Doodle look at the product with its reading tools. Doodle ran `ls`, `wc` and
  `sed` on the folder and filed three bugs ([card 582](../../../factory/runs/issue-582-doodle-reads-with-reading-tools.md)).
  Keep: a new deny rule in `rightsFor` needs its twin in `isExpected`, and
  the guide's "never ask for permissions" line only goes with a matching rule.
