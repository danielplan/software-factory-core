# Lessons from Doodle's guide and tools

[Knowledge base](../../index.md) · [Reference](../index.md) · [Lessons](index.md)

**Type:** Reference · Answers: which traps have we hit in what Doodle is told and what it can do, and what do we keep doing because of them?

- **A rule Doodle must keep belongs in the tool, not the guide.** The old
  guide held a rule for every case that went wrong once, and grew longer
  than any turn could keep in mind. A tool that refuses in one sentence ("a
  second choice waits until the first is decided") teaches the rule in the
  turn it is broken and is tested once; the guide says only what Doodle is
  for. Keep: when a guide gets a new "never", look first for the tool that
  can refuse it
  ([card 466](../../../runs/issue-466-doodles-guide-and-tools-slim.md)).

- **A drawing of Doodle's is untrusted code.** HTML written by a model goes
  into a frame with no script and a policy that blocks the network, and the
  tool refuses script, event handlers, addresses and embedded pages before it
  is ever kept. The checks look for text with plain searches, not regular
  expressions with lazy parts, which the lint rule on backtracking refuses
  (`drawing-html.ts`). In a test, the pretend Claude strips `<word>` out of
  tool input, so write `<script type='text/javascript'>` to check a script.

- **A new tool needs words for its step.** The chat shows each tool Doodle
  uses as a line named by the tool (`steps.json`, in every language); a tool
  with no entry shows as "Used a tool". The 13 new tools shipped without
  some of them until the review found it. Keep: when a tool is added or
  renamed, add its step words in the same commit, and keep the old names so
  chats kept from before still read well. The step words have a file of their
  own, as the area's file was at its size limit.

- **Moving to fewer tools is moving every test that named the old ones.**
  Tests call tools by name through the pretend Claude, and a call to a tool
  that is gone does not fail at once: one test hung for a minute. Keep:
  search the tests for the old names first, and when a test file grows
  past its size limit, move a whole test with its own header into a file of
  its own (`exploration-ask-rules.test.ts`).

- **Claude Code can limit Edit and Write to a folder, but not Bash.** When
  Doodle began to build the prototype itself, its Edit and Write were
  limited to the prototype's copy (`editFolder`), but a command can reach any
  file the person can. Keep: say what is and is not limited, deny the
  secrets (`.env`) and the product's own checkout for Bash, and tell Doodle in
  its guide to run every command from the copy
  ([decision 0080](../../decisions/0080-doodle-builds-the-prototype-itself.md)).
- **A turn ends before the work after it does.** Doodle's turn was over, but
  its commit and its check of the prototype were still running, so the
  team's next words started a turn that was refused ("being worked on"). Keep:
  the next start, variant or keep waits for the last turn's finish
  (`finishing.ts`), and a test waits for the prototype to stop being made
  before it asks for more.
- **A test that polls "is it still being made?" can look too early.** Before
  Doodle's turn has started a build, no run is marked as being made, so a
  poll that waits for "not making" returns at once and the next step is
  refused. Keep: wait for the prototype's run to exist first, then for it to
  stop being made ([card 467](../../../runs/issue-467-doodle-builds-the-prototype.md)).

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
- **A refusal Doodle still meets is Kobble's bug, and Claude Code lists it.**
  The result event has `permission_denials` (tool and input); the server files
  each as a signal and Doodle never tells the team (`refusals.ts`). Keep: add
  to the guide's "never ask for permissions" line only with the matching
  rule, so the guide never hides a rule that is still too tight.
- **Guide tests pin phrases and line breaks.** `exploration-guide.test.ts`
  matches phrases such as "Stop ends\s+the run and what you made stays", so
  a shorter rewording of the guide breaks a test; the guide also stays at
  480 words or fewer. Keep: cut words elsewhere and keep the pinned phrases.
- **A guide that says "words straight into the screen" gets fixed text for
  content the product makes.** Doodle typed the same three example questions
  into the locale files for every business. Keep: the prototype guide has
  the team's words go into the screen but content the product makes itself
  (suggestions, defaults, examples, lists) come from the made-up world, the
  setup or the AI, with the logic settled on the board first, and the
  Expert's Product step 1 asks where each piece's content comes from and
  whether it fits every business. When a prompt changes, ask where else the
  same wording is made (the guide, its tests, the docs page). Both guides are
  held to their word counts (the prototype guide 480, the Expert 1,533), so a
  new rule replaces words ([card 497](../../../runs/issue-497-content-comes-from-where-it-is-made.md)).

- **What a product has is told at the turn, not claimed by the guide.** The
  guide said the team could switch the prototype between situations, true
  only for a product with a made-up world; Doodle offered a switch that did
  nothing. Keep: the guide's section applies "only when the turn's note says
  so", and the turn prompt carries the fact (a "Situations:" line from
  `situationsNote`: a world, the prototype's own demo, or none, with what to
  do instead, the prototype's own `?state=`). A page's switch, the route and
  that note all read one place (`ExplorationWorlds.kind()`), so they cannot
  disagree ([card 500](../../../runs/issue-500-situation-switch-only-when-used.md)).
- **A limit on what Doodle writes is kept in its tool only when it is safety or
  structure.** Length limits (a label's words, a caption's lines, a tap's
  letters) made Doodle cut words the team needed, so they are gone; the guide
  says short labels are advice, and the tool still refuses a script, a frame, a
  network address, a second open choice, one way only
  ([card 530](../../../runs/issue-530-sketches-no-fixed-word-limits.md)). A
  loose ask for the ways once gave **one** timeline with the answers as chips.
  Keep: if that shows often, the guide's line on ways says ways that differ in
  how it works are one picture each
  ([card 485](../../../runs/issue-485-sketches-you-can-understand.md)).
