# Steering a kobold

[Knowledge base](../../index.md) · [Reference](../index.md) · [Lessons](index.md)

**Type:** Reference · Answers: which traps came with showing where a kobold took the person's words in?

- **Claude Code does not say when it took words in.** `tell` writes the words
  to its input and nothing is printed back about them. We take the next
  `message_start` after a `tell` (the step it was on is over, so the words
  are in what follows), or the `init` of the turn it answers them in when it
  was writing its last words (`WarmClaude.tookIn`, `agents/warm.ts`). This was
  built from how the stream reads, with a pretend Claude Code, and never
  checked against a real one: if a version takes words in differently, they
  stay marked "waiting" until the turn ends and then count as answered in its
  result. A check with a real Claude Code is still open (card
  [496](../../../runs/issue-496-steering-shows-where-taken-in.md)).
- **A turn's `text` is the whole turn's, not what follows the words.** After
  words were taken in, the part of the answer after them is `ClaudeResult.latest`
  (set only then); `Talk` keeps what came before as its own messages the
  moment it is told, so using `text` for the last part writes the first part
  twice. The steered words are never saved marked: `talkKept` and the setup
  coach's save leave `waiting` out.
- **A file at its limit cannot take the feature.** `talk.ts` and `warm.ts`
  were at the code-line limit; the small parts moved out first
  (`coach/talk-parts.ts`, `agents/claude-process.ts`) instead of the limit
  being loosened ([size limits](size-limits.md)).
- **The Expert has no turn to steer.** What the person writes in an
  exploration's chat goes to Doodle; the Expert answers after it. A card
  that says "steer the Expert" means the group chat, which the same code shows.
- **The Expert's look waits, so it asks again when it starts.** A look queues
  until Doodle's turn ends, and a point is posted after a minute or two; the
  exploration may be handed off meanwhile, and the chat then showed
  "Expert is thinking…" on a plan that was already a card. The status
  "exploring" is checked when the moment is triggered, when the look starts
  and before its point is posted (`ExpertInChat.exploring`), and handing off
  is no moment at all. To test the last check, flip the status from the
  pretend Claude's `calls` function, which runs when the look's turn
  begins ([card 531](../../../runs/issue-531-expert-and-hand-off.md)).
- **No command starts with a folder change.** Every session runs in Claude's
  auto mode, whose check reviews a command without its leading `cd`; the
  shell has moved since, so the check cannot say what would run and blocks
  it. Doodle met this and a second refusal from its own rules: any Bash
  naming the product's main folder is refused (`rightsFor`), and its guide
  never said how to read that folder otherwise. The guides now say: read the
  product with Read, Grep and Glob (or the same files in the copy), start no
  command with `cd`, give full paths. The permissions stayed as they were
  ([card 465](../../../runs/issue-465-no-leading-folder-change.md)).
  Not seen run: a replay needs a real Doodle turn.
