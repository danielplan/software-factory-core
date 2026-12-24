# Dropping an exploration

[Knowledge base](../../index.md) · [Reference](../index.md) · [Features](index.md)

**Type:** Reference · Answers: what happens when an exploration is dropped, and who can drop it?

The team drops an exploration with the **Drop** button at the top of its
page, or by telling Doodle: their own words, or an answer they pick in the
chat. Doodle may suggest it, never decide it. Both run the same code
(`dropExploration` in `actions.ts`).

- Its prototypes stop, one taken off the board too, and their copies of the
  code go. The branches stay. What a copy holds that its branch on the code
  host does not is committed and pushed there first; a copy that cannot be
  saved that way is kept, and Doodle names it, with why.
- It then shows as Dropped, under Done, with its conversation. When stopping
  or removing fails, it stays open, and Doodle says so and names the button.
  Its prototypes may have stopped already; **Start** runs them again.
- Doodle's `drop` tool (`drop-tool.ts`) takes the team's words and refuses
  when they did not say them since Doodle's last answer. It checks that the
  words were said, not what they mean.
- Doodle drops in the middle of its turn: the turn goes on to its last words,
  and nothing it built in that turn is committed or started afterwards.
- Taking a prototype off the board (`remove`) stops its app and keeps its
  copy. It does not drop the exploration.
