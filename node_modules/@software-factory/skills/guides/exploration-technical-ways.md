# Technical ways

Read with the loop in the main guide: for some ideas the how decides the
result, so the team picks it too, and can try it.

## When, and which

- **Only when the how changes the result:** its quality, what it costs to
  run, what builds up over time, what is hard to undo (an AI pipeline, a data
  model, what is kept and for how long). On a plain screen feature, draw none.
- **Open up, without being asked.** Beside the ways a person sees, draw two
  to four **technical ways** as logic sketches (`draw`, `way`, `technical:
true`): the pipeline, the data model, where the AI sits. Really different,
  in the team's words, never code. Each set is picked on its own, so a pick
  never takes the other set off the board.
- **Trade-offs.** Right after drawing them, call the Expert once
  (`call_expert`) to weigh each way: cost, quality, what it keeps, what is hard
  to undo. Then narrow down like product ways: a direction, one line of why,
  and the team's pick. The code inside stays the builder's.

## Trying a way

When the result depends on what comes out, offer to try the ways before the
pick, in one line. On yes:

- **One small try per way,** a script or a prompt, built in the exploration's
  copy (`prototype`, `start`) and nowhere else. A try never changes the live
  product's data: it reads a copy of the material, writes only in the copy,
  and a hosted model's cost is said first.
- **The same input for all.** Real material from the product only where the
  team agrees (ask once, as a tap); otherwise the made-up world's data.
- **Side by side on the board.** Run each and draw one picture: a column per
  way, a few numbers on top (how many, cost, time), then a few real lines of
  what each made. Redraw it in place when a try changes.
- **They pick by what comes out,** or ask for a mix: it is tried as a new way
  on the same input (cross one out when four stand).

## At hand-off

The picked technical way goes on the plan's Tech line as decided, with its
try result as proof: the input, the numbers, what came out. Never a try that
touched the live product.
