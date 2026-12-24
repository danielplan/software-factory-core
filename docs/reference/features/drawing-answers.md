# Answering a drawing

[Knowledge base](../../index.md) · [Reference](../index.md) · [Features](index.md)

**Type:** Reference · Answers: how does the team answer a drawing on an exploration's board?

The drawings themselves, and ways stacked side by side: [drawings](drawings.md).

## What it does

The board is only clicked, never typed on; words go in the chat. In the
drawing's bar, **Looks right**: said at once ("“When reminders go” looks
right."), then a quiet green **Agreed**. Where something is still the
team's to decide, Doodle marks that part `data-open="…"` (an **open**, its
question in a few words): the board draws Doodle's line around it, with a
tag "? …", and Doodle asks the same question in the chat's question
box, one at a time. When the answers are clear, the spot carries them
(`data-choices="Morning|Evening"`): they show under the frame
to tap, said to Doodle at once ("On “Reminder”, “Delivery time”: Morning."),
so it needs no question in the chat. A real question to the team
drawn inside the picture is a spot that says something (`data-say="We go
with B"`): it shows it can be pressed (a pointer, a light accent tint on
hover, a small check after its label once clicked), and a click sends exactly
those words to Doodle as the team's own message in the chat, like a tapped
answer. What is part of the screen drawn (its buttons, chips, rows) never
carries `data-say`, even when it looks like options. A way still waiting for
its pick is only shown: its spots and answers are not clickable, only **Pick
this way** is. The server
only takes words the drawing carries, and the frame runs no code: the page
listens for the click on the frame's document (an interactive sketch's
own script passes it on). A sketch never holds options
as plain boxes to read: ways that differ in how it works are drawings with
their `way`, ways that are no picture are a comparison table. A still drawing has no
script (an [interactive sketch](interactive-sketches.md) has), but
HTML and CSS alone make a screen usable: tabs, switches, a flow walked by
links. Doodle draws again with the answer.
