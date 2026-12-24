# Choice

[Knowledge base](../../../index.md) · [Reference](../../index.md) · [UI docs](../index.md)

**Type:** Reference · Answers: how does a person pick one of several?

**Use it for:** One of a few options, or an answer to a question.

| Good                                      | Not                                                  |
| ----------------------------------------- | ---------------------------------------------------- |
| the picked answer spins, the others dim   | the answer lands in the reply box and waits for Send |
| Suggested, beside the one the AI proposes | all alike, though the AI picked one                  |

- A name, and one line where the name alone doesn't say it.
- A picked answer is sent at once.
- Mark the recommended one, and anything the AI suggested, with a badge
  ("Recommended", in words, never a sparkle or a gradient alone).
- A kobold's question in a chat: each answer is a button of its own, its
  number always showing, and own words are set apart. Answered, the question
  stays readable with only the pick, green with a tick and **Change**.
- What waits for an answer on a board has a blue ring and says
  **Waiting for you**, then **Answered**.
- An answer that is tried out first (a slider, an order) has one line saying
  what will be sent next to **Send**, from the start; then **✓ Sent**, and
  **Send again** once changed.
- Many options: a combobox (`packages/dashboard/src/components/ui/combobox.tsx`).

**See:** `packages/dashboard/src/components/choice-card.tsx`; in a chat
`packages/dashboard/src/extensions/explorations/ask-widget.tsx`; tried out
first `packages/dashboard/src/extensions/explorations/board/sketch-send.tsx`
