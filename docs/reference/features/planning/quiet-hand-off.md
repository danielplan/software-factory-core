# Quiet hand-off

[Knowledge base](../../../index.md) · [Reference](../../index.md) · [Features](../index.md)

**Type:** Reference · Answers: what does the team see while a plan is handed off, and when it is done?

A hand-off ([explorations](hand-off.md#the-hand-off)) shows no progress
screen and no steps, but it is visible: one card in the chat, with Bolt's
face (`hand-off-card.tsx`, the look of
[Sprocket's action cards](../everywhere/sprocket-cards.md)), which stays and
changes in place, from Sprocket's window and from the exploration page
alike ([decision 1149](../../../decisions/1149-a-hand-off-is-a-card-that-changes.md)).
Nothing is read or asked
after the yes ([the hand-off](hand-off.md#the-hand-off)).

The card is a small flight: Doodle (Sprocket for a signal) gives a sheet, which
flies along a dotted arc to Bolt, who ducks, and it starts again
(`on-its-way.tsx`). Done, the words and **Open** are there at once, the sheet
still lands, Bolt hops and a green check shows. The card keeps its height. Opened
later it stands still; with reduced motion both faces and the sheet stand still.

| When            | The card                                                               | Button    |
| --------------- | ---------------------------------------------------------------------- | --------- |
| From the yes on | **On its way to Bolt.** A minute or two. You can leave.                |           |
| Done            | **Handed off to Bolt.** #724 is in To do.                              | Open      |
| A question left | **Bolt needs an answer first.** The question.                          | Open      |
| Over the limit  | **Handed off to Bolt.** #724 is Planned: it waits until you let it in. | Open      |
| Failed          | **Not handed off.** Why, in plain words. Your plan is safe.            | Try again |

A card the builder already had says so ("it was left as it is"), and a split
says how many cards went to To do. How it goes is kept on the exploration
(`handOff`, `handing-off.ts`), so the card is there after Doodle's turn and
after the page is opened again. A hand-off cut off by a restart of Kobble
shows as failed.

- Doodle's `send` answers within a few seconds, with the card's number when
  it is known, and the hand-off runs on (`send-off.ts`). Doodle says it is
  handing it to Bolt and nothing about whether it worked: the card says that.
  Sent again, it says where it is.
- While it runs, the label at the top says **On its way to Bolt**, in place of
  Drop and the Hand off button; then **Handed off as #N**. A hand-off is not
  dropped while it runs, and Kobble does not restart itself during one. In
  Sprocket's window the strip under its top says the same (`dock-parts.tsx`).
- Sprocket's window stays open with the card until the person closes it. With
  only the bar showing, a toast says **Handed off as card #N**, with **See the
  card** (shadcn's toast, Sonner, mounted once in `app/app.tsx`).
- The Factory page shows the card at once: the hand-off puts it there
  (the work plug's `placed`) and the board is read again.
- **The last hand-off did not finish** shows only when none is running.

A signal Sprocket hands to the builder shows the same card under its answer
(`support-hand-offs.ts`), for as long as the conversation lives; there it says
the signal is safe.

Checked by: `handing-off.test.ts`, `send-off.test.ts`,
`support-hand-offs.test.ts`; the screens by eye in the run.
