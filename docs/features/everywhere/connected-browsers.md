# Connected browsers

[Knowledge base](../../index.md) · [Features](../index.md)

**Type:** Reference · Answers: which browsers may press the page's buttons, and how is one let in?

Everything on the page can be read by any program on this computer. Its
buttons work at once in the owner's own browser, and in no other program. Why:
[decision 1221](../../decisions/1221-only-a-browser-let-in-presses.md),
[decision 1268](../../decisions/1268-the-owners-own-browser-needs-no-letting-in.md)
and [decision 1275](../../decisions/1275-letting-a-browser-in-does-not-interrupt.md).

## The owner's own browser

Kobble asks the computer which program is connected. An installed browser is
let in by itself, and nothing about it is shown. A press that is refused
because a tab lost its key, or got a "no" before, asks again and is sent once
more.

| Computer | Which browsers count                                                                                  |
| -------- | ----------------------------------------------------------------------------------------------------- |
| Mac      | what the system opens web addresses with, in an Applications folder; Safari and the one inside an app |
| Linux    | Chrome, Chromium, Firefox, Brave, Edge and the like under `/usr` or `/opt`                            |
| Windows  | the same names in Program Files, or where they install themselves in your own folder, signed          |

In your own `Applications` folder on a Mac, an app also needs its maker's
signature. Windows was not tried on a real computer.

Never let in by itself: a browser Kobble or one of its agents started, and one
that is steered (headless, remote debugging, a profile folder of its own). A
Flatpak or Snap browser on Linux is let in by hand.

## Letting another browser in

A browser Kobble does not know can look at everything. When you press there,
one line says it can't press yet. What you typed stays in its box.

- Run `npx software-factory kobble page` in the project and open its link in
  that browser. It works once, for two minutes. The other tabs follow.
- **Starting Kobble** opens the owner's browser, which is let in with it
  (not with `--no-open`).
- **A phone or an iPad** that came in with the network's address is let in by
  itself.

A browser stays let in after a restart and an update. One that forgets what
pages keep (a private window) is asked again. `localhost` and `127.0.0.1` are
two pages for a browser: each is let in for itself.

## How it works

The page key is in `~/.kobble/page-key`, readable by its owner only. An
address with a ticket (`/#let-in=…`) is traded for the key once; the page
keeps the key in its own storage and sends it with each press
(`x-software-factory`). A press without it gets 403 with the code `page-key`,
and so do the two reads
that give something away: the network's address (`/api/lan`) and the builder's
history. The owner's assistant presses with [its own
token](../../built/owner-token.md) instead.

To make every browser ask again, delete the file and start Kobble again.

A Kobble that is only tried (`KOBBLE_TRIAL`: a demo copy, a prototype) lets
every page press.

## Where it is

`packages/server/src/app/page-door.ts` (the key and the tickets),
`own-browser.ts` with `own-browser-mac.ts` and `own-browser-windows.ts`
(whether the owner's own browser asks), `presser.ts` (who may press) and
`hub/door-routes.ts` (`/api/page/…`); in the page
`packages/dashboard/src/api/page-key.ts`.

## Checked

`packages/server/test/own-browser.test.ts` (which programs are the owner's
browser on each system, and that the file that runs counts; on a Mac only
when run there), `packages/server/test/page-door.test.ts` (the header
alone presses nothing, a ticket works once, a link is only to Kobble's own
port) and `packages/dashboard/test/page-key.test.ts` (a refused press is sent
once more).
