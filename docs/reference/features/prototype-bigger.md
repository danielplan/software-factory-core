# Bigger

[Knowledge base](../../index.md) · [Reference](../index.md) · [Features](index.md) · [Prototypes](prototypes.md)

**Type:** Reference · Answers: how does Bigger show a running prototype over the board, on which sizes, and why is it never zoomed in?

## What it does

**Bigger** (on a running idea, next to **Open** and **On your phone**) opens the
prototype in a panel over the board's part of the page, so the chat beside it
stays in view and in use. "Prototype" and its name are on top; the panel is
closed by its X or Escape (`prototype-stage.tsx`).

The prototype shows as it looks on a real device, never zoomed in:

- **Sizes.** A switch in the panel's header, one segment each with a device's
  icon and its width: Phone 390, Tablet 768, Laptop 1280, Desktop 1440
  (`bigger-sizes.ts`). The page is a real page in an iframe laid out at that
  width, so its own breakpoints apply when the team switches.
- **Never above 100%.** The page keeps the size's width and is only shrunk to
  fit when the panel is narrower; there is no zoom.
- **A computer's product** sits in a plain browser window (a thin top bar, no
  address bar), as tall as the panel, offers all four sizes and starts on
  Laptop.
- **A phone product** (an Expo app) sits in a phone's dark frame at its own
  size, 390 × 844, shrunk as a whole to fit the panel so the app keeps its
  layout; it offers Phone and Tablet (768 × 1024) and starts on Phone.
- The size is kept while the panel is open; the next time it opens on the
  product's first size. It is not remembered per exploration.

The small card on the board is as before (a computer's 1280 × 800 shrunk to
fit, or a phone's 390 × 844 at half size), and so is **On your phone**.

## Where it lives

`prototype-bigger.tsx` (the panel, the switch, the browser window and the
device frame), `bigger-sizes.ts` (the sizes and how they are fitted, with
`bigger-sizes.test.ts`), `prototype-screen.tsx` (the card's screen and the
Bigger button), all under the dashboard's `extensions/explorations/board/`.
Words: `explore.sizes` in the three languages.

## Checked and not checked

The sizes and fit are unit tested. The panel was looked at in the browser on a
responsive test page: a computer's product at Laptop, Phone and Desktop, a
phone product at Phone and Tablet. Not tried: a real exploration's running
prototype on a narrow window.
