---
status: accepted
date: 2026-12-24
decision-makers: the maintainer
---

# Each question is asked once, and a control is made on demand, kept apart

[Knowledge base](../index.md) · [Decisions](index.md)

## Context and Problem Statement

Doodle could ask in the chat and put a choice card on the board for the same
thing, so the team met one question twice. A choice card also had a fixed list
of controls (several, scope, order, amount), and a drawing could run nothing,
so a question that needs trying out had no good form. How is a question asked
once, and how can the control be whatever the question needs without opening
the page to code a model wrote?

## Considered Options

- Keep choice cards and add more control kinds as they are wanted.
- Let Doodle describe a control in data, drawn by Kobble's own parts.
- Let Doodle write the control itself, run in a frame that reaches nothing.

## Decision Outcome

One record per question: `ask` makes it, and may name the sketches or the
comparison table that show it. A tap answers in the chat or on the board; a
question that takes more is answered only in an interactive sketch, sent with
Kobble's own **Send**. Doodle and the Expert no longer make choice cards; old
ones still show and can be answered.

For the control: Doodle writes it. Data alone would be the fixed list again.
The frame is the boundary:

- `sandbox="allow-scripts"`, **never** `allow-same-origin`: the script cannot
  reach the page, its storage, its cookies or the sign-in.
- A policy that loads nothing: `default-src 'none'`, only the sketch's own
  inline styles and scripts.
- A frame of Kobble's own around it with `frame-src 'none'`, so the sketch
  cannot leave for another address, which its own policy cannot stop.
- The page hears only words and a state, from that sketch's own frame,
  checked for size and shape, shown as plain text. Only **Send** sends.
- A sketch whose script fails, or stops saying it is alive, is stopped: its
  last picture stays, and the question is answered in words.

### Consequences

- Good, because the control fits the question, and nothing Kobble holds is
  within its reach.
- Bad, because a model writes running code: the boundary has to stay as
  above, and a change to it needs a new decision.
- Bad, because stopping an endless script needs the browser to run the frame
  apart from the page. Tried in Chromium on a computer, where the board
  stayed usable. A browser that runs both in one thread (possible on phones
  and elsewhere, not tried) freezes until the page is closed.
- Bad, because Chromium runs a board's sketches in one process: one that
  never ends takes the other interactive sketches on that board with it.
  They all say they stopped, until the page is reloaded.
- Bad, because `frame-src` does not cover every way out a browser has
  (WebRTC, connection hints). Kobble removes the WebRTC constructors, which
  is a second lock, not a guarantee. A sketch holds only what Doodle wrote
  into it and what the team does in it.

## More Information

[Interactive sketches](../reference/features/interactive-sketches.md),
[quick questions](../reference/features/exploration-questions.md), card
[877](../../factory/runs/issue-877-ask-each-question-once.md).
