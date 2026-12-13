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
