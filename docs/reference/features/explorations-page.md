# The Planning page

[Knowledge base](../../index.md) · [Reference](../index.md) · [Features](index.md)

**Type:** Reference · Answers: what does the Planning page list, and what became of the Waiting and Later lists?

The Planning page (`/planning`) shows only **open** boards, a card each
([decision 0086](../../decisions/0086-one-page-per-stage.md)): there is no
Waiting list and no Later. A card shows the live picture of its prototype
when it has one (the server photographs the running prototype's opening page
each time it changes, reusing the check that opens it; the picture is a
file on this computer, `card-picture.ts`, "Prototype · updated 2 min ago"),
and the board in small until then. With nothing open the page says "Nothing
being explored". A side idea Doodle parks (`add_exploration`) becomes a
signal, a note on the Signals page, not an exploration that waits; a new
exploration starts open, as a chat in Sprocket's window
([the window](sprocket-window.md)). Explorations left waiting or kept for later by an
earlier version are moved on once, when the factory next starts: a waiting
one becomes a signal again, one kept for later is handed off as a Planned
card (`old-states.ts`; the upgrade says how many).
