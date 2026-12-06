---
status: accepted
date: 2026-12-06
decision-makers: the maintainer
---

# The phone follows the board

[Knowledge base](../index.md) · [Decisions](index.md)

## Context and Problem Statement

Ideas compared side by side are a prototype's variants. On the board each
has its own phone QR code (`?variant=B`), so comparing them on a real phone
meant scanning one code, then the other. In Expo Go that did not even work:
Expo Go hands the app only what follows `/--/` in an `exp://` address, and
the phone start of a prototype did not read the variant at all. The team
judges a phone app in the hand, and switching should be as quick there as
on the board.

## Considered Options

- Scan another QR code for each variant.
- A switch inside the prototype on the phone (an A | B pill over the app).
- The phone follows the board: scan once, then switch from the board.

## Decision Outcome

Chosen: the phone follows the board.

- Each running prototype has a phone link: a code made when its phone
  address is first shown, kept while the factory runs, never stored
  (`phone-links.ts`). The phone's address carries it, with the variant, after
  `/--/` for Expo Go: `exp://…/--/?variant=B&factory=<address of the link>`.
  Only when the factory lets its devices in (`FACTORY_LAN_HOST`); with
  `--local` the address is as before.
- The phone says it opened on a variant, then asks again and again which
  variant to show; each question is held open until the board changes it or
  25 seconds pass (`phone-route.ts`). Plain HTTP the phone already has; no
  socket library. The link's code is the phone's only key: an extension's
  answer marked `devices` is let in without the factory's key, when devices
  are let in, and checks its code instead (`app/reach.ts`).
- On the board, the variant the phone shows has a green phone button and
  says so under its row ("On Anna's iPhone"); the phone button of another
  variant switches the phone there at once ("Show on your phone"), with no
  QR code. Before any phone opened it, the button opens the QR code as
  before. Doodle does not hear of it: it changes what one person looks at,
  not the prototype.
- The Expo kit's prototype reads the address it was opened with (and a
  new one when another code is scanned), follows the link
  (`prototype/board-link.ts`), and gives the variant to the app's screens
  through `useShownVariant()`; a switch shows at once, on the screen the
  person is on. Tinker reads the variant there in an Expo app.

### Consequences

- Good, because the team compares variants in the hand with one scan.
- Good, because the phone stays on the screen it was on, with its data.
- Bad, because a phone that lost the factory (the factory started again)
  has to scan again: the link's code is not kept.
- Bad, because a phone app made before this reads the variant its own
  way, and follows the board only once it uses `useShownVariant()`.
- Ideas that are separate versions, not variants, run as separate apps:
  switching between them would reopen Expo Go, so it is not offered.

## More Information

[Prototypes](../reference/features/prototypes.md) · [Phone apps show on a phone's screen](0038-phone-apps-on-a-phone-screen.md).
