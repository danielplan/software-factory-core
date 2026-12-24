# Lessons: a wait that repeats

[Knowledge base](../../index.md) · [Reference](../index.md) · [Lessons](index.md)

**Type:** Reference · Answers: what goes wrong when a card waits, is tried again and still has to wait, and how is such a wait seen for real?

- **A repeat wait that writes nothing loses its reason.** The page reads why a
  card waits from its pause note only until the note's end time. Keep: rewrite
  the same note with the new end (`keepComment`, on GitHub and on this
  computer's board) rather than add one or stay silent, and read the board as
  the shared wait ends (`SharedWait` in `builder/usage-limit.ts`), not at the
  next five-minute reading.
- **A card can wait in To do.** A pause met before a card is taken sits on a To
  do card, which has no status sign. The opened card must read the pause there
  too (`pauseShown` in `factory-card.ts`).
- **Look again after the first wait has ended.** The first screen was right both
  times this was missed: wait past the end, press nothing, then look.
- **A missing program is made real with Codex.** On a computer without Codex,
  choose it for Bolt: the builder's command is then missing for real, and
  choosing Claude Code again fixes it. The demo's AI choices are computer-wide,
  so they are in its home (`<copy>-demo-home/general/settings/factory.env`), not
  in the demo project: written in the project they change nothing, and the real
  Claude builds the card.
- **The running server's git cannot be broken** from a card's copy. A test
  puts a failing `git` first on the PATH (`tools-wait.test.ts`); say on the
  card that it was not seen on screen.

([card 693](../../../factory/runs/issue-693-tools-that-do-not-run.md))
