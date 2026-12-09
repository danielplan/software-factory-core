---
status: accepted
date: 2026-12-08
decision-makers: the maintainer
---

# A change is planned in Sprocket's window

[Knowledge base](../index.md) · [Decisions](index.md)

## Context and Problem Statement

The maintainer kept asking a coding agent in a chat for small changes to
Kobble, not Kobble's own factory. The planning still mattered; the way in
was too big. Every change meant an exploration's page: the canvas, Doodle's
board, prototypes, the Expert, even for a button that should move. And
Sprocket's window opened on "How can I help?" with three kinds of talk to
pick before anything could be said. How does a change start as quickly as
saying it, and still get planned?

## Considered Options

- A quick card that skips planning: the builder plans it alone.
- A separate panel for small changes beside the exploration.
- The same exploration, planned in Sprocket's window where the person
  already is, growing into the canvas only when something has to be seen.

## Decision Outcome

Chosen: the same exploration, in Sprocket's window. Sketch:
`prototypes/kobble-quick-ask/dock.html` in the maintainer's notes.

- **The bar is a small "Ask anything" pill** on every page: a click (or
  ⌘J) opens the chat at once, where the person types. No kinds to pick
  first: Sprocket works out what was meant. Send feedback and Report this error still open the
  feedback post's talk.
- **A change to the product goes to Doodle at once** (`explore_with_doodle`),
  with no yes asked: nothing is built until the plan is handed off. Doodle
  joins Sprocket's window (two faces), which shows Doodle's chat with a
  strip for the plan. Hand-offs say `join` instead of `to`, and the support
  view says which exploration `joined` it.
- **Doodle knows where the team is.** Planned in the window, its turns get
  a part saying the team sees the chat and the plan, not the board: ask in
  the chat with quick answers, and keep the board in the background as on
  the canvas, so the team can move there at any moment and find all of it.
  Opened on the canvas, that part goes.
- **Three sizes**: the bar (how far the plan is; a click opens the
  window); the window
  (the chat, the strip, and what Doodle drew with **Open the canvas**); and
  wide, in the middle of the page (the chat beside the plan, the estimate
  and Hand off). The page behind dims a little, more when wide.
- **Open the canvas** opens the same exploration on its page. Handed off,
  the bar says where the card is; dropped, the window is Sprocket's again.
- Extensions keep their borders: the explorations extension draws its work
  in the window through its page's `Dock`; the core keeps the window and
  its size.

### Consequences

- Good, because a small change starts where the person is, in one line, and
  is still planned with Doodle before Bolt builds it.
- Good, because the canvas is one press away when the plan needs it, with
  everything said carried over.
- Bad, because Sprocket decides what is a change: a question that sounds
  like a wish may start an exploration. Dropping it is one press.
- Bad, because the window shows only the chat and the plan: whatever Doodle
  draws waits on the canvas.
