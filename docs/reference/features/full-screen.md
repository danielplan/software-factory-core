# Full screen

[Knowledge base](../../index.md) · [Reference](../index.md) · [Features](index.md) · [Prototypes](prototypes.md)

**Type:** Reference · Answers: what does full screen show of a running app, and what is on its bar?

## What it does

A card that runs the app has a **Full screen** button while the app runs. It
takes the place of [Bigger](prototype-bigger.md) for a running app; other cards
keep Bigger. The running app opens large, over the whole page, with the talk
beside it. Below the card's title the app's [addresses](prototype-moments.md)
are one row, each with its icon; full screen opens on the one picked, and a
switch in either place stays in both.

The bar, from the left:

- Leave (Escape does the same), the card's title, the version with one step
  back, and what Doodle is doing: its line while it works, then for a few
  seconds how it is now.
- **What is mocked**, with a dashed edge: the [list](prototype-mocks.md). No
  button when nothing is.
- **What is shown**: one menu of the addresses, each with its icon, name and a
  line on what is in it; no menu when there is only one.
- **Screen size**: fills the window (the start), phone, tablet (1024 × 768),
  laptop, desktop. A size is drawn as its device and the whole device shrunk to
  fit, never enlarged. A phone app starts in its phone.
- **Start over** (the view stays open and says it is starting),
  **Open in a new tab** and **Hide talk**. A question Doodle waits with shows on
  **Show talk**.

On a phone, full screen opens with the talk hidden, without the screen size and
the new tab.

## Where it lives

The dashboard's `extensions/explorations/board/full-screen*.ts(x)`; the card in
`card-app.tsx`. Words: `explore.full` in the three languages.
